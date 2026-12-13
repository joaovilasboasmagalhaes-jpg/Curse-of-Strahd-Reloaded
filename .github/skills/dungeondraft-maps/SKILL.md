---
name: dungeondraft-maps
description: Reads, validates, previews and generates Dungeondraft (.dungeondraft_map) battlemaps - terrain painting, object placement (trees, clusters, obstacles), roads, mud, shortcuts and map resizing - designs maps for chases and encounters, and converts maps into Foundry scenes with walls, difficult terrain and an overhead tree canopy that tokens show through. Use when the DM asks to review, edit, duplicate, repair or build a Dungeondraft map, when a map stays stuck loading, when planning a map's layout, size or route choices, or when adding Foundry walls, tree trunks, difficult-terrain regions or a canopy/overhead tile for a map.
---

# Dungeondraft maps

[ddmap.py](ddmap.py) has the format helpers (load, save, validate, preview, terrain weights, objects, clusters, movement costs). For a forest road chase, run [forest_chase.py](forest_chase.py) (see "Quick recipes" at the end). For anything else, write a short generator script in the session workspace that imports `ddmap`. Python 3 plus Pillow; `foundry_scene.py` also needs `shapely` (numpy comes with it).

```powershell
python .github/skills/dungeondraft-maps/ddmap.py info     "<map>"
python .github/skills/dungeondraft-maps/ddmap.py validate "<map>"
python .github/skills/dungeondraft-maps/ddmap.py preview  "<map>" out.png
python .github/skills/dungeondraft-maps/ddmap.py fix-arrays "<map>" "<new map>"
```

## Ground rules

- The DM's maps live in `E:\Users\João Magalhães (HDD)\Documents\DnD\Dungeondraft\`, outside the repository. Never commit them (they are several MB).
- **Never overwrite a map.** Write a new, descriptively named copy (`ddmap.save_new` refuses to overwrite). Name the base file you started from. The DM deletes old variants, so check what exists before referring to one.
- Python on Windows: the path has non-ASCII characters. Pass it as a script argument or import it from a `.py` file. Piping a script to `python -` that contains the path, or `open()`-ing a literal path, can fail with `Errno 22`.
- Reuse only asset paths already in the map (or in a DM map) by deep-copying an existing object. The asset pack manifest disallows third-party reading, so do not inspect `.dungeondraft_pack` files.
- You cannot see a native render. The preview is schematic: terrain blend plus estimated circles for objects (including rocks), drawn by object layer rather than native art. Say so, and ask the DM to open the file and confirm it loads and looks right.
- Prefer the DM's exported image or `.dd2vtt` for review of hand-made art; read the `.dungeondraft_map` JSON for exact positions, terrain and counts.

## File format (format 3, build 1.2.0.1)

- JSON with Godot value strings: `"Vector2( x, y )"`, `"PoolByteArray( ... )"`, `"PoolIntArray( ... )"`.
- `world.width/height` in squares; **256 map units per square**. Foundry exports default to 70 px per square here.
- `world.levels["0"]` holds `terrain`, `objects`, `cave`, `tiles`, `walls`, `paths`, `portals`, `lights`, `water`, etc.
- **Terrain:** `texture_1..8` name the slots (`ddmap.terrain_slots`). `splat` holds weights for slots 1-4 and `splat2` for 5-8, RGBA bytes, 4 samples per square edge: each is `width*4 * height*4 * 4` bytes. Native files sum the 8 weights to 252-255; use `encode_weights` for 255. Feather edges over about 0.3-0.5 squares to avoid hard lines.
- **Cave masks must match the size even when empty:** `bitmap` and `entrance_bitmap` are `((width*4+3)*(height*4+3)+7)//8` bytes. A wrong size makes Dungeondraft load forever. `tiles.cells` and `tiles.colors` need `width*height` entries (`-1` / `ffffffff` when empty). After resizing, run `fix-arrays` (only for empty caves/tiles).
- **Objects:** `position` (map units), `rotation` (radians), `scale`, `mirror`, `texture`, `layer`, `shadow`, `node_id` (hex). New objects need unique IDs, and `world.next_node_id` must exceed all of them (`ddmap.add_object` handles this).
- **Object layers are draw order, not map levels.** Within `world.levels["0"].objects`, the `layer` integer controls stacking: use a lower layer for rocks and a higher layer for trees or other objects that must cover them. The DM's Dungeondraft 1.2.0.1 example saved objects on layers `100`, `200`, `300`, `400`, `700`, and `900`; the Ravine uses `100` for rocks and `200` for trees and shrubs. Do not rely on JSON list order to stack objects. Preserve existing layers unless the task calls for changing them, and confirm the result in Dungeondraft; layer numbers alone do not set Foundry token elevation or collision.
- Estimated crown radius in squares: about `scale * 1.35` for trees and `scale * 0.85` for shrubs. "Massive" trees look large at about `0.65x` scale. These are estimates for spacing checks, not the art's exact size.
- Dungeondraft does not export walls or lights here unless they are drawn. Foundry vision blockers and difficult terrain are added in Foundry afterwards.

