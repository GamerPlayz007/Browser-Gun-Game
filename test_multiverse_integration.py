"""Regression checks for the Multiverse landing page and original arena routing."""
import unittest
from aiohttp.test_utils import TestClient, TestServer
import server
import nexus_parties

class MultiverseRoutes(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.client=TestClient(TestServer(server.make_app()))
        await self.client.start_server()
    async def asyncTearDown(self):
        await self.client.close()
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
