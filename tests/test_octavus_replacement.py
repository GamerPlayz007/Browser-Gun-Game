"""Ironworks replacement map: deployment-time gameplay safety checks.

Keep test_octavus_*.py naming so the existing Railway startup smoke suite
executes these before making a new deployment public.
"""
import json
import math
import unittest
from pathlib import Path

from map_registry import ARENAS, REGISTRY
from movement_live import FIXED_DT
from server import Room, new_player, overlaps


class IronworksReplacementTests(unittest.TestCase):
    def setUp(self):
        self.arena = ARENAS["ironworks"]
        self.map = self.arena.data

    def test_third_map_is_ironworks_without_native_mesh_dependencies(self):
        self.assertEqual([m["id"] for m in REGISTRY["maps"]],
                         ["cyberpunk", "dust_corridor", "ironworks"])
        self.assertNotIn("octavus", ARENAS)
        self.assertEqual(self.map["engine"], "crossfire-box-collision")
        self.assertNotIn("octavusOriginal", self.map)
        self.assertNotIn("dustOriginal", self.map)
        self.assertLess(len(self.arena.boxes), 75)
        self.assertEqual(len(self.map["routes"]), 3)
        self.assertEqual(len(self.map["weapons"]), 4)

    def test_spawn_locations_are_inside_map_and_collision_free(self):
        self.assertGreaterEqual(len(self.arena.spawns), 16)
        for x, y, z in self.arena.spawns:
            with self.subTest(spawn=(x, y, z)):
                self.assertLess(abs(x), 47)
                self.assertLess(abs(z), 47)
                self.assertEqual(y, 0)
                self.assertFalse(any(overlaps(x, y, z, b)
                                     for b in self.arena.nearby(x, z, 1.1)))

    def test_three_lane_waypoints_are_standable(self):
        for route in self.map["routes"]:
            with self.subTest(route=route["name"]):
                self.assertEqual(len(route["points"]), 5)
                for x, y, z in route["points"]:
                    self.assertFalse(any(overlaps(x, y, z, b)
                                         for b in self.arena.nearby(x, z, 1.1)),
                                     f"Blocked waypoint in {route['name']}: {(x,y,z)}")

    def test_server_can_run_60hz_movement_on_replacement_map(self):
        room = Room("MAX", "ironworks")
        player = new_player(room, "movement", "Movement", 100.0, 0)
        player.update(x=0., y=0., z=0., yaw=0., grounded=True)
        for seq in range(1, 61):
            player["commands"].append({
                "seq": seq, "spawn": player["spawn"],
                "yaw": 0., "pitch": 0., "input": {"w": True}
            })
            room.step(FIXED_DT, 100. + seq * FIXED_DT)
        self.assertEqual(player["seq"], 60)
        self.assertEqual(len(player["commands"]), 0)
        self.assertLess(player["z"], -3.0,
                        "Server must advance along a clear Ironworks lane")
        self.assertEqual(room.snapshot(101.0)["mapId"], "ironworks")
        self.assertEqual(room.snapshot(101.0)["tickRate"], 60)

    def test_visual_dressing_is_not_part_of_collision(self):
        self.assertTrue(self.map["decor"])
        self.assertTrue(all(d.get("stage5VisualOnly", False)
                            for d in self.map["decor"]))
        self.assertTrue(all(b["w"] > 0 and b["h"] > 0 and b["d"] > 0
                            for b in self.arena.boxes))
        self.assertFalse(any(any(not math.isfinite(b[k])
                                 for k in ("x", "y", "z", "w", "h", "d"))
                             for b in self.arena.boxes))


if __name__ == "__main__":
    unittest.main()
