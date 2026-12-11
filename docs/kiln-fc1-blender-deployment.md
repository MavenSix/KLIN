# KILN FC-1 (Blender version): live deployment

Stage: deployed as a public static site on Kevin's Vercel, 2026-11-17. Not adopted for anything. There is no product behind it. This is the public copy of Experiment 2 in `cutaway-skill-evaluation.md`.

## Where it lives

- URL: https://kiln-fc1-blender.vercel.app
- Vercel project: kiln-fc1-blender, team brandlessons-projects, production target, no framework, no build step.
- Source folder on Kevin's Mac: `~/kiln-blender/kiln-fc1-blender`, linked to the project. To redeploy after a change, run `vercel deploy --prod --scope brandlessons-projects` from that folder.
- Content: the files behind the private artifact https://claude.ai/artifact/GL4TTJpJ87esn48X3AVqGa (the 20:33 UTC version). index.html 43,782 B, 209 WebP frames, frames.json 77,896 B, 5 woff2 fonts, 11.57 MB in total.

## Who did what

Kevin asked for the deployment and ran nothing himself. Claude zipped the site in the sandbox, copied the zip into `~/kiln-blender` through the file bridge, unzipped it there, and ran the Vercel CLI on the Mac through the Mac shell tool, using the CLI's existing login (Kevin's account). Claude did not enter or handle any credential.

## Checked (Claude, one run, 2026-11-17)

- Plain HTTP from the Mac with no login: root 200, 209 of 209 frames 200, frames.json 200, 5 of 5 fonts 200.
- index.html on the live site has the same SHA-1 as the local file (da457ee6...). Frame f0100 is also identical.
- Opened in Kevin's Chrome (1970 x 1155 CSS px at 2x): 209 frames loaded, 0 failed, hero side-by-side, scrolled to the Screen chapter.

## Not checked

- Console output during page load on the live copy. The console reader started after the page had loaded, so it saw nothing. The frame counts (209 loaded, 0 failed) are the only load evidence.
- The per-deployment URL (kiln-fc1-blender-lje1x045o-brandlessons-projects.vercel.app) was not opened logged out. Vercel deployment protection settings were not inspected; only the production alias was tested.
- Other browsers, phones, slow connections, real GPUs.
- Bandwidth cost under Kevin's Vercel plan. Each full visit can pull up to 11.57 MB.

## Notes

- Anyone with the URL can open it. The page's Notes section states the method and its open gaps, and it is public now.
- Claude left helper files in `~/kiln-blender`: `kiln-fc1-site.zip`, `verify_deploy.sh`, `verify_deploy.log` and `kiln-deploy.log`. They are safe to delete.
