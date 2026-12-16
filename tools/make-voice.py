"""Record the cast's voices (Microsoft neural voices via edge-tts 7.4.2 or newer; older ones get a 403) into ../voice.
   Natural pitch on purpose: Yan found a pitched-up voice babyish, then unnatural (12/14/2026).
   node voice-lines.js ../index.html lines.json     lists what the game says
   python make-voice.py lines.json [--force]        one mp3 per level + index.json {level:{text:[start,bytes,mouth,who]}}
   Lines already recorded are reused, so a rerun only records what changed. Use --force after changing the voice."""
import asyncio, json, os, re, sys
import edge_tts
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'voice')
VOICES = [('en-US-GuyNeural', '+0%'), ('en-GB-OliverNeural', '-4%'), ('en-US-EmmaNeural', '+0%')]  # the player's axolotl, Plonk, Plink
# said differently from what is on screen ({n} is the player's axolotl, whose name is never sent anywhere)
SPOKEN = [("I'm {n}!", "I'm your axolotl friend!"), ('It grows from p to ff.', 'It grows from soft to very loud.'),
          ('written p,', 'written with the letter P,'), ('written f,', 'written with the letter F,')]

def spoken(t):
    for a, b in SPOKEN: t = t.replace(a, b)
    t = t.replace('SHARP ♯', 'sharp').replace('FLAT ♭', 'flat').replace('♯', ' sharp').replace('♭', ' flat')
    t = re.sub(r'\b[A-G](?: [A-G])+\b', lambda m: ', '.join(m.group().split()), t)
    return re.sub(r"\b[A-Z]{2,}\b", lambda m: m.group().lower(), t)

# ---- mouth: what the lips do, timed to the words ----
# X rest, M lips shut (m b p), F lip on teeth (f v), L a little open (t d n s k l...), E wide (ee, ay), A big open (ah), O round (oh), U small round (oo, w)
SAY = dict(p.split('=') for p in '''oh=O label=LEMEL give=LEF favorite=FEFELEL machine=MALEL be=ME how=AU here=EL now=LAU shows=LOL grows=LOL follows=FALOL glowing=LOEL own=OL lower=LOU
    recipe=LELEME i'll=AEL i'm=AEM we=UE c's=LEL note's=LOL a=E b=ME c=LE d=LE e=E f=EF g=LE p=ME i=AE one=UAL two=LU three=LUE four=FOL five=FAEF six=LEL seven=LEFEL eight=EL
    ten=LEL the=LA to=LU too=LU together=LULELU do=LU does=LAL you=LU your=LOL yourself=LOLELF use=LUL uses=LULEL of=AF
    was=UAL what=UAL want=UAL watch=UAL water=UALU who=U whole=OL there=LEL their=LEL they=LE piano=MEALO pianists=MEALEL
    middle=MELL treble=LEML bubble=MAML bubbles=MAMLL little=LELL major=MELU minor=MAELU axolotl=ALOLALL italian=ELALL
    come=LAM coming=LAMEL some=LAM something=LAMLEL above=AMAF live=LEF lives=LEFL have=AF moves=MUFL moving=MUFEL move=MUF
    music=MLULEL musicians=MLULELL head=EL heartbeat=ALMEL hear=EL steady=LELE ready=LELE great=LEL learn=LUL many=MELE
    any=ELE anything=ELELEL are=AL scale=LEL word=UUL words=UUL work=UUL works=UUL forte=FOLLE adagio=ALALEO allegro=ALELO
    crescendo=LLELLO family=FAMLE families=FAMLEL octave=ALEF burritos=MULELOL bass=MEL base=MEL quarter=LOLU through=LLU
    rhythm=LELM sign=LAEL climb=LAEM lamb=LAM triad=LAEAL triads=LAEALL only=OLE over=OFU ode=OL both=MOL most=MOL hold=OL
    notes=LOL go=LO goes=LOL going=LOEL no=LO so=LO also=OLLO home=OM alone=ALOL full=FUL good=LUL look=LUL looking=LULEL
    why=UAE by=MAE my=MAE fly=FLAE try=LAE hi=AE find=FAEL behind=MEAEL kind=LAEL hide=AEL tiny=LAELE shout=LAUL
    become=MELAM becomes=MELAML before=MEFOL between=MELUEL below=MELO remember=LEMEMU alphabet=ALFAMEL letter=LELU
    letters=LELUL exact=ELALL change=LELL once=UAL been=MEL were=UU where=UEL other=ALU another=ALALU don't=LOL buns=MAL'''.split())
