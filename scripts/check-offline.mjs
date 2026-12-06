// Fails the build if anything in www/ would load from the network.
// Plain links the user taps (like wa.me) and text placeholders are not loads, so they are not flagged.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('www');
const EXTS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.webmanifest', '.svg']);
const SKIP_DIRS = new Set(['node_modules']);

const HOSTS = /(cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com|fonts\.gstatic\.com|use\.fontawesome\.com|kit\.fontawesome\.com|ajax\.googleapis\.com|code\.jquery\.com)/i;
const URL = String.raw`["'(]?\s*(?:https?:)?\/\/`;

const RULES = [
  [new RegExp(String.raw`<script\b[^>]*\bsrc\s*=\s*` + URL, 'i'), 'script src loads from the network'],
  [new RegExp(String.raw`<link\b[^>]*\bhref\s*=\s*` + URL, 'i'), 'link href loads from the network'],
  [new RegExp(String.raw`<(?:img|source|iframe|video|audio|embed|object)\b[^>]*\b(?:src|data)\s*=\s*` + URL, 'i'), 'media/embed loads from the network'],
  [new RegExp(String.raw`@import\s+(?:url\()?` + URL, 'i'), 'CSS @import loads from the network'],
  [new RegExp(String.raw`url\(\s*` + URL, 'i'), 'CSS url() loads from the network'],
  [/\bimportScripts\s*\(\s*["'`](?:https?:)?\/\//i, 'importScripts from the network'],
  [/\bimport\s*(?:[^;]*?\sfrom\s*)?["'`]https?:\/\//i, 'ES import from the network'],
  [/\bnew\s+Worker\s*\(\s*["'`]https?:\/\//i, 'Worker from the network'],
  [/\bfetch\s*\(\s*["'`]https?:\/\//i, 'fetch() of a fixed remote URL'],
  [HOSTS, 'known CDN / font host']
];

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out); }
    else if (EXTS.has(path.extname(e.name).toLowerCase())) out.push(path.join(dir, e.name));
  }
  return out;
}

if (!fs.existsSync(ROOT)) { console.error('www/ not found'); process.exit(1); }

const problems = [];
const files = walk(ROOT);
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  for (const [re, label] of RULES) {
    const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
    let m;
    while ((m = g.exec(text))) {
      const line = text.slice(0, m.index).split('\n').length;
      problems.push(`${path.relative(process.cwd(), f)}:${line}  ${label}`);
      if (m.index === g.lastIndex) g.lastIndex++;
    }
  }
}

if (problems.length) {
  console.error('Offline check FAILED. Network loads found:\n  ' + [...new Set(problems)].join('\n  '));
  process.exit(1);
}
console.log(`Offline check passed: ${files.length} files scanned, no network loads.`);
