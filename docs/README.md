# KILN FC-1 concept site: documentation

KILN FC-1 is an invented rugged portable computer (gas plasma palette, Toshiba T3100 direction) that Claude built twice on 2026-11-17 for the "Upskilling & Experiments" Claude Project: once as a live three.js scene on a scroll-driven landing page, once as a Blender (Cycles) pre-render played back by scroll. Kevin supplied two reference images and the palette and asked for a landing page. Claude invented the object. When Kevin said hardware looked flat once it went through three.js, Claude proposed the Blender route and Kevin asked to try it. Kevin also asked for the deployment. Claude wrote the model, materials, lighting, pages and checks, and wrote the docs in this folder.

Stage of the work: both pages prototyped, the Blender page deployed as a public static site. Nothing is adopted and there is no product behind it. Kevin did not approve the object at the approval stop the cutaway method asks for.

Live and private copies:

| Copy | Address | Who can open it |
|---|---|---|
| Blender version, deployed | https://kiln-fc1-blender.vercel.app | Anyone with the link |
| Experiment 1 (three.js) artifact | https://claude.ai/artifact/LbRM89mjDRGq1YFLoWJbc4 | Owner only, until Kevin shares it |
| Experiment 2 (Blender) artifact | https://claude.ai/artifact/GL4TTJpJ87esn48X3AVqGa | Owner only, until Kevin shares it |

## What is in this folder

| Path | What it is | Taken from |
|---|---|---|
| `cutaway-skill-evaluation.md` | The main record. The first half evaluates the Nyxera0x/cutaway skill. Experiment 1 and Experiment 2 are the two KILN FC-1 builds, with measurements, failures, fixes, and what was and was not checked. | Project doc `claude/cutaway-skill-evaluation.md` |
| `kiln-fc1-blender-deployment.md` | The Vercel deployment of the Blender version: where it lives, who ran what, what was checked and what was not. | Project doc `claude/kiln-fc1-blender-deployment.md` |
| `kiln-fc1-checklist-round0.md` | The 13-line numbered checklist with NEVER lines, written before any model code, with the measured values of the two reference images. | Claude's sandbox working notes, `checklist.md` |
| `evidence/measurements/` | Output of the measuring script for the two references (`m_photo.json`, `m_exploded.json`) and for rounds 1 to 3 of Experiment 1 (`r1_*`, `r2_*`, `r3_*`). | Sandbox |
| `evidence/qa/contrast/` | Text contrast runs against the rendered frames of the Blender page. `sweep2/` is the last sweep, at seven window sizes. The other files are earlier runs, kept as they were. | Sandbox |
| `evidence/qa/` | Keyboard path, load states, console and frame-load check, reduced-motion check, and the screenshot timing log of Experiment 1. | Sandbox |
| `evidence/render/` | Blender records: GPU probe, the two first jobs, the model import and inspection logs, `server.log` (the render server log, the only record of render time) and the MD5 list of the 209 frames. | Kevin's Mac, `~/kiln-blender`, and sandbox |
| `evidence/deploy/` | The Vercel CLI log and the verification log from the deployment. | Kevin's Mac, `~/kiln-blender` |

All files were copied unchanged on 2026-12-11. Nothing in them was edited, including numbers that disagree with each other (see the next section). The log files contain absolute paths from Kevin's Mac. No credentials were found in any file (searched for token, secret, password, key and bearer patterns).

## Where the records disagree or are missing

Found while collecting the files. The docs were not corrected.

1. **Console errors.** `evidence/qa/err_check.txt` reports one console error at 1301x877, a 404 with no URL named. The evaluation doc says no console errors at 1301, 1440 and 390 wide. The test server log, which is not in this repo, shows 60 requests for `/favicon.ico` that returned 404, which would explain it, but nothing saved confirms that. No later error check was saved.
2. **Reduced-motion frames.** `evidence/qa/rm_check2.txt` lists 14 distinct frames over 25 positions. The evaluation doc says 13.
3. **First-pass contrast failure.** The doc quotes 1.66:1 (Keys) and 1.04:1 (Rugged). The only saved failing run, `contrast_h.txt`, reads 1.45:1 and 1.19:1. No saved file has the quoted figures, and the files do not say what the letters e, f and h in their names stand for.
4. **Round 4 measurement.** The doc gives 0.83 silhouette and 0.400 dark share for round 4, pose A. The round 4 stills exist in the sandbox, but no measurement file was saved.
5. **Experiment 1 checks.** No saved output was found for its contrast, keyboard, headline-width or layout checks. The measurement files here cover its rounds 1 to 3 only. Everything else about Experiment 1 rests on the evaluation doc.
6. **Per-line checklist grades.** The evaluation doc says the yes/partial/no grades for lines 4 to 13 were never saved.

Two figures in the evaluation doc do match the saved records: the render times (737 s for 209 frames and 269 s for 84 frames, in `evidence/render/server.log`) and the lowest contrast per window size (in `evidence/qa/contrast/sweep2/`).

## What is not in this folder

| Left out | Where it is | Why |
|---|---|---|
| The deployed site: `index.html`, 209 WebP frames, `frames.json`, 5 fonts | `~/kiln-blender/kiln-fc1-blender` on Kevin's Mac, and the live address above | Site code and 11.57 MB of images, not documentation |
| `kiln-fc1-site.zip` (11.4 MB) and `verify_deploy.sh` | `~/kiln-blender` on Kevin's Mac | A copy of the site, and a script |
| Blender files and stills: `kiln_raw.blend`, `kiln_scene.blend`, `kiln.glb`, the PNG stills, `frames/`, `frames_v2/` | `~/kiln-blender` on Kevin's Mac | Large binaries |
| Blender code: `kiln_lib.py`, `kiln_scene.py`, `server.py`, the job scripts | `~/kiln-blender` on Kevin's Mac | Code. The evaluation doc names `kiln_lib` and the render server as the pieces worth saving. |
| three.js model, stage and page source (`laptop.js`, `stage.js`, `still.js`, `page.js`) and about 30 QA and measuring scripts, including `measure.py` | Claude's sandbox for this session only | Code. The evaluation doc says these exist only in the sandbox and will be lost unless saved elsewhere. |
| Kevin's two reference images | Kevin's uploads in the sandbox, and his own files | Not documentation, and the source and rights of the images are not recorded in the docs |
| `claude/lore-blender-pipeline-evaluation.md` | Project docs | It evaluates a different design (the LORE Architecture Engine) and only refers to KILN FC-1. It can be added if wanted. |
| The other project docs: `legendary-build-prompts.md`, `legendary-api-reference.md`, `legendary-gaps-plan.md`, `lore-3d-refocus-plan.md`, `iron-cicada-reference-experiment.md` | Project docs | Two project searches for KILN FC-1 returned nothing from them about this site. They were not read in full. |

## Visibility

The repository is public. Everything in this folder can be read by anyone, including the Vercel team name, project name and deployment address in the deployment doc, the Mac username in the log paths, and Kevin's quoted reactions in the evaluation doc.
