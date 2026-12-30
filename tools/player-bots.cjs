// 사람 자리에 간단한 전략을 앉혀 몇 등을 하는지 잼: node tools/player-bots.cjs 판수
const BK = require('./load.cjs')(['data/worlds.js']), N = +process.argv[2] || 300;
const BOTS = {
  '늘 지킴': { offer: () => 1, hit: () => -1, help: 1 },
  '받은 대로(배신당하면 세 해 절교)': { offer: (m, j, y) => !(m.hurt[j] > y - 4), hit: () => -1, help: 1 },
  '배신당하면 되찌름': { offer: () => 1, hit: (m, y, R, me) => { for (let j = 0; j < 6; j++) if (m.hurt[j] === y - 1 && R.pact[me * 6 + j]) return j; return -1; }, help: 1 },
  '해마다 한 곳 찌름': { offer: () => 1, hit: (m, y, R, me) => { let b = -1; for (let j = 0; j < 6; j++) if (R.pact[me * 6 + j] && (b < 0 || R.land[j] < R.land[b])) b = j; return b; }, help: 0 },
  '세 해마다 한 번 찌름': { offer: () => 1, hit: (m, y, R, me) => y % 3 ? -1 : BOTS['해마다 한 곳 찌름'].hit(m, y, R, me), help: 0 },
  '문 닫고 혼자': { offer: () => 0, hit: () => -1, help: 0 },
  '원군을 안 보냄': { offer: () => 1, hit: () => -1, help: 0 } };
(async () => { const R = await BK.makeRealm(), homes = [2, 5, 6, 7, 8, 9, 11], pops = homes.map(h => BK.unpack(BK.WORLDS[h]));
  for (const name in BOTS) { const b = BOTS[name], r = BK.rng(5); let rank = 0, win = 0, dead = 0, w = 0; for (let g = 0; g < N; g++) { const p = pops[g % homes.length]; for (let i = 0; i < 6; i++) { const q = Math.floor(r() * 240); R.setBrain(240 + i, p.subarray(q * 144, q * 144 + 144)); } let end; do { end = 1; while (end < 60 && r() > 1 / 20) end++; } while (end < 8); const me = 0, m = { hurt: new Array(6).fill(-99) };
      R.x.setHuman(me); R.x.newGame(g + 1, end); for (let y = 1; !R.over[0] && R.alive[me]; y++) { R.x.envoys(); for (let j = 0; j < 6; j++) R.offer[j] = R.adj[j] && b.offer(m, j, y) ? 1 : 0; R.x.sign(); R.x.orders(); R.order[me] = b.hit(m, y, R, me); R.x.accidents(); R.x.calls(); for (let a = 0; a < 6; a++) if (R.prHelp[a] === 1) R.help[a] = b.help; for (let a = 0; a < 6; a++) if (R.order[a] === me && R.pact[a * 6]) m.hurt[a] = y; R.x.settle(); }
      const mine = R.wealth(0); let k = 1; for (let j = 1; j < 6; j++) k += R.wealth(j) > mine; rank += k; win += k === 1; dead += !R.alive[0]; w += mine / end; }
    console.log(`${name}: 평균 ${(rank / N).toFixed(2)}등, 1등 ${(100 * win / N).toFixed(0)}%, 멸망 ${(100 * dead / N).toFixed(0)}%, 한 해 살림 ${(w / N).toFixed(2)}`); } })();
