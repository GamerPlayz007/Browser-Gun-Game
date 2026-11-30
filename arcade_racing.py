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
TRACK=[[-335,-156],[-330.38164,-158.6039],[-325.67613,-161.04683],[-320.89911,-163.34699],[-316.05863,-165.51051],[-311.16811,-167.55846],[-306.23201,-169.49407],[-301.25796,-171.32995],[-296.25103,-173.07422],[-291.21465,-174.73163],[-286.15202,-176.30703],[-281.06669,-177.80758],[-275.96105,-179.23746],[-270.83714,-180.60045],[-265.69675,-181.89998],[-260.54148,-183.13912],[-255.37269,-184.32064],[-250.19161,-185.44704],[-244.99932,-186.5206],[-239.79678,-187.54336],[-234.58484,-188.51714],[-229.36429,-189.44363],[-224.13581,-190.3243],[-218.89992,-191.15979],[-213.65713,-191.95088],[-208.40815,-192.69969],[-203.15344,-193.4072],[-197.89344,-194.07426],[-192.62855,-194.70161],[-187.3588,-195.28674],[-182.08368,-195.82114],[-176.80406,-196.30916],[-171.52071,-196.75494],[-166.23393,-197.15824],[-160.94448,-197.52472],[-155.6528,-197.85752],[-150.35898,-198.15454],[-145.06362,-198.42252],[-139.76676,-198.659],[-134.46875,-198.86822],[-129.1697,-199.04943],[-123.86984,-199.20491],[-118.56929,-199.33461],[-113.2682,-199.44018],[-107.96668,-199.52125],[-102.66486,-199.57977],[-97.36283,-199.61439],[-92.0607,-199.62791],[-86.75857,-199.61761],[-81.45651,-199.58748],[-76.15464,-199.53322],[-70.85301,-199.4595],[-65.55176,-199.36236],[-60.25091,-199.24514],[-54.95062,-199.10502],[-49.65092,-198.94397],[-44.35197,-198.76004],[-39.05382,-198.55427],[-33.75664,-198.32502],[-28.46049,-198.07302],[-23.16558,-197.79617],[-17.87195,-197.49575],[-12.57995,-197.16806],[-7.28953,-196.81566],[-2.00119,-196.43331],[3.28503,-196.02278],[8.56882,-195.58207],[13.84959,-195.10655],[19.12697,-194.5949],[24.40027,-194.04266],[29.66882,-193.44684],[34.93258,-192.8101],[40.19138,-192.13368],[45.44498,-191.41793],[50.69271,-190.66032],[55.93473,-189.86418],[61.17083,-189.03004],[66.40081,-188.15824],[71.6242,-187.24784],[76.84085,-186.29961],[82.05077,-185.31502],[87.25374,-184.2944],[92.44959,-183.2381],[97.63814,-182.14646],[102.81891,-181.0185],[107.99204,-179.856],[113.15738,-178.65939],[118.31477,-177.42898],[123.46407,-176.16512],[128.60513,-174.86814],[133.7378,-173.53836],[138.86196,-172.17613],[143.97747,-170.78177],[149.0842,-169.3556],[154.18204,-167.89798],[159.27088,-166.40922],[164.3506,-164.88967],[169.42112,-163.33965],[174.48233,-161.75951],[179.53414,-160.14958],[184.58214,-158.5277],[189.63279,-156.91411],[194.68426,-155.30306],[199.73445,-153.68802],[204.78118,-152.06222],[209.82191,-150.41791],[214.85389,-148.74702],[219.87446,-147.04217],[224.88016,-145.29418],[229.86663,-143.4921],[234.83051,-141.62872],[239.76538,-139.68987],[244.66634,-137.66689],[249.5254,-135.54534],[254.33517,-133.31434],[259.08418,-130.95692],[263.76354,-128.46415],[268.35587,-125.81457],[272.84803,-122.99876],[277.22281,-120.00391],[281.45784,-116.81454],[285.52988,-113.41975],[289.41794,-109.816],[293.09823,-106.00043],[296.55462,-101.98067],[299.79485,-97.78448],[302.83877,-93.44377],[305.70327,-88.98244],[308.38976,-84.41165],[310.91878,-79.75185],[313.28808,-75.0088],[315.51342,-70.1965],[317.58814,-65.31735],[319.52541,-60.38201],[321.32044,-55.39318],[322.97628,-50.35644],[324.49319,-45.27612],[325.86355,-40.15433],[327.09169,-34.99659],[328.16094,-29.80359],[329.07578,-24.58121],[329.81366,-19.33093],[330.37264,-14.05868],[330.7292,-8.7689],[330.8627,-3.46895],[330.74863,1.83128],[330.35038,7.11756],[329.61716,12.36742],[328.50491,17.55026],[327.05341,22.6488],[325.30768,27.65452],[323.30401,32.56293],[321.06888,37.37043],[318.63293,42.07937],[316.01671,46.6907],[313.23114,51.20183],[310.29361,55.6155],[307.21671,59.93324],[304.0018,64.14926],[300.66274,68.26761],[297.20184,72.28417],[293.62046,76.19365],[289.924,79.99447],[286.11172,83.67916],[282.17931,87.23532],[278.127,90.65409],[273.94944,93.9185],[269.63936,97.00565],[265.18742,99.88422],[260.57008,102.48844],[255.79493,104.79087],[250.89467,106.81369],[245.89433,108.57502],[240.81432,110.09171],[235.67128,111.37891],[230.47884,112.44987],[225.24826,113.31586],[219.989,113.98621],[214.70914,114.46835],[209.41576,114.76785],[204.11528,114.88845],[198.81373,114.83207],[193.51701,114.59879],[188.23121,114.18668],[182.96286,113.59171],[177.71935,112.80744],[172.50999,111.82179],[167.34582,110.62206],[162.26128,109.12644],[157.38729,107.04744],[152.76038,104.46275],[148.36815,101.49535],[144.18338,98.24091],[140.17106,94.77549],[136.29434,91.15869],[132.51731,87.43772],[128.80583,83.65127],[125.1272,79.83284],[121.44946,76.01356],[117.74028,72.22484],[113.96603,68.50109],[110.09083,64.88273],[106.0763,61.42001],[101.88235,58.17756],[97.46778,55.24365],[92.79859,52.73703],[87.87241,50.78658],[82.72827,49.51341],[77.50588,48.60124],[72.24176,47.97264],[66.95278,47.6076],[61.65221,47.50292],[56.3525,47.64533],[51.06443,48.02475],[45.79809,48.63626],[40.56281,49.47301],[35.36672,50.52599],[30.21781,51.78971],[25.12375,53.25907],[20.09198,54.92942],[15.12977,56.7964],[10.24431,58.85593],[5.44272,61.1041],[0.73209,63.53712],[-3.8805,66.15123],[-8.38798,68.94266],[-12.74008,71.9683],[-16.79497,75.38158],[-20.57298,79.09981],[-24.11728,83.04224],[-27.46012,87.1573],[-30.64955,91.39253],[-33.71113,95.72126],[-36.68073,100.11367],[-39.58087,104.55231],[-42.43626,109.0199],[-45.26899,113.50191],[-48.09841,117.98601],[-50.94467,122.45943],[-53.82599,126.91033],[-56.76036,131.32639],[-59.76594,135.69428],[-62.86532,139.99604],[-66.07623,144.21508],[-69.41689,148.33204],[-72.90929,152.32096],[-76.57911,156.14704],[-80.43695,159.78314],[-84.50601,163.18078],[-88.79599,166.29437],[-93.30631,169.07861],[-98.01481,171.51473],[-102.82424,173.74587],[-107.71337,175.79675],[-112.66642,177.68814],[-117.67212,179.43547],[-122.72247,181.0494],[-127.81094,182.53896],[-132.93216,183.91182],[-138.08185,185.17381],[-143.25619,186.33059],[-148.45191,187.38723],[-153.66638,188.3471],[-158.89731,189.2128],[-164.14268,189.9862],[-169.40069,190.66847],[-174.66966,191.2601],[-179.94804,191.76091],[-185.23432,192.17],[-190.52698,192.48576],[-195.82448,192.70575],[-201.12515,192.82668],[-206.42715,192.84426],[-211.72838,192.75306],[-217.02634,192.54633],[-222.31803,192.21577],[-227.59901,191.74452],[-232.86429,191.12248],[-238.10698,190.33276],[-243.315,189.34035],[-248.47757,188.1339],[-253.58541,186.71317],[-258.63137,185.08641],[-263.61094,183.26627],[-268.51525,181.25208],[-273.34398,179.06293],[-278.09094,176.70156],[-282.75426,174.17908],[-287.33365,171.50711],[-291.82343,168.68716],[-296.22751,165.73515],[-300.54258,162.65444],[-304.76928,159.45356],[-308.90994,156.14207],[-312.96027,152.72066],[-316.92573,149.20127],[-320.80499,145.58703],[-324.59809,141.88248],[-328.30837,138.09497],[-331.93384,134.22617],[-335.47639,130.28131],[-338.93781,126.26507],[-342.29355,122.16039],[-345.48433,117.92629],[-348.5241,113.58239],[-351.41869,109.14034],[-354.18672,104.61833],[-356.83188,100.0233],[-359.36952,95.36801],[-361.79963,90.65566],[-364.13524,85.89577],[-366.37944,81.09208],[-368.53603,76.24842],[-370.61248,71.36985],[-372.6087,66.45791],[-374.5297,61.51606],[-376.37912,56.54697],[-378.15463,51.55098],[-379.86237,46.53143],[-381.49946,41.4884],[-383.06885,36.42388],[-384.56736,31.33795],[-385.99655,26.2321],[-387.35095,21.10591],[-388.62834,15.96],[-389.82319,10.79431],[-390.90989,5.60491],[-391.85233,0.3874],[-392.6421,-4.85538],[-393.26972,-10.12003],[-393.72993,-15.40191],[-394.01923,-20.6959],[-394.12848,-25.99664],[-394.05906,-31.29806],[-393.80541,-36.59385],[-393.3722,-41.878],[-392.75597,-47.14395],[-391.96519,-52.38652],[-391.00489,-57.60075],[-389.87923,-62.78181],[-388.60033,-67.92719],[-387.17741,-73.03466],[-385.61811,-78.10219],[-383.96391,-83.13967],[-382.30257,-88.17481],[-380.6116,-93.20007],[-378.85892,-98.20409],[-377.01036,-103.17343],[-375.03635,-108.0942],[-372.9069,-112.94962],[-370.59331,-117.71992],[-368.07486,-122.38519],[-365.32706,-126.91902],[-362.34226,-131.30033],[-359.10829,-135.50096],[-355.62907,-139.50072],[-351.91342,-143.28187],[-347.97198,-146.82716],[-343.82404,-150.12851],[-339.49255,-153.18515]]
WORLD_SCALE=1.0604297799835114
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
