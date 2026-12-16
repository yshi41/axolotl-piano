/* Axolotl Piano Pond: the ear.
   Listens to a real piano through the microphone and says which key was struck.

   One file, three uses:
     in the page        <script src="ear.js"> gives window.PondEar (microphone, worklet, events)
     as audio worklet   audioWorklet.addModule('ear.js') registers the 'pond-ear' processor
     in Node            require('./ear.js') gives the core, for the tests in test/

   How it decides (README.md, "How the ear works", has the long version):
     1. A strike is a sudden rise in the spectrum (spectral flux) above the room's noise.
     2. The spectrum from just before the strike is taken away, so a note that is still ringing does not count again.
     3. Every piano key is scored against what is left: how much of the new sound its overtones explain (E), how many
        of its expected overtones are there (H), how little sound lies between them (V) and how close it is to pitch.
        The octave below fails H, the octave or twelfth above fails E.
     4. The same key has to win twice before it is reported; otherwise the ear says nothing.
     5. The game's own sound comes in as a second input. Whatever part of the microphone's spectrum it explains is
        masked, so the axolotl's voice and demo notes are never taken for the player's piano. */
(function (root) {
'use strict';

function makeCore() {
  const TAU = 2 * Math.PI;

  /* ---- FFT (radix 2) with a Hann window, reading straight from a ring buffer ---- */
  class FFT {
    constructor(n) {
      this.n = n; const bits = Math.round(Math.log2(n));
      this.rev = new Uint32Array(n);
      for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); this.rev[i] = r; }
      this.cos = new Float32Array(n / 2); this.sin = new Float32Array(n / 2);
      for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(TAU * i / n); this.sin[i] = Math.sin(TAU * i / n); }
      this.win = new Float32Array(n); for (let i = 0; i < n; i++) this.win[i] = 0.5 - 0.5 * Math.cos(TAU * i / n);
      this.re = new Float32Array(n); this.im = new Float32Array(n);
    }
    /* out[k], k = 0..n/2: amplitude of each bin, scaled so a steady sine of amplitude 1 reads 1 at its peak */
    mag(ring, rmask, start, out) {
      const n = this.n, re = this.re, im = this.im, rev = this.rev, win = this.win, cs = this.cos, sn = this.sin;
      for (let i = 0; i < n; i++) { const j = rev[i]; re[j] = start + i < 0 ? 0 : ring[(start + i) & rmask] * win[i]; im[j] = 0; }
      for (let size = 2; size <= n; size <<= 1) {
        const half = size >> 1, step = n / size;
        for (let i = 0; i < n; i += size) {
          for (let j = 0, k = 0; j < half; j++, k += step) {
            const a = i + j, b = a + half, wr = cs[k], wi = -sn[k];
            const tr = re[b] * wr - im[b] * wi, ti = re[b] * wi + im[b] * wr;
            re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
          }
        }
      }
      const sc = 4 / n, h = n >> 1;
      for (let k = 0; k <= h; k++) out[k] = Math.sqrt(re[k] * re[k] + im[k] * im[k]) * sc;
    }
  }

  /* how stiff a piano's strings typically are, key by key (B): overtone k sounds at k*f*sqrt(1+B*k*k) */
  const B_AT = [[21, 3e-4], [36, 1e-4], [48, 1.6e-4], [60, 4e-4], [72, 1.1e-3], [84, 3e-3], [96, 7e-3], [108, 1.5e-2]];
  function stiffness(m) {
    if (m <= B_AT[0][0]) return B_AT[0][1];
    for (let i = 1; i < B_AT.length; i++) if (m <= B_AT[i][0]) {
      const [m0, b0] = B_AT[i - 1], [m1, b1] = B_AT[i], x = (m - m0) / (m1 - m0);
      return Math.exp(Math.log(b0) * (1 - x) + Math.log(b1) * x);
    }
    return B_AT[B_AT.length - 1][1];
  }
  /* tuners stretch the two ends of a piano: a little flat in the bass, sharp in the treble (cents) */
  function stretch(m) {
    if (m < 48) return -25 * Math.pow((48 - m) / 27, 1.5);
    if (m > 72) return 30 * Math.pow((m - 72) / 36, 1.5);
    return 0;
  }

  const DEFAULTS = {
    keyLo: 21, keyHi: 108,      /* A0 to C8 */
    a4: 440,                    /* concert pitch */
    delta: 0,                   /* how far this piano sits from it, in cents (learned) */
    transpose: 0,               /* whole semitones this piano sounds away from its keys (-1: tuned a half step low) */
    track: true,                /* follow small tuning drift while playing */
    fLo: 90,                    /* overtones below this are not required: small microphones do not carry them */
    partHi: 5000,               /* overtones above this are not looked for */
    peakHi: 6000,
    confMin: 0.42,              /* least confidence to report a key */
    rival: 1.25,                /* how far it must beat any unrelated key */
    relative: 1.1,              /* how far it must beat its octaves and twelfths */
    wait: 0.35,                 /* seconds after a strike before giving up */
    waitDuck: 0.6,              /* the same while the game is sounding */
    gateDb: 6,                 /* a strike must stand this far above the room's noise */
    gateAbs: 0.001,             /* and above this level (about -60 dB) */
    fluxMin: 4,
    fluxSure: 12, upMin: 0.15,  /* a sure strike is this sudden and this broad; a weaker one is listened to more warily */
    fluxK: 1.5,
    decMax: 0.7,                /* the fastest fade credited to what was ringing (log power per quarter window); 0 = assume it rings on */
    preK: 1.4,                  /* how much of what was ringing before the strike is taken away (as power) */
    newMin: 0.04,               /* new sound must be at least this share of what was already ringing */
    heldGap: 0.07,              /* seconds between the look that named a note and the second look that checks it held still */
    talkNo: 2, talkPair: 3,     /* this many sounds that were no piano within talkPair seconds: somebody is talking */
    babble: 3, babbleSpan: 1,   /* or this many sudden sounds that were no note at all within babbleSpan seconds (0 = off) */
    talkHold: 6,                /* then for this many seconds only notes the second look is sure of count */
    driftSure: 6, driftMax: 18, /* cents the pitch may move between the two looks: under driftSure it held still; up to driftMax is what a piano's own strings can do */
    growMax: 2.5, goneMin: 0.02, /* the sound may not swell by more than this (power); under goneMin it had already gone */
    stiffSpan: 6, stiffLo: 0.3, stiffHi: 2.6,      /* stiffness is judged when the overtones heard should spread at least stiffSpan cents; a string shows between stiffLo and stiffHi of its key's usual stiffness */
    relMin: 0.1,                /* a weak strike on an overtone key of a note still ringing must be at least this strong next to that note */
    after: 0.1,                 /* the same key again within a second and a half must be at least this strong (as power) next to the first */
    thin: 0.25,                 /* how much an overtone counts when it is missing above the highest one heard (soft notes have few) */
    echoMargin: 4               /* a bin is the game's own sound when the echo explains at least 1/echoMargin of it */
  };
  const REL = [12, 19, 24, 28, 31];          /* octave, twelfth, two octaves ... : keys that share overtones */

  class EarCore {
    constructor(fs, opts) {
      this.fs = fs; this.o = Object.assign({}, DEFAULTS, opts || {});
      const N1 = this.N1 = Math.pow(2, Math.max(7, Math.round(Math.log2(fs * 1024 / 48000))));
      this.H = N1 / 4;
      this.sizes = [N1, 2 * N1, 4 * N1, 8 * N1];
      this.fft = this.sizes.map(n => new FFT(n));
      this.post = this.sizes.map(n => new Float32Array(n / 2 + 1));
      this.pre = this.sizes.map(n => new Float32Array(n / 2 + 1));     /* just before the current strike */
      this.preEp = this.sizes.map(n => new Float32Array(n / 2 + 1));   /* just before the game started sounding */
      this.old = this.sizes.map(n => new Float32Array(n / 2 + 1));     /* what was still ringing, as it would sound in the window being judged */
      this.dec = this.sizes.map(n => new Float32Array(n / 2 + 1));     /* how fast what was ringing was already dying away (log power per quarter window) */
      this.R = 32 * N1; this.rm = this.R - 1;
      this.ring = new Float32Array(this.R); this.rring = new Float32Array(this.R);
      this.n = 0; this.frame = 0; this.ev = [];
      const nb = this.nb = N1 / 2 + 1;
      this.X1 = new Float32Array(nb); this.R1 = new Float32Array(nb);
      this.L0 = new Float32Array(nb); this.L1 = new Float32Array(nb); this.L2 = new Float32Array(nb);
      /* strike detection */
      this.nu = new Float32Array(64); this.fh = new Float32Array(64); this.fa = new Float32Array(64); this.eh = new Float32Array(64); this.fe = new Float64Array(64);
      this.lastOnset = -1e9; this.noise = 0; this.eSm = 0; this.minCur = Infinity; this.mins = new Float64Array(60).fill(Infinity); this.minI = 0; this.minN = 0;
      this.med = new Float32Array(32); this.rfE = new Float64Array(96); this.rfH = new Float64Array(96);
      /* the game's own sound */
      this.RH = 128; this.rhist = []; this.rhR = []; this.rhI = []; for (let i = 0; i < this.RH; i++) { this.rhist.push(new Float32Array(nb)); this.rhR.push(new Float32Array(nb)); this.rhI.push(new Float32Array(nb)); }
      this.Xr = new Float32Array(nb); this.Xi = new Float32Array(nb); this.Srr = new Float64Array(nb); this.Sr = []; this.Si = []; for (let l = 0; l < 4; l++) { this.Sr.push(new Float64Array(nb)); this.Si.push(new Float64Array(nb)); }
      this.cohN = 0; this.h2all = 0; this.noEcho = false; this.hushN = 0; this.hushLoud = 0; this.actRun = 0; this.actRing = new Uint8Array(94);
      this.rAct = new Uint8Array(this.RH);
      this.rsel = new Float32Array(nb); this.echo = new Float32Array(nb); this.mask = new Uint8Array(nb);
      this.MH = 64; this.mhist = []; for (let i = 0; i < this.MH; i++) this.mhist.push(new Uint8Array(nb));
      this.pool = new Uint8Array(nb); this.poolC = new Uint16Array(nb);
      const NBAND = this.NBAND = 24, df = fs / N1;
      this.band = new Uint8Array(nb);
      for (let k = 0; k < nb; k++) { const f = Math.max(60, k * df); this.band[k] = Math.max(0, Math.min(NBAND - 1, Math.floor(NBAND * Math.log(f / 60) / Math.log(9000 / 60)))); }
      this.h2 = new Float64Array(NBAND).fill(-1); this.bx = new Float64Array(NBAND); this.br = new Float64Array(NBAND);
      this.trusted = false; this.lastRef = -1e9; this.refOn = false; this.epMasked = false; this.snapQ = []; this.late = 0;
      this.delay = -1; this.dStreak = 0; this.dLast = -9; this.dGone = 0; this.NL = 96; this.sel = []; for (let k = Math.ceil(300 / df); k * df < Math.min(5000, fs * 0.45); k += 3) this.sel.push(k); this.nSel = this.sel.length;
      this.cR = new Float64Array(this.NL * this.nSel); this.cI = new Float64Array(this.NL * this.nSel); this.cN = new Float64Array(this.NL * this.nSel); this.lagM = new Float64Array(this.NL); this.lagS = new Float64Array(this.NL); this.lagN = 0;
      this.hk = new Float32Array(nb).fill(-1); this.bandN = new Float32Array(NBAND); for (let k = 2; k < nb; k++) this.bandN[this.band[k]]++;
      this.lastNote = -1e9; this.lastKey = -1; this.lastS0 = -1e9; this.lastPw = 0; this.rk = new Int16Array(6).fill(-99); this.rs = new Float64Array(6).fill(-1e12); this.rp = new Float64Array(6); this.rq = 0;
      /* keys */
      this.f1 = new Float32Array(128); this.B = new Float32Array(128);
      for (let m = 0; m < 128; m++) { this.f1[m] = 440 * Math.pow(2, (m - 69) / 12) * Math.pow(2, stretch(m) / 1200); this.B[m] = stiffness(m); }
      this.fmin = this.sizes.map((n, i) => (i === 3 ? 1.12 : 1.35) * 4 * fs / n);
      this.conf = new Float32Array(128); this.kE = new Float32Array(128); this.kH = new Float32Array(128); this.kR = new Float32Array(128); this.kV = new Float32Array(128); this.kDef = new Uint8Array(128);
      this.pf = new Float32Array(200); this.pa = new Float32Array(200); this.pe = new Float32Array(200); this.stamp = new Int32Array(200); this.sortBuf = new Float32Array(160); this.stampId = 0;
      this.tmpF = new Float32Array(12); this.tmpA = new Float32Array(12); this.tmpP = new Int32Array(12); this.tmpK = new Int32Array(12); this.misW = new Float32Array(12); this.misK = new Int32Array(12);
      this.expected = null; this.cur = null; this.hold = null; this.talkUntil = -1; this.talkOn = false; this.lastNo = -1e12; this.gu = new Float64Array(8).fill(-1e12); this.gq = 0; this.preTot = 0; this.hP = new Int32Array(16); this.hA = new Float32Array(16); this.hD = new Float32Array(16); this.hF = new Float64Array(16); this.hPh = new Float64Array(16); this.hPh2 = new Float64Array(16); this.hX = new Float64Array(16); this.hY = new Float64Array(16); this.hS = new Float64Array(80); this.lvl = 0; this.blockTime = 0; this.blockStart = 0;
      this.setTuning(this.o);
    }

    setTuning(t) {
      if (t.a4 != null) this.o.a4 = t.a4; if (t.delta != null) this.o.delta = t.delta; if (t.transpose != null) this.o.transpose = t.transpose;
      this.tune = (this.o.a4 / 440) * Math.pow(2, this.o.transpose / 12 + this.o.delta / 1200);
    }
    /* keys that would be a right answer just now (or null). Used to settle a tie between octaves, and these keys are told
       at once while any other key waits for the second look. */
    setExpected(list) { this.expected = list && list.length ? new Set(list) : null; }
    time(s) { return this.blockTime + (s - this.blockStart) / this.fs; }

    /* feed samples: mic and ref (the game's own output, or null) are the same length; blockTime is the audio
       clock at mic[0]. Returns the events that came out of them (the array is reused). */
    push(mic, ref, blockTime) {
      const ev = this.ev; ev.length = 0;
      this.blockTime = blockTime || 0; this.blockStart = this.n;
      const H1 = this.H - 1, ring = this.ring, rring = this.rring, rm = this.rm;
      for (let i = 0; i < mic.length; i++) {
        const p = this.n & rm; ring[p] = mic[i]; rring[p] = ref ? ref[i] : 0; this.n++;
        if ((this.n & H1) === 0 && this.n >= this.N1) this.hop();
        if ((this.n & 127) === 0) this.work();
      }
      return ev;
    }

    /* ---------- every hop: spectrum, the game's echo, strike detection ---------- */
    hop() {
      const N1 = this.N1, nb = this.nb, t = this.frame++, o = this.o, ring = this.ring, rring = this.rring, rm = this.rm;
      let eM = 0, eR = 0;
      for (let i = this.n - N1; i < this.n; i++) { const a = ring[i & rm], b = rring[i & rm]; eM += a * a; eR += b * b; }
      eM /= N1; eR /= N1;
      this.fft[0].mag(ring, rm, this.n - N1, this.X1);
      const X = this.X1, F0 = this.fft[0], Xr = this.Xr, Xi = this.Xi, hist = this.rhist[t % this.RH], refNow = eR > 1e-8;
      for (let k = 0; k < nb; k++) { Xr[k] = F0.re[k]; Xi[k] = F0.im[k]; }
      if (refNow) { const hr = this.rhR[t % this.RH], hi = this.rhI[t % this.RH]; F0.mag(rring, rm, this.n - N1, this.R1); for (let k = 0; k < nb; k++) { hist[k] = this.R1[k] * this.R1[k]; hr[k] = F0.re[k]; hi[k] = F0.im[k]; } this.lastRef = t; }
      else hist.fill(0);
      this.rAct[t % this.RH] = refNow ? 1 : 0;
      const tail = Math.ceil(0.15 * this.fs / this.H) + (this.delay >= 0 ? this.delay : this.noEcho ? 0 : Math.ceil(0.3 * this.fs / this.H)), recent = t - this.lastRef <= tail + Math.ceil(0.25 * this.fs / this.H);
      const on = t - this.lastRef <= tail;
      if (on && !this.refOn) { this.snapQ = [0, 1, 2, 3]; this.snapAt = this.n; this.epMasked = false; }        /* the game starts sounding */
      if (!on && this.refOn && this.epMasked && !this.cur) this.late = this.n;                                    /* it has stopped: look again */
      this.refOn = on;

      /* what the game's sound should look like at the microphone.
         The echo is whatever part of the microphone's spectrum keeps in step with the game's own output (a piano does not),
         so its strength is learned from the two spectra multiplied together and averaged: the player's notes average away. */
      const mask = this.mask, echo = this.echo, rsel = this.rsel, RH = this.RH;
      if (this.delay >= 0 && !this.cur) {
        const f0 = t - this.delay;
        if (f0 >= 0 && t - f0 < RH - 4 && this.rAct[f0 % RH]) {
          const lam = 0.997, sc2 = 16 / (N1 * N1), R0 = this.rhist[f0 % RH], Srr = this.Srr;
          for (let k = 0; k < nb; k++) Srr[k] = lam * Srr[k] + R0[k];
          for (let l = 0; l < 4; l++) {
            const f = f0 + 1 - l, Sr = this.Sr[l], Si = this.Si[l];
            if (f < 0 || f > t || !this.rAct[f % RH]) { for (let k = 0; k < nb; k++) { Sr[k] *= lam; Si[k] *= lam; } continue; }
            const Rr = this.rhR[f % RH], Ri = this.rhI[f % RH];
            for (let k = 0; k < nb; k++) { Sr[k] = lam * Sr[k] + sc2 * (Xr[k] * Rr[k] + Xi[k] * Ri[k]); Si[k] = lam * Si[k] + sc2 * (Xi[k] * Rr[k] - Xr[k] * Ri[k]); }
          }
          this.cohN = lam * this.cohN + 1;
          if ((t & 3) === 0) {
            const num = this.bx, den = this.br; num.fill(0); den.fill(0); let nT = 0, dT = 0;
            for (let k = 2; k < nb; k++) { const b = this.band[k], s = Srr[k]; if (s < 1e-16) continue; let p = 0; for (let l = 0; l < 4; l++) p += this.Sr[l][k] * this.Sr[l][k] + this.Si[l][k] * this.Si[l][k]; num[b] += p / s; den[b] += s; }
            for (let b = 0; b < this.NBAND; b++) { nT += num[b]; dT += den[b]; }
            for (let b = 0; b < this.NBAND; b++) this.h2[b] = den[b] > 1e-3 * dT ? num[b] / den[b] : -1;
            for (let k = 2; k < nb; k++) { const b = this.band[k], s = Srr[k]; if (s < 0.05 * den[b] / this.bandN[b] || s < 1e-16) { this.hk[k] = -1; continue; } let p = 0; for (let l = 0; l < 4; l++) p += this.Sr[l][k] * this.Sr[l][k] + this.Si[l][k] * this.Si[l][k]; this.hk[k] = p / (s * s); }
            this.h2all = dT > 0 ? nT / dT : 0;
          }
          if (!this.trusted && this.cohN >= 150) { this.trusted = true; this.noEcho = false; }
        }
      }
      /* nothing comes back at all (headphones): the game sounded for three seconds and the room stayed as quiet as before */
      this.actRun += (refNow && eR > 1e-5 ? 1 : 0) - this.actRing[t % 94]; this.actRing[t % 94] = refNow && eR > 1e-5 ? 1 : 0;
      if (this.delay < 0 && !this.noEcho && this.actRun >= 75) {
        /* the game has been sounding steadily for half a second and the room is as quiet as ever: every such moment is proof */
        if (eM <= Math.max((this.noise || 0) * Math.pow(10, o.gateDb / 10), o.gateAbs * o.gateAbs)) { if (++this.hushN >= Math.ceil(1.5 * this.fs / this.H)) this.noEcho = true; }
      }
      if (recent) {
        rsel.fill(0);
        const lo = this.delay >= 0 ? this.delay - 1 : 0, hi = this.delay >= 0 ? this.delay + 2 : 64;
        for (let l = lo; l <= hi; l++) { const f = t - l; if (f < 0 || !this.rAct[f % RH]) continue; const h = this.rhist[f % RH]; for (let k = 0; k < nb; k++) if (h[k] > rsel[k]) rsel[k] = h[k]; }
        const open = this.noEcho && this.delay < 0, sure = this.trusted && this.delay >= 0;
        for (let k = 0; k < nb; k++) {
          const hb0 = this.h2[this.band[k]], hb = hb0 >= 0 ? Math.max(hb0, 0.25 * this.h2all) : this.h2all, h2 = this.hk[k] >= 0 ? Math.max(this.hk[k], 0.5 * hb) : hb;
          const e = sure ? h2 * (rsel[k] + 0.01 * (rsel[k >> 1] + rsel[(k / 3) | 0])) : 0;
          echo[k] = Math.max(e, 0.95 * echo[k]);
          mask[k] = open ? 0 : !sure || echo[k] * o.echoMargin > X[k] * X[k] ? 1 : 0;
        }
      } else { for (let k = 0; k < nb; k++) { echo[k] *= 0.95; mask[k] = 0; } }
      this.mhist[t % this.MH].set(mask);

      if (t - this.lastRef < this.NL) { this.lagStep(t, Xr, Xi); if ((t & 31) === 31) this.findDelay(); }

      if (this.talkOn && this.n >= this.talkUntil) { this.talkOn = false; this.ev.push({ type: 'talk', on: false, t: this.time(this.n) }); }

      /* strike detection */
      const L0 = this.L0, L2 = this.L2, df = this.fs / N1, kLo = Math.max(2, Math.round(80 / df)), kHi = Math.min(nb - 2, Math.round(5000 / df));
      let flux = 0, fluxAll = 0, nUp = 0;
      for (let k = kLo - 1; k <= kHi + 1; k++) L0[k] = Math.log(1 + 2000 * X[k]);
      for (let k = kLo; k <= kHi; k++) {
        const p = Math.max(L2[k - 1], L2[k], L2[k + 1]), d = L0[k] - p;
        if (d > 0) { fluxAll += d; if (!mask[k]) { flux += d; if (d > 0.3) nUp++; } }
      }
      this.L2 = this.L1; this.L1 = L0; this.L0 = L2;
      const i0 = t & 63; this.nu[i0] = nUp; this.fh[i0] = flux; this.fa[i0] = fluxAll; this.eh[i0] = eM; this.fe[i0] = this.n;

      /* the room's noise: the quietest second of the last minute */
      this.eSm += 0.2 * (eM - this.eSm);
      if (this.eSm < this.minCur) this.minCur = this.eSm;
      if (++this.minN >= Math.ceil(1.0 * this.fs / this.H)) { this.mins[this.minI++ % 60] = this.minCur; this.minCur = Infinity; this.minN = 0; let mn = this.eSm; for (let i = 0; i < 60; i++) if (this.mins[i] < mn) mn = this.mins[i]; this.noise = mn; }
      this.lvl = eM;
      if ((t & 7) === 0) this.ev.push({ type: 'level', rms: Math.sqrt(eM), noise: Math.sqrt(this.noise || 0), game: on, trusted: this.trusted, noEcho: this.noEcho, talk: this.talkOn, delay: this.delay < 0 ? -1 : this.delay * this.H / this.fs, delta: o.delta });

      if (t < 6) return;
      const c = this.fh[(t - 2) & 63], cA = this.fa[(t - 2) & 63];
      const peak = (h, v) => v >= h[(t - 3) & 63] && v >= h[(t - 4) & 63] && v > h[(t - 1) & 63] && v >= h[t & 63];
      const thr = h => { const m = this.med; for (let i = 0; i < 28; i++) m[i] = h[(t - 3 - i) & 63]; const s = Array.prototype.slice.call(m, 0, 28).sort((a, b) => a - b); return o.fluxMin + o.fluxK * s[14]; };
      const loud = Math.max(this.eh[(t - 2) & 63], this.eh[(t - 1) & 63], eM) >= Math.max((this.noise || 0) * Math.pow(10, o.gateDb / 10), o.gateAbs * o.gateAbs);
      const gap = t - 2 - this.lastOnset >= Math.ceil(0.06 * this.fs / this.H);
      const up = Math.max(this.nu[(t - 3) & 63], this.nu[(t - 2) & 63], this.nu[(t - 1) & 63]);
      const rise = Math.max(this.eh[(t - 2) & 63], this.eh[(t - 1) & 63], eM) / (Math.min(this.eh[(t - 5) & 63], this.eh[(t - 6) & 63]) + 1e-12);
      if (peak(this.fh, c) && loud && gap && c > thr(this.fh)) {
        if (this.cur && !this.cur.late && this.fe[(t - 2) & 63] - this.cur.s0 < 0.09 * this.fs && c < 2 * this.cur.flux) return;      /* the same strike, still arriving */
        const s0 = this.refine(this.fe[(t - 2) & 63]);
        this.lastOnset = t - 2;
        if (this.hold && s0 < this.hold.st2 + 1.25 * this.sizes[this.hold.i]) { this.heldOut(this.hold, null, 0, 0); this.hold = null; }      /* the next note came first */
        if (this.cur) this.giveUp(this.cur);
        this.cur = this.newStrike(s0, c, false); this.cur.weak = !(c >= o.fluxSure && up >= o.upMin * (kHi - kLo + 1));
        this.ev.push({ type: 'onset', s: s0, t: this.time(s0), game: on, flux: c, thr: thr(this.fh), up, rise });
        if (on) { this.ev.push({ type: 'duck', s: s0, t: this.time(s0) }); this.cur.deadline = s0 + Math.round(o.waitDuck * this.fs); }
      } else if (on && peak(this.fa, cA) && loud && cA > thr(this.fa)) this.epMasked = true;
    }

    newStrike(s0, flux, late) {
      return { s0, a: s0 + Math.round(0.010 * this.fs), flux, late, j: [0, 0, 0, 0], last: [null, null, null, null], preOK: [0, 0, 0, 0], deadline: s0 + Math.round(this.o.wait * this.fs), best: 0, deferred: false };
    }

    /* the exact sample a strike began, from the raw waveform (e = end of the frame where the flux peaked) */
    refine(e) {
      const fs = this.fs, b = Math.max(8, Math.round(0.002 * fs)), r0 = e - this.N1 - Math.round(0.02 * fs), nbk = Math.min(96, Math.floor((e - r0) / b)), ring = this.ring, rm = this.rm, en = this.rfE, hi = this.rfH;
      let emax = 0;
      for (let i = 0; i < nbk; i++) { let s1 = 0, s2 = 0; const st = r0 + i * b; for (let k = 0; k < b; k++) { const p = st + k; if (p < 1) continue; const v = ring[p & rm], d = v - ring[(p - 1) & rm]; s1 += v * v; s2 += d * d; } en[i] = s1; hi[i] = s2; if (s1 > emax) emax = s1; }
      let at = -1, best = 2.5;
      for (let i = 3; i < nbk; i++) { const r = hi[i] / ((hi[i - 1] + hi[i - 2] + hi[i - 3]) / 3 + 1e-12); if (r > best) { best = r; at = i; } }
      if (at < 0) { let first = -1, prev = 0, rise = 0, riseAt = -1; for (let i = 0; i < nbk; i++) { if (first < 0 && en[i] >= 0.2 * emax) first = i; if (i > 0 && en[i] - prev > rise) { rise = en[i] - prev; riseAt = i; } prev = en[i]; } at = first > 0 ? first : riseAt > 0 ? riseAt : Math.max(0, nbk - Math.round(this.N1 * 3 / 8 / b)); }
      return Math.max(0, r0 + at * b);
    }

    /* how long the game's sound takes to come back: the lag at which the microphone keeps in step with the game's output.
       Only the timing of each wave is compared (not its loudness), frame by frame, so one loud piano note cannot fake an echo
       and anything that is not the game simply averages away. */
    lagStep(t, Xr, Xi) {
      const NL = this.NL, nS = this.nSel, sel = this.sel, cR = this.cR, cI = this.cI, cN = this.cN, RH = this.RH, lam = 0.998;
      for (let i = 0; i < NL * nS; i++) { cR[i] *= lam; cI[i] *= lam; cN[i] *= lam; }
      for (let l = 0; l < NL; l++) {
        const f = t - l; if (f < 0 || !this.rAct[f % RH]) continue;
        const Rr = this.rhR[f % RH], Ri = this.rhI[f % RH], P = this.rhist[f % RH], o = l * nS;
        for (let j = 0; j < nS; j++) {
          const k = sel[j]; if (P[k] < 1e-9) continue;
          const a = Xr[k] * Rr[k] + Xi[k] * Ri[k], b = Xi[k] * Rr[k] - Xr[k] * Ri[k], m = Math.sqrt(a * a + b * b);
          if (m > 0) { cR[o + j] += a / m; cI[o + j] += b / m; cN[o + j] += 1; }
        }
      }
      this.lagN = lam * this.lagN + 1;
    }
    findDelay() {
      if (this.lagN < 100) return;
      const NL = this.NL, nS = this.nSel, M = this.lagM, srt = this.lagS; let best = 0;
      for (let l = 0; l < NL; l++) { let num = 0, den = 0; const o = l * nS; for (let j = 0; j < nS; j++) { num += this.cR[o + j] * this.cR[o + j] + this.cI[o + j] * this.cI[o + j]; den += this.cN[o + j] * this.cN[o + j]; } M[l] = den > 400 ? num / den : 0; if (M[l] > M[best]) best = l; }
      for (let a = 0; a < NL; a++) { const v = M[a]; let b = a - 1; while (b >= 0 && srt[b] > v) { srt[b + 1] = srt[b]; b--; } srt[b + 1] = v; }
      const med = srt[NL >> 1] + 1e-9, clear = M[best] >= 0.08 && M[best] >= 4 * med;
      this.lagBest = M[best]; this.lagMed = med;
      if (this.delay < 0) {
        if (clear && Math.abs(best - this.dLast) <= 1) { if (++this.dStreak >= 2) this.setDelay(best); } else this.dStreak = 0;
        this.dLast = clear ? best : -9;
      } else if (Math.abs(best - this.delay) <= 1 && clear) { this.dStreak = 0; this.dGone = 0; }
      else if (clear && M[best] >= 2 * M[this.delay]) { if (Math.abs(best - this.dLast) <= 1) { if (++this.dStreak >= 3) this.setDelay(best); } else this.dStreak = 0; this.dLast = best; }
      else if (M[this.delay] < 0.03 && M[this.delay] < 2 * med) { if (++this.dGone >= 12) this.setDelay(-1); }      /* the echo has gone (headphones went in) */
      else this.dGone = 0;
    }
    setDelay(d) {
      this.delay = d; this.dStreak = 0; this.dGone = 0; this.cohN = 0; this.trusted = false; this.noEcho = false; this.hushN = this.hushLoud = 0;
      this.Srr.fill(0); this.hk.fill(-1); this.h2.fill(-1); this.h2all = 0; for (let l = 0; l < 4; l++) { this.Sr[l].fill(0); this.Si[l].fill(0); }
    }

    /* ---------- one heavy step at a time, so the game's own sound never stutters ---------- */
    work() {
      if (this.snapQ.length) { const i = this.snapQ.shift(), N = this.sizes[i]; this.fft[i].mag(this.ring, this.rm, this.snapAt - N, this.preEp[i]); return; }
      if (this.late && !this.cur) {
        const gate = Math.max((this.noise || 0) * Math.pow(10, this.o.gateDb / 10), this.o.gateAbs * this.o.gateAbs);
        if (this.hold) { this.heldOut(this.hold, null, 0, 0); this.hold = null; }
        if (this.lvl >= gate) { const c = this.cur = this.newStrike(this.n, 1e9, true); c.a = this.n; for (let i = 0; i < 4; i++) { this.pre[i].set(this.preEp[i]); this.dec[i].fill(0); c.preOK[i] = 1; } }
        this.late = 0; return;
      }
      const h = this.hold;
      if (h) { const N = this.sizes[h.i], end = N + (N >> 2); if (!h.stage && this.n >= h.st1 + end) { this.heldA(h); return; } if (h.stage && this.n >= h.st2 + end) { this.hold = null; this.heldB(h); return; } }
      const c = this.cur; if (!c) return;
      const N1 = this.N1; let pick = -1, when = Infinity;
      for (let i = 0; i < 4; i++) {
        const st = c.a + c.j[i] * (i < 2 ? N1 / 2 : N1), end = st + this.sizes[i];
        if (end <= this.n && end < when && st <= c.deadline) { when = end; pick = i; }
      }
      if (pick < 0) { if (this.n >= c.deadline + this.sizes[0]) this.giveUp(c); return; }
      const i = pick, st = c.a + c.j[i] * (i < 2 ? N1 / 2 : N1), j = c.j[i]++;
      const anyMask = this.newSound(c, i, st), post = this.post[i];
      const res = this.classify(post, i, anyMask ? this.pool : null, c.late ? 0 : this.preTot);
      if (this.dbg) this.dbg(i, j, st, res);
      if (res && res.deferred) { c.deferred = true; this.epMasked = true; }
      if (res && res.key >= 0) {
        if (res.conf > c.best) c.best = res.conf;
        res.i = i; res.st = st;
        const prev = c.last[i], near = (i > 0 && c.last[i - 1] && c.last[i - 1].key === res.key) || (i < 3 && c.last[i + 1] && c.last[i + 1].key === res.key);
        if ((prev && prev.key === res.key && prev.j === j - 1 && sameSet(prev, res)) || (near && !res.pair)) {
          const other = prev && prev.key === res.key ? prev : (i > 0 && c.last[i - 1] && c.last[i - 1].key === res.key ? c.last[i - 1] : c.last[i + 1]);
          return this.report(c, res, other);
        }
        res.j = j; c.last[i] = res;
      } else c.last[i] = null;
    }

    /* the sound that is new since the strike, in a window of size i starting at st: what was ringing before is taken away.
       Leaves it in post[i]; returns whether the game's own sound covered part of it. */
    newSound(c, i, st) {
      const N = this.sizes[i], N1 = this.N1, post = this.post[i], pre = this.pre[i], dec = this.dec[i], old = this.old[i], half = N >> 1;
      if (!c.preOK[i]) {
        const e0 = c.s0 - Math.round(0.005 * this.fs) - N;
        this.fft[i].mag(this.ring, this.rm, e0 - (N >> 2), post); this.fft[i].mag(this.ring, this.rm, e0, pre);
        for (let k = 1; k < half; k++) { const a = pre[k - 1] * pre[k - 1] + pre[k] * pre[k] + pre[k + 1] * pre[k + 1], b = post[k - 1] * post[k - 1] + post[k] * post[k] + post[k + 1] * post[k + 1]; dec[k] = b > 1e-14 && a < b ? Math.max(-this.o.decMax, Math.log(a / b)) : 0; }
        dec[0] = dec[half] = 0; c.preOK[i] = 1;
      }
      const steps = c.late ? 0 : (st - c.s0 + 0.005 * this.fs + N) / (N >> 2);
      this.fft[i].mag(this.ring, this.rm, st, post);
      /* which bins the game's sound covered for most of this window */
      const pc = this.poolC; pc.fill(0); let nf = 0;
      for (let f = this.frame - 1; f >= 0 && f > this.frame - this.MH; f--) { const fend = N1 + f * this.H; if (fend > st + N) continue; if (fend - N1 < st - this.H) break; const m = this.mhist[f % this.MH]; for (let k = 0; k < this.nb; k++) pc[k] += m[k]; nf++; }
      let anyMask = false; for (let k = 0; k < this.nb; k++) { this.pool[k] = nf && pc[k] * 2 >= nf ? 1 : 0; if (this.pool[k]) anyMask = true; }
      const sh = Math.round(Math.log2(N / N1));
      let preTot = 0; const kTop = Math.min(half, Math.ceil(this.o.peakHi * N / this.fs));
      for (let k = 0; k <= half; k++) { const pp = pre[k] * pre[k] * (dec[k] < 0 ? Math.exp(steps * dec[k]) : 1), d = post[k] * post[k] - this.o.preK * pp; old[k] = Math.sqrt(pp); if (k <= kTop) preTot += pp; post[k] = d > 0 && !(anyMask && this.pool[(k + (1 << sh >> 1)) >> sh]) ? Math.sqrt(d) : 0; }
      this.preTot = preTot; return anyMask;
    }

    /* the first overtones of key m in this spectrum: which bin each peaks in and how strong it is */
    measure(D, i, m, r, P, A, KM) {
      const N = this.sizes[i], df = this.fs / N, half = N >> 1, o = this.o, f1 = this.f1[m] * this.tune * Math.pow(2, r / 1200), B = this.B[m], top = Math.min(o.peakHi, this.fs * 0.45);
      for (let k = 1; k <= KM; k++) { P[k] = 0; A[k] = 0; }
      for (let k = 1; k <= KM; k++) {
        const fk = k * f1 * Math.sqrt((1 + B * k * k) / (1 + B)); if (fk > top) break; if (fk < o.fLo) continue;
        const kc = fk / df, w = Math.max(1.5, 0.02 * kc); let b = -1, v = 0;
        for (let q = Math.max(2, Math.ceil(kc - w)); q <= Math.min(half - 2, Math.floor(kc + w)); q++) if (D[q] > v && D[q] >= D[q - 1] && D[q] >= D[q + 1]) { v = D[q]; b = q; }
        if (b >= 0) { P[k] = b; A[k] = v; }
      }
    }
    /* the phase of those bins in the window last transformed at size i */
    phases(i, P, out, KM) { const F = this.fft[i]; for (let k = 1; k <= KM; k++) out[k] = P[k] ? Math.atan2(F.im[P[k]], F.re[P[k]]) : 0; }
    /* the exact frequency in each of those bins, from how far its phase moved over a quarter window */
    freqs(i, P, ph0, ph1, out, KM) {
      const N = this.sizes[i], Hs = N >> 2;
      for (let k = 1; k <= KM; k++) {
        if (!P[k]) { out[k] = 0; continue; }
        let d = ph1[k] - ph0[k] - 2 * Math.PI * P[k] * Hs / N; d -= 2 * Math.PI * Math.round(d / (2 * Math.PI));
        out[k] = (P[k] + d * N / (2 * Math.PI * Hs)) * this.fs / N;
      }
    }

    /* A piano string, once struck, keeps its pitch and only fades. A voice slides and swells. So a little after each note
       the ear looks again, twice a quarter window apart at each end: has the pitch moved, has the sound grown?
       The answer goes out as its own event ("held"). */
    heldA(h) {
      const i = h.i, N = this.sizes[i];
      this.fft[i].mag(this.ring, this.rm, h.st1 + (N >> 2), this.post[i]); this.phases(i, h.P, this.hPh, 6);
      this.freqs(i, h.P, h.ph, this.hPh, h.F, 6); h.stage = 1;
    }
    heldB(h) {
      const i = h.i, N = this.sizes[i], o = this.o, P2 = this.hP, A2 = this.hA, d = this.hD, F2 = this.hF;
      if (this.newSound(h.c, i, h.st2)) return this.heldOut(h, null, 0, 0);            /* the game was sounding: cannot tell */
      this.measure(this.post[i], i, h.key, h.r, P2, A2, 12); this.phases(i, P2, this.hPh, 12);
      this.fft[i].mag(this.ring, this.rm, h.st2 + (N >> 2), this.post[i]); this.phases(i, P2, this.hPh2, 12);
      this.freqs(i, P2, this.hPh, this.hPh2, F2, 12);
      let a1 = 0, a2 = 0, e1 = 0, e2 = 0, n = 0;
      for (let k = 1; k <= 6; k++) { if (h.A[k] > a1) a1 = h.A[k]; if (A2[k] > a2) a2 = A2[k]; e1 += h.A[k] * h.A[k]; e2 += A2[k] * A2[k]; }
      for (let k = 1; k <= 6; k++) if (h.F[k] > 0 && F2[k] > 0 && h.A[k] >= 0.2 * a1 && A2[k] >= 0.2 * a2) d[n++] = 1200 * Math.log2(F2[k] / h.F[k]);
      const grow = e2 / (e1 + 1e-30);
      if (!n || grow < o.goneMin) return this.heldOut(h, null, 0, grow);              /* already gone: a very short tap, cannot tell */
      /* stiffness: a string's overtones run sharp of exact multiples, more and more the higher they go; a voice's do not.
         Fit how fast they run sharp (cents per overtone number squared, the middle of all pairs) and compare with what this key should show. */
      let stiff = null, rough = null;
      { const xs = this.hX, ys = this.hY, sl = this.hS; let m = 0, a12 = 0; for (let k = 1; k <= 12; k++) if (A2[k] > a12) a12 = A2[k];
        for (let k = 1; k <= 12; k++) if (F2[k] > 0 && A2[k] >= 0.1 * a12) { xs[m] = k * k; ys[m] = 1200 * Math.log2(F2[k] / k); m++; }
        const bn = 865.6 * this.B[h.key];
        if (m >= 3) {
          const med = q => { for (let a = 1; a < q; a++) { const v = sl[a]; let b = a - 1; while (b >= 0 && sl[b] > v) { sl[b + 1] = sl[b]; b--; } sl[b + 1] = v; } return q & 1 ? sl[q >> 1] : 0.5 * (sl[q / 2 - 1] + sl[q / 2]); };
          let q = 0; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) sl[q++] = (ys[b] - ys[a]) / (xs[b] - xs[a]);
          const beta = med(q); for (let a = 0; a < m; a++) sl[a] = ys[a] - beta * xs[a]; const c0 = med(m);
          for (let a = 0; a < m; a++) sl[a] = Math.abs(ys[a] - beta * xs[a] - c0); rough = med(m);          /* how far the overtones stray from one tidy line */
          if (bn * (xs[m - 1] - xs[0]) >= o.stiffSpan) stiff = beta / bn;
        } }
      for (let a = 1; a < n; a++) { const v = d[a]; let b = a - 1; while (b >= 0 && d[b] > v) { d[b + 1] = d[b]; b--; } d[b + 1] = v; }
      const drift = n & 1 ? d[n >> 1] : 0.5 * (d[n / 2 - 1] + d[n / 2]);
      /* yes: the pitch stayed put and nothing speaks against a string, or it moved only as far as a piano's own strings disagree and the stiffness is a string's.
         no: it slid, it swelled, or its overtones are not a string's. Otherwise the ear cannot tell. */
      const ad = Math.abs(drift), inR = stiff !== null && stiff >= o.stiffLo && stiff <= o.stiffHi, out = stiff !== null && !inR;
      const ok = grow > o.growMax || ad > o.driftMax || (out && ad > o.driftSure) ? false : (ad <= o.driftSure && !out) || inR ? true : null;
      this.heldOut(h, ok, drift, grow, stiff, rough);
    }
    /* somebody is talking (or clapping, or rustling): for a few seconds only notes the second look is sure of count */
    talking() {
      this.talkUntil = this.n + Math.round(this.o.talkHold * this.fs);
      if (!this.talkOn) { this.talkOn = true; this.ev.push({ type: 'talk', on: true, t: this.time(this.n) }); }
    }
    heldOut(h, ok, drift, grow, stiff, rough) {
      const talk = this.n < this.talkUntil, o = this.o;
      if (h.e && (ok === true || (ok === null && !talk))) { h.e.sure = ok === true; h.e.lag = (this.n - h.s0) / this.fs; this.ev.push(h.e); }      /* a note that was waiting for this */
      if (ok === false) { if (o.talkNo <= 1 || this.n - this.lastNo < o.talkPair * this.fs) this.talking(); this.lastNo = this.n; }      /* a sound that was no piano: somebody is talking */
      this.ev.push({ type: 'held', midi: h.key, s: h.s0, t: this.time(h.s0), ok, drift, grow, stiff: stiff == null ? null : stiff, rough: rough == null ? null : rough });
    }

    report(c, res, other) {
      const conf = (res.conf + other.conf) / 2, o = this.o;
      if (!res.pair && res.key === this.lastKey && c.s0 - this.lastS0 < (c.late ? 2.5 : 0.15) * this.fs) { this.cur = null; return; }      /* the same strike, heard twice */
      /* the same key again, much quieter, soon after: the key coming back up or the damper landing, not a new press */
      if (!res.pair && !c.late && res.key === this.lastKey && c.s0 - this.lastS0 < 1.5 * this.fs && res.pw < o.after * this.lastPw) { this.cur = null; return; }
      /* a weak strike that lands on an overtone of a note still ringing is that note's own sound shifting (a damper lifting, two strings beating) */
      let rel = -1;
      if (c.weak && !res.pair) for (let q = 0; q < 6; q++) { const d = res.key - this.rk[q]; if (c.s0 - this.rs[q] < 2.5 * this.fs && c.s0 - this.rs[q] > 0.03 * this.fs && (d === 0 || d === 12 || d === 19 || d === 24 || d === 28 || d === 31)) { const ratio = res.pw / (this.rp[q] + 1e-30); if (rel < 0 || ratio < rel) rel = ratio; } }
      if (rel >= 0 && rel < o.relMin) { this.cur = null; return; }
      if ((c.weak || c.late) && this.refOn !== false && (c.late ? conf < 0.55 : this.refOn) && !(this.expected && this.expected.has(res.key))) { this.cur = null; return; }
      if (!res.pair) { this.rk[this.rq % 6] = res.key; this.rp[this.rq % 6] = res.pw; this.rs[this.rq++ % 6] = c.s0; }
      this.lastKey = res.pair ? -1 : res.key; this.lastS0 = c.s0; this.lastPw = res.pw;
      const e = { type: res.pair ? 'pair' : 'note', midi: res.key, conf, cents: res.r, s: c.s0, t: this.time(c.s0), late: c.late, weak: !!c.weak, game: this.refOn, lag: (this.n - c.s0) / this.fs, E: res.E, H: res.H, V: res.V, rel, sure: false };
      if (res.pair) e.keys = [res.key, res.key2];
      if (this.hold) { this.heldOut(this.hold, null, 0, 0); this.hold = null; }
      /* A key the game is waiting for is told at once. Any other key could only be a wrong answer, and that can wait a
         moment for the second look. While somebody is talking nothing is told until the second look says "piano". */
      const talk = this.n < this.talkUntil, check = !res.pair && !c.late && res.i != null, fast = !talk && (!check || !this.expected || this.expected.has(res.key));
      if (fast) this.ev.push(e);
      if (check) { const N = this.sizes[res.i], h = this.hold = { c, e: fast ? null : e, key: res.key, i: res.i, r: res.r, s0: c.s0, stage: 0, st1: res.st, st2: res.st + Math.max(Math.round(o.heldGap * this.fs), N >> 1), P: new Int32Array(8), A: new Float32Array(8), ph: new Float64Array(8), F: new Float64Array(8) }; this.measure(this.post[res.i], res.i, res.key, res.r, h.P, h.A, 6); this.phases(res.i, h.P, h.ph, 6); }
      if (!res.pair && o.track && conf >= o.confMin + 0.1 && res.key >= 48 && res.key <= 84 && Math.abs(res.r) < 40) { o.delta = Math.max(-80, Math.min(50, o.delta + 0.1 * res.r)); this.setTuning({}); }
      this.lastNote = this.frame; this.cur = null; this.epMasked = false;
    }
    giveUp(c) {
      if (!c.late) {
        this.ev.push({ type: 'strike', s: c.s0, t: this.time(c.s0), best: c.best, deferred: c.deferred });
        /* several sudden sounds in a row that were no note at all: the same */
        if (this.o.babble > 0 && !c.deferred && !this.refOn) { const g = this.gu, k = this.o.babble; g[this.gq++ % 8] = c.s0; if (this.gq >= k && c.s0 - g[(this.gq - k) % 8] < this.o.babbleSpan * this.fs) this.talking(); }
      }
      if (this.cur === c) this.cur = null;
    }

    /* ---------- which key is this spectrum? ---------- */
    classify(D, i, pool, preTot) {
      const N = this.sizes[i], fs = this.fs, df = fs / N, half = N >> 1, o = this.o, pf = this.pf, pa = this.pa, pe = this.pe;
      const kLo = Math.max(2, Math.floor(40 / df)), kHi = Math.min(half - 3, Math.ceil(o.peakHi / df));
      let dmax = 0, tot = 0, lowE = 0; const kLow = Math.floor(0.85 * this.fmin[i] / df);
      for (let k = kLo; k <= kHi; k++) { const v = D[k]; if (v > dmax) dmax = v; tot += v * v; if (k < kLow) lowE += v * v; }
      this.tot = tot;
      this.why = dmax < 2e-4 ? 'quiet' : preTot > 0 && tot < o.newMin * preTot ? 'flicker' : '';
      if (dmax < 2e-4) return null;
      if (preTot > 0 && tot < o.newMin * preTot) return null;              /* a flicker in a note that is already ringing */
      /* peaks that stand clear of what is around them */
      const W = Math.max(16, N >> 6), sb = this.sortBuf; let np = 0;
      for (let b0 = kLo; b0 <= kHi; b0 += W) {
        const b1 = Math.min(kHi, b0 + W - 1), c = b1 - b0 + 1;
        for (let a = 0; a < c; a++) { const v = D[b0 + a]; let b = a - 1; while (b >= 0 && sb[b] > v) { sb[b + 1] = sb[b]; b--; } sb[b + 1] = v; }
        const floor = Math.max(8 * sb[(c * 0.2) | 0], 0.02 * dmax, 1e-4);
        for (let k = b0; k <= b1; k++) {
          const v = D[k];
          if (v < floor || v <= D[k - 1] || v < D[k + 1] || v < D[k - 2] || v < D[k + 2]) continue;
          const al = Math.log(Math.max(D[k - 1], 1e-9)), be = Math.log(v), ga = Math.log(Math.max(D[k + 1], 1e-9)), den = al - 2 * be + ga, p = den < 0 ? Math.max(-0.5, Math.min(0.5, 0.5 * (al - ga) / den)) : 0;
          if (np < 200) { pf[np] = (k + p) * df; pa[np] = Math.exp(be - 0.25 * (al - ga) * p); pe[np] = D[k - 1] * D[k - 1] + v * v + D[k + 1] * D[k + 1]; np++; }
        }
      }
      if (np < 1 || tot <= 0) return null;
      /* this window cannot tell low notes apart: if the sound lives below its reach, leave it to a longer one */
      const fmin = this.fmin[i];
      if (i < 3 && lowE > 0.3 * tot) { this.why = 'low'; return null; }

      const near = f => { let lo = 0, hi = np - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (pf[mid] < f) lo = mid + 1; else hi = mid; } if (lo > 0 && f - pf[lo - 1] < pf[lo] - f) lo--; return lo; };
      const masked = f => { if (!pool) return false; const k = Math.round(f / (fs / this.N1)); return !!(pool[k] || pool[Math.max(0, k - 1)] || pool[Math.min(this.nb - 1, k + 1)]); };
      const at = f => { const k = Math.round(f / df); return k < 1 || k >= half ? 0 : D[k]; };
      const old = this.old[i], oMin = 0.1 * dmax, oK = 1 / (3 * o.preK);
      const under = f => { const k = Math.round(f / df); if (k < 2 || k >= half - 1) return false; const v = Math.max(old[k - 1], old[k], old[k + 1]), d = Math.max(D[k - 1], D[k], D[k + 1]); return v >= oMin && v * v >= d * d * oK; };
      const conf = this.conf, kE = this.kE, kH = this.kH, kR = this.kR, kV = this.kV, kDef = this.kDef, tF = this.tmpF, tA = this.tmpA, tP = this.tmpP, tK = this.tmpK, mW = this.misW, mK = this.misK;
      const top = Math.min(o.peakHi, fs * 0.45);
      for (let m = o.keyLo; m <= o.keyHi; m++) {
        conf[m] = 0; kE[m] = 0; kH[m] = 0; kV[m] = 0; kDef[m] = 0;
        const f1 = this.f1[m] * this.tune; if (f1 < fmin || f1 > top) continue;
        const B = this.B[m], K = Math.max(1, Math.min(10, Math.floor(o.partHi / f1))), wA = m <= 60 ? 0.5 : m >= 84 ? 1.2 : 0.5 + 0.7 * (m - 60) / 24;
        /* where does this key really sit? take the middle of what its first overtones say */
        let c = 0;
        for (let k = 1; k <= Math.min(K, 4); k++) {
          const fk = k * f1 * Math.sqrt((1 + B * k * k) / (1 + B)); if (fk < o.fLo || masked(fk)) continue;
          const p = near(fk), dv = 1200 * Math.log2(pf[p] / fk);
          if (Math.abs(dv) <= 60) { tF[c] = dv; tA[c] = pa[p]; c++; }
        }
        if (!c) continue;
        let d0; { let bi = 0; for (let a = 1; a < c; a++) if (tA[a] > tA[bi]) bi = a; if (c < 3) d0 = tF[bi]; else { for (let a = 1; a < c; a++) { const v = tF[a]; let b = a - 1; while (b >= 0 && tF[b] > v) { tF[b + 1] = tF[b]; b--; } tF[b + 1] = v; } d0 = tF[c >> 1]; } }
        if (Math.abs(d0) > 45) continue;
        const mult = Math.pow(2, d0 / 1200);
        let bFound = -1, bReq = 0, bE = 0, bOn = 0, bMask = 0, bB = B, bAmax = 0, bExc = 0;
        for (let v = 0; v < 3; v++) {
          const b = B * (v === 0 ? 0.5 : v === 1 ? 1 : 2), id = ++this.stampId; let found = 0, req = 0, mk = 0, nm = 0, nx = 0, amax = 0, exc = 0, eLow = 0;
          for (let k = 1; k <= K; k++) {
            const fk = k * f1 * mult * Math.sqrt((1 + b * k * k) / (1 + b)); if (fk > top) break;
            const w = Math.pow(k, -wA);
            if (fk < o.fLo) { const p = near(fk); if (this.stamp[p] !== id && Math.abs(1200 * Math.log2(pf[p] / fk)) <= 25) { this.stamp[p] = id; eLow += pe[p]; } continue; }      /* too low to insist on, but it counts when it is there */
            if (masked(fk)) { mk += w; continue; }
            const p = near(fk);
            if (this.stamp[p] !== id && Math.abs(1200 * Math.log2(pf[p] / fk)) <= 15 + k) { this.stamp[p] = id; tP[nm] = p; tA[nm] = w; tK[nm] = k; nm++; if (pa[p] > amax) amax = pa[p]; }
            else if (under(fk)) exc += w; else { mW[nx] = w; mK[nx] = k; nx++; }
          }
          let e = eLow, on = 0, kTop = 0; for (let a = 0; a < nm; a++) { const amp = pa[tP[a]]; if (amp >= 0.03 * amax) { found += tA[a]; req += tA[a]; e += pe[tP[a]]; on += amp; if (tK[a] > kTop) kTop = tK[a]; } else { mW[nx] = tA[a]; mK[nx] = tK[a]; nx++; } }
          /* an overtone missing between two that are there counts in full; those missing above the highest one heard count little: a soft note has only its first one or two */
          for (let a = 0; a < nx; a++) req += mW[a] * (mK[a] < kTop ? 1 : o.thin);
          if (found > bFound + 1e-6 || (Math.abs(found - bFound) <= 1e-6 && e > bE)) { bFound = found; bReq = req; bE = e; bOn = on; bMask = mk; bB = b; bAmax = amax; bExc = exc; }
        }
        if (bMask > 0.5 * (bReq + bMask)) { kDef[m] = 1; continue; }
        if (bReq <= 0 || bFound <= 0) continue;
        /* the higher overtones only add to what the key explains; follow them one by one, since stiffness is never known exactly */
        { let corr = 1, miss = 0; const id = ++this.stampId;
          for (let k = K + 1; k <= 48 && miss < 4; k++) {
            const fk = k * f1 * mult * Math.sqrt((1 + bB * k * k) / (1 + bB)) * corr; if (fk > top) break;
            const p = near(fk), dv = 1200 * Math.log2(pf[p] / fk);
            if (this.stamp[p] !== id && Math.abs(dv) <= 30 && !masked(fk)) { this.stamp[p] = id; bE += pe[p]; corr *= Math.pow(2, 0.5 * dv / 1200); miss = 0; } else miss++;
          } }
        /* sound where this key has none: halfway (and a third of the way) between its overtones, and under its lowest */
        let mid = 0, last = 0, pAll = 0, pHid = 0;
        for (let k = 1; k <= K + 1; k++) {
          const fk = k * f1 * mult * Math.sqrt((1 + bB * k * k) / (1 + bB)); if (fk > top) break;
          const gap = fk - last, wide = gap / df >= 7.5;
          for (let q = 0; q < 3; q++) { if (q && !wide) break; const f = last + gap * (q === 0 ? 0.5 : q === 1 ? 1 / 3 : 2 / 3); if (f >= o.fLo && !masked(f)) { pAll++; if (under(f)) pHid++; else mid += at(f); } }
          last = fk;
        }
        const E = Math.min(1, bE / tot), Hh = bFound / bReq, V = Math.min(1, mid / (bOn + 1e-12)), r = d0, g = Math.exp(-Math.pow(Math.max(0, Math.abs(r) - 15) / 45, 2));
        conf[m] = E * Hh * (1 - V) * (1 - V) * g * (K <= 2 && E < 0.6 ? 0.5 : 1) * Math.sqrt(bReq / (bReq + bExc + bMask)) * (pAll ? Math.sqrt(1 - pHid / pAll) : 1); kE[m] = E; kH[m] = Hh; kR[m] = r; kV[m] = V;
      }
      let m1 = -1, c1 = 0, deferred = false;
      for (let m = o.keyLo; m <= o.keyHi; m++) { if (conf[m] > c1) { c1 = conf[m]; m1 = m; } if (kDef[m]) deferred = true; }
      if (m1 < 0) return deferred ? { key: -1, deferred: true } : null;
      let c2 = 0, c3 = 0, m3 = -1;
      for (let m = o.keyLo; m <= o.keyHi; m++) { if (m === m1 || !conf[m]) continue; const d = Math.abs(m - m1); if (REL.indexOf(d) >= 0) { if (conf[m] > c3) { c3 = conf[m]; m3 = m; } } else if (conf[m] > c2) c2 = conf[m]; }
      /* a tie between octaves goes to the key the game is asking for */
      if (this.expected && m3 >= 0 && this.expected.has(m3) && !this.expected.has(m1) && c3 * o.relative >= c1) { const t = m1; m1 = m3; m3 = t; const tc = c1; c1 = c3; c3 = tc; }
      if (c1 >= o.confMin && c1 >= o.rival * c2 && c1 >= (this.expected && this.expected.has(m1) ? 1 : o.relative) * c3)
        return { key: m1, conf: c1, r: kR[m1], E: kE[m1], H: kH[m1], V: kV[m1], tot, pw: tot / (N * N), deferred };
      /* two neighbouring keys struck together */
      let p1 = -1, p2 = -1, best = 0;
      for (let m = o.keyLo; m < o.keyHi; m++) for (let d = 1; d <= 2; d++) { const q = m + d; if (q > o.keyHi) break; if (kH[m] >= 0.7 && kH[q] >= 0.7 && kV[m] < 0.25 && kV[q] < 0.25 && kE[m] >= 0.2 && kE[q] >= 0.2 && kE[m] + kE[q] > best) { best = kE[m] + kE[q]; p1 = m; p2 = q; } }
      if (best >= 0.8) return { key: kE[p1] >= kE[p2] ? p1 : p2, key2: kE[p1] >= kE[p2] ? p2 : p1, pair: true, conf: best * Math.min(kH[p1], kH[p2]), r: 0, E: best, H: Math.min(kH[p1], kH[p2]), V: 0, tot, pw: tot / (N * N), deferred };
      return deferred ? { key: -1, deferred: true } : null;
    }
  }
  function sameSet(a, b) { return !a.pair === !b.pair && (!a.pair || a.key2 === b.key2); }

  return { EarCore, FFT, stiffness, stretch, DEFAULTS };
}