## Procedure

1. Run `info` and `validate` on the source. Note size, terrain slots, objects and empty layers.
2. Agree the layout in words with the DM if it is not given: direction of travel, what is on and off the map, and what each route choice is for.
3. Write a generator script in the session `files/` folder: load the source, change only what is needed, then assert that other fields are unchanged, IDs are unique, object layers give the intended stacking, and the route clearances and gaps you promised hold.
4. `save_new`, then `validate`, then `preview`. Look at the preview yourself before reporting. Fix sparse or crowded areas, blocked routes and straight lines.
5. Report the new file, the base it came from, what changed, measured route savings and what still needs native confirmation. Keep a working version the DM confirmed as the next base.

## Map design lessons (DM preferences)

- **Natural, not geometric.** Curves, not angles. Use sums of sines for roads and borders, smooth feathered terrain, random rotation, mirroring and scale. Roads should loosely follow the real direction of travel (for example, about 30° off vertical, north-east to south-west).
- **Every obstacle must be in the way, and every off-road route needs a mechanical reason**: a shortcut that saves real movement, a bypass around mud, cover or a hiding line. Measure it with `route_cost` (5 ft squares, diagonals 5 ft, difficult terrain counts double) and report the feet saved. A route should save at least about 30 ft (one move), and preferably a Dash or more.
- **Shortcut trails must rejoin the road** (road to road across a bend), not lead off sideways into the forest. Under 5 ft diagonals, only bends that reverse direction save distance.
- **Mud sits where traffic churns it**: wheel ruts in the middle of the road, with the shoulders kept passable as a slower bypass. Treat it as difficult terrain.
- **Forest density:** dense, larger and overlapping trees at the map edges suggest deep forest. Avoid barren open stretches beside the road. Group trees in clusters, not evenly spread singles.
- **The layout the DM approved** (`forest_chase_road_mesh`): elongated clusters of 8-12 trees and shrubs, aligned with the road (`ddmap.place_cluster`). They form staggered rows parallel to it, offset sideways by about 11-square steps, with clusters about 12-14 squares apart along each row. Every new cluster keeps **at least one clear 5 ft square** from every other cluster (`gap=1.0`), giving parallel lanes and cross lanes. The outermost row merges into the dense edge forest (`merge_groups`). Lone scattered trees between rows were removed because they block the gaps.
- Rejected variants: very high object counts (about 2,400) and solid edge infill felt too much, and trails that only ran sideways out of the map were useless. Gravel-painted trails are optional; gaps between tree clusters can read as paths on their own.
- Preserve the road clearance, shortcut clearance and mud shoulders whenever you add vegetation.

## Chase maps (DMG 2014 chase rules)

