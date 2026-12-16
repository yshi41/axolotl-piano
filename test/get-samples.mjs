/* Fetch the real recordings the ear is tested on (about 190 MB, kept out of the repo in test/samples/).
   Piano: University of Iowa Musical Instrument Samples, a Steinway, every key at three loudnesses; only the first
          four seconds of each file are taken. https://theremin.music.uiowa.edu/MISpiano.html
   Speech: Open Speech Repository, Harvard sentences. https://www.voiptroubleshooter.com/open_speech/
   Run:  node test/get-samples.mjs */
import { mkdirSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), jobs = [];
const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
for (const dyn of ['pp', 'mf', 'ff']) for (let m = 21; m <= 108; m++) {
  const f = `Piano.${dyn}.${NAMES[m % 12]}${Math.floor(m / 12) - 1}.aiff`;
  jobs.push({ url: 'https://theremin.music.uiowa.edu/sound%20files/MIS/Piano_Other/piano/' + f, to: here + 'samples/iowa/' + f, range: 'bytes=0-699999', magic: 'FORM' });
}
for (const n of ['0010', '0011', '0012', '0013', '0014', '0030', '0031', '0032', '0034', '0035', '0057', '0059', '0060', '0061']) {
  const f = `OSR_us_000_${n}_8k.wav`; jobs.push({ url: 'https://www.voiptroubleshooter.com/open_speech/american/' + f, to: here + 'samples/osr/' + f, magic: 'RIFF' });
}
mkdirSync(here + 'samples/iowa', { recursive: true }); mkdirSync(here + 'samples/osr', { recursive: true });
let got = 0, had = 0, missing = 0;
async function one(j) {
  if (existsSync(j.to) && statSync(j.to).size > 10000) { had++; return; }
  try {
    const r = await fetch(j.url, j.range ? { headers: { Range: j.range } } : {}); if (!r.ok) { missing++; return; }      /* three of the softest lowest keys are not on the server */
    const b = Buffer.from(await r.arrayBuffer()); if (b.toString('latin1', 0, 4) !== j.magic) { missing++; return; }
    writeFileSync(j.to, b); got++;
  } catch (e) { missing++; console.log('could not fetch ' + j.url + ': ' + e.message); }
}
const queue = jobs.slice(); await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await one(queue.shift()); }));
console.log(`fetched ${got}, already here ${had}, not available ${missing}`);
