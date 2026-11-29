"""Private invite-only Nexus rooms. Independent of the existing arena rooms."""
import asyncio, json, math, secrets, time, re
from aiohttp import web, WSMsgType

ROOMS={}; TOKENS={}; MAX_ROOMS=100; MAX_MEMBERS=8; GRACE=30
DESTINATIONS=['Obstacle Rush','Floor Collapse','Arcade Racing','Prop Hunt','Color Panic','Sports Arena','Parkour Trials']

def snapshot(room):
    return dict(type='state',code=room['code'],leader=room['leader'],destination=room['destination'],members=[dict(id=p['id'],name=p['name'],online=p['ws'] is not None,ready=p['ready'],pose=p['pose'],color=p['color']) for p in room['members'].values()])
async def send(ws,data):
    if ws and not ws.closed:
        try: await asyncio.wait_for(ws.send_json(data),1)
        except (ConnectionError, asyncio.TimeoutError, RuntimeError): pass
async def broadcast(room):
    data=snapshot(room)
    if room.get('_last_snapshot')==data:return
    room['_last_snapshot']=data
    await asyncio.gather(*(send(p['ws'],data) for p in list(room['members'].values())))
def mark_offline(p,ws):
    if p['ws'] is not ws:return False
    p['ws']=None;p['pose']=None;p['ready']=False;p['expires']=time.monotonic()+GRACE
    return True

def remove(room,p):
    room['members'].pop(p['id'],None);TOKENS.pop(p['token'],None)
    if room['leader']==p['id']:room['leader']=next(iter(room['members']),None)
    if not room['members']:ROOMS.pop(room['code'],None)
def name(v):
    return re.sub(r'[^a-zA-Z0-9 _-]','',v if isinstance(v,str) else '')[:16].strip() or 'Explorer'
def number(v,lo,hi):
    if type(v) not in (int,float):return 0.
    try:
        if not math.isfinite(v):return 0.
        return max(lo,min(hi,float(v)))
    except (OverflowError, ValueError):return 0.
async def socket(request):
    origin=request.headers.get('Origin')
    if origin and origin not in ('http://'+request.host,'https://'+request.host):raise web.HTTPForbidden()
    ws=web.WebSocketResponse(heartbeat=15,max_msg_size=2048);await ws.prepare(request)
    p=room=None;last_pose=last_action=0;joined=False
    async def error(message):await send(ws,dict(type='error',message=message))
    try:
        async for msg in ws:
            if msg.type!=WSMsgType.TEXT:continue
            try:d=json.loads(msg.data)
            except ValueError:continue
            if not isinstance(d,dict):continue
            kind=d.get('type');now=time.monotonic()
            if not joined:
                if now-last_action<.5:continue
                last_action=now
                if kind=='resume':
                    token=d.get('token');pair=TOKENS.get(token) if isinstance(token,str) else None
                    if not pair:await error('Session expired. Create or join again.');continue
                    room,p=pair
                    if p['ws'] is not None and p['ws'].closed:mark_offline(p,p['ws'])
                    if p['ws'] is not None:await error('Session already connected.');continue
                    if p['expires']<=now:remove(room,p);await error('Session expired. Create or join again.');continue
                elif kind in ('create','join'):
                    if kind=='create':
                        if len(ROOMS)>=MAX_ROOMS:await error('Server is full.');continue
                        code=secrets.token_hex(5).upper()
                        while code in ROOMS:code=secrets.token_hex(5).upper()
                        room=dict(code=code,leader=None,destination=None,members={});ROOMS[code]=room
                    else:
                        code=d.get('code');room=ROOMS.get(code.upper()) if isinstance(code,str) else None
                        if not room:await error('Party not found. Check the invite code.');continue
                        if len(room['members'])>=MAX_MEMBERS:await error('Party is full.');continue
                    ident=secrets.token_hex(5);token=secrets.token_urlsafe(32)
                    p=dict(id=ident,token=token,name=name(d.get('name')),ws=None,ready=False,pose=None,color=0,expires=0)
                    room['members'][ident]=p;TOKENS[token]=(room,p)
                    if room['leader'] is None:room['leader']=ident
                else:continue
                joined=True;p['ws']=ws;p['expires']=0;last_action=0
                await send(ws,dict(type='welcome',id=p['id'],token=p['token']));await broadcast(room);continue
            if p['id'] not in room['members'] or p['ws'] is not ws:break
            if kind=='pose':
                if now-last_pose<.075:continue
                last_pose=now;v=d.get('pose');c=d.get('color');p['color']=c if type(c) is int and 0<=c<6 else 0
                if isinstance(v,dict):
                    x,z=number(v.get('x'),-23.2,23.2),number(v.get('z'),-23.2,23.2);r=math.hypot(x,z)
                    if r>23.2:x*=23.2/r;z*=23.2/r
                    p['pose']=dict(x=x,z=z,y=number(v.get('y'),0,3),heading=number(v.get('heading'),-math.pi,math.pi))
                else:p['pose']=None
                continue
            if kind!='leave' and now-last_action<.2:continue
            last_action=now
            if kind=='leave':remove(room,p);joined=False;await broadcast(room);await ws.close();break
            if kind=='ready':p['ready']=d.get('ready') is True
            elif kind=='destination' and room['leader']==p['id'] and d.get('destination') in ['',*DESTINATIONS]:
                room['destination']=d['destination'] or None
                for member in room['members'].values():member['ready']=False
            elif kind=='kick' and room['leader']==p['id']:
                target=d.get('id');other=room['members'].get(target) if isinstance(target,str) else None
                if other and other is not p:
                    old=other['ws'];remove(room,other);await send(old,dict(type='removed'))
                    if old:await old.close()
            await broadcast(room)
    finally:
        if joined and p and room and p['id'] in room['members'] and p['ws'] is ws:
            mark_offline(p,ws)
            # The ticker publishes the change even if aiohttp cancels this handler.
            room.pop('_last_snapshot',None)
    return ws
async def ticker(app):
    async def run():
        while True:
            await asyncio.sleep(.12);now=time.monotonic()
            pending=[]
            for room in list(ROOMS.values()):
                for p in list(room['members'].values()):
                    if p['ws'] is not None and p['ws'].closed:mark_offline(p,p['ws'])
                    if p['ws'] is None and p['expires']<=now:remove(room,p)
                if room['members']:pending.append(broadcast(room))
            if pending:await asyncio.gather(*pending)
    task=asyncio.create_task(run());yield;task.cancel()
    try:await task
    except asyncio.CancelledError:pass
