/* Marks a new version of the game: writes the same stamp into index.html (window.PP_BUILD) and version.json.
   A device that has the page open compares the two and loads the new copy when nobody is in the middle of a level.
   Run before publishing:  node tools/stamp.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const d = new Date(), two = n => String(n).padStart(2, '0');
const build = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
const file = path.join(root, 'index.html'), html = fs.readFileSync(file, 'utf8'), re = /window\.PP_BUILD='[^']*';/;
if (!re.test(html)) throw new Error('index.html has no PP_BUILD line');
fs.writeFileSync(file, html.replace(re, () => `window.PP_BUILD='${build}';`));
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ build }) + '\n');
console.log('build', build);
