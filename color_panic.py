"""Color Panic private rooms. Server owns board, movement, clock and results."""
import asyncio, json, math, random, re, secrets, time
from aiohttp import web, WSMsgType

MAX_ROOMS=100
N=8
CAPACITY=8
SURVIVAL=5.0
JUMP_TIME=.58
SPEED=5.8
MODES={'relaxed':(7,4,.2),'normal':(5.3,2.8,.24),'hard':(4.4,2.35,.22)}
STARTS=[(3.5,3.5),(1.5,1.5),(6.5,1.5),(1.5,6.5),(6.5,6.5),(3.5,1.5),(1.5,3.5),(5.5,5.5)]
def board():
    b=[i%6 for i in range(64)]
    random.shuffle(b)
    return b
def num(v,lo,hi):
    if type(v) not in (int,float):return 0.
    try:return max(lo,min(hi,float(v))) if math.isfinite(v) else 0.
    except (OverflowError,ValueError):return 0.
def name(v):
    return re.sub(r'[^A-Za-z0-9 _-]','',v if isinstance(v,str) else '')[:16].strip() or 'Explorer'
class Room:
    def __init__(self,code):
        self.code=code;self.players={};self.host=None;self.phase='lobby';self.round=0
        self.board=board();self.holes=set();self.checkpoint=None;self.target=0;self.duration=1.;self.deadline=0.;self.mode='normal';self.winners=[]
    def add(self,ws,nick):
        if self.phase not in ('lobby','done') or len(self.players)>=CAPACITY:return None
        i=next(i for i in range(CAPACITY) if i not in self.players)
        x,y=STARTS[i]
        p=dict(id=i,name=name(nick),ws=ws,x=x,y=y,alive=True,score=0,eliminated=0,jump=0.,jump_held=False,jump_pending=False,dx=0.,dy=0.,dest=None,last_input=0.)
        self.players[i]=p
        if self.host is None:self.host=i
        return p
    def remove(self,p):
        if self.players.get(p['id']) is not p:return
        self.players.pop(p['id'])
        if self.host==p['id']:self.host=next(iter(self.players),None)
    def start(self,p,mode,now):
        if p['id']!=self.host or self.phase not in ('lobby','done') or len(self.players)<2:return False
        self.mode=mode if isinstance(mode,str) and mode in MODES else 'normal'
        self.round=0;self.winners=[];self.holes=set();self.board=board()
        for i,v in self.players.items():
            x,y=STARTS[i]
            v.update(x=x,y=y,alive=True,score=0,eliminated=0,dx=0.,dy=0.,dest=None,last_input=0.)
        self.begin(now)
        return True
    def begin(self,now):
        self.round+=1
        # Each new round restores the floor. Two waves remove different colors.
        self.board=board();self.holes=set();self.checkpoint=None;self.wave=1
        self.target=random.choice([c for c in range(6) if self.round==1 or c!=self.target])
        base,minimum,dec=MODES[self.mode];self.duration=max(minimum,base-(self.round-1)*dec)
        self.phase='choose';self.deadline=now+self.duration
        for p in self.players.values():p.update(dx=0.,dy=0.,dest=None,last_input=0.,jump=0.,jump_held=False,jump_pending=False)
    def cell(self,p):
        return min(7,max(0,int(p['y'])))*8+min(7,max(0,int(p['x'])))
    def safe(self,p):
        return self.cell(p) not in self.holes
    def eliminate(self,p):
        p.update(alive=False,eliminated=self.round,jump=0.,jump_pending=False,dx=0.,dy=0.,dest=None)
    def move(self,p,now,dt):
        if not p['alive']:return
        # A jump begins only on solid ground; landing in a gap eliminates.
        if p['jump_pending'] and p['jump']<=0 and self.safe(p):
            p['jump']=JUMP_TIME
        p['jump_pending']=False
        dx,dy=p['dx'],p['dy']
        if now-p['last_input']>.4:dx=dy=0.
        if p['dest'] is not None:dx,dy=p['dest'][0]-p['x'],p['dest'][1]-p['y']
        length=math.hypot(dx,dy)
        # Small substeps keep ground collision reliable at normal server ticks.
        remaining=dt
        while remaining>1e-7 and p['alive']:
            sub=min(remaining,.02);remaining-=sub
            if length>.015:
                distance=min(length,SPEED*sub)
                p['x']=num(p['x']+dx/length*distance,.15,7.85)
                p['y']=num(p['y']+dy/length*distance,.15,7.85)
                if p['dest'] is not None:
                    dx,dy=p['dest'][0]-p['x'],p['dest'][1]-p['y'];length=math.hypot(dx,dy)
            p['jump']=max(0.,p['jump']-sub)
            if p['jump']<=0 and not self.safe(p):self.eliminate(p)
            if self.phase=='survive' and p['alive'] and p['jump']<=0 and self.cell(p)==self.checkpoint:p['tagged']=True
    def step(self,now,dt):
        if self.phase not in ('choose','survive'):return
        dt=min(.1,max(0.,dt),max(0.,self.deadline-(now-dt)))
        for p in self.players.values():self.move(p,now,dt)
        if now<self.deadline:return
        if self.phase=='choose':
            self.holes.update(i for i,c in enumerate(self.board) if c==self.target)
            self.phase='survive';self.duration=SURVIVAL;self.deadline=now+SURVIVAL
            self.checkpoint=random.choice([i for i in range(64) if i not in self.holes])
            for p in self.players.values():
                p['tagged']=p['alive'] and p['jump']<=0 and self.cell(p)==self.checkpoint
                if p['alive'] and p['jump']<=0 and not self.safe(p):self.eliminate(p)
            return
        # Checkpoints are optional navigation markers, never an elimination condition.
        if self.wave==1:
            self.checkpoint=None
            self.wave=2;self.target=random.choice([c for c in range(6) if c!=self.target and any(v==c and i not in self.holes for i,v in enumerate(self.board))])
            base,minimum,dec=MODES[self.mode];self.duration=max(minimum,base-(self.round-1)*dec)
            self.phase='choose';self.deadline=now+self.duration;return
        for p in self.players.values():
            if p['alive']:p['score']+=100+25*self.round
        survivors=[p['id'] for p in self.players.values() if p['alive']]
        if len(survivors)<=1 or self.round>=12:
            self.phase='done';self.winners=survivors;self.deadline=0.
        else:self.begin(now)
    def snapshot(self,now):
        return dict(type='state',code=self.code,host=self.host,phase=self.phase,round=self.round,wave=getattr(self,'wave',1),board=self.board,
                    holes=sorted(self.holes),checkpoint=self.checkpoint,target=self.target,duration=self.duration,time=max(0,self.deadline-now),
                    elapsed=max(0,self.duration-max(0,self.deadline-now)) if self.phase=='survive' else 0,
                    winners=self.winners,players=[{k:p[k] for k in ('id','name','x','y','alive','score','eliminated','jump')}|{'tagged':p.get('tagged',False)} for p in self.players.values()])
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
    rooms=request.app['color_panic_rooms'];room=p=None;last=0.;last_tile=0.;last_start=0.;last_join=0.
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
                if now-last<.035 or room.phase not in ('choose','survive') or not p['alive']:continue
                last=now
                x,y=num(d.get('x'),-1,1),num(d.get('y'),-1,1);p.update(dx=x,dy=y,last_input=now)
                jumping=d.get('jump') is True
                if jumping and not p['jump_held']:p['jump_pending']=True
                p['jump_held']=jumping
                if x or y:p['dest']=None
                elif d.get('stop') is True:p['dest']=None
                continue
            if kind=='tile':
                if room.phase not in ('choose','survive') or not p['alive'] or now-last_tile<.035:continue
                last_tile=now;x,y=d.get('x'),d.get('y')
                if type(x) is int and type(y) is int and 0<=x<8 and 0<=y<8:p.update(dest=(x+.5,y+.5),dx=0.,dy=0.)
            elif kind=='start':
                if now-last_start<.2:continue
                last_start=now
                if not room.start(p,d.get('mode'),now):await err('Only the host can start with at least two players.')
                else:await publish(room)
    finally:
        if p is not None and room is not None:
            room.remove(p)
            if not room.players:rooms.pop(room.code,None)
    return ws
async def ticker(app):
    rooms=app['color_panic_rooms']
    async def loop():
        prev=time.monotonic();count=0
        while True:
            await asyncio.sleep(.05);now=time.monotonic();dt=now-prev;prev=now;count+=1
            pending=[]
            for code,room in list(rooms.items()):
                for p in list(room.players.values()):
                    if p['ws'].closed:room.remove(p)
                if not room.players:rooms.pop(code,None);continue
                before=(room.phase,room.round,getattr(room,'wave',1))
                room.step(now,dt)
                if count%2==0 or before!=(room.phase,room.round,getattr(room,'wave',1)):pending.append(publish(room))
            if pending:await asyncio.gather(*pending)
    task=asyncio.create_task(loop())
    yield
    task.cancel()
    try:await task
    except asyncio.CancelledError:pass
