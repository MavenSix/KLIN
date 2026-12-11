# Cutaway skill evaluation

Repo: https://github.com/Nyxera0x/cutaway (cloned at commit 5d8f1c6, dated 2026-11-06, MIT licence, one commit). Evaluated 2026-11-17 by Claude at Kevin's request, for DZNR OS and the /dznr agent.

## Verdict

Stage: shipped by its author for robotic creatures; prototyped once for a device (Experiment 1 below, method only, none of the skill's scene code); prototyped a second time with the same object pre-rendered in Blender (Experiment 2 below). For DZNR the method is the lower-risk thing to take. The 3D bodies come second, and each new body is a build of its own: the KILN FC-1 scene was written from scratch, then ported to Blender from scratch. Experiment 2 is one prototype on one machine, and nothing here is adopted.

## What was checked

| Item | Stage | Evidence |
|---|---|---|
| SKILL.md, README, the four docs, build.mjs, runtime.js, head of capture.mjs, run_sfx.py, head of the piranha score, the piranha label maps | read | Files in the clone |
| Dependencies | ran | `npm ci --ignore-scripts` added 7 packages; the lockfile resolves only from registry.npmjs.org (33 entries) |
| Network and process calls | ran (grep, not a full read of every file) | Only ffmpeg and ffprobe through child_process and subprocess |
| Build of all six pages | built | 0.8 s in total, 884 to 893 KB each |
| Piranha score | tested | 21.2 s long, 87 sounds, 12 s to render; -14.0 LUFS measured with ffmpeg ebur128; the true peak of -2.8 dBFS is the tool's own report |
| Five piranha frames (t=0.3, 4.2, 9.4, 11.9, 14.5) | rendered | 1600x900 in headless Chrome on software WebGL (SwiftShader); about 60 s to start, about 25 s per frame |
| Full mp4 render and mux, tarantula and wasp films, review tools (cam_track, probe_warm, sheet.mjs) | not run | |
| Claude taking a new picture through the skill's own still loop | not run; Experiment 1 reused the method with a harness written for it | The tree has no test files for the skill's loop |

## Findings

1. All three examples are robotic animals (tarantula, piranha, wasp). The description promises "machine or device"; no such example exists. The author's LESSONS.md says an object with no close body gets flagged first, and reports about 450,000 tokens over 4 rounds for a scarab that still looked cheap (the author's figure, no baseline).
2. Two layers transfer to any object: the method (reference, numbered checklist, measured gates, a still reviewed by the user before filming) and the runtime (every frame a pure function of time, one timeline.json read by both picture and sound).
3. The choreography runs on slots. The act ids are optics, wing, leg, thorax, abdomen, then exploded, assemble, hero. The piranha runs on the bee's tour (tour_bee.js) with the slots renamed Eye, Fin, Tail, Glass flank, Jaw. Film lengths are 21.2 s (piranha), 24.0 s (wasp) and 24.8 s (tarantula). In the piranha film the four part beats sit 2.5 to 2.7 s apart (3.0, 5.7, 8.2, 10.8 s), then the explode at 13.3 s, the reassembly at 16.5 s and the release at 17.7 s.
4. The page around the object (title, pill buttons, section list, four live cards, leader labels) and the green look are fixed. In the t=11.9 frame the fangs run over the title text; at t=4.2 and t=9.4 the object reaches the button row. A client layout would need that changed.
5. capture.mjs waits 60 s for the page to be ready. Software WebGL took 59.9 to 60.4 s here, and the first capture attempt timed out. A GPU machine should not hit this. The repo carries Windows d3d11 flags and a Windows shader note, which suggests the author ran it on Windows (unconfirmed).
6. Docstrings in the piranha score and entry files cite objects that are not in the repo (roboangler, hummingbird, VESPER AX-6, a hammerhead cut). The defaults still resolve, so this is documentation drift and not a break.
7. The repo's docs/PROMPTS.md holds 7 templates in work order: reference image, still loop, measuring, round notes, film port, short version, render and sound. docs/CHECKLIST.md holds one full checklist (the piranha's 12 lines). The tarantula and wasp checklists are not in the repo.

## Experiment 1: KILN FC-1 landing page (2026-11-17)

