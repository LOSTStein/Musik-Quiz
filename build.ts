import tailwind from 'bun-plugin-tailwind';
import { rm } from 'node:fs/promises';
import path from 'node:path';

const outdir = path.join(import.meta.dir, 'build');
await rm(outdir, { recursive: true, force: true });

const result = await Bun.build({
  entrypoints: ['src/index.html'],
  outdir,
  plugins: [tailwind],
  target: 'browser',
  minify: true,
  sourcemap: 'linked',
  // Absolute asset URLs, so deep links like /playlist/:id load the bundle
  publicPath: '/',
  // Inline public env vars (see src/config.ts) into the bundle
  env: 'BUN_PUBLIC_*',
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
});

for (const output of result.outputs) {
  console.log(
    `${path.relative(process.cwd(), output.path)}  ${(output.size / 1024).toFixed(1)} kB`
  );
}
