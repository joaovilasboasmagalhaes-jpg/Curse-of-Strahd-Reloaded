import tempfile
import unittest
from pathlib import Path

from PIL import Image

import ddmap


class PreviewLayerTest(unittest.TestCase):
    def test_preview_draws_higher_layer_last_regardless_of_list_order(self):
        terrain = {f"texture_{i}": "terrain_moss.png" for i in range(1, 9)}
        terrain_level = {"terrain": terrain}
        ddmap.write_terrain(terrain_level, [[255, 0, 0, 0, 0, 0, 0, 0]] * 16)
        green = {"position": ddmap.vector(128, 128), "scale": ddmap.vector(0.2, 0.2),
                 "texture": "tree.png", "layer": 200}
        dead = {"position": ddmap.vector(128, 128), "scale": ddmap.vector(0.2, 0.2),
                "texture": "dead_tree.png", "layer": 100}
        terrain_level["objects"] = [green, dead]
        data = {"world": {"width": 1, "height": 1, "levels": {"0": terrain_level}}}
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "preview.png"
            ddmap.preview(data, path, scale=20)
            with Image.open(path) as image:
                self.assertEqual(image.getpixel((10, 10)), (43, 64, 43))
            green["layer"], dead["layer"] = 100, 200
            ddmap.preview(data, path, scale=20)
            with Image.open(path) as image:
                self.assertEqual(image.getpixel((10, 10)), (79, 66, 49))


if __name__ == "__main__":
    unittest.main()
