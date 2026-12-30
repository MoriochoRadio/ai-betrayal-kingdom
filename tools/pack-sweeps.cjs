// 잰 것(tools/sweep.sh 가 만든 표)을 data/sweeps.js 로 담음: node tools/pack-sweeps.cjs 표...
const fs = require('fs'), path = require('path'), BK = require('./load.cjs')(['data/worlds.js']);
(async () => {
  const rows = process.argv.slice(2).flatMap(f => fs.readFileSync(f, 'utf8').split('\n')).map(l => l.split('\t')).filter(r => r.length > 10), by = {}, keys = { len: [1, 2, 4, 8, 12, 20, 30, 45], mem: [0, 0.3, 0.6, 0.8, 0.95, 1], rumor: [0, 0.2, 0.4, 0.6, 0.8, 1], rich: [0, 0.5, 1, 1.5, 2, 3], scarce: [0, 0.15, 0.3, 0.5, 0.75, 1], noise: [0, 0.02, 0.05, 0.1, 0.2, 0.3] };
  for (const k in keys) by[k] = keys[k].map(v => ({ at: v, w: rows.filter(r => r[0] === (v === BK.RULES[k] ? 'base' : k + '=' + v)).map(r => [+(+r[3]).toFixed(3), +(+r[4]).toFixed(4), +(+r[5]).toFixed(4), +(+r[6]).toFixed(2)]) })).filter(d => d.w.length);
  const start = [], R = await BK.makeRealm(); for (const w of BK.WORLDS) { R.x.seedPop(9); R.setPop(BK.unpack(w)); R.x.setPop(240, 60, 12); R.x.gather(); const c = R.count(); start.push({ kept: +c.kept.toFixed(3), stab: +c.stab.toFixed(4), kinds: c.kinds.map(q => +q.toFixed(3)) }); }
  // 누가 누구를 이기나(tools/duel.c 가 만든 글): 다섯이 사는 곳에 다른 갈래 하나가 끼어들었을 때
  const duel = { home: [], in: [0, 1, 2, 3, 4].map(() => []) }; for (const l of fs.readFileSync(path.join(__dirname, '../.lab/duel.txt'), 'utf8').split('\n')) { let m; if ((m = l.match(/^home (\d) +([\d.]+)/))) duel.home[+m[1]] = +(+m[2]).toFixed(2); if ((m = l.match(/^ +(\d) in (\d) +([\d.]+)/))) duel.in[+m[1]][+m[2]] = +(+m[3]).toFixed(2); }
  const say = JSON.parse(fs.readFileSync(path.join(__dirname, 'sweep-notes.json'), 'utf8'));
  fs.writeFileSync(path.join(__dirname, '../data/sweeps.js'), '// 규칙 하나씩 바꿔 잰 값과 열두 세상의 처음 모습. tools/pack-sweeps.cjs 가 만든 파일입니다.\nBK.SWEEPS = ' + JSON.stringify({ start, by, duel, say }) + ';\n');
})();
