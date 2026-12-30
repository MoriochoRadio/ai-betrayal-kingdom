// 열두 세상에서 갈래마다 왕 40명을 고르게 뽑아 data/hall.js 로 담음(지키기와 찌르기 겨루기에 씀)
const fs = require('fs'), path = require('path'), BK = require('./load.cjs')(['data/worlds.js']);
(async () => { const R = await BK.makeRealm(), by = [[], [], [], [], []];
  for (let w = 0; w < 12; w++) { R.x.seedPop(77 + w); R.setPop(BK.unpack(BK.WORLDS[w])); R.x.setPop(240, 60, 12); R.x.gather(); const n = [0, 0, 0, 0, 0]; for (let i = 0; i < 240; i++) { const k = R.x.kindOf(i); by[k].push({ w, turn: n[k]++, g: R.getBrain(i) }); } }
  const out = by.map((l, k) => { l.sort((a, b) => a.turn - b.turn || a.w - b.w); const p = l.slice(0, 40), f = new Float32Array(40 * 144); p.forEach((q, i) => f.set(q.g, i * 144)); console.log(BK.KINDS[k], l.length, '명 가운데', p.length, '명, 세상', new Set(p.map(q => q.w)).size); return BK.pack(f); });
  fs.writeFileSync(path.join(__dirname, '../data/hall.js'), '// 갈래마다 왕 40명. tools/pack-hall.cjs 가 만든 파일입니다.\nBK.HALL = ' + JSON.stringify(out) + ';\n'); })();
