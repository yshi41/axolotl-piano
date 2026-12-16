/* List every line the axolotl says, level by level: node voice-lines.js <page.html> <out.json>
   Output: {level:{line:who}}; who is 0 the player's axolotl, 1 Plonk, 2 Plink. They take turns in a lesson; one of them asks a level's questions and another gives the hints.
   Runs the page in headless Chrome and draws each level's questions many times, so the random ones all turn up. */
const fs = require('fs'), path = require('path'), os = require('os');
const puppeteer = require('../../math-shooters/test/node_modules/puppeteer-core');
(async () => {
  const src = fs.readFileSync(process.argv[2], 'utf8'), at = src.lastIndexOf('}\n</script>');
  if (at < 0) throw Error('end of the game script not found');
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'axo-')), 'page.html');
  fs.writeFileSync(tmp, src.slice(0, at) + ';window.__v={LV,KB}\n' + src.slice(at));
  const br = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const p = await br.newPage(); await p.goto('file:///' + tmp.replace(/\\/g, '/'));
  const out = await p.evaluate(() => {
    const { LV, KB } = window.__v, o = {};
    LV.forEach((L, li) => {
      const who = {}, set = w => ({ add: t => { if (t && !(t in who)) who[t] = w; } }), n = L.rounds || 8, s = set((li + 1) % 3), ask = set(li % 3);
      L.teach.forEach((t, i) => set(i % 3).add(t[0])); [KB.lo, KB.hi] = L.range;
      for (let r = 1; r <= n; r++) for (let k = 0; k < 1500; k++) {
        const q = L.gen(r);
        if (L.mode != 'catch' && L.mode != 'rhythm') ask.add(q.say);
        if (typeof q.hint == 'string') s.add(q.hint);
        if (L.mode == 'catch') s.add(`It floated away! That was ${q.nm}. Here is where it lives.`);
        if (L.mode == 'seq' && k < 3) q.notes.forEach((m, i) => s.add(q.wrong ? q.wrong(i, m) : `Look for ${q.names[i]}!`));
        if (q.all) for (let i = 1; i < q.all.length; i++) s.add(`${i} found! Keep looking.`);
        if (L.mode == 'rhythm' && k < 3) {
          ask.add('Press Start. I count 1, 2, 3, 4, then you tap each note!'); s.add('Ready for the next rhythm?'); s.add('Just one tap for each note. Try again!');
          s.add('Good try! Rhythm takes practice. Let\'s swim on to the next one.');
          for (let i = 0; i < q.pat.length; i++) s.add(`You got ${i} of ${q.pat.length}. Press Listen to hear it, then Start to try again!`);
        }
      }
      if (L.mode == 'catch') ask.add('Catch the bubble before it sinks!');
      o[L.id] = who;
    });
    o.free = { "Play anything! I'll show you each note's name and where it lives on the staff.": 0 };
    return o;
  });
  await br.close(); fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
  console.log(Object.keys(out).length, 'sets,', new Set(Object.values(out).flatMap(m => Object.entries(m).map(String))).size, 'different lines');
})().catch(e => { console.error(e); process.exit(1) });