- Size the map from movement. Eliza (spy, 30 ft, Cunning Action Dash) covers 60-90 ft per turn. A chase of about 8-10 rounds needs about 800 ft of route, for example 160 squares. A wide map such as 120 × 160 leaves room for flanking and loops.
- Reaching the map edge is not automatically an escape. Escape uses the DMG Stealth check against the pursuers' passive Perception, while out of sight.
- A mapped obstacle or shortcut should give a choice (risk versus speed). Do not add mandatory fixed checks on top of the random complications table. That table lives at `assets/foundry/roll-tables/fvtt-RollTable-eliza-chase-complications.json` (see `foundry-rolltable`).
- For rules details, use `dnd-rules` (DMG "Chases", PHB Dash and difficult terrain).

## Foundry walls and difficult terrain

**Manual image export:** Open the map in Dungeondraft and choose **Export**. Set **Export Mode: WEBP**, quality 100, Grid on, Lighting on, and Grid PPI 70. Export the whole map without added padding into the world's `assets\maps` folder (`%LOCALAPPDATA%\FoundryVTT\Data\worlds\curse-of-strahd\assets\maps`); wait until the file size stops growing. A 50 x 50 map exports at 3500 x 3500 pixels. This is a regular image, not **Universal VTT** (`.dd2vtt`).

For a simple map, select that image as the Foundry scene background and align the scene grid to 70 pixels per 5-foot square. The image alone does not provide Foundry walls, lighting or difficult terrain; the grid is already drawn into the image, so avoid displaying a second grid over it. For the optional overhead canopy, use the two matching exports described below instead. For generated Foundry walls and regions, use the scene workflow that follows.

[foundry_scene.py](foundry_scene.py) turns a map into an importable Foundry v14 scene (dnd5e), using the same grid as the image the DM exports from Dungeondraft. It needs `shapely` (`pip install shapely`).

```powershell
python .github/skills/dungeondraft-maps/foundry_scene.py "<map>" assets/foundry/scenes/<base scene>.json assets/foundry/scenes/fvtt-Scene-<name>.json --ppi 70 --name "<Scene name>" --background "worlds/curse-of-strahd/assets/maps/<image>.webp" --preview <session files>/check.png --preview-image "<local copy of the exported image>"
```

- **The base scene must be a Foundry export with one sample wall and one region with the dnd5e difficult-terrain behavior.** No reusable base export is currently checked into the repository; export or copy a suitable scene into `assets/foundry/scenes/` and pass its actual filename as `<base scene>`. Do not rely on the previously documented `fvtt-Scene-scene-NYNlrBcYUXgqaUzp.json`, which is not present. Copy the schema instead of guessing it; v14 added `levels` to walls and regions. Region polygons are `{"type": "polygon", "points": [x0, y0, x1, y1, ...], "hole": false, "origin": null}`: flat pixel pairs, the ring not closed by repeating the first point, `hole: true` subtracting from the region.
- **What the DM chose:**
  - Trees become **trunk walls**: an octagon of radius `clamp(0.25 × crown, 0.35, 0.65)` squares, about one 5 ft square across for a typical tree (`--trunk-scale` adjusts it). The first version, at 0.18-0.35 squares, was too small. Trunks block movement, sight and light but not sound. Tokens still pass under canopy rims and between trunks, and players can break line of sight in the woods. Shrubs get no wall.
  - **Difficult terrain follows the shape of the trees**: the union of canopy circles, smoothed into polygons (`plants`). The painted swamp is traced into polygons the same way (`mud`). `CANOPY_FACTOR` 1.2 × the `ddmap` crown estimate was checked against the exported image: it covers the dark outer rim of the drawn canopy while keeping the lanes between clusters open.
  - Canopy near the border, connected to it, becomes one smoothed **solid edge band**: walls on its inner boundary, with unreachable pockets filled. Check that tokens can reach the border only through the road exits.
