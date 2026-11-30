"""Arcade Racing physics and private room integration tests."""
import asyncio
import unittest
from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer
import arcade_racing as ar

class EngineTests(unittest.TestCase):
    def test_countdown_and_finish(self):
        r=ar.Room('RACE');a=r.add(None,'Alpha');b=r.add(None,'Beta')
        self.assertFalse(r.start(b,10));self.assertTrue(r.start(a,10))
        for i in range(30):r.step(10+i*.1,.1)
        self.assertEqual(r.phase,'race');self.assertEqual(a['distance'],0)
        a.update(distance=ar.LENGTH*ar.LAPS-2,speed=100,throttle=1,last_input=13)
        r.step(13.05,.05);self.assertIsNotNone(a['finish']);self.assertEqual(a['distance'],5400)
        b.update(distance=5398,speed=100,throttle=1,last_input=13.1)
        r.step(13.15,.05);self.assertEqual(r.phase,'done');self.assertEqual(r.winners,[a['id']])
    def test_drift_boost_pad(self):
        p=ar.kart(0,'A');p.update(speed=130,throttle=1,steer=.6,drift=True)
        ar.move(p,.1,1);self.assertTrue(p['drifting']);self.assertGreater(p['energy'],30)
        old=p['energy'];p.update(drift=False,boost=True);ar.move(p,.1,1.1)
        self.assertTrue(p['boosting']);self.assertLess(p['energy'],old)
        p.update(distance=ar.PADS[0]*ar.LENGTH-3,lane=-.55,speed=100,energy=0,boost=False)
        ar.move(p,.05,2);self.assertEqual(p['energy'],35)
        p.update(lane=1.25,speed=170,boost=True);ar.move(p,.1,2.1)
        self.assertTrue(p['offroad']);self.assertFalse(p['boosting']);self.assertLess(p['speed'],170)

class SocketTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        app=web.Application();app['arcade_racing_rooms']={}
        app.router.add_get('/ws/arcade-racing',ar.socket);app.cleanup_ctx.append(ar.ticker)
        self.client=TestClient(TestServer(app));await self.client.start_server()
    async def asyncTearDown(self):await self.client.close()
    async def recv(self,ws,predicate):
        async with asyncio.timeout(6):
            while True:
                d=await ws.receive_json()
                if predicate(d):return d
    async def test_private_race(self):
        async with self.client.ws_connect('/ws/arcade-racing') as a,self.client.ws_connect('/ws/arcade-racing') as b:
            await a.send_json({'type':'create','name':'Alpha'})
            w=await self.recv(a,lambda d:d['type']=='welcome')
            await b.send_json({'type':'join','name':'Beta','code':w['code']})
            await self.recv(b,lambda d:d['type']=='welcome')
            await self.recv(a,lambda d:d['type']=='state' and len(d['players'])==2)
            await b.send_json({'type':'start'})
            await self.recv(b,lambda d:d['type']=='error')
            await a.send_json({'type':'start'})
            await self.recv(a,lambda d:d['type']=='state' and d['phase']=='race')
            await a.send_json({'type':'input','throttle':1,'steer':0})
            d=await self.recv(b,lambda d:d['type']=='state' and any(p['id']==w['id'] and p['distance']>0 for p in d['players']))
            self.assertEqual(len(d['players']),2)
