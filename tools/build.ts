// Builds the browser game into dist/. The developer panel is a separate chunk, loaded only with ?dev.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'dist');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

await build({
  entryPoints: [join(ROOT, 'src/ui/main.ts')],
  bundle: true,
  splitting: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  sourcemap: true,
  outdir: OUT,
  logLevel: 'warning',
});
// The script address carries the build time, so a browser never pairs a new page with an old cached script (D17).
writeFileSync(join(OUT, 'index.html'), readFileSync(join(ROOT, 'index.html'), 'utf8').replace('./main.js', `./main.js?v=${Date.now()}`));
cpSync(join(ROOT, 'src/assets/icons'), join(OUT, 'icons'), { recursive: true });
console.log('build: dist/ ready');
