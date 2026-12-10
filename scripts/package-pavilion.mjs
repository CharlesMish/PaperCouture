/** A portable, dependency-free play copy. Source stays split into reviewable
 * modules in studies/pavilion; this generated HTML is never checked into git. */
import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
const destination = path.resolve(process.argv[2] || '/tmp/Plum-Blossom-Pavilion.html');
const result = await build({
  entryPoints: ['studies/pavilion/main.ts'], bundle: true, write: false, format: 'iife',
  outfile: 'pavilion.js', target: 'es2020', minify: true, legalComments: 'inline',
  plugins: [{ name: 'portable-paper-study', setup(b) {
    b.onResolve({ filter: /\.json\?raw$/ }, args => ({ path: path.resolve(args.resolveDir, args.path.slice(0,-4)), namespace: 'raw-paper' }));
    b.onLoad({ filter: /.*/, namespace: 'raw-paper' }, async args => ({ contents: await readFile(args.path,'utf8'), loader:'text' }));
    b.onLoad({ filter: /src\/app\/links\.ts$/ }, () => ({ contents: `export function appLink(path) { return new URL(path, 'https://cmish.dev/play/paper-couture/').href; }`, loader:'js' }));
  } }],
});
let html = await readFile('studies/pavilion/index.html','utf8');
const css = await readFile('studies/plum-stage/style.css','utf8') + result.outputFiles.filter(f=>f.path.endsWith('.css')).map(f=>f.text).join('');
html = html.replace('<link rel="stylesheet" href="../plum-stage/style.css">',()=>`<style>${css}</style>`)
  .replace('<script type="module" src="./main.ts"></script>','')
  .replace('</body>',()=>`<script>${result.outputFiles.find(f=>f.path.endsWith('.js')).text.replace(/<\/script/gi,'<\\/script')}</script></body>`);
await mkdir(path.dirname(destination),{recursive:true});await writeFile(destination,html);
console.log(`Portable pavilion: ${destination} (${Buffer.byteLength(html)} bytes).`);