- **Wall budget:** shapely's `buffer(r, quad_segs=n)` makes 4n sides, so use `quad_segs=2` for an octagon. The default gave 21,000 walls instead of about 5,500.
- **Coordinates:** canvas pixel = `ceil(map_px × padding / grid) × grid + square × ppi`. With padding 0.25, a 120 × 160 map at 70 ppi is offset by 2100/2800 px.
- **Regions:** `visibility` 0 (shown on the region layer only, so the art stays clean), and wall `restriction` disabled, because thousands of trunk walls would carve up the shapes.
- **Check against the art:** the DM's world is in `%LOCALAPPDATA%\FoundryVTT\Data\worlds\curse-of-strahd`. Exported maps are in `assets\maps`. Draw the result over that image (`--preview-image`) and view a close-up before delivering.
- **Import:** the DM creates a scene (or reuses one) and uses **Import Data** with the JSON. `--background` sets the level image, which is the Dungeondraft export at the same pixels per square with no extra padding. Trunk positions assume each tree image is centred on its trunk.

## Overhead canopy (tokens under the trees)

Foundry cannot tint or mask a token. Instead, split the art: the background holds only the ground, and a full-scene **overhead tile** holds only trees and shrubs above the tokens. The tile has elevation 10 and Radial occlusion (`occlusion.modes [4]`), so the foliage thins (to `--canopy-alpha`, default 0.35) in a circle around a token underneath it. It is locked, lets light through and blocks weather. Its `alphaThreshold` of 0.75 means tokens on the open road do not trigger it. Change the leaf opacity in Foundry under the tile's Overhead tab. **In v14, a tile's `x, y` is its texture anchor point, not its corner.** With the default anchor of 0.5, store the centre (`offset + size / 2`). Storing the corner centres the tile on the background's top-left corner, so it looks smaller and shifted up-left.

## Learnings

- Dungeondraft's [terrain documentation](https://dungeondraft-encyclopaedia.gitbook.io/guide/all-the-tools/terrain-tab/terrain-brush#disabling-terrain) says disabling terrain makes the exported background transparent. For a direct foliage-only export, copy the source, retain the canopy objects unchanged, remove other visible content and set `terrain.enabled` to `false`; export the whole map without grid or padding as WEBP or PNG at the ground image's PPI. Confirm the result opens, has transparency and aligns in Dungeondraft/Foundry: the Ravine copy's file structure was validated, but its native export has not yet been checked.
- Preserve the source scene's `_stats.coreVersion` in generated Foundry import JSON; use the actual version of its schema, not a guessed version. Foundry treats missing `_stats` as pre-v10 and applies legacy migrations: in v14 this replaced the Ravine's background level and changed the canopy anchor and occlusion. Validate the imported scene itself, not just the input JSON.

### Canopy options

- A transparent foliage-only export avoids exporting the full map or deriving transparency by comparison; use it when the DM wants separate ground and vegetation exports.
- The image-difference workflow below is an existing alternative, not a requirement for every canopy.

- **Hover-fade:** Foundry also fades any Fade/Radial tile entirely while the mouse is over it, for players too, which would reveal everything under the canopy. Nothing in the tile settings turns this off. The DM's own Foundry module `local-scripts` (`%LOCALAPPDATA%\FoundryVTT\Data\modules\local-scripts\scripts\canopy.mjs`) changes this for tiles flagged `flags["local-scripts"].noHoverFade` (which `foundry_scene.py` writes) or named "Canopy". The module must be enabled in the world.
  - For everyone, a radial hole follows the mouse (default radius 7.5 feet). The GM can change its radius or disable it with 0 in Foundry's **Configure Settings → Module Settings → Local Scripts**. An existing setting in squares supplies the initial feet value at 5 feet per square. The circle uses the scene's grid scale; it does not change token vision. The module patches `CanvasOcclusionMask#_updateOcclusionMask` to draw one more circle (`0xFF01FF`: green 1/255 = radial occlusion below every elevation). Stage pointer events request a mask refresh on the next render frame instead of using Foundry's 100 ms mouse handler; visibility and explored-fog checks are evaluated at the current pointer position.
  - Holding **Shift** fades all canopy tiles regardless of mouse position for the GM and, by default, players; it does not change token vision or fog of war. The GM can disable it for players in Local Scripts' module settings. Canopy meshes use a 200 ms fade with no delay, including a smooth return when Shift is released; other tiles retain Foundry's timing. The v14 implementation temporarily scopes `CONFIG.Canvas.hoverFade` to each canopy mesh transform and uses `_hoverFadeState` to control the fade and complete the release before disabling hover-fade.
  - Check its syntax with Foundry's Electron: `$env:ELECTRON_RUN_AS_NODE=1; & "C:\Program Files\Foundry Virtual Tabletop\Foundry Virtual Tabletop.exe" --check <file>.mjs`.