/* ---------- inside the audio worklet ---------- */
function workletMain(makeCore) {
  const { EarCore } = makeCore();
  class PondEarProcessor extends AudioWorkletProcessor {
    constructor(opt) {
      super();
      this.core = new EarCore(sampleRate, (opt && opt.processorOptions) || {});
      this.zero = new Float32Array(128); this.rec = null;
      this.port.onmessage = e => {
        const d = e.data || {};
        if (d.tuning) this.core.setTuning(d.tuning);
        if ('expected' in d) this.core.setExpected(d.expected);
        if (d.opts) Object.assign(this.core.o, d.opts);
        if ('rec' in d) this.rec = d.rec ? { a: new Float32Array(4096), b: new Float32Array(4096), n: 0 } : null;
      };
    }
    process(inputs) {
      const mic = (inputs[0] && inputs[0][0]) || this.zero, ref = (inputs[1] && inputs[1][0]) || null;
      const ev = this.core.push(mic, ref, currentTime);
      if (ev.length) this.port.postMessage({ ev: ev.slice() });
      const r = this.rec;
      if (r) for (let i = 0; i < mic.length; i++) {
        r.a[r.n] = mic[i]; r.b[r.n] = ref ? ref[i] : 0;
        if (++r.n === 4096) { this.port.postMessage({ rec: [r.a, r.b] }, [r.a.buffer, r.b.buffer]); r.a = new Float32Array(4096); r.b = new Float32Array(4096); r.n = 0; }
      }
      return true;
    }
  }
  registerProcessor('pond-ear', PondEarProcessor);
}

