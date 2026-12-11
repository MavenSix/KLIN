# How the KILN FC-1 Blender page is built

This describes the Blender version of the KILN FC-1 concept page (Experiment 2 in `cutaway-skill-evaluation.md`), the one served at https://kiln-fc1-blender.vercel.app. Stage: prototyped and deployed. Nothing here is adopted, and KILN FC-1 is an invented object.

Every command below is copied from a script's own usage line or comment. None of the Blender, Chrome or Vercel steps was run again on 2026-12-11. The checks that were run again that day are listed at the end.

## The pipeline

| Step | What happens | Script or file | Output |
|---|---|---|---|
| 1. Model | The laptop is built from boxes, extrusions and canvas textures, in centimetres (x right, y up, z toward the viewer). | `model/laptop.js` | The live three.js scene of Experiment 1 |
| 2. Export | The model is built headless, instanced meshes are expanded, it is scaled to metres and written out as GLB, with two 3840 x 2880 screen textures (ground and lit dots, per a comment in `export.js`). | `model/export.js`, `model/laptop_export.js`, bundled by `model/build_kiln.mjs`, run in headless Chrome by `model/export_run.mjs` | `blender/kiln.glb`, `screen_ground.png`, `screen_lit.png` |
| 3. Layer textures | Thirteen screen images, one per teardown layer, drawn on a canvas. | `model/layers_tex.html`, run by `model/layers_tex.mjs` | `blender/lit_L01.png` to `lit_L13.png` |
| 4. Import | The GLB is imported into an empty Blender file and saved. | `blender/import1.py` | `blender/kiln_raw.blend` |
| 5. Scene | Materials, lights, floor and the chapter cameras. | `blender/kiln_scene.py`, `blender/kiln_lib.py` | Built inside the render server |
| 6. Render | A persistent Blender server runs job scripts in order, then renames each to `.done`. | `blender/server.py`, `blender/jobs/` | `f0000.png` to `f0208.png` and `frames.json` |
| 7. Convert | PNG frames become WebP. | `tools/tools_webp.py` | `frames/f0000.webp` to `f0208.webp` |
| 8. Page | One HTML file reads `frames.json` and paints frames to a canvas as the page scrolls. | `index.html`, `fonts/` | The site at the repo root |
| 9. Deploy | Vercel serves the repo root. | see Deployment below | The live URL |

## Camera path and frame count

The sequence is 209 frames at 1600 x 900. Seven segments run between the chapter cameras defined in `CAMS` in `blender/kiln_scene.py`, each eased with a smoothstep:

| Segment | Frames | Starts at frame |
|---|---|---|
| hero to screen | 22 | 0 |
| screen to keys | 22 | 22 |
| keys to tear0 | 18 | 44 |
| tear0 to tear1 | 40 | 62 |
| tear1 to tear2 | 60 | 102 |
| tear2 to rugged | 24 | 162 |
| rugged to spec | 22 | 186 |

The last frame, 208, is the spec camera. These start frames are the `anchors` array in `frames.json`: `[0, 22, 44, 62, 102, 162, 186, 208]`. Through the two teardown segments (frames 62 to 162) the job gives each frame a layer index, from 0 to 12 in this order: bezel, glass, lcd, backlight, display board, lid shell, hinge, keyboard, deck, shield, mainboard, bay, chassis.

