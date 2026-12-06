// Compiles Tailwind into www/css/app.css (replaces the old Tailwind CDN script).
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';

const require = createRequire(import.meta.url);

let cli;
try {
  cli = require.resolve('tailwindcss/lib/cli.js');
} catch {
  console.error('tailwindcss is not installed. Run: npm install');
  process.exit(1);
}

fs.mkdirSync('www/css', { recursive: true });

const r = spawnSync(
  process.execPath,
  [cli, '-c', 'tailwind.config.cjs', '-i', 'src/tailwind.css', '-o', 'www/css/app.css', '--minify'],
  { stdio: 'inherit' }
);

if (r.status !== 0) {
  console.error('Tailwind build failed.');
  process.exit(r.status ?? 1);
}
console.log('Built www/css/app.css');
