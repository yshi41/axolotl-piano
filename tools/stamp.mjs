/* Marks a new version of the game: writes the same stamp into index.html (window.PP_BUILD) and version.json.
   A device that has the page open compares the two and loads the new copy when nobody is in the middle of a level.
   Also writes the offline worker (sw.js): the build, and the list of piano and voice recordings with a stamp of
   their contents, so a device downloads them again only when one of them changed.
   Run before publishing:  node tools/stamp.mjs */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const d = new Date(), two = n => String(n).padStart(2, '0');
const build = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
const file = path.join(root, 'index.html'), html = fs.readFileSync(file, 'utf8'), re = /window\.PP_BUILD='[^']*';/;
if (!re.test(html)) throw new Error('index.html has no PP_BUILD line');
fs.writeFileSync(file, html.replace(re, () => `window.PP_BUILD='${build}';`));
const vm = html.match(/window\.PP_VERSION='([0-9]+\.[0-9]+)';/); if (!vm) throw new Error('index.html has no PP_VERSION line');
fs.writeFileSync(path.join(root, 'version.json'), JSON.stringify({ build, version: vm[1] }) + '\n');
/* the offline worker */
const media = ['piano', 'voice'].flatMap(dir => fs.readdirSync(path.join(root, dir)).filter(f => /\.(mp3|json)$/.test(f)).sort().map(f => `${dir}/${f}`));
const h = crypto.createHash('sha256'); media.forEach(f => { h.update(f); h.update(fs.readFileSync(path.join(root, f))); });
const swf = path.join(root, 'sw.js'); let sw = fs.readFileSync(swf, 'utf8');
for (const [k, v] of [['BUILD', `'${build}'`], ['MEDIA_V', `'${h.digest('hex').slice(0, 12)}'`], ['MEDIA', JSON.stringify(media)]]) {
  const r = new RegExp(`^const ${k} = .*;$`, 'm'); if (!r.test(sw)) throw new Error('sw.js has no ' + k + ' line'); sw = sw.replace(r, () => `const ${k} = ${v};`);
}
fs.writeFileSync(swf, sw);
console.log('version', vm[1], '· build', build, '·', media.length, 'recordings for offline');