`frames.json` holds one record per frame: `bb` (the machine's bounding box as fractions of the frame, y measured from the top), `s` (explode amount), `li` (index of the layer being shown, or -1) and, once the explode amount passes 0.8, `mk` (the four screen-space corners of each layer). The page uses `bb` to frame the machine and `mk` to draw layer outlines in an SVG over the canvas. The job writes the file in a first pass that does not render anything.

## Render settings

Cycles on the GPU (Metal), 128 samples per frame, OpenImageDenoise, AgX view transform. A compositor group named `KilnComp` adds glare. Job 22, the second pass, sets its glare to threshold 1.0, strength 0.45, size 0.6 and smoothness 0.35, and sets the `PlasmaGlow` light energy to 1.8. Job 20, the first pass, runs the same group; its glare values were not compared with these. Blender 5.2.1 LTS on an Apple M5 Pro (`evidence/render/probe.log`).

Render time, from `evidence/render/server.log`: 737 s for the first 209 frames (job 20), 269 s for the 84-frame second pass (job 22).

## The two passes

Job `20_seq` renders all 209 frames into `frames/`. The first-pass Keys and Rugged frames then failed a contrast check against the page copy (see the evaluation doc). Job `22_seq_v2` re-renders only frames 23 to 61 and 163 to 207, which is 84 frames, with more camera shift in the Keys chapter (0.46) and the Rugged chapter (-0.5) to clear the copy column. It writes to `frames_v2/` and skips any frame that already exists.

**Gap:** no script was saved that combines the two passes. The 125 first-pass frames that were kept and the 84 re-rendered ones were put into one set of PNGs by a step that left no file. The deployed frames match the live site byte for byte (see the end of this file), but this repo cannot reproduce that merge step on its own.

## Replaying the Blender jobs

The scripts use `~/kiln-blender` as their working folder and `run.sh` points at `/Applications/Blender.app`, so the folder `blender/` is meant to be copied to `~/kiln-blender` on a Mac. The server's own header gives the start command: `Blender -b kiln_raw.blend -P server.py`. It runs every `*.py` in `jobs/` in order. The files in `blender/jobs/` keep their `.done` suffix as a record of what ran; rename one to `.py` to run it.

Recorded order: `00_setup`, `01_tune` to `04_tune`, `05_comp`, `06_comp`, `07_bloom`, `08_bezel`, `09_probe`, `10_ll`, `11_iso`, `12_look`, `13_balance`, `14_scale`, `15_chapters`, `16_glow`, then `20_seq`, `21_test`, `22_seq_v2`. The compositor group `KilnComp` is created by `05_comp`, and jobs 20 and 22 read it, so replaying only job 22 against `kiln_raw.blend` is likely to fail. A full replay has not been tried. The file names are all this guide says about jobs 01 to 16 and 21.

Other scripts in `blender/`: `bl_client.py` sends one Python file to the Blender MCP add-on socket on port 9876. `run.sh` starts Blender in the background (`bash run.sh <script.py> [file.blend] [args]`). `job_v1.py` and `job_v2.py` are the first scene builds, and `job_v2.py` checks that the pose code matches the glTF import. `probe1.py`, `cli_probe.py` and `inspect2.py` are probes.

## Converting to WebP

`tools/tools_webp.py <quality>` converts every `f*.png` it finds. The evaluation doc gives the quality used, 92. The script's source and destination folders are paths from the original working environment (`/mnt/user-data/uploads/kiln-blender/frames` and `/home/claude/exp/site2/frames`), so edit those two lines before running it.

## The page

`index.html` is a single file of 43,782 bytes. A fixed `<canvas id="stage">` sits behind scrolling sections: `hero`, `screen`, `keys`, `teardown`, `rugged`, `spec`, `notes`, with a chapter nav and a skip link. It fetches `frames.json`, decodes the WebP frames and draws the one that matches the scroll position, cross-fading with the next frame. The single primary action is "Take it apart", which scrolls to `#teardown`. Reduced-motion preferences are handled in both the CSS and the script. Fonts load from `fonts/` by relative URL: Barlow at weights 400, 500 and 600, and Barlow Condensed at 600 and 700. The page title is "KILN FC-1, rendered in Blender".

Because all paths are relative, any static server pointed at the repo root works. The QA scripts used on it are in `tools/qa/` (contrast against the rendered frames, keyboard path, load states, console errors). They hold paths from the original environment, including `/home/claude/repos/cutaway-src/node_modules`, so they are a record of the checks, not a ready-to-run suite. Their saved output is in `docs/evidence/qa/`.

## Deployment

The Vercel project `kiln-fc1-blender` (team `brandlessons-projects`) serves the repo root as a static site. No build step is involved.

- 2026-11-17: first deployment from the Mac folder with the Vercel CLI (`docs/kiln-fc1-blender-deployment.md`).
- By 2026-12-11 the project builds from this repo: the deployments list shows commits on `main` of `MavenSix/KLIN`. No record checked shows who connected the repo or when. The project's build settings (root directory, output directory, build command) were not read.
- 2026-12-11: the first push to this repo contained only `docs/` and a one-line README. It deployed to production, and the live URL returned 404 because the repo had no `index.html`. The second commit added the site files and the next deployment, created 275 seconds later by the Vercel API's timestamps, restored the page. Every push to `main` now redeploys production, and everything in the repo except the root `README.md` is served. On 2026-12-11 `/docs/README.md`, `/blender/kiln.glb`, `/model/laptop.js` and `/tools/tools_webp.py` returned 200 and `/README.md` returned 404.

## Checks run again on 2026-12-11

- The site files at the repo root (`index.html`, `frames.json`, `fonts/`, `frames/`) add up to 11,569,050 bytes, which is the 11.57 MB the page states for its own weight.
- The combined SHA-1 of all 209 live WebP frames, fetched over HTTP from the Mac, equals the combined SHA-1 of the 209 files in this repo (`82f033c9f4102a11384d023011cb8d2c0967ac7b`).
- `index.html` has the SHA-1 recorded for the live deployment in `docs/evidence/deploy/verify_deploy.log` (`da457ee6c8c6d4d5a3bc2efdea0433c78db3b539`).
- A local static server at the repo root (`python3 -m http.server`) returned 200 for `/`, `/frames/f0000.webp`, `/frames.json`, a font file and `/docs/how-it-is-built.md`.
- After the fix, the live root returned 200 with 43,782 bytes, `frames/f0000.webp` returned 200 with 56,586 bytes and `frames.json` returned 200 with 77,896 bytes.
