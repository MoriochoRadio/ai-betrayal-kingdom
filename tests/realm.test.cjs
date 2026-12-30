const test = require('node:test'), assert = require('node:assert'), BK = require('../tools/load.cjs')(['data/worlds.js']);
const seatAll = (R, w) => { const p = BK.unpack(BK.WORLDS[w]); for (let i = 0; i < 6; i++) R.setBrain(240 + i, p.subarray(i * 41 * 144, i * 41 * 144 + 144)); };
const yearly = R => { R.x.envoys(); R.x.sign(); R.x.orders(); R.x.accidents(); R.x.calls(); R.x.settle(); };

test('한 판: 땅 마흔여덟 조각은 늘 누군가의 것이고 곳간은 음수가 되지 않음', async () => {
  const R = await BK.makeRealm(); R.rules({ scarce: 1, rich: 3, noise: 0.3 });
  for (let s = 1; s < 60; s++) { seatAll(R, s % 12); R.x.setHuman(-1); R.x.newGame(s, 30); while (!R.over[0]) { yearly(R); assert.equal(R.land.reduce((a, b) => a + b), 48); for (let i = 0; i < 6; i++) { assert.ok(R.grain[i] >= 0, '곳간'); assert.ok(R.owner.every(o => R.alive[o])); } } }
});
test('같은 씨앗이면 같은 역사', async () => { const run = async () => { const R = await BK.makeRealm(); seatAll(R, 8); R.x.newGame(77, 25); while (!R.over[0]) yearly(R); return Array.from(R.owner).join() + Array.from(R.grain).join(); }; assert.equal(await run(), await run()); });
test('맹약은 둘 다 손을 내밀었을 때만 맺어짐', async () => { const R = await BK.makeRealm(); seatAll(R, 8); R.x.newGame(5, 20); while (!R.over[0]) { R.x.envoys(); R.x.sign(); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) assert.equal(!!R.pact[i * 6 + j], !!(R.offer[i * 6 + j] && R.offer[j * 6 + i])); R.x.orders(); R.x.accidents(); R.x.calls(); R.x.settle(); } });
test('AI 왕은 사람이 무엇을 고를지 미리 보지 못함', async () => {
  const run = async (strike) => { const R = await BK.makeRealm(); seatAll(R, 7); R.x.setHuman(2); R.x.newGame(9, 20); R.x.envoys(); const hands = Array.from(R.offer).filter((_, k) => k < 12 || k >= 18).join(); for (let j = 0; j < 6; j++) R.offer[12 + j] = R.adj[12 + j]; R.x.sign(); R.x.orders(); const sealed = Array.from(R.order).filter((_, k) => k !== 2).join() + Array.from(R.want).join(); R.order[2] = strike ? Array.from(R.adj.subarray(12, 18)).indexOf(1) : -1; return hands + '|' + sealed; };
  assert.equal(await run(false), await run(true));
});
test('갈림길을 살아 봐도 지금 판은 그대로', async () => { const R = await BK.makeRealm(); seatAll(R, 3); R.x.newGame(3, 20); yearly(R); R.x.envoys(); R.x.sign(); R.x.orders(); const snap = () => [R.owner, R.grain, R.order, R.pact, R.want, R.grudge].map(a => Array.from(a).join()).join('|'), a = snap(), v = Array.from(R.adj.subarray(0, 6)).indexOf(1), f = R.fork(0, v, 50, 5), w = R.reasons(0, v); assert.equal(snap(), a); assert.ok(f.hit > 0 && f.keep > 0); assert.ok(Math.abs(w.full - R.want[v]) < 1e-5); });
test('기억을 0으로 하면 원한도 소문도 남지 않음', async () => { const R = await BK.makeRealm(); R.rules({ mem: 0 }); seatAll(R, 1); R.x.newGame(4, 20); while (!R.over[0]) { yearly(R); for (const f of ['grudge', 'raid', 'good', 'ill', 'fame']) assert.ok(R[f].every(v => v === 0)); } });
test('담아 둔 열두 세상이 모두 켜지고, 평화로운 곳과 아닌 곳이 갈림', async () => { const R = await BK.makeRealm(), k = []; for (let i = 0; i < 12; i++) { R.x.seedPop(5); R.setPop(BK.unpack(BK.WORLDS[i])); R.x.gather(); const c = R.count(); k.push(c.kept); assert.ok(Math.abs(c.kinds.reduce((a, b) => a + b) - 1) < 1e-6); } assert.ok(k.filter(v => v > 0.5).length >= 5); assert.ok(k.some(v => v < 0.2)); });
test('60세대를 진화하면 갓 태어난 왕들보다 잘삶', async () => { const R = await BK.makeRealm(); let a = 0, b = 0; for (const s of [1, 2, 3]) { R.x.seedPop(s); R.x.gather(); a += R.count().wealth; for (let i = 0; i < 60; i++) { R.x.breed(); R.x.gather(); } b += R.count().wealth; } assert.ok(b > a * 1.2, a + ' ' + b); });
