"""Arcade Racing private rooms: server-authoritative fictional kart race."""
import asyncio,json,math,random,re,secrets,time
from aiohttp import web,WSMsgType
CAPACITY=8
MAX_ROOMS=100
LENGTH=1800.
LAPS=3
LIMIT=120.
PADS=(.18,.49,.78)
def num(v,lo,hi):
    if type(v) not in (int,float):return 0.
    try:return max(lo,min(hi,float(v))) if math.isfinite(v) else 0.
    except (OverflowError,ValueError):return 0.
def name(v):
    return re.sub(r'[^A-Za-z0-9 _-]','',v if isinstance(v,str) else '')[:16].strip() or 'Racer'
def kart(i,nick):
    return dict(id=i,name=name(nick),distance=-12.*(i//2),lane=(-.38 if i%2==0 else .38),speed=0.,energy=30.,drifting=False,boosting=False,offroad=False,finish=None,pad=-1,steer=0.,throttle=0.,brake=0.,drift=False,boost=False,last_input=0.)
def center(distance):
    t=distance/LENGTH*math.tau
    return (300*math.cos(t)+65*math.cos(2*t+.5),205*math.sin(t)+53*math.sin(3*t+.25))
def bend(distance):
    a=center(distance-3);b=center(distance);c=center(distance+3)
    dx=c[0]-a[0];dy=c[1]-a[1]
    ax=c[0]-2*b[0]+a[0];ay=c[1]-2*b[1]+a[1]
    curvature=4*(dx*ay-dy*ax)/max(1e-8,(dx*dx+dy*dy)**1.5)
    return num(curvature*145,-1.4,1.4)
def move(p,dt,elapsed):
    if p['finish'] is not None:return
    steer,throttle,brake=p['steer'],p['throttle'],p['brake']
    p['drifting']=p['drift'] and abs(steer)>.15 and p['speed']>55
    p['offroad']=abs(p['lane'])>1
    p['boosting']=p['boost'] and p['energy']>0 and throttle>.1 and not p['offroad']
    if p['boosting']:p['energy']=max(0.,p['energy']-34*dt)
    elif p['drifting'] and not p['offroad']:p['energy']=min(100.,p['energy']+25*dt)
    cap=58 if p['offroad'] else 235 if p['boosting'] else 175
    accel=105*throttle-170*brake-(26 if throttle<.1 else 5)-(15 if p['drifting'] else 0)+(135 if p['boosting'] else 0)
    p['speed']=num(p['speed']+accel*dt,0,250)
    if p['speed']>cap:p['speed']=max(cap,p['speed']-155*dt)
    ratio=p['speed']/175
    p['lane']=num(p['lane']+(steer*(1.9 if p['drifting'] else 1.45)*min(1.,ratio)-bend(p['distance'])*ratio*ratio*.95)*dt,-1.38,1.38)
    prev=p['distance'];p['distance']+=p['speed']*dt
    for j,f in enumerate(PADS):
        k=math.floor((prev-f*LENGTH)/LENGTH)+1;gate=(k+f)*LENGTH
        if prev<gate<=p['distance'] and abs(p['lane']-(-.55 if j%2==0 else .55))<.43:
            p['energy']=min(100.,p['energy']+35)
    if p['distance']>=LENGTH*LAPS:
        p['distance']=LENGTH*LAPS;p['finish']=elapsed;p['speed']=0.
class Room:
    def __init__(self,code):
        self.code=code;self.players={};self.host=None;self.phase='lobby';self.elapsed=0.;self.countdown=3.;self.winners=[]
    def add(self,ws,nick):
        if self.phase not in ('lobby','done') or len(self.players)>=CAPACITY:return None
        i=next(i for i in range(CAPACITY) if i not in self.players);p=kart(i,nick);p['ws']=ws;self.players[i]=p
        if self.host is None:self.host=i
        return p
    def remove(self,p):
        if self.players.get(p['id']) is not p:return
        self.players.pop(p['id'])
        if self.host==p['id']:self.host=next(iter(self.players),None)
    def start(self,p,now):
        if p['id']!=self.host or len(self.players)<2 or self.phase not in ('lobby','done'):return False
        for v in self.players.values():v.update(kart(v['id'],v['name']))
        self.phase='countdown';self.countdown=3.;self.elapsed=0.;self.winners=[];return True
    def step(self,now,dt):
        dt=min(.1,max(0.,dt))
        if self.phase=='countdown':
            self.countdown=max(0.,self.countdown-dt)
            if self.countdown<=1e-7:self.phase='race'
            return
        if self.phase!='race':return
        self.elapsed+=dt
        for p in self.players.values():
            if now-p['last_input']>.4:p.update(steer=0.,throttle=0.,brake=0.,drift=False,boost=False)
            move(p,dt,self.elapsed)
        if all(p['finish'] is not None for p in self.players.values()) or self.elapsed>=LIMIT or len(self.players)<2:
            self.phase='done'
            done=sorted((p for p in self.players.values() if p['finish'] is not None),key=lambda p:p['finish'])
            self.winners=[done[0]['id']] if done else []
    def snapshot(self,now):
        return dict(type='state',code=self.code,host=self.host,phase=self.phase,elapsed=self.elapsed,countdown=self.countdown,winners=self.winners,
          players=[{k:p[k] for k in ('id','name','distance','lane','speed','energy','drifting','boosting','offroad','finish')} for p in self.players.values()])
async def send(ws,data):
    if ws is not None and not ws.closed:
        try:await asyncio.wait_for(ws.send_json(data),.3)
        except (ConnectionError,RuntimeError,asyncio.TimeoutError):pass
async def publish(room):
    data=room.snapshot(time.monotonic())
    await asyncio.gather(*(send(p['ws'],data) for p in list(room.players.values())))
async def socket(request):
    origin=request.headers.get('Origin')
    if origin and origin not in ('https://'+request.host,'http://'+request.host):raise web.HTTPForbidden()
    ws=web.WebSocketResponse(heartbeat=15,max_msg_size=2048);await ws.prepare(request)
    rooms=request.app['arcade_racing_rooms'];room=p=None;last=0.;last_start=0.;last_join=0.
    async def err(message):await send(ws,dict(type='error',message=message))
    try:
        async for m in ws:
            if m.type!=WSMsgType.TEXT:continue
            try:d=json.loads(m.data)
            except ValueError:continue
            if not isinstance(d,dict):continue
            kind=d.get('type');now=time.monotonic()
            if p is None:
                if now-last_join<.5:continue
                last_join=now
                if kind=='create':
                    if len(rooms)>=MAX_ROOMS:await err('Server is full.');continue
                    code=secrets.token_hex(4).upper()
                    while code in rooms:code=secrets.token_hex(4).upper()
                    room=Room(code);rooms[code]=room
                elif kind=='join':
                    code=d.get('code');room=rooms.get(code.upper()) if isinstance(code,str) else None
                    if room is None:await err('Room not found.');continue
                else:continue
                p=room.add(ws,d.get('name'))
                if p is None:await err('Room is full or a tournament is in progress.');continue
                await send(ws,dict(type='welcome',id=p['id'],code=room.code));await publish(room);continue
            if room.players.get(p['id']) is not p:break
            if kind=='leave':break
            if kind=='input':
                if now-last<.035 or room.phase not in ('countdown','race') or p['finish'] is not None:continue
                last=now
                p.update(steer=num(d.get('steer'),-1,1),throttle=num(d.get('throttle'),0,1),brake=num(d.get('brake'),0,1),drift=d.get('drift') is True,boost=d.get('boost') is True,last_input=now)
            elif kind=='start':
                if now-last_start<.2:continue
                last_start=now
                if not room.start(p,now):await err('Only the host can start with at least two players.')
                else:await publish(room)
    finally:
        if p is not None and room is not None:
            room.remove(p)
            if not room.players:rooms.pop(room.code,None)
    return ws
async def ticker(app):
    rooms=app['arcade_racing_rooms']
    async def loop():
        prev=time.monotonic();count=0
        while True:
            await asyncio.sleep(.05);now=time.monotonic();dt=now-prev;prev=now;count+=1
            pending=[]
            for code,room in list(rooms.items()):
                for p in list(room.players.values()):
                    if p['ws'].closed:room.remove(p)
                if not room.players:rooms.pop(code,None);continue
                before=room.phase
                room.step(now,dt)
                if count%2==0 or before!=room.phase:pending.append(publish(room))
            if pending:await asyncio.gather(*pending)
    task=asyncio.create_task(loop())
    yield
    task.cancel()
    try:await task
    except asyncio.CancelledError:pass
