// 웹 워커: 세상 하나를 몇 세대 키우고 세대마다 센 것을 보냄
BK_PART(function (root) {
  'use strict';
  const BK = root.BK; if (typeof root.importScripts !== 'function' && !root.BK_IS_WORKER) return;
  let stop = 0, duel = null, asked = 0; // 세상마다 엔진을 따로 켜 번갈아 돌리므로 열두 세상이 같이 자람
  root.onmessage = async e => { const m = e.data; try {
    if (m.op === 'stop') { stop = m.run; return; }
    if (m.op === 'mix') { // 의리파와 뒤통수파를 섞어 앉혀 보기. 셀수록 또렷해지게 조금씩 보냄
      asked = m.run; if (!duel) { duel = await BK.makeRealm(); m.hall.forEach((h, k) => duel.setHall(k, h)); } if (asked !== m.run) return;
      const sum = [0, 1, 2, 3, 4, 5, 6].map(() => [0, 0]), n = 1000; let c = 0, last = null;
      const more = () => { if (asked !== m.run) return; duel.rules(m.rules); c++; last = sum.map((q, k) => { const r = duel.mix(0, 2, k, n, m.run * 64 + c); q[0] += r[0]; q[1] += r[1]; return [r[2], r[3]]; }); const f = Math.sqrt(c); root.postMessage({ run: m.run, mix: 1, n: n * c, keep: sum.slice(1).map(q => q[0] / c), stab: sum.slice(0, 6).map(q => q[1] / c), err: Math.max(...last.slice(1, 6).map(q => Math.max(q[0], q[1]))) / f, done: c >= m.times }); if (c < m.times) setTimeout(more, 0); }; more(); return; }
    if (m.op === 'grow') { const R = await BK.makeRealm();
      R.x.seedPop(m.seed); if (m.pop) R.setPop(m.pop); R.rules(BK.RULES); let n = 0;
      if (m.pop) { R.x.gather(); root.postMessage({ run: m.run, world: m.world, gen: 0, c: R.count() }); } R.rules(m.rules);
      const step = () => { if (stop === m.run) return root.postMessage({ run: m.run, world: m.world, stopped: 1 });
        for (let k = 0; k < 2 && n < m.gens; k++) { if (n) R.x.breed(); n++; R.x.gather(); root.postMessage({ run: m.run, world: m.world, gen: n, c: R.count() }); }
        if (n >= m.gens) root.postMessage({ run: m.run, world: m.world, done: 1, pop: R.getPop() }); else setTimeout(step, 0); };
      step();
    }
  } catch (err) { root.postMessage({ run: m.run, world: m.world, error: String(err && err.stack || err) }); } };
});
