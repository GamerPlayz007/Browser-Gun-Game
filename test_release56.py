"""CROSSFIRE V3 release candidate: cosmetic, rejoin and manifest contracts."""
import asyncio
import json
import unittest
from pathlib import Path
from aiohttp.test_utils import TestClient,TestServer

import server
from cosmetics56 import PALETTE56,normalize_skin56
from operator03_skins import OPERATOR_SKINS,normalize_operator_skin

ROOT=Path(__file__).parent
VERSION='3.1.0'
PHASE='06.8'
BADGE='V3.1 DAYBREAK'

class Release56Contracts(unittest.TestCase):
    def test_skin_ids_are_strictly_validated(self):
        self.assertEqual(len(PALETTE56),8)
        self.assertEqual(len(OPERATOR_SKINS),8)
        for i in range(8):self.assertEqual(normalize_skin56(i),i)
        for skin in OPERATOR_SKINS:self.assertEqual(normalize_operator_skin(skin),skin)
        for raw in (-1,8,999,True,False,None,0.5,'2','abc',{},[]):
            self.assertEqual(normalize_skin56(raw),0)
            self.assertEqual(normalize_operator_skin(raw),'woodland')

    def test_room_skin_is_only_changed_by_its_player(self):
        room=server.Room('SKIN56')
        alice=server.new_player(room,'a','Alpha',100,operator_skin='urban')
        bob=server.new_player(room,'b','Bravo',100,operator_skin='desert')
        self.assertEqual((alice['operator_skin_choice'],bob['operator_skin_choice']),('urban','desert'))
        self.assertFalse(room.set_operator_skin('missing','shadow'))
        for value in (-1,4,True,None,'3',{}):
            self.assertFalse(room.set_operator_skin('a',value))
        self.assertEqual(alice['operator_skin_choice'],'urban')
        self.assertTrue(room.set_operator_skin('b','jungle'))
        self.assertEqual(alice['operator_skin_choice'],'urban')
        self.assertEqual(room.snapshot(100)['players'][1]['operator_skin'],'jungle')
        self.assertTrue(room.set_ready('a',True));self.assertTrue(room.set_ready('b',True))
        self.assertTrue(room.start('a',101))
        self.assertEqual(alice['operator_skin_choice'],'urban','A new round keeps visual-only preferences')

    def test_manifest_lobby_and_release_contracts(self):
        package=json.loads((ROOT/'package.json').read_text())
        lock=json.loads((ROOT/'package-lock.json').read_text())
        html=(ROOT/'static/index.html').read_text()
        game=(ROOT/'static/game.js').read_text()
        self.assertEqual(package['version'],VERSION)
        self.assertEqual(lock['version'],VERSION)
        self.assertEqual(lock['packages']['']['version'],VERSION)
        self.assertEqual(server.RELEASE,VERSION)
        self.assertEqual(server.PHASE,PHASE)
        self.assertIn('<sup>'+BADGE+'</sup>',html)
        for id in ('operator-skin-home','operator-skin-room','rejoin56'):
            self.assertIn('id="'+id+'"',html)
        self.assertIn("from './preferences56.js'",game)
        self.assertIn("setOperator03Skin",game)
        self.assertIn("setPlayerSkin56(g,visualSkin)",game)
        self.assertIn("disconnect('Connection closed.",game)
        self.assertIn("safeRead56('cf-name','')",game)
        self.assertNotIn('localStorage.',game)
        self.assertIn('node test_release56.mjs',package['scripts']['test'])

class Live56Transport(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        server.rooms.clear()
        self.client=TestClient(TestServer(server.make_app()))
        await self.client.start_server()

    async def asyncTearDown(self):
        await self.client.close()
        server.rooms.clear()

    async def test_server_health_and_websocket_skin_updates(self):
        health=await (await self.client.get('/health')).json()
        self.assertEqual((health['release'],health['phase']),(VERSION,PHASE))
        self.assertIn('buildCommit',health)
        response=await self.client.post('/api/rooms',json={'mapId':'cyberpunk'})
        self.assertEqual(response.status,200)
        code=(await response.json())['room']
        first=await self.client.ws_connect('/ws/'+code+'?name=Alpha&operatorSkin=urban')
        owner=await first.receive_json(timeout=2)
        second=await self.client.ws_connect('/ws/'+code+'?name=Bravo&operatorSkin=desert')
        guest=await second.receive_json(timeout=2)
        self.assertEqual(server.rooms[code].players[owner['id']]['operator_skin_choice'],'urban')
        self.assertEqual(server.rooms[code].players[guest['id']]['operator_skin_choice'],'desert')
        await second.send_json({'type':'operator_skin','skin':'jungle','id':owner['id']})
        await asyncio.sleep(.1)
        self.assertEqual(server.rooms[code].players[guest['id']]['operator_skin_choice'],'jungle')
        self.assertEqual(server.rooms[code].players[owner['id']]['operator_skin_choice'],'urban')
        await second.send_json({'type':'operator_skin','skin':True})
        await second.send_json({'type':'operator_skin','skin':200})
        await asyncio.sleep(.1)
        self.assertEqual(server.rooms[code].players[guest['id']]['operator_skin_choice'],'jungle')
        await first.close()
        await second.close()

if __name__=='__main__':
    unittest.main()
