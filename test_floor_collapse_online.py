"""Floor Collapse server and private multiplayer checks."""
import asyncio
import unittest
from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer
import floor_collapse as fc

class EngineTests(unittest.TestCase):
    def arena(self,mode='normal'):
        r=fc.Room('FLOOR');a=r.add(None,'Alpha');b=r.add(None,'Beta')
        self.assertFalse(r.start(b,mode,10))
        self.assertTrue(r.start(a,mode,10))
        r.fuses[r.cell(b)]=100
        return r,a,b
    def tick(self,r,steps,dt=.02):
        for _ in range(steps):r.step(10+r.elapsed+dt,dt)
    def test_fuse_persists_after_leaving(self):
        r,a,b=self.arena()
        self.assertEqual(len(r.board),432)
        self.assertEqual(r.cell(dict(x=11.5,y=11.5,level=0)),143)
        self.assertTrue(r.safe(dict(x=10.5,y=10.5)))
        orig=r.cell(a);self.assertEqual(r.fuses[orig],1)
        a['dest']=(a['x']+1,a['y']);self.tick(r,12)
        second=r.cell(a);self.assertNotEqual(orig,second)
        self.assertLess(r.fuses[orig],1)
        self.assertGreater(r.fuses[second],0)
        self.tick(r,40)
        self.assertIn(orig,r.holes);self.assertNotIn(orig,r.fuses)
        self.assertTrue(a['alive'])
    def test_airborne_crossing_does_not_arm_tiles(self):
        r,a,b=self.arena()
        a.update(x=.5,y=.5,dest=(2.5,.5),jump_pending=True)
        r.arm(a);self.tick(r,16)
        self.assertGreater(a['height'],0);self.assertNotIn(2*fc.AREA+1,r.fuses)
        self.tick(r,25)
        self.assertEqual(a['height'],0);self.assertTrue(a['alive'])
        self.assertIn(2*fc.AREA+2,r.fuses);self.assertNotIn(2*fc.AREA+1,r.fuses)
    def test_land_on_lower_floor(self):
        r,a,b=self.arena()
        a.update(x=.5,y=.5);r.holes.add(2*fc.AREA)
        self.tick(r,5);self.assertTrue(a['alive']);self.assertLess(a['height'],0)
        self.tick(r,35);self.assertEqual(a['level'],1)
        self.assertEqual(a['height'],0);self.assertTrue(a['alive'])
        self.assertIn(fc.AREA,r.fuses);self.assertNotIn(0,r.fuses)
    def test_fall_through_aligned_holes(self):
        r,a,b=self.arena()
        a.update(x=.5,y=.5);r.holes.update([2*fc.AREA,fc.AREA])
        self.tick(r,50);self.assertEqual(a['level'],0)
        self.assertTrue(a['alive']);self.assertEqual(a['height'],0)
        self.assertIn(0,r.fuses)
    def test_bottom_void_and_winner(self):
        r,a,b=self.arena()
        a.update(x=.5,y=.5,level=0);r.holes.add(0)
        self.tick(r,5);self.assertTrue(a['alive']);self.assertLess(a['height'],0)
        self.tick(r,25);self.assertFalse(a['alive'])
        self.assertLessEqual(a['height'],fc.VOID_DEPTH)
        self.assertEqual(r.phase,'done');self.assertEqual(r.winners,[b['id']])
        self.assertTrue(r.start(a,'hard',30));self.assertTrue(a['alive'])
        self.assertFalse(r.holes);self.assertEqual(a['level'],2)
        self.assertEqual(r.fuses[r.cell(a)],.65)
    def test_timeout(self):
        r,a,b=self.arena('relaxed')
        r.elapsed=59.95;r.step(70,.1)
        self.assertEqual(r.phase,'done');self.assertEqual(r.winners,[a['id'],b['id']])

class SocketTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        app=web.Application()
        app['floor_collapse_rooms']={}
        app.router.add_get('/ws/floor-collapse',fc.socket)
        app.cleanup_ctx.append(fc.ticker)
        self.client=TestClient(TestServer(app));await self.client.start_server()
    async def asyncTearDown(self):
        await self.client.close()
    async def receive(self,ws,predicate):
        async with asyncio.timeout(5):
            while True:
                d=await ws.receive_json()
                if predicate(d):return d
    async def test_two_clients_share_fuses(self):
        async with self.client.ws_connect('/ws/floor-collapse') as a,self.client.ws_connect('/ws/floor-collapse') as b:
            await a.send_json({'type':'create','name':'Alpha'})
            aw=await self.receive(a,lambda d:d['type']=='welcome')
            await b.send_json({'type':'join','code':aw['code'],'name':'Beta'})
            bw=await self.receive(b,lambda d:d['type']=='welcome')
            await self.receive(a,lambda d:d['type']=='state' and len(d['players'])==2)
            await b.send_json({'type':'start'})
            await self.receive(b,lambda d:d['type']=='error')
            await a.send_json({'type':'start','mode':'relaxed'})
            aa=await self.receive(a,lambda d:d['type']=='state' and d['phase']=='choose')
            bb=await self.receive(b,lambda d:d['type']=='state' and d['phase']=='choose')
            self.assertEqual(aa['board'],bb['board'])
            self.assertEqual(aa['levels'],3)
            self.assertTrue(all(p['level']==2 for p in aa['players']))
            self.assertEqual(set(aa['fuses']),set(bb['fuses']))
            self.assertEqual(aa['fuse_duration'],1.45)
            orig=next(p for p in aa['players'] if p['id']==aw['id'])
            await a.send_json({'type':'tile','x':6,'y':5})
            await self.receive(b,lambda d:d['type']=='state' and any(p['id']==aw['id'] and p['x']>orig['x']+.2 for p in d['players']))
            await self.receive(a,lambda d:d['type']=='state' and bool(d['holes']))
            await self.receive(b,lambda d:d['type']=='state' and bool(d['holes']))
