"""Color Panic room and WebSocket regression checks."""
import asyncio
import unittest
from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer
import color_panic as cp

class EngineTests(unittest.TestCase):
    def test_board_balance(self):
        for _ in range(100):
            b=cp.board()
            self.assertEqual(len(b),64)
            self.assertTrue(all(b.count(c)>=10 for c in range(6)))
    def test_host_capacity_and_round(self):
        r=cp.Room('TEST');a=r.add(None,'Alpha');b=r.add(None,'Beta')
        self.assertFalse(r.start(b,'normal',10))
        self.assertTrue(r.start(a,'normal',10))
        self.assertIsNone(r.add(None,'Late'))
        r.board=[0]*64;r.board[1]=1;r.board[2]=2;r.target=1
        a.update(x=.5,y=.5);b.update(x=1.5,y=.5)
        r.step(r.deadline,.05)
        self.assertEqual(r.phase,'survive')
        self.assertTrue(a['alive']);self.assertFalse(b['alive'])
        self.assertEqual(r.holes,{1});self.assertEqual(a['score'],0)
        r.checkpoint=2;a.update(dest=(2.5,.5),jump_pending=True)
        now=r.deadline-cp.SURVIVAL
        for _ in range(34):
            now+=.02;r.step(now,.02)
        self.assertTrue(a['alive']);self.assertTrue(a['tagged'])
        a['tagged']=False
        r.step(r.deadline,.05)
        self.assertTrue(a['alive'],'Optional checkpoint must not eliminate a survivor')
        self.assertNotEqual(r.target,1)
        self.assertEqual(r.phase,'choose');self.assertEqual(r.wave,2)
        self.assertEqual(r.holes,{1})
        r.target=0
        r.step(r.deadline,.05)
        self.assertEqual(r.phase,'survive');self.assertTrue(a['alive'])
        self.assertIn(1,r.holes);self.assertNotIn(2,r.holes)
        r.checkpoint=2
        a['tagged']=False
        r.step(r.deadline,.05)
        self.assertEqual(r.phase,'done');self.assertEqual(r.winners,[a['id']])
        self.assertEqual(a['score'],125)
        self.assertTrue(r.start(a,'hard',20))
        self.assertTrue(b['alive']);self.assertEqual(a['score'],0)
    def test_walk_into_gap_eliminates(self):
        r=cp.Room('GAP');a=r.add(None,'Alpha');r.add(None,'Beta')
        r.start(a,'normal',10);r.phase='survive';r.holes={1};r.checkpoint=2
        a.update(x=.5,y=.5,dest=(2.5,.5))
        for i in range(20):r.step(10+(i+1)*.02,.02)
        self.assertFalse(a['alive'])
    def test_movement_and_limits(self):
        r=cp.Room('MOVE');a=r.add(None,'Alpha');r.add(None,'Beta')
        r.start(a,'normal',10)
        a.update(dx=1,dy=1,last_input=10)
        x,y=a['x'],a['y']
        r.step(10.05,.05)
        self.assertAlmostEqual(((a['x']-x)**2+(a['y']-y)**2)**.5,.29)
        self.assertEqual(cp.num(float('nan'),-1,1),0)
        self.assertEqual(cp.num(True,-1,1),0)
        self.assertEqual(cp.num(999,-1,1),1)
        a.update(x=7.8,y=7.8,last_input=10.1)
        r.step(10.15,.05)
        self.assertLessEqual(a['x'],7.85)
        self.assertLessEqual(a['y'],7.85)

class SocketTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        app=web.Application()
        app['color_panic_rooms']={}
        app.router.add_get('/ws/color-panic',cp.socket)
        app.cleanup_ctx.append(cp.ticker)
        self.app=app
        self.client=TestClient(TestServer(app))
        await self.client.start_server()
    async def asyncTearDown(self):
        await self.client.close()
    async def receive(self,ws,condition):
        async with asyncio.timeout(5):
            while True:
                d=await ws.receive_json()
                if condition(d):return d
    async def test_private_room_two_players(self):
        async with self.client.ws_connect('/ws/color-panic') as a, self.client.ws_connect('/ws/color-panic') as b:
            await a.send_json({'type':'create','name':'Alpha'})
            aw=await self.receive(a,lambda d:d['type']=='welcome')
            await b.send_json({'type':'join','name':'Beta','code':aw['code']})
            bw=await self.receive(b,lambda d:d['type']=='welcome')
            self.assertNotEqual(aw['id'],bw['id'])
            await self.receive(a,lambda d:d['type']=='state' and len(d['players'])==2)
            await b.send_json({'type':'start','mode':'normal'})
            await self.receive(b,lambda d:d['type']=='error')
            await a.send_json({'type':'start','mode':'normal'})
            aa=await self.receive(a,lambda d:d['type']=='state' and d['phase']=='choose')
            bb=await self.receive(b,lambda d:d['type']=='state' and d['phase']=='choose')
            self.assertEqual(aa['board'],bb['board'])
            self.assertEqual(aa['target'],bb['target'])
            self.assertEqual(aa['round'],bb['round'])
            self.assertLess(abs(aa['time']-bb['time']),.3)
            x=next(p['x'] for p in aa['players'] if p['id']==aw['id'])
            await a.send_json({'type':'input','x':1,'y':0})
            await self.receive(b,lambda d:d['type']=='state' and any(p['id']==aw['id'] and p['x']>x for p in d['players']))
            await a.close()
            await self.receive(b,lambda d:d['type']=='state' and d['host']==bw['id'] and len(d['players'])==1)
            await b.send_json({'type':'leave'})
        for _ in range(20):
            if not self.app['color_panic_rooms']:break
            await asyncio.sleep(.05)
        self.assertFalse(self.app['color_panic_rooms'])
