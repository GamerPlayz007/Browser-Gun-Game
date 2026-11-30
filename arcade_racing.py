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
    return dict(id=i,name=name(nick),distance=-12.*(i//2),lane=(-.38 if i%2==0 else .38),speed=0.,energy=30.,drifting=False,boosting=False,offroad=False,heading=0.,steering=0.,slide=0.,finish=None,pad=-1,steer=0.,throttle=0.,brake=0.,drift=False,boost=False,last_input=0.)
TRACK=[[-310,-145],[-305.29114,-147.04477],[-300.52329,-148.948],[-295.70503,-150.71999],[-290.84361,-152.37012],[-285.95099,-153.92526],[-281.032,-155.39499],[-276.09059,-156.7876],[-271.12997,-158.11032],[-266.15202,-159.36635],[-261.15981,-160.56443],[-256.15539,-161.71042],[-251.14022,-162.80837],[-246.1155,-163.86182],[-241.0823,-164.87395],[-236.0415,-165.84759],[-230.99389,-166.78525],[-225.94012,-167.68919],[-220.88078,-168.56144],[-215.81638,-169.40383],[-210.7471,-170.21636],[-205.67354,-171.00175],[-200.59613,-171.76176],[-195.51517,-172.49765],[-190.43094,-173.21056],[-185.34367,-173.9015],[-180.2536,-174.57144],[-175.16091,-175.22121],[-170.06578,-175.85161],[-164.96838,-176.46334],[-159.86884,-177.05707],[-154.76722,-177.63262],[-149.6636,-178.19019],[-144.55824,-178.73158],[-139.45124,-179.25724],[-134.34269,-179.7676],[-129.23268,-180.26303],[-124.12127,-180.7439],[-119.00853,-181.21051],[-113.89455,-181.66317],[-108.77936,-182.1021],[-103.66305,-182.52764],[-98.54565,-182.93999],[-93.42717,-183.33879],[-88.30758,-183.72296],[-83.187,-184.09361],[-78.06545,-184.45068],[-72.94297,-184.79411],[-67.81958,-185.12378],[-62.69532,-185.43958],[-57.57022,-185.74138],[-52.4442,-186.0273],[-47.31731,-186.29701],[-42.18966,-186.55184],[-37.06128,-186.79153],[-31.9322,-187.01583],[-26.80246,-187.22446],[-21.67201,-187.41492],[-16.54089,-187.58649],[-11.40924,-187.74096],[-6.2771,-187.8779],[-1.1445,-187.99685],[3.9885,-188.09729],[9.12191,-188.17432],[14.25558,-188.23029],[19.38943,-188.26553],[24.52338,-188.27931],[29.65735,-188.27081],[34.79123,-188.23915],[39.92485,-188.17781],[45.05808,-188.09053],[50.19078,-187.97657],[55.32277,-187.83463],[60.45387,-187.6633],[65.58385,-187.46102],[70.71246,-187.22606],[75.83907,-186.95099],[80.96355,-186.63907],[86.08549,-186.28807],[91.20439,-185.89543],[96.31967,-185.45826],[101.43063,-184.97336],[106.53646,-184.43713],[111.63617,-183.84554],[116.72855,-183.19402],[121.81218,-182.47743],[126.88638,-181.6967],[131.95274,-180.86639],[137.01242,-179.99625],[142.06489,-179.08526],[147.10962,-178.13234],[152.14602,-177.1363],[157.17343,-176.0959],[162.19116,-175.00977],[167.19845,-173.87645],[172.19446,-172.69439],[177.17828,-171.46192],[182.14891,-170.17725],[187.10496,-168.83744],[192.04445,-167.43779],[196.9668,-165.97911],[201.8705,-164.45898],[206.75387,-162.87482],[211.61506,-161.22387],[216.452,-159.50319],[221.26243,-157.70964],[226.0417,-155.83466],[230.78623,-153.8735],[235.49467,-151.82732],[240.16334,-149.692],[244.78814,-147.46319],[249.35661,-145.12113],[253.86826,-142.67157],[258.31834,-140.11186],[262.69311,-137.42559],[266.98123,-134.6031],[271.18151,-131.65151],[275.2659,-128.54177],[279.231,-125.2813],[283.0543,-121.85601],[286.71139,-118.25378],[290.1799,-114.47004],[293.44744,-110.51104],[296.52003,-106.3991],[299.39216,-102.14441],[302.07485,-97.76793],[304.56123,-93.27677],[306.8694,-88.69155],[308.98621,-84.01473],[310.93954,-79.26731],[312.7056,-74.447],[314.32095,-69.5741],[315.7584,-64.64578],[317.0494,-59.67707],[318.17991,-54.66945],[319.16217,-49.63058],[319.99932,-44.56562],[320.68505,-39.47788],[321.23814,-34.37401],[321.63565,-29.25565],[321.90595,-24.12899],[322.02242,-18.99655],[322.00887,-13.8628],[321.84363,-8.73174],[321.54288,-3.60679],[321.08588,1.50652],[320.48861,6.60542],[319.71767,11.68085],[318.77917,16.72792],[317.6514,21.73622],[316.38332,26.71089],[314.95767,31.64274],[313.41132,36.53808],[311.74292,41.39319],[309.95527,46.20571],[308.06656,50.97947],[306.07338,55.71059],[303.97569,60.39631],[301.7869,65.04016],[299.50875,69.64089],[297.12765,74.18919],[294.65897,78.6905],[292.10365,83.14321],[289.45683,87.54215],[286.71209,91.88067],[283.87908,96.16202],[280.95655,100.3828],[277.92947,104.52922],[274.80461,108.60239],[271.5834,112.5998],[268.25088,116.50485],[264.8066,120.31164],[261.2553,124.0188],[257.57182,127.59451],[253.76789,131.04174],[249.8286,134.3331],[245.74809,137.44773],[241.5245,140.36491],[237.16782,143.07991],[232.70006,145.60782],[228.13246,147.95097],[223.48699,150.13578],[218.7633,152.14611],[213.98316,154.01828],[209.14777,155.74271],[204.26595,157.33117],[199.3469,158.8004],[194.39065,160.13883],[189.4049,161.36285],[184.39457,162.48216],[179.36032,163.48841],[174.30636,164.39058],[169.23647,165.19842],[164.15195,165.9085],[159.05439,166.51804],[153.94712,167.03993],[148.83168,167.47487],[143.70867,167.80906],[138.58087,168.05882],[133.44965,168.2245],[128.31618,168.29085],[123.18235,168.27078],[118.04956,168.16418],[112.92003,167.95284],[107.79496,167.65227],[102.67705,167.24823],[97.57291,166.70091],[92.50709,165.87582],[87.50142,164.73923],[82.55556,163.36469],[77.68713,161.73644],[72.88228,159.92911],[68.14398,157.95369],[63.46993,155.83034],[58.84784,153.59603],[54.27649,151.25955],[49.74825,148.84046],[45.25256,146.36135],[40.78424,143.83318],[36.33644,141.26904],[31.89941,138.68631],[27.4663,136.09683],[23.02842,133.51557],[18.57842,130.95526],[14.10925,128.42859],[9.60711,125.9612],[5.06895,123.56083],[0.4854,121.24842],[-4.15821,119.05931],[-8.86042,116.99922],[-13.64002,115.12631],[-18.49175,113.44935],[-23.42726,112.03966],[-28.43455,110.91091],[-33.51265,110.16672],[-38.62967,109.76822],[-43.76221,109.68486],[-48.8909,109.89271],[-54.00185,110.36908],[-59.08088,111.11443],[-64.1179,112.1041],[-69.1092,113.30357],[-74.05138,114.69271],[-78.94176,116.2546],[-83.7878,117.94903],[-88.59413,119.75348],[-93.36373,121.65297],[-98.10833,123.61413],[-102.83478,125.61872],[-107.55094,127.64741],[-112.26597,129.67873],[-116.98769,131.69446],[-121.72408,133.67538],[-126.48043,135.6079],[-131.26638,137.46577],[-136.08236,139.24424],[-140.93689,140.91453],[-145.82862,142.47221],[-150.7616,143.89392],[-155.73007,145.1864],[-160.69383,146.4967],[-165.62818,147.91395],[-170.53499,149.42403],[-175.42228,150.99618],[-180.29249,152.62054],[-185.14964,154.28362],[-189.99852,155.97066],[-194.84223,157.67248],[-199.68389,159.38018],[-204.527,161.08371],[-209.37438,162.77506],[-214.22872,164.44632],[-219.09389,166.08576],[-223.97249,167.68474],[-228.86643,169.2361],[-233.7781,170.73032],[-238.712,172.14933],[-243.67029,173.48043],[-248.65325,174.71581],[-253.6633,175.83611],[-258.70487,176.80434],[-263.77334,177.61939],[-268.86963,178.23504],[-273.98857,178.61816],[-279.12001,178.73277],[-284.2481,178.51497],[-289.34353,177.90787],[-294.36917,176.86979],[-299.24721,175.2779],[-303.92229,173.16591],[-308.37931,170.6228],[-312.5966,167.69751],[-316.59613,164.48128],[-320.39047,161.02423],[-323.98711,157.36195],[-327.41023,153.53652],[-330.67297,149.57338],[-333.78058,145.48722],[-336.76176,141.30785],[-339.60892,137.036],[-342.34062,132.68938],[-344.97035,128.28026],[-347.49466,123.80991],[-349.92161,119.28595],[-352.26365,114.71744],[-354.52343,110.10765],[-356.69335,105.45486],[-358.78947,100.76838],[-360.81418,96.0506],[-362.7602,91.2998],[-364.63473,86.52036],[-366.44266,81.71531],[-368.1738,76.88207],[-369.83518,72.0244],[-371.42397,67.14253],[-372.93282,62.23535],[-374.36172,57.30434],[-375.68242,52.34336],[-376.80134,47.33333],[-377.72814,42.28422],[-378.45883,37.20282],[-379.00507,32.0984],[-379.38787,26.97902],[-379.59824,21.84957],[-379.65934,16.71626],[-379.5802,11.58307],[-379.35524,6.4542],[-379.00859,1.33214],[-378.53784,-3.78009],[-377.95018,-8.88016],[-377.25894,-13.96727],[-376.45862,-19.0384],[-375.56218,-24.09339],[-374.57607,-29.13169],[-373.49617,-34.15075],[-372.33292,-39.15112],[-371.09066,-44.13246],[-369.77113,-49.09392],[-368.37377,-54.03404],[-366.90565,-58.95357],[-365.3686,-63.852],[-363.81333,-68.74471],[-362.31997,-73.65665],[-360.86734,-78.58084],[-359.41927,-83.50637],[-357.93499,-88.42108],[-356.36956,-93.31048],[-354.66808,-98.15406],[-352.78511,-102.92971],[-350.67447,-107.6089],[-348.2963,-112.15783],[-345.60694,-116.5297],[-342.60667,-120.69383],[-339.30053,-124.6193],[-335.70791,-128.28447],[-331.85955,-131.68035],[-327.7923,-134.81098],[-323.54393,-137.69159],[-319.1451,-140.33772],[-314.61806,-142.75787]]
WORLD_SCALE=1.026797182003127
ROAD_HALF=43.
def wrap(a):
    return math.atan2(math.sin(a),math.cos(a))
def center(d):
    f=(d%LENGTH)/LENGTH*len(TRACK);i=int(f)%len(TRACK);t=f-int(f)
    a=TRACK[i];b=TRACK[(i+1)%len(TRACK)]
    return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
def tangent(d):
    a=center(d-3);b=center(d+3)
    return math.atan2(b[1]-a[1],b[0]-a[0])
def bend(d):
    return wrap(tangent(d+10)-tangent(d-10))/20
def move(p,dt,elapsed):
    if p['finish'] is not None:return
    steer,throttle,brake=p['steer'],p['throttle'],p['brake']
    p['steering']+=(steer-p['steering'])*(1-math.exp(-dt*13))
    p['drifting']=p['drift'] and abs(steer)>.15 and p['speed']>55
    p['offroad']=abs(p['lane'])>1
    p['boosting']=p['boost'] and p['energy']>0 and throttle>.1 and not p['offroad']
    if p['boosting']:p['energy']=max(0.,p['energy']-34*dt)
    elif p['drifting'] and not p['offroad']:p['energy']=min(100.,p['energy']+25*dt)
    cap=65 if p['offroad'] else 218 if p['boosting'] else 165
    accel=100*throttle-180*brake-(35 if throttle<.1 else 7)-(12 if p['drifting'] else 0)+(105 if p['boosting'] else 0)
    p['speed']=num(p['speed']+accel*dt,0,235)
    if p['speed']>cap:p['speed']=max(cap,p['speed']-160*dt)
    old=p['distance'];angle=tangent(old);speed=p['speed']*WORLD_SCALE
    turn=p['steering']*(2.6 if p['drifting'] else 1.95)*min(1,p['speed']/55)
    p['heading']=num(p['heading']+turn*dt,-1.3,1.3)
    drift_target=p['steering']*.24 if p['drifting'] else 0
    p['slide']+=(drift_target-p['slide'])*(1-math.exp(-dt*(4 if p['drifting'] else 10)))
    motion=p['heading']-p['slide'];advance=max(0,math.cos(motion))*p['speed']*dt
    p['distance']+=advance;p['lane']+=math.sin(motion)*speed*dt/ROAD_HALF
    p['heading']=num(wrap(p['heading']-wrap(tangent(p['distance'])-angle)),-1.3,1.3)
    if abs(p['lane'])>1.38:
        p['lane']=math.copysign(1.38,p['lane']);p['heading']=num(-p['lane']*.22,-.32,.32);p['slide']=0.;p['speed']*=.65
    for j,f in enumerate(PADS):
        k=math.floor((old-f*LENGTH)/LENGTH)+1;gate=(k+f)*LENGTH
        if old<gate<=p['distance'] and abs(p['lane']-(-.55 if j%2==0 else .55))<.43:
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
          players=[{k:p[k] for k in ('id','name','distance','lane','speed','energy','drifting','boosting','offroad','heading','steering','slide','finish')} for p in self.players.values()])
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
