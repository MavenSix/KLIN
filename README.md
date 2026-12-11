# KILN FC-1

A concept page for KILN FC-1, an invented rugged field computer in a gas plasma orange palette, with a Toshiba T3100 for a reference. The page is a film you scroll through: 209 frames rendered in Blender (Cycles) and painted to a canvas by scroll position, from a hero shot to a thirteen-layer teardown.

**Live:** https://kiln-fc1-blender.vercel.app

![KILN FC-1 hero frame](frames/f0000.webp)

![KILN FC-1 teardown frame](frames/f0102.webp)

Stage: prototyped and deployed as a public static page. It is not adopted, and no product exists behind it.

## Where it came from

Built on 2026-11-17 in Kevin's "Upskilling & Experiments" Claude Project, to test whether the Nyxera0x/cutaway skill is worth using. Kevin supplied two reference images and the palette and asked for a landing page. Claude invented the object, built the model, materials, lights, scripts and page, ran the checks and wrote the docs. A first version used three.js live in the browser. Kevin found that hardware loses its lighting and texture there, Claude proposed the Blender route, and Kevin said to try it. Kevin then asked for the deployment. The full record, with measurements and failures, is in [docs/cutaway-skill-evaluation.md](docs/cutaway-skill-evaluation.md).

## What is in the repo

| Path | What it is |
|---|---|
| `index.html`, `frames.json`, `frames/`, `fonts/` | The deployed site. 209 WebP frames at 1600 x 900, 11.57 MB in all. |
| `blender/` | The Blender scripts, the GLB, the `.blend` files, the screen textures and the job history. Meant to be copied to `~/kiln-blender`. |
| `model/` | The three.js model and the scripts that export it to GLB and draw the screen textures. |
| `tools/` | The PNG to WebP converter, the deploy check, and `qa/` with the QA scripts. |
| `docs/` | The written record and the saved evidence. Start with [docs/how-it-is-built.md](docs/how-it-is-built.md). |

## Run it

The site is static and every path is relative. From the repo root:

```
python3 -m http.server 8000
```

then open http://localhost:8000. Rebuilding the frames needs Blender 5.2 on a Mac with a Metal GPU, as the scripts are written; the steps, and what could not be saved, are in [docs/how-it-is-built.md](docs/how-it-is-built.md).

## Read this before pushing

- Vercel builds this repo. The project `kiln-fc1-blender` deploys every push to `main` to production, from the repo root. On 2026-12-11 a push that had no `index.html` took the live page down until the next deployment finished.
- Everything in the repo except this README is served at the live URL, including `docs/`, the Blender scripts and the 2.9 MB `blender/kiln.glb` (checked 2026-12-11: those paths returned 200, `/README.md` returned 404).
- The repo is public.
- There is no license file. Adding one is Kevin's call.

## Known gaps

The docs disagree with a few saved files, and some outputs were never saved. [docs/README.md](docs/README.md) lists each one.
