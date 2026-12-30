// realm.c(WebAssembly)를 불러 자바스크립트에서 쓰기 쉽게 감쌉니다.
BK_PART(function (root) {
  'use strict';
  const BK = root.BK, K = 6, T = 48;
  BK.K = K; BK.T = T; BK.W = 8; BK.H = 6; BK.GENES = 144; BK.SCALE = 14; BK.AHEAD = 6;
  BK.KINDS = ['의리파', '응징파', '뒤통수파', '약탈파', '은둔파'];
  BK.RULES = { len: 20, known: 0, mem: 0.95, rumor: 0.8, rich: 1, scarce: 0.3, noise: 0.02 };
  const FIELDS = ['owner', 'land', 'alive', 'adj', 'grain', 'want', 'grudge', 'raid', 'good', 'ill', 'fame', 'pact', 'last', 'offer', 'order', 'stray', 'help', 'won', 'prOffer', 'prHelp', 'took', 'lost', 'defect', 'year', 'end', 'over', 'dry', 'who', 'nStab', 'nPact', 'nRaid', 'nAid', 'nAsk'];
  const REAL = new Set(['grain', 'want', 'grudge', 'raid', 'good', 'ill', 'fame', 'prOffer', 'prHelp', 'took']);
  const SIZE = { owner: T, lost: K * 2, year: 1, end: 1, over: 1, dry: 1 }, SQUARE = new Set(['adj', 'want', 'grudge', 'raid', 'good', 'ill', 'fame', 'pact', 'last', 'offer', 'help', 'prOffer', 'prHelp']);
  const bytes = () => { const s = root.atob(root.REALM_WASM), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u; };
  BK.makeRealm = async () => {
    const x = (await WebAssembly.instantiate(bytes(), {})).instance.exports, buf = x.memory.buffer, R = { x };
    FIELDS.forEach((f, i) => { const n = SIZE[f] || (SQUARE.has(f) ? K * K : K); R[f] = new (REAL.has(f) ? Float32Array : Int32Array)(buf, x.at(i), n); });
    const ru = new Float32Array(buf, x.ruleAt(), 7), brains = new Float32Array(buf, x.brainAt(0), 246 * BK.GENES);
    R.rules = r => { r = Object.assign({}, BK.RULES, r); ru.set([r.len, r.known ? 1 : 0, r.mem, r.rumor, r.rich, r.scarce, r.noise]); R.now = r; };
    R.rules({});
    R.setBrain = (i, g) => brains.set(g, i * BK.GENES);
    R.getBrain = i => brains.slice(i * BK.GENES, (i + 1) * BK.GENES);
    R.setPop = p => brains.set(p, 0); // 240명
    R.getPop = () => brains.slice(0, 240 * BK.GENES);
    R.seat = i => 240 + i; // 이야기에 앉은 왕의 자리
    const tally = new Float64Array(buf, x.tally(), 13);
    // 한 세대 결과: 해마다, 왕마다 센 것
    R.count = () => { const [meet, offer, pact, stab, raid, back, ask, aid, year, wealth, alive, games, kept] = tally, kinds = [0, 0, 0, 0, 0]; for (let i = 0; i < 240; i++) kinds[x.kindOf(i)]++;
      return { offer: offer / meet, pact: pact / meet, kept: kept / meet, stab: stab / year, raid: raid / year, aid: ask ? aid / ask : 0, wealth: wealth / games, alive: alive / games, kinds: kinds.map(k => k / 240) }; };
    R.setHall = (k, g) => new Float32Array(buf, x.hallAt(k), 40 * BK.GENES).set(g);
    R.mix = (a, b, m, n, seed) => { const o = new Float32Array(buf, x.mix(a, b, m, n, seed), 4); return [o[0], o[1], o[2], o[3]]; };
    const st = new Float32Array(buf, x.stats(), 240 * 11);
    // 왕 하나가 자기 세상에서 한 행동(여러 판을 두고 센 것)
    R.record = i => { const s = st.subarray(i * 11, i * 11 + 11), d = (a, b) => b > 0 ? a / b : 0; return { kind: x.kindOf(i), offer: d(s[1], s[0]), pacts: s[2], broke: d(s[3], s[2]), stab: d(s[3], s[8]), raid: d(s[4], s[8]), first: d(s[3] - s[10], s[8]), raid1: d(s[4] - s[5], s[8]), even: d(s[10] + s[5], s[8]), aid: d(s[7], s[6]), asked: s[6], kept: d(s[9], s[0]) }; };
    R.wealth = i => x.wealth(i);
    // 두뇌에서 바로 읽는 까닭: 본 것 하나씩을 가렸을 때 칠 확률이 얼마나 줄어드나
    R.reasons = (i, j) => { const full = x.wantWithout(i, j, 0), out = []; for (const g of BK.SIGHTS) { const w = x.wantWithout(i, j, g.mask); out.push({ key: g.key, drop: full - w, without: w }); } return { full, list: out.sort((a, b) => b.drop - a.drop) }; };
    // 갈림길: 명령 직전으로 돌아가 치는 세상과 참는 세상을 n번씩 여섯 해 동안 살아 봄
    R.fork = (i, j, n, seed) => { const o = new Float32Array(buf, x.fork2(i, j, n, seed, BK.AHEAD), 4); return { n, hit: o[0], keep: o[1], better: o[2], sq: o[3] }; };
    R.forks = async (i, j, times, seed) => { const s = { n: 0, hit: 0, keep: 0, sq: 0 }; for (let k = 0; k < times; k++) { const f = R.fork(i, j, 150, seed + k * 977), t = s.n + 150; for (const q of ['hit', 'keep', 'sq']) s[q] = (s[q] * s.n + f[q] * 150) / t; s.n = t; await new Promise(r => setTimeout(r, 0)); } const d = s.hit - s.keep; s.err = Math.sqrt(Math.max(0, s.sq - d * d) / s.n); return s; };
    return R;
  };
  const bit = (...k) => k.reduce((m, i) => m | 1 << i, 0);
  BK.SIGHTS = [{ key: 'open', mask: bit(0) }, { key: 'habit', mask: bit(1) }, { key: 'grudge', mask: bit(2, 3) }, { key: 'good', mask: bit(4) }, { key: 'ill', mask: bit(5) }, { key: 'fame', mask: bit(6) }, { key: 'size', mask: bit(7, 8) }, { key: 'hunger', mask: bit(9) }, { key: 'friends', mask: bit(10) }, { key: 'theirs', mask: bit(11) }, { key: 'end', mask: bit(12) }, { key: 'guilt', mask: bit(13) }, { key: 'dry', mask: bit(14) }];
  // 두뇌 묶음을 한 바이트씩으로 줄여 담고 풀기
  BK.pack = f => { const u = new Uint8Array(f.length); for (let i = 0; i < u.length; i++) u[i] = Math.max(-127, Math.min(127, Math.round(f[i] * BK.SCALE))) + 128; let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return root.btoa(s); };
  BK.unpack = b => { const s = root.atob(b), f = new Float32Array(s.length); for (let i = 0; i < f.length; i++) f[i] = (s.charCodeAt(i) - 128) / BK.SCALE; return f; };
  BK.rng = seed => { let a = seed >>> 0 || 1; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
});