1. `ddmap.py strip-canopy "<map>" "<map>_ground.dungeondraft_map"` copies the map without trees and shrubs. Canopy is recognised by texture folder (`/trees/`, `/more_trees/`, `/shrubs/`; `ddmap.is_canopy`), not by layer: vegetation may be on any object layer.
2. Export both maps from Dungeondraft with the **identical settings** in Manual image export above (8400 × 11200 for 120 × 160). Save them to the world's `assets\maps` as `<name>-full.webp` and `<name>-ground.webp`. Each takes 1-2 minutes; wait until the file size stops growing.
3. `canopy_tile.py "<full>" "<ground>" "<name>-canopy.webp"` diffs the two exports. The diff includes foliage, trunks and their shadows, binarises the mask so crowns are fully opaque, and fills enclosed holes up to `--max-hole` squares (foliage close to grass colour diffs as ground). Only the outline is feathered. The default output is at half scale (4200 × 5600) and takes about 15 s. Check it composited over magenta: crowns should be solid, and the road and lanes empty.
4. `foundry_scene.py ... --background worlds/.../<name>-ground.webp --canopy-tile worlds/.../<name>-canopy.webp` builds the scene. Pass the **full** export to `--preview-image`.

## Example scripts

Do not rewrite these pipelines from scratch. Run the scripts and change only parameters.

- [forest_chase.py](forest_chase.py) generates a complete forest road chase map: the approved `forest_chase_road_mesh` layout.
  - Layout: a curved road about 30° off vertical, wheel ruts, road-to-road shortcut trails, rut mud, a dense edge band, flank clusters and a road-aligned cluster mesh with 5 ft lanes.
  - The template map supplies the terrain textures and the tree/shrub assets. Its own objects are replaced.
  - Change the layout with a JSON `--config` that overrides any key from `--print-config`: size, road curve, shortcut rows, mud rows, clearances, edge band, cluster rows and spacing.
  - It prints object counts and the feet each shortcut saves (warning below 30 ft), validates the map, and refuses to overwrite.
  - About one minute for 120 × 160. A different `--seed` gives a fresh variant of the same design.
- `ddmap.place_cluster` adds clusters to an existing map. For a one-off density pass, write a short session script: `placed_from(data)` → `place_cluster(...)` → `save_new`.

## Quick recipes

| Request | Command |
|---|---|
| New forest chase map | `python .github/skills/dungeondraft-maps/forest_chase.py "<template map>" "<new map>" --preview <session files>/check.png [--seed N] [--config cfg.json]` |
| See configurable values | `python .github/skills/dungeondraft-maps/forest_chase.py --print-config` |
| Inspect, check or repair a map | `ddmap.py info`, `ddmap.py validate`, `ddmap.py fix-arrays` (map stuck loading after a resize) |
| Schematic look at a map | `ddmap.py preview "<map>" out.png` |
| Foundry scene with trunk walls and difficult terrain | `foundry_scene.py` (command above) |
| Check walls against the art | `foundry_scene.py ... --preview-image "<exported image>" --closeup X0,Y0,X1,Y1 closeup.png` (window in squares, 24 px per square) |
| Tokens visible under the trees | Ground export + transparent foliage-only export, or the image-difference alternative → `foundry_scene.py --canopy-tile` (see "Overhead canopy") |

`foundry_scene.py` stats include `border_exits`: the walkable squares on each border, which should be only the road ends. They also include `cut_off_sq`, the walkable squares sealed off from the main area. If an exit shows up away from a road, the edge band leaks; if many squares are cut off, trunks seal off pockets.

Viewing images on Windows: save previews to the session `files\` folder using a path built from `$env:USERPROFILE`, and use a new file name for each check, because the image viewer can show a cached older version.