/* ---------- in the page: the microphone and the plumbing ---------- */
function pageMain(makeCore, workletMain, scriptURL) {
  const nav = root.navigator || {}, doc = root.document;
  const S = { state: 'off', why: '', ctx: null, stream: null, src: null, node: null, sink: null, sp: null, merger: null, wake: null, opts: null, rec: null, paused: false, kind: '' };
  const supported = !!(nav.mediaDevices && nav.mediaDevices.getUserMedia && (root.AudioContext || root.webkitAudioContext));
  const iOS = /iP(hone|ad|od)/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
  const set = (state, why) => { S.state = state; S.why = why || ''; try { S.opts && S.opts.onState && S.opts.onState(state, S.why); } catch (e) {} };
  const emit = list => { const f = S.opts && S.opts.onEvent; if (f) for (const e of list) { try { f(e); } catch (err) {} } };

  async function load(ctx) {
    if (!ctx.audioWorklet) return false;
    try { await ctx.audioWorklet.addModule(scriptURL); return true; } catch (e) {}
    const src = 'const makeCore=' + makeCore.toString() + ';(' + workletMain.toString() + ')(makeCore);';
    for (const make of [() => URL.createObjectURL(new Blob([src], { type: 'text/javascript' })), () => 'data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(src)))]) {
      try { await ctx.audioWorklet.addModule(make()); return true; } catch (e) {}
    }
    return false;
  }

  /* opts: ctx() the game's AudioContext, ref() the node carrying the game's own sound, rebuild() makes a fresh
     context (iPhone needs one after the microphone opens), tuning, onEvent(e), onState(state, why) */
  async function start(opts) {
    if (opts) S.opts = opts; opts = S.opts;
    if (!supported) { set('unsupported'); return S.state; }
    if (S.state === 'on' || S.state === 'asking') return S.state;
    set('asking');
    try {
      try { if (iOS && nav.audioSession) nav.audioSession.type = 'play-and-record'; } catch (e) {}
      const want = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 };
      try { S.stream = await nav.mediaDevices.getUserMedia({ audio: want }); }
      catch (e) { if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) throw e; S.stream = await nav.mediaDevices.getUserMedia({ audio: true }); }
      if (iOS && opts.rebuild) await opts.rebuild();
      const ctx = S.ctx = opts.ctx();
      if (ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {} }
      S.src = ctx.createMediaStreamSource(S.stream);
      S.sink = ctx.createGain(); S.sink.gain.value = 0; S.sink.connect(ctx.destination);
      const ref = opts.ref && opts.ref(), po = Object.assign({}, opts.tuning || {});
      if (await load(ctx)) {
        S.kind = 'worklet';
        S.node = new AudioWorkletNode(ctx, 'pond-ear', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', channelInterpretation: 'speakers', processorOptions: po });
        S.node.port.onmessage = e => { const d = e.data; if (d.ev) emit(d.ev); if (d.rec && S.rec) S.rec.chunks.push(d.rec); };
        S.src.connect(S.node, 0, 0); if (ref) ref.connect(S.node, 0, 1); S.node.connect(S.sink);
      } else {
        /* old browsers: the same listening, on the page's own thread */
        S.kind = 'script';
        const core = S.core = new (makeCore().EarCore)(ctx.sampleRate, po);
        S.merger = ctx.createChannelMerger(2); S.src.connect(S.merger, 0, 0); if (ref) { S.refMono = ctx.createGain(); S.refMono.channelCount = 1; S.refMono.channelCountMode = 'explicit'; ref.connect(S.refMono); S.refMono.connect(S.merger, 0, 1); }
        S.sp = ctx.createScriptProcessor(1024, 2, 1);
        S.sp.onaudioprocess = e => {
          const a = e.inputBuffer.getChannelData(0), b = e.inputBuffer.getChannelData(1), ev = core.push(a, b, e.playbackTime - 1024 / ctx.sampleRate);
          if (ev.length) emit(ev.slice());
          if (S.rec) S.rec.chunks.push([new Float32Array(a), new Float32Array(b)]);
        };
        S.merger.connect(S.sp); S.sp.connect(S.sink);
      }
      S.refNode = ref || null;
      const tr = S.stream.getAudioTracks()[0];
      if (tr) tr.onended = () => { if (S.state === 'on') { stop(); set('off', 'ended'); } };
      S.paused = false; wake(); set('on');
    } catch (e) {
      stop(true);
      set(e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : e && e.name === 'NotFoundError' ? 'nomic' : 'error', String((e && e.message) || e));
    }
    return S.state;
  }

  function stop(quiet) {
    try { S.node && S.node.port && (S.node.port.onmessage = null); } catch (e) {}
    for (const n of [S.src, S.node, S.sp, S.merger, S.sink, S.refMono]) { try { n && n.disconnect(); } catch (e) {} }
    try { S.refNode && S.node && S.refNode.disconnect(S.node); } catch (e) {}
    try { S.stream && S.stream.getTracks().forEach(t => t.stop()); } catch (e) {}
    if (S.sp) S.sp.onaudioprocess = null;
    S.src = S.node = S.sp = S.merger = S.sink = S.stream = S.core = S.refMono = S.refNode = null;
    try { S.wake && S.wake.release(); } catch (e) {} S.wake = null;
    if (!quiet) set('off');
  }

  async function wake() { try { if (nav.wakeLock && S.state !== 'off' && doc.visibilityState === 'visible') S.wake = await nav.wakeLock.request('screen'); } catch (e) {} }
  if (doc) doc.addEventListener('visibilitychange', () => {
    if (doc.visibilityState === 'hidden') { if (S.state === 'on') { stop(true); S.paused = true; set('paused'); } }
    else if (S.paused) { S.paused = false; S.state = 'off'; start(); }
    else if (S.state === 'on') wake();
  });

  const post = m => { if (S.node) S.node.port.postMessage(m); else if (S.core) { if (m.tuning) S.core.setTuning(m.tuning); if ('expected' in m) S.core.setExpected(m.expected); if (m.opts) Object.assign(S.core.o, m.opts); } };

  /* record seconds of raw microphone (left) and the game's own sound (right) as a WAV file */
  function record(seconds) {
    return new Promise((res, rej) => {
      if (S.state !== 'on') return rej(new Error('not listening'));
      S.rec = { chunks: [] }; post({ rec: true });
      setTimeout(() => {
        const chunks = S.rec ? S.rec.chunks : []; S.rec = null; post({ rec: false });
        let n = 0; for (const c of chunks) n += c[0].length;
        const fs = S.ctx ? S.ctx.sampleRate : 48000, buf = new ArrayBuffer(44 + n * 4), v = new DataView(buf), w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
        w(0, 'RIFF'); v.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, fs, true); v.setUint32(28, fs * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 4, true);
        let o = 44; for (const c of chunks) for (let i = 0; i < c[0].length; i++) { v.setInt16(o, Math.max(-1, Math.min(1, c[0][i])) * 32767, true); v.setInt16(o + 2, Math.max(-1, Math.min(1, c[1][i])) * 32767, true); o += 4; }
        res(new Blob([buf], { type: 'audio/wav' }));
      }, seconds * 1000);
    });
  }

  return {
    supported, iOS, start, stop: () => stop(false), record,
    get state() { return S.state; }, get why() { return S.why; }, get kind() { return S.kind; },
    setTuning: t => post({ tuning: t }), setExpected: list => post({ expected: list || null }), setOptions: o => post({ opts: o })
  };
}

if (typeof AudioWorkletProcessor !== 'undefined' && typeof registerProcessor === 'function') workletMain(makeCore);
else if (typeof module !== 'undefined' && module.exports) module.exports = makeCore();
else if (root && root.document) root.PondEar = pageMain(makeCore, workletMain, (root.document.currentScript && root.document.currentScript.src) || 'ear.js');
})(typeof globalThis !== 'undefined' ? globalThis : this);