RULES = [(r'eigh|aigh', 'E'), (r'igh', 'AE'), (r'tion|sion|cian', 'LL'), (r'tch|ch|sh|th|ck|ng|gh|kn|wr', 'L'), (r'ph|ff|f|v', 'F'), (r'mb$|mm|bb|pp|[mbp]', 'M'), (r'a[lu]k|all|aw|au', 'OL'),
    (r'ar', 'AL'), (r'or|oar|oor', 'OL'), (r'[eiu]r', 'U'), (r'a(?=[^aeiouyrw]e(s|d)?$)', 'E'), (r'i(?=[^aeiouyr]e(s|d)?$)', 'AE'), (r'o(?=[^aeiouyr]e(s|d)?$)', 'O'), (r'u(?=[^aeiouyr]e(s|d)?$)', 'U'),
    (r'e(?=$)', ''), (r'ed$', 'L'), (r'es$', 'L'), (r'ee|ea|ey|ie|ei', 'E'), (r'ai|ay', 'E'), (r'oo|ue|ew|ui', 'U'), (r'ow$|oa|oe', 'O'), (r'ow|ou', 'AU'), (r'oi|oy', 'OE'), (r'qu', 'LU'), (r'wh?', 'U'),
    (r'y$', 'E'), (r'[aou]', 'A'), (r'[ei]', 'E'), (r'h|\'', ''), (r'.', 'L')]
def shapes(w):
    w = re.sub(r"[^a-z0-9']", '', w.lower()); w = {'0': 'zero', '1': 'one', '2': 'two', '3': 'three', '4': 'four', '5': 'five', '6': 'six', '7': 'seven', '8': 'eight', '10': 'ten'}.get(w, w)
    if w in SAY: return SAY[w]
    o, i = '', 0
    while i < len(w):
        for p, k in RULES:
            m = re.compile(p).match(w, i)
            if m and m.end() > i: o += k; i = m.end(); break
    return re.sub(r'(.)\1+', r'\1', o) or 'L'
WEIGHT = dict(L=.7, M=.8, F=.8, U=1.2, E=1.6, O=1.8, A=1.8)
def mouth(words):
    """[(start ms, length ms, word)] -> 'X12M6E14...': each shape and how long it holds, in hundredths of a second"""
    at, o = 0, []
    def put(k, until):
        nonlocal at
        n = round(until / 10) - at
        if n > 0: o.append(f'{k}{n}'); at += n
    for i, (t, d, w) in enumerate(words):
        if t - at * 10 > 70: put('X', t)
        s = shapes(w); tot = sum(WEIGHT[c] for c in s); u = t
        for c in s: u += d * WEIGHT[c] / tot; put(c, u)
    o.append('X1'); return ''.join(o)

async def record(sem, key):
    t, who = key; voice, rate = VOICES[who]
    async with sem:
        for k in range(5):
            try:
                b, ws = b'', []
                async for c in edge_tts.Communicate(spoken(t), voice, rate=rate, boundary='WordBoundary').stream():
                    if c['type'] == 'audio': b += c['data']
                    elif c['type'] == 'WordBoundary': ws.append((c['offset'] / 1e4, c['duration'] / 1e4, c['text']))
                if len(b) > 1500 and ws: return key, (b, mouth(ws))
            except Exception as e: print('retry', repr(e)[:100])
            await asyncio.sleep(3 * (k + 1))
    return key, None

async def main():
    sets = json.load(open(sys.argv[1], encoding='utf-8')); have = {}; ix = os.path.join(OUT, 'index.json')
    if os.path.exists(ix) and '--force' not in sys.argv:
        for lv, m in json.load(open(ix, encoding='utf-8')).items():
            d = open(os.path.join(OUT, lv + '.mp3'), 'rb').read()
            for t, (a, n, *mo) in m.items():
                if len(mo) == 2: have[t, mo[1]] = (d[a:a + n], mo[0])
    need = sorted({(t, w) for v in sets.values() for t, w in v.items()} - have.keys()); sem = asyncio.Semaphore(2)
    for t, b in await asyncio.gather(*[record(sem, t) for t in need]):
        if b is None: sys.exit(f'could not record: {t}')
        have[t] = b
    os.makedirs(OUT, exist_ok=True); index = {}; size = 0
    for lv, lines in sets.items():
        index[lv] = {}; pack = b''
        for t, w in lines.items(): b, mo = have[t, w]; index[lv][t] = [len(pack), len(b), mo, w]; pack += b
        open(os.path.join(OUT, lv + '.mp3'), 'wb').write(pack); size += len(pack)
    json.dump(index, open(ix, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(need)} recorded, {len(have) - len(need)} reused, {len(sets)} packs, {size / 1e6:.1f} MB')
asyncio.run(main())
