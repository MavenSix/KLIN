// Bundles an entry from /home/claude/exp/kiln into one html page (three.js inlined, woff2 as data url).
// usage: node build_kiln.mjs <entry.js> <out.html>
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const req = createRequire('/home/claude/repos/cutaway-src/node_modules/x.js');
const esbuild = req('esbuild');
const [entry, out] = process.argv.slice(2);
const res = await esbuild.build({
  entryPoints: [entry], bundle: true, write: false, format: 'iife', minify: true, target: 'es2022',
  loader: {'.woff2': 'dataurl'}, nodePaths: ['/home/claude/repos/cutaway-src/node_modules'], logLevel: 'warning',
});
const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
fs.mkdirSync(path.dirname(out), {recursive: true});
if (out.endsWith('.js')) { fs.writeFileSync(out, res.outputFiles[0].text); console.log('built', out, (res.outputFiles[0].text.length / 1024).toFixed(0) + ' KB'); process.exit(0); }
fs.writeFileSync(out, `<!doctype html><html><head><meta charset="utf-8"><title>still</title></head><body><script>${js}</script></body></html>`);
console.log('built', out, (js.length / 1024).toFixed(0) + ' KB');
