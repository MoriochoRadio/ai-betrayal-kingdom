// 연대기: 일어난 일을 글로 옮김. 배신의 까닭은 두뇌에서 읽고, 이득은 갈림길을 실제로 다시 살아 보고 적음
(function () {
  'use strict';
  const BK = globalThis.BK, n = k => BK.LANDS[k].name, J = BK.josa;
  const v = (R, f, i, j) => R[f][i * 6 + j];
  const sore = (R, i, j) => R.grudge[i * 6 + j] > 0.5 || R.grudge[j * 6 + i] > 0.5;
  // 까닭 하나를 말로. 그해 그 왕이 실제로 본 값에 맞춰 고름
  const because = (R, key, i, j) => { const him = n(j), li = R.land[i], lj = R.land[j]; switch (key) {
    case 'open': return '맹약을 맺어 국경이 열려 있어서';
    case 'habit': return '작년에도 맹약한 사이라 방심할 것 같아서';
    case 'grudge': return `${him}에 당한 일이 아직 분해서`;
    case 'good': return `${J(him, '이')} 오래 약속을 지켜 만만해 보여서`;
    case 'ill': return `${him}의 나쁜 소문을 들어서`;
    case 'fame': return `${J(him, '이')} 남을 잘 돕는 착한 나라라서`;
    case 'size': return li > lj ? '우리 땅이 더 넓어서' : li < lj ? `${him}의 땅이 더 넓어서` : `${him}의 땅 크기를 보고`;
    case 'hunger': return R.grain[i] < 6 ? '곳간이 비어 가서' : '곳간을 더 채우고 싶어서';
    case 'friends': return '다른 동맹이 남아 있어서';
    case 'theirs': return `${him}에 다른 동맹이 많아서`;
    case 'end': return '마지막 해가 다가와서';
    case 'guilt': return `이미 ${him}에 미움을 사서`;
    case 'dry': return '가뭄이 들어서'; } return ''; };
  // 맹약해서 문이 열렸다는 뻔한 까닭은 뒤로 미룸
  BK.motives = (R, i, j) => { const r = R.reasons(i, j), dull = { open: 1, habit: 1 }, all = r.list.filter(q => q.drop >= 0.05), top = all.filter(q => !dull[q.key]).concat(all.filter(q => dull[q.key])).slice(0, 3); return { p: r.full, top: top.map(q => ({ say: because(R, q.key, i, j), without: q.without })) }; };
  // 배신 한 건을 파헤침. 다음 해 명령 전에 끝나야 함(그 순간의 왕이 본 것을 읽으므로)
  BK.inquest = (R, a, vv) => BK.motives(R, a, vv);
  BK.verdict = f => { const d = f.hit - f.keep; return Math.abs(d) < 2 * f.err ? 0 : d > 0 ? 1 : -1; };
  BK.inquestHtml = q => { const f = q.fork, v = f ? BK.verdict(f) : 0, n = v > 0 ? '남는 배신이었다' : v < 0 ? '손해 보는 배신이었다' : '득도 실도 뚜렷하지 않다';
    return `<p>${q.top.length ? '왜? ' + q.top[0].say + '.' : '뚜렷한 까닭이 없다. 원래 잘 찌르는 왕이다.'}${v ? ' ' + n + '.' : ''}</p><details><summary>속마음과 갈림길 보기</summary><p>이해 찌를 마음은 ${BK.pct(q.p)}였어요.</p>${q.top.length ? '<ul>' + q.top.map(x => `<li>${x.say}. 이게 없었다면 ${BK.pct(x.without)}</li>`).join('') + '</ul>' : ''}${f ? `<p>이 순간부터 ${f.n}번씩 다시 살아 보니, 여섯 해 뒤 살림은 찌른 세상이 평균 <b>${f.hit.toFixed(1)}</b>, 참은 세상이 <b>${f.keep.toFixed(1)}</b>이에요. ${v > 0 ? '찌르는 쪽이 남아요.' : v < 0 ? '참는 쪽이 남아요.' : '차이가 오차 안이에요.'}</p>` : ''}</details>`; };
  // 서명 뒤: 새 맹약과 끊긴 맹약
  BK.signTale = (R, streak, year, met) => { const out = [], fresh = [], gone = [];
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const p = v(R, 'pact', i, j), was = streak[i * 6 + j]; if (p && !was) fresh.push([i, j]); if (!p && was && R.alive[i] && R.alive[j] && v(R, 'adj', i, j)) gone.push([i, j, was]); }
    if (fresh.length > 3) out.push({ kind: 'pact', html: `붉은 실 ${fresh.length}줄이 새로 꿰였다. ${fresh.map(([i, j]) => n(i) + '–' + n(j)).join(', ')}.` });
    else for (const [i, j] of fresh) out.push({ kind: 'pact', html: `${J(n(i), '과')} ${J(n(j), '이')} ${sore(R, i, j) ? '배신을 겪고도 다시 ' : met[i * 6 + j] ? '다시 ' : ''}맹약을 맺었다.` });
    for (const [i, j, y] of gone) { const a = v(R, 'offer', i, j), b = v(R, 'offer', j, i), who = !a && !b ? '서로 손을 거두어' : `${J(n(a ? j : i), '이')} 손을 거두어`; out.push({ kind: 'part', html: `${who} ${n(i)}–${n(j)} 맹약 ${y}년이 끝났다.` }); }
    return out; };
  // 싸움이 끝난 뒤
  BK.warTale = (R, war, me) => { const out = [];
    for (const h of war) { const A = n(h.a), V = n(h.v), land = [R.lost[h.a * 2], R.lost[h.a * 2 + 1]].filter(t => t >= 0).length, res = R.won[h.a] ? `${land ? '땅 ' + land + '조각과 ' : ''}살림 ${R.took[h.a].toFixed(1)}을 빼앗았다.` : '하지만 막혀서 빈손으로 돌아왔다.';
      if (h.stray) out.push({ kind: 'stray', html: `${A} 군대가 ${h.a === me ? '내' : '왕의'} 명령도 없이 ${V} 국경을 넘었다. ${res} ${J(V, '은')} 이것이 오해인 줄 모른다.`, who: [h.a, h.v] });
      else if (h.stab) out.push({ kind: 'stab', html: `<b>${J(A, '이')} ${h.years > 1 ? h.years + '년 맹약한' : '올해 맹약한'} ${V}의 등을 찔렀다.</b>${h.back ? ' 예전에 당한 앙갚음이다.' : ''} ${res}`, who: [h.a, h.v], q: h.q });
      else out.push({ kind: 'raid', same: h.again ? h.a + '>' + h.v : '', html: `${J(A, '이')} ${h.again ? '또 ' : ''}${J(V, '을')} 쳤다${h.back ? ' (예전에 당한 앙갚음)' : ''}. ${res}`, who: [h.a, h.v] });
      if (h.help.length) out.push({ kind: 'aid', same: h.again && !h.stab && !h.stray ? '+' : '', html: `${h.help.map(n).join(', ')} 원군이 ${V}에 달려왔다${R.won[h.a] ? (h.stab ? '. 기습이라 늦었다.' : ', 그래도 막지 못했다.') : '.'}` });
      if (h.none.length) out.push({ kind: 'noaid', same: h.again && !h.stab && !h.stray ? '+' : '', html: `${V}의 부름에 ${h.none.map(n).join(', ')} 원군은 오지 않았다.` }); }
    return out; };
  BK.harvestTale = (R, was) => { const out = []; for (let i = 0; i < 6; i++) { if (R.defect[i] >= 0) out.push({ kind: 'dry', html: `${n(i)} 곳간이 바닥나 땅 한 조각이 이웃으로 넘어갔다.` }); if (was[i] && !R.alive[i]) out.push({ kind: 'fall', html: `<b>${J(n(i), '이')} 지도에서 사라졌다.</b>`, who: [i] }); } return out; };
})();
