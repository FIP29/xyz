import { build } from 'esbuild'
import { mkdir, copyFile, readdir, unlink } from 'node:fs/promises'
const outdir = 'src/main/resources/static/assets'
await mkdir(outdir, { recursive: true })
const result = await build({
  metafile: true,
  entryPoints: ['frontend/main.js', 'frontend/style.css'],
  outdir,
  chunkNames: 'part-[hash]',
  bundle: true,
  minify: true,
  splitting: true,
  format: 'esm',
  external: ['/campus.webp'],
  target: 'es2020',
  legalComments: 'eof',
  loader: { '.woff2': 'file', '.svg': 'dataurl' },
})
for (const file of ['index.html', 'admin.html', 'coach.svg', 'logo.svg'])
  await copyFile('frontend/' + file, 'src/main/resources/static/' + file)
// Only retire generated JS chunks from previous builds.
for (const file of await readdir(outdir)) {
  if (/^part-[A-Z0-9]+\.js$/.test(file) && !result.metafile.outputs[outdir + '/' + file])
    await unlink(outdir + '/' + file)
}
