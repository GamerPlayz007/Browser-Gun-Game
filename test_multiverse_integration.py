"""Regression checks for the Multiverse landing page and original arena routing."""
import unittest
import asyncio
from aiohttp.test_utils import TestClient, TestServer
import server
import nexus_parties

class MultiverseRoutes(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client=TestClient(TestServer(server.make_app()))
        await self.client.start_server()
    async def asyncTearDown(self):
        await self.client.close()
        nexus_parties.ROOMS.clear()
        nexus_parties.TOKENS.clear()
    async def test_landing_and_classic(self):
        async with self.client.get('/') as response:
            self.assertEqual(response.status,200)
            html=await response.text()
            self.assertIn('PLAY CROSSFIRE',html)
            self.assertIn("location.assign('/crossfire')",html)
            self.assertIn("location.host+'/ws/nexus'",html)
        async with self.client.get('/crossfire') as response:
            self.assertEqual(response.status,200)
            self.assertEqual(await response.text(),(server.ROOT/'static/index.html').read_text())
    async def test_legacy_invites(self):
        async with self.client.get('/?room=MAX',allow_redirects=False) as response:
            self.assertEqual(response.status,302)
            self.assertEqual(response.headers['Location'],'/crossfire?room=MAX')
    async def test_nexus_websocket(self):
        async with self.client.ws_connect('/ws/nexus') as ws:
            await ws.send_json({'type':'create','name':'Explorer'})
            self.assertEqual((await ws.receive_json(timeout=3))['type'],'welcome')
            state=await ws.receive_json(timeout=3)
            self.assertEqual(state['type'],'state')
            self.assertEqual(len(state['members']),1)
            await ws.send_json({'type':'leave'})
    async def test_health(self):
        async with self.client.get('/health') as response:
            self.assertEqual(response.status,200)
            self.assertTrue((await response.json())['ok'])

    async def state_until(self, ws, predicate):
        async with asyncio.timeout(4):
            while True:
                msg=await ws.receive_json()
                if msg.get('type')=='state' and predicate(msg):
                    return msg

    async def test_two_nexus_clients(self):
        async with self.client.ws_connect('/ws/nexus') as a, self.client.ws_connect('/ws/nexus') as b:
            await a.send_json({'type':'create','name':'Alpha'})
            aw=await a.receive_json(timeout=3)
            room=await self.state_until(a,lambda m:len(m['members'])==1)
            await b.send_json({'type':'join','name':'Beta','code':room['code']})
            bw=await b.receive_json(timeout=3)
            self.assertEqual(bw['type'],'welcome')
            await self.state_until(a,lambda m:len(m['members'])==2)
            await self.state_until(b,lambda m:len(m['members'])==2)
            await b.send_json({'type':'ready','ready':True})
            await self.state_until(a,lambda m:any(p['id']==bw['id'] and p['ready'] for p in m['members']))
            await b.send_json({'type':'pose','pose':{'x':3,'z':4,'y':0,'heading':1},'color':2})
            await self.state_until(a,lambda m:any(p['id']==bw['id'] and p['pose'] and p['pose']['x']==3 for p in m['members']))
            await b.close()
            await self.state_until(a,lambda m:any(p['id']==bw['id'] and not p['online'] for p in m['members']))
            async with self.client.ws_connect('/ws/nexus') as c:
                await c.send_json({'type':'resume','token':bw['token']})
                self.assertEqual((await c.receive_json(timeout=3))['id'],bw['id'])
                await self.state_until(a,lambda m:any(p['id']==bw['id'] and p['online'] for p in m['members']))
                await a.send_json({'type':'leave'})
                state=await self.state_until(c,lambda m:len(m['members'])==1)
                self.assertEqual(state['leader'],bw['id'])
                await c.send_json({'type':'leave'})