Stage: prototyped. A scroll-driven 3D landing page, published as a private artifact (https://claude.ai/artifact/LbRM89mjDRGq1YFLoWJbc4, owner-only until Kevin shares it). Two versions exist: the first publish at 16:40 UTC and a headline fix at 16:48 UTC. There is no product behind it. Not adopted for anything. Experiment 2 left this artifact untouched.

**Brief.** Kevin supplied two reference images (a rugged laptop photo and an exploded render), the gas plasma palette (#F9824A, #FF6600, #632A00, #1A0800) and the Toshiba T3100 direction, and asked for a landing page that pushes the skill. Claude invented the object, KILN FC-1. The wordmark on the reference photo is not on the model.

**What came from the skill and what did not.**

| Piece | Source |
|---|---|
| Measure the reference, numbered checklist with NEVER lines, grade yes/partial/no, still loop, stop after round 2 | The skill's method, followed |
| Scene code, film pipeline, sound, the page shell | Not used |
| Model (laptop.js, 595 lines), stage and bloom (89), stills harness (46), scroll runtime (244), page (319 lines of HTML and CSS) | Written new by Claude, three.js 0.186.1, bundled with esbuild into one 659,016 byte script |
| Artifact type | Hand-built page. The Design type needs `.dc.html` artboards and cannot host a bundled live WebGL scene |

**Checklist measurements** (scripts/measure.py, same threshold on every image, 34 colour distance from the border median; software WebGL, 1000x1000 stills).

| Image | Silhouette w/h | Dark share of bbox |
|---|---|---|
| Reference A (photo) | 1.064 | 0.317 |
| Reference B (exploded render) | 0.789 | 0.335 |
| Target or gate | A 0.95 to 1.20, B 0.69 to 0.89 | A >= 0.254, B >= 0.268 |
| Round 1, A / B | 0.769 / 0.749 | 0.097 / 0.030 (both fail the gate) |
| Round 2, A / B | 0.733 / 0.857 | 0.426 / 0.370 (both pass) |
| Round 3, A / B | 0.759 / 0.817 | 0.407 / 0.361 |
| Round 4, A | 0.83 | 0.400 |
| Round 4 B, round 5 frames | not measured | not measured |

Reading the table: the dark-share gate caught the round 1 failure and passed from round 2. The silhouette target for pose A (0.95 to 1.20) was never met; the best result is 0.83. Pose B silhouette met its target in rounds 1 to 3. Model count from two runs today: 119 meshes, 382 instances, 27 screws (checklist line 13 asks for 140 or more meshes or instances in pose B; the count was taken in pose A runs).

Per-line yes/partial/no grades for checklist lines 4 to 13 were done by eye during the build and were not saved to a file, so this doc does not list them. That is a gap in the record, not a pass.

**Time and speed.** Wall time from the first working file to the first publish was 44 min 28 s on the sandbox clock (15:55:46 to 16:40:14 UTC), counting only this experiment. The headline fix and re-publish came after that and are not in the figure. Token cost was not measured. In two runs today the stills harness was ready in 3.1 and 3.2 s and rendered a frame in 2.4 and 2.5 s (SwiftShader, same sandbox, pose A, 1000x1000). The repo's capture.mjs took 59.9 to 60.4 s to be ready on its piranha page at 1600x900 in the same sandbox. The scenes and frame sizes differ, so this is not a like-for-like speed test. It shows that a small custom scene starts much faster than the repo's sims on software rendering, and nothing more.

**What the experiment showed.**

1. The method transfers to an object that is not a creature. Two photos gave a 13-line checklist with measured gates, and the gate did its job in round 1.
2. The skill's code does not transfer. Every part of the scene was rebuilt.
3. The accent swap needs a check of its own. A hard-coded orange vignette survived the first palette change in the KILN model; flipping the green control exposed it, and it is now derived from the fill colour.
4. The round 2 approval stop was replaced by the landing page brief, so rounds 3 to 5 and the object on the page were never approved at that gate.
5. Sandbox QA stopped at 1440 px wide. Opened in Kevin's Chrome after publishing, the headline broke as "KILN FC-" over "1". It reproduced in the sandbox at 1536 px (it fit at 1440). Fixed with a no-break wrapper on "FC-1"; measured after the fix at 1440, 1480, 1536, 1600, 1680, 1920 and 2560 px (one line up to 1480, "KILN" over "FC-1" from 1536). A check that stops at one width misses the next one up.

**Open gaps in the object.** Pose A silhouette 0.83 against 0.95 to 1.20. The left slab, strap and clip frame read as generic hardware. The panel layer is a placeholder slab. On the glass layer in the teardown a hard white specular streak with bloom sits outside the single-accent palette (seen in the live copy, not yet judged against the checklist).

**Checked** (Claude, headless Chrome, software WebGL): layout at 1440x900 and 390x844 for every chapter, by eye; three chapters at 720x450 (200% zoom); no horizontal overflow at 1440; text contrast against the rendered scene sampled with the text hidden (lowest 5.0:1 desktop, 5.4:1 phone; palette pairs 6.4:1 to 16.7:1); keyboard path (23 tab stops, 3 px outline, Enter on a layer row); targets 43 to 52 px high; reduced motion; WebGL off; headline line count at 820 to 2560 px. The live copy was opened once in Kevin's Chrome: the hero and the teardown chapter rendered and scrolled.

**Not checked.** Frame rate, load time and heat on a real GPU (whether that Chrome used hardware acceleration was not confirmed). Safari, Firefox, Edge, phones and tablets. Full layouts at widths from 820 to 1440 and above 1440. Console output of the live copy. Screen reader output, skip-link activation, forced-colours mode. The loading message (no screenshot caught it). Any run of the skill's own still loop.

**Verdict for adoption.** Take the method: reference, measure, numbered checklist with NEVER lines, graded stills, a stop for approval. Do not count on the code for a new object class; budget a scene build per object. The design decision for DZNR is where the checklist and measure script live, and who signs off at the stop.

## Experiment 2: KILN FC-1 pre-rendered in Blender (2026-11-17)

Stage: prototyped. The same object, ported to Blender, rendered in Cycles as a frame sequence and played back by scroll on a new landing page. Published as a new private artifact (https://claude.ai/artifact/GL4TTJpJ87esn48X3AVqGa, owner-only). Three versions: 18:59 UTC (first publish, stacked layout), 19:33 UTC (side-by-side layout restored) and 20:33 UTC (section seams and half-blended frames fixed). Not adopted for anything. There is no product behind it.

**Brief.** Kevin's frustration was that hardware looks flat once it goes through three.js and WebGL (lighting and texture stripped). Claude's answer was to pre-render in Blender and scrub the frames. Kevin asked to try it with the best result possible, because it would shape how DZNR OS and /dznr handle 3D for authored worlds and lore. Kevin had Blender 5.2.1 open on his Mac and connected over the MCP port. Claude drove it, wrote the materials, lights, render scripts and the page, and ported the 13 layer poses and the camera path from the three.js scene. Kevin did not approve the object at a gate this time either.

**Pipeline.**

| Step | What was done | Stage |
|---|---|---|
| Model port | 15 layer empties match the three.js poses (checked). Blender holds 479 mesh objects; the three.js scene graph reports 119 meshes with 382 instances. Not reconciled. | built |
| Materials | Noise-driven roughness, edge wear and small bevels from a Bevel node in the shader, plasma glow light of 1.8 W. The geometry has no modelled bevels, so a camera near a corner would show a sharp edge. The cover glass is a coated dark surface with a thin film. It is not refractive. | built |
| Lighting and camera | Studio key and rim lights, soft contact shadows, shallow depth of field, compositor Glare bloom, AgX view transform. Depth of field and bloom soften small print. | built |
| Render | Cycles on Metal, Apple M5 Pro, 128 samples, adaptive sampling, OpenImageDenoise on the GPU, 1600x900. A background Blender process (`Blender -b` with job scripts) did the heavy work, because the live MCP connection timed out on heavy calls. | tested |
| Frames | 209 files, all 1600x900, none blank, checksums matched between the Mac and the sandbox. | tested |
| Page | Canvas scrubbed by scroll over 209 WebP frames (quality 92), same copy and design system as the three.js page, single primary action "Take it apart". | published |

**Render time** (render log of one session, one machine). First pass: 209 frames in 737 s, about 3.5 s a frame. Second pass: 84 frames in 269 s, about 3.2 s a frame, replacing the Keys and Rugged stretch after the first-pass frames failed a contrast check against the copy (1.66:1 and 1.04:1 against a 4.5:1 bar). The first pass kept 125 frames. Total render time 1,006 s. Wall time for the whole experiment and token cost were not recorded.

**Page weight.** 11.57 MB: 209 frames at 11.34 MB (54 KB each on average), fonts 112 KB, frame data 78 KB, page 44 KB. The three.js page ships one 659,016 byte script; its total page weight was not measured.

**Comparison with the three.js version.**

| Item | Result | Evidence |
|---|---|---|
| Tonal range, soft shadows, bloom and glow | Visible gain | By eye, matched poses side by side. Kevin on the first Blender page: "The model looks amazing" |
| Saturated red floor pool in the three.js version | Gone | By eye |
| Roughness varies across parts | Yes | Shader noise, by eye |
| Edge wear and small bevels | Yes, as shader effects only | Bevel node; no modelled bevels |
| Refractive glass | No | Coated surface with thin film |
| Studio lighting, soft contact shadows | Yes | By eye |
| Shallow depth of field | Yes, and it softens small print | The wordmark print on the accent plate cannot be read at 3x zoom in the Keys chapter |
| Accent plate colour | Paler than the design system | #F7B299 in one sample against #F9824A |
| Fine detail by a measure | Not shown | Variance of the Laplacian (a sharpness proxy) on grayscale 1440x900 page screenshots downsized to 1000x562, page copy included, one run: hero 313.7 against 355.4 for three.js, Screen 245.3 against 503.4, Keys 374.4 against 561.2, Rugged 188.1 against 276.2. Blender is lower in all four. Depth of field, bloom and denoising soften the image, and this proxy rewards hard edges. It does not measure realism. |

The comparison sheet matches the poses. The framing differs slightly, so the numbers compare similar views.

**What failed and what changed.**

1. Heavy calls over the live Blender connection timed out. Fix: a background render server on the Mac.
2. Early stills had a tinted bezel (the right rim light dominated), an overexposed key light (320) and a near-field plasma light. Each was adjusted before the sequence was rendered.
3. Copy contrast failed on the first-pass Keys and Rugged frames (1.66:1 and 1.04:1). Fix: re-render 84 frames. The page now passes at every sampled position and size.
4. Claude changed the page layout to stack the machine above the copy in windows narrower than 3:2, to fix a 1024x768 contrast failure. Kevin's viewer is about 1.5:1, so he got the stacked layout, and he rejected it ("Why would you change the layout?"). Claude made that change without asking first. Fix: side-by-side restored for windows 820 px wide or more and wider than 7:5. The render slides inside its crop so the machine sits away from the copy, the Screen column narrows between 7:5 and 19:12, and the copy columns scale with window width.
5. The contrast sweep had only covered 1440x900 on desktop. At 1366x768 the hero read 4.43:1 and the Screen chapter 3.73:1, and at 1280x720 the hero read 1.78:1, until the columns became fluid. The sweep now covers seven sizes.
6. The phone gradient behind the copy read 3.72:1. Fix: a pixel gradient. Hard lit frame edges showed in the stacked layout. Fix: a four-edge feather into the page ground. An all-frames-blocked state got a banner.
7. After the layout fix, the live copy still had two flaws that Claude's sweeps had not caught, because they sampled section centres at 1x. Opened in Kevin's Chrome at the viewer's real size (about 1636 x 1090 CSS px at 2x), the page showed a hard dark band across the machine where one section's side shading ended and the next one's began (five of six boundaries, 5.2 to 20.0 levels of row-to-row brightness step), and a doubled machine whenever the scroll stopped between two frames (the page was blending two neighbours at rest). Claude had earlier put ghosting in test screenshots down to a crossfade still in progress, which was wrong for those rest states. Fix: each section's shading now overlaps its neighbours by 88 px and fades across the overlap, and the page settles on the nearest whole frame 140 ms after scrolling stops. After the fix the step at all six boundaries was 0.6 levels or less, and the page rested on whole frames at the seven positions tested.

**Checked** (Claude, headless Chrome on Linux, plus the live copy opened in Kevin's Chrome). Text contrast over the render, sampled with the text hidden and the brightest 2% of pixels under each text block as the worst case, against a 4.5:1 bar, at the hero, Screen, Keys, Rugged and Spec chapters, teardown layers 01 and 13 (07 as well at 1024 and 390 wide) and four points along the notes section. Lowest result at each size: 6.42:1 at 1280x720, 6.63:1 at 1301x877, 6.40:1 at 1366x768, 6.75:1 at 1440x900, 6.41:1 at 1512x860, 8.13:1 at 1024x768 and 8.13:1 at 390x844. This sweep ran again after the final fixes. Keyboard path (23 tab stops, 3 px outline, Enter on a layer row keeps focus, no control under 24 px). Reduced motion (13 whole frames across 25 positions, all from the stop list). Load states (scripts off, every frame blocked, slow frames). No console errors and no horizontal scroll at 1301, 1440 and 390 wide, with all 209 frames loaded. Section seams at six boundaries in one window size (1636x1090). The live copy at rest in the Keys and Teardown chapters after the last publish.

**Not checked.** Any browser except Chrome, any real GPU, any real phone. Frame rate and memory while scrubbing. Sizes other than the seven in the sweep and 1636x1090; screens wider than 2.05:1. 200% zoom (a 720x450 window stood in, by eye). Contrast between sampled positions and the marker label contrast. How the blend looks while scrolling. Screen readers, forced colours and print. The look with only some frames missing. The hero, Screen and Rugged chapters of the final live copy were not reopened.

**Open.** The mesh count is not reconciled. The camera path is fixed and cannot be orbited. The accent plate renders paler than the brand colour. Plate print is unreadable at 3x zoom. The phone Screen and Keys chapters show the machine small. In a 720x450 window the primary button sits below the fold. The layer rows do nothing without script. The machine looks doubled for a moment while scrolling, because neighbouring frames blend.

**Notes for DZNR OS and /dznr** (proposed from this one prototype; none of it is adopted).

1. Pick the route by what the piece needs. Pre-rendered frames gave the finish Kevin asked for, by eye. three.js stays the route when the viewer must orbit or interact, since the frames fix the camera.
2. The frames bake in the framing, so decide the copy safe zone for each aspect ratio before rendering, and run a contrast check on three to five frames at 4:3, about 1.5:1, 16:9 and phone widths before building the page. That check failed late in this experiment and cost an 84-frame re-render.
3. Test at the viewer's real size and at section boundaries and rest states, not only at section centres.
4. Run Blender as a background process with job scripts when the work is heavy, and keep the render log, since it is the only record of render time.
5. Where the pieces live now. The material functions (`kiln_lib`) and the render server are on Kevin's Mac in `~/kiln-blender`. The scrub page, the contrast, seam, keyboard and state checks sit only in the sandbox and will be lost unless saved to the DZNR library.
6. Budget page weight: 209 frames cost 11.57 MB here.

## Gaps

- DZNR OS: all this evaluation knows is that /dznr produces HTML documents, PPTX decks and build prompts. How DZNR OS loads or registers skills is unknown, so the integration point is open.
- GitHub page stats (stars, issues, forks) were not read; the fetch tool refused github.com.
- Cost of a successful object: the repo reports costs only for dropped or struggling objects, and neither experiment recorded tokens. Experiment 2 also has no wall time.
- A full film render was not attempted. At about 25 s a frame, 1,272 frames at 60 fps is about 8.8 hours on this software renderer (arithmetic, not run).
- Sample licences: CC0 per the author's SOURCES.md, checked by the author on 2026-10-18. The Freesound pages were not opened.
- The Blender route has no real-GPU or phone playback test, and its fine-detail advantage is not shown by the one measure tried.

## Proposed next steps (none started)

1. Kevin looks at both KILN FC-1 pages (three.js and Blender), approves, rejects or redirects the object, and says which route DZNR takes for hardware. That is the stop the skill wanted after round 2.
2. Save the Blender material library, the render server pattern and the page checks (contrast, seams, keyboard, states) into the DZNR library so the next object starts from them.
3. Reconcile the mesh count (479 against 119 meshes and 382 instances) and decide whether the Blender model is the master.
4. Run the skill's own still loop on one reference picture close to an existing body, on the RTX 3090 machine. Experiment 1 tested the method; the loop code is still untested.
5. Draft the DZNR library: the checklist template with NEVER lines, measure.py, prompts rewritten as plain-sentence build prompts with a validation step, checklists indexed by body class, the brief with its corrections ledger.
6. Write a brand-swap prompt (the repo has none) that includes a check that the accent control switches every accent part and nothing else.
7. Decide where the skill plugs into DZNR OS, once the skill-loading format is known.
