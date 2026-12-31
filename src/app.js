// 화면: 이야기 구경, 왕 되기, 탭
(function () {
  'use strict';
  const BK = globalThis.BK, $ = id => document.getElementById(id), L = BK.LANDS, J = BK.josa, pct = BK.pct;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('bk.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('bk.' + k, JSON.stringify(v)); } catch (e) { /* 저장이 막혀도 게임은 됨 */ } } };
  const app = BK.app = { tab: 'watch', speed: 1, paused: false, world: null };
  const ANY = app.world = { name: '기본 규칙에서 자란 열두 세상', any: true, rules: Object.assign({}, BK.RULES), pop: null };
  let R = null, S = null, runId = 0;
  const face = (k, mood) => `<svg viewBox="-34 -46 68 82" aria-hidden="true">${BK.button(k, mood || '', 30)}</svg>`;
  const swatch = c => `<i class="swatch" style="background:${c}"></i>`;
  BK.swatch = swatch;

  // 시간 -----------------------------------------------------------------
  let wake = null;
  const wait = ms => new Promise(f => { if (app.instant) return f(); let left = ms / app.speed, last = Date.now(); const id = setInterval(() => { const n = Date.now(); if (!app.paused && !document.hidden) left -= n - last; last = n; if (left <= 0) done(); }, 40), done = () => { clearInterval(id); if (wake === done) wake = null; f(); }; wake = done; });

  // 이야기 하나 -------------------------------------------------------------
  const pops = []; // 세상마다 왕 240명
  const newCast = (seed, me) => {
    const r = BK.rng(seed), w = app.world; R.rules(w.rules); R.x.seedPop(seed & 65535 | 1); // 어느 세상의 왕들인지. 구경은 맹약이 살아 있는 세상 가운데서, 왕 되기는 싸움이 잦은 곳까지 섞음
    const from = me >= 0 ? [2, 5, 6, 7, 8, 9, 11] : [6, 7, 8, 8, 9], home = w.any ? from[Math.floor(r() * from.length)] : w.id;
    R.setPop(w.pop || (pops[home] = pops[home] || BK.unpack(BK.WORLDS[home]))); R.x.setPop(240, 40, 12); R.x.gather(); R.x.setPop(240, 14, 12);
    const kinds = [0, 0, 0, 0, 0]; for (let i = 0; i < 240; i++) kinds[R.x.kindOf(i)]++; const most = kinds.indexOf(Math.max(...kinds));
    // 구경할 때는 이야기가 생기게, 먼저 치는 왕(뒤통수파나 약탈파)이 그 세상에 있으면 적어도 한 명은 앉힘
    const idx = [], wild = i => [2, 3].includes(R.x.kindOf(i)); if (me < 0 && kinds[2] + kinds[3] > 3) { let i; do i = Math.floor(r() * 240); while (!wild(i)); idx.push(i); }
    while (idx.length < 6) { const i = Math.floor(r() * 240); if (!idx.includes(i)) idx.splice(Math.floor(r() * (idx.length + 1)), 0, i); }
    const rec = idx.map(i => R.record(i)); idx.forEach((i, k) => R.setBrain(240 + k, R.getBrain(i)));
    // 이야기가 너무 짧지 않게, 여덟 해를 못 채울 판은 다시 뽑음. 왕들은 언제 끝나는지 모름
    const u = w.rules; let end = u.known ? Math.round(u.len) : 0; if (!end) do { end = 1; while (end < 60 && r() > 1 / u.len) end++; } while (end < Math.min(8, u.len));
    R.x.setHuman(me); R.x.newGame(seed & 0x7fffffff, end);
    return { seed, me, rec, home: home + 1, most, share: kinds[most] / 240, names: BK.names(r), log: [], streak: new Array(36).fill(0), met: new Array(36).fill(0), bond: new Array(36).fill(0), stabs: new Array(36).fill(0), mood: ['', '', '', '', '', ''], pick: me >= 0 ? -1 : -1, wants: [], deeds: [0, 1, 2, 3, 4, 5].map(() => ({ stab: 0, raid: 0, aid: 0, no: 0 })), stage: '왕들이 자리에 앉았어요', run: ++runId, hit: null, torn: null, fell: null };
  };
  const alive = s => S === s && s.run === runId;
  const paint = (extra) => { Object.assign(S, { fresh: null, hit: null, torn: null, fell: null, seal: null }, extra); const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.king : null;
    $('quilt').innerHTML = BK.drawQuilt({ owner: Array.from(R.owner), pact: Array.from(S.showPact || R.pact), fresh: S.fresh, torn: S.torn, hits: S.hit, mood: S.mood, me: S.me, pick: S.pick, names: S.names, seal: S.seal, fell: S.fell });
    if (f != null) { const e = $('quilt').querySelector(`[data-king="${f}"]`); if (e) e.focus(); }
    $('when').textContent = R.over[0] && S.ended ? `${R.year[0]}년 만에 막이 내렸어요` : !R.year[0] && S.between ? S.stage : `${R.year[0] + (S.between ? 0 : 1)}년째${R.dry[0] && S.dryShown ? ', 가뭄' : ''}. ${S.stage}`; people(); };
  const cut = async (title, say, ms) => { const c = $('cut'); c.hidden = false; c.firstElementChild.textContent = title; c.lastElementChild.textContent = say; $('quilt').classList.remove('shake'); void $('quilt').getBoundingClientRect(); $('quilt').classList.add('shake'); await wait(ms); c.hidden = true; $('quilt').classList.remove('shake'); };

  async function year(s) {
    const me = s.me, was = Array.from(R.alive), yr = R.year[0] + 1, ev = []; s.between = false; s.mood = ['', '', '', '', '', ''];
    // 1. 사절. AI의 손은 사람이 고르기 전에 이미 정해져 있음
    s.stage = '사절이 오가요'; s.showPact = null; R.x.envoys(); s.dryShown = true; s.adj = Array.from(R.adj);
    if (me >= 0 && R.alive[me]) { s.showPact = Array.from(R.last); paint(); const pick = await askOffers(s, yr); s.showPact = null; if (!alive(s)) return; for (let j = 0; j < 6; j++) R.offer[me * 6 + j] = pick.has(j) && R.adj[me * 6 + j] && R.alive[j] ? 1 : 0; }
    R.x.sign(); ev.push(...BK.signTale(R, s.streak, s.stabs, s.met));
    const fresh = Array.from(R.pact).map((p, i) => p && !s.streak[i] ? 1 : 0); for (let i = 0; i < 36; i++) { if (fresh[i]) s.bond[i]++; s.streak[i] = R.pact[i] ? s.streak[i] + 1 : 0; if (R.pact[i]) s.met[i] = 1; }
    BK.sound(fresh.some(v => v) ? 'sew' : ''); log(yr, ev); s.stage = '붉은 실을 꿰매요'; paint({ fresh }); await wait(ev.length ? 1000 : 500); if (!alive(s)) return;
    // 2. 봉인된 명령. AI가 먼저 정하고 봉한 뒤에야 사람이 고름
    R.x.orders(); s.wants.push({ y: yr, want: Array.from(R.want), order: Array.from(R.order), pact: Array.from(R.pact), adj: s.adj });
    s.stage = '봉인된 명령이 떠났어요'; paint({ seal: Array.from(R.alive) });
    if (me >= 0 && R.alive[me]) { const t = await askOrder(s); if (!alive(s)) return; R.order[me] = t; s.wants[s.wants.length - 1].order[me] = t; paint({ seal: Array.from(R.alive) }); }
    await wait(550); if (!alive(s)) return;
    R.x.accidents(); R.x.calls();
    if (me >= 0) for (let a = 0; a < 6; a++) if (R.prHelp[me * 6 + a] === 1 && R.order[a] >= 0) { const v = R.order[a]; s.mood[v] = 'hurt'; s.mood[a] = 'sly'; paint({ hit: [{ a, v, stab: R.pact[a * 6 + v], help: [] }] }); const go = await askHelp(s, a, v); if (!alive(s)) return; R.help[me * 6 + a] = go ? 1 : 0; }
    const war = []; for (let a = 0; a < 6; a++) { const v = R.order[a]; if (v < 0) continue; const stab = !!R.pact[a * 6 + v], stray = !!R.stray[a], help = [], none = []; for (let h = 0; h < 6; h++) if (R.prHelp[h * 6 + a] >= 0) (R.help[h * 6 + a] ? help : none).push(h); const why = stray || a === me ? null : BK.inquest(R, a, v); // 앙갚음이라는 말은 두뇌에서 원한이 정말 까닭일 때만 씀
      war.push({ a, v, stab, stray, help, none, years: s.streak[a * 6 + v], again: s.lastHit && s.lastHit[a] === v, met: s.bond[a * 6 + v] > 1, nth: stab && !stray ? ++s.stabs[a * 6 + v] : 0, back: !stray && R.grudge[a * 6 + v] + R.raid[a * 6 + v] > 0.3 && (a === me || why.top.some(q => q.key === 'grudge')), q: stab && a !== me ? why : null }); }
    s.lastHit = Array.from(R.order);
    // 3. 드러남
    const dig = (async () => { const q = war.filter(h => h.q), n = Math.max(1, Math.floor(6 / (q.length || 1))); for (const h of q) h.q.fork = await R.forks(h.a, h.v, n, s.seed % 1e6 + yr * 31 + h.a); })();
    if (war.length) { s.stage = '명령이 드러났어요'; for (const h of war) { s.mood[h.a] = h.stray ? 'hurt' : 'sly'; s.mood[h.v] = 'hurt'; } const stabs = war.filter(h => h.stab); BK.sound(stabs.length ? 'rip' : 'march');
      paint({ hit: war, torn: stabs.map(h => [h.a, h.v]) });
      if (stabs.length) { const h = stabs.find(q => q.v === me) || stabs.sort((p, q) => q.years - p.years)[0], more = stabs.length > 1 ? ` 같은 해 배신이 ${stabs.length}건이에요.` : ''; await cut(h.stray ? '오해!' : h.back ? '앙갚음!' : '뒤통수!', (h.stray ? `${L[h.a].name} 군대가 명령도 없이 ${L[h.v].name}의 실을 끊었어요.` : `${J(s.names[h.a], '이')} ${h.years > 1 ? h.years + '년 이어 온' : '갓 꿰맨'} ${L[h.v].name}${h.v === me ? '(나)' : ''}의 실을 잘랐어요.`) + more, 2300); }
      else await wait(1300); await dig; if (!alive(s)) return; }
    // 4. 싸움과 추수
    const own = Array.from(R.owner); s.showPact = Array.from(R.pact); for (const h of war) { s.showPact[h.a * 6 + h.v] = s.showPact[h.v * 6 + h.a] = 0; }
    R.x.settle(); s.between = true; const fell = []; own.forEach((o, t) => { if (o !== R.owner[t]) fell.push(t); });
    for (const h of war) { if (!h.stray) s.deeds[h.a][h.stab ? 'stab' : 'raid']++; if (h.stab) s.streak[h.a * 6 + h.v] = s.streak[h.v * 6 + h.a] = 0; h.help.forEach(k => s.deeds[k].aid++); h.none.forEach(k => s.deeds[k].no++); }
    if (s.log[0] && s.log[0].y === yr) { s.log[0].ev = BK.trimBonds(s.log[0].ev, war); if (!s.log[0].ev.length) s.log.shift(); }
    log(yr, BK.warTale(R, war, me).concat(BK.harvestTale(R, was))); s.stage = war.length ? '상처를 기우고 거두어요' : '조용히 거두었어요'; paint({ fell }); await wait(war.length ? 1100 : 500);
  }
  async function story(me, seed) {
    seed = seed || (Date.now() ^ Math.random() * 1e9) >>> 0; S = newCast(seed, me); const s = S; s.between = true; app.paused = false; buttons(); tale(); $('end').hidden = true; care(); paint(); await wait(700);
    while (alive(s) && !R.over[0] && !(me >= 0 && !R.alive[me])) await year(s);
    if (!alive(s)) return; s.ended = true; BK.sound('end'); s.mood = s.mood.map((m, i) => R.alive[i] ? '' : m); paint(); finish(s);
  }
  app.story = story;

  // 연대기 ----------------------------------------------------------------
  const log = (y, ev) => { if (!ev.length) { return; } const top = S.log[0]; if (top && top.y === y) top.ev.push(...ev); else S.log.unshift({ y, dry: R.dry[0], ev: ev.slice() }); tale(); };
  const evHtml = e => `<div class="ev ${e.kind}">${e.html}${e.q && (S.me < 0 || S.ended) ? BK.inquestHtml(e.q) : ''}</div>`;
  // 해마다 똑같이 되풀이된 싸움은 한 줄로 묶음
  const siege = g => g.ev.every(e => e.same) ? g.ev.flatMap(e => e.facts).map(f => f.a + '>' + f.v).sort().join() : '';
  const tale = () => { const el = S.me >= 0 ? $('tale2') : $('tale'), rows = []; for (const g of S.log) { const k = siege(g), l = rows[rows.length - 1]; if (k && l && l.k === k && l.from === g.y + 1) { l.from = g.y; l.facts.push(...g.ev.flatMap(e => e.facts)); } else rows.push({ k, g, from: g.y, facts: k ? g.ev.flatMap(e => e.facts) : [] }); }
    const sum = e => e.closest('.ev').firstElementChild.textContent + e.closest('li').firstElementChild.textContent, open = new Set([...el.querySelectorAll('details[open]')].map(sum));
    el.innerHTML = rows.map(({ g, from, facts }) => from < g.y ? `<li><div class="yr">${from}~${g.y}년째</div>${BK.siegeTale(facts).map(evHtml).join('')}</li>` : `<li><div class="yr">${g.y}년째${g.dry ? '<span>가뭄</span>' : ''}</div>${g.ev.map(evHtml).join('')}</li>`).join(''); if (open.size) for (const d of el.querySelectorAll('details')) if (open.has(sum(d))) d.open = true; };

  const WORLD_SAY = ['의리파가 많은 세상이에요', '당하면 꼭 갚는 세상이에요', '뒤통수파가 많은 세상이에요', '약탈파가 많은 세상이에요', '은둔파가 많은 세상이에요'];
  const backLink = () => app.world.any ? '' : ' <button type="button" class="link" data-do="anyworld">기본 규칙의 세상들로 돌아가기</button>';
  const homeSay = () => `${app.world.any ? '' : app.world.name.replace(/, 세상 \d+$/, '') + ', '}<b>세상 ${S.home}</b>의 왕들이에요. ${WORLD_SAY[S.most]}(${pct(S.share)}).`;
  // 왕 목록과 세탁 라벨 ------------------------------------------------------
  const people = () => { if (S.me >= 0) { care(); return; } $('cast').innerHTML = `<p class="from">${S.wants.length < 3 && !S.ended ? '왕들은 해마다 이웃과 맹약하고, 아무도 모르게 명령을 내려요. 붉은 실이 터지면 배신이에요. ' : ''}${homeSay()}${backLink()}</p>` + L.map((l, k) => { const d = !R.alive[k], q = S.rec[k]; return `<button type="button" class="who${d ? ' dead' : ''}" data-who="${k}" aria-pressed="${S.pick === k}">${face(k, d ? 'hurt' : S.mood[k])}<span><b>${l.name} ${S.names[k]}</b><small>${swatch(BK.KIND_COLOR[q.kind])}${BK.KINDS[q.kind]}${d ? ', 멸망' : ''}</small></span><span class="val">${d ? '0' : R.wealth(k).toFixed(0)}<small>살림</small></span></button>`; }).join(''); care(); };
  const care = () => { const me = S.me >= 0, box = $(me ? 'care2' : 'care'), k = S.pick; if (k < 0) { box.innerHTML = me ? '' : '<p><small>왕을 누르면 속마음이 적힌 라벨이 나와요.</small></p>'; return; }
    const q = S.rec[k], hide = me && !S.ended, near = L.map((_, j) => j).filter(j => j !== k && R.alive[j] && (S.adj || R.adj)[k * 6 + j]);
    let h = `<div class="care"><button type="button" class="x" data-shut="1" aria-label="라벨 닫기">✕</button><h2>${S.names[k]}</h2><p><small>${L[k].name}${k === S.me ? ', 나' : ''}</small></p>`;
    if (k === S.me) { box.innerHTML = h + '<p>당신이 다스리는 나라예요.</p></div>'; return; }
    if (hide) { const m = S.me, g = R.grudge[m * 6 + k], d = S.deeds[k]; h += `<dl><dt>이번 판 배신</dt><dd>${d.stab}번</dd><dt>맹약 없이 침략</dt><dd>${d.raid}번</dd><dt>원군</dt><dd>${d.aid}번 가고 ${d.no}번 안 감</dd><dt>나와의 맹약</dt><dd>${S.streak[m * 6 + k] ? S.streak[m * 6 + k] + '년째' : '없음'}</dd></dl><p>${g > 0.3 ? '나를 배신한 적이 있어요. ' : ''}속마음은 막이 내리면 알 수 있어요.</p>`; }
    else { h += `<p>${swatch(BK.KIND_COLOR[q.kind])}<b>${BK.KINDS[q.kind]}</b>. ${BK.KIND_SAY[q.kind]}</p><dl><dt>맹약한 해 가운데 배신</dt><dd>${q.pacts ? (q.broke * 100).toFixed(q.broke < 0.1 ? 1 : 0) + '%' : '맹약한 적 없음'}</dd><dt>먼저 찌른 일</dt><dd>10년에 ${(q.first * 10).toFixed(1)}번</dd><dt>먼저 쳐들어간 일</dt><dd>10년에 ${(q.raid1 * 10).toFixed(1)}번</dd><dt>당한 뒤 갚은 일</dt><dd>10년에 ${(q.even * 10).toFixed(1)}번</dd><dt>부르면 달려감</dt><dd>${q.asked ? pct(q.aid) : '부름받은 적 없음'}</dd></dl>`;
      if (R.alive[k] && near.length && S.wants.length) h += `<table class="eyes"><thead><tr><th>올해 마음</th><th>손 내밀기</th><th>치기</th></tr></thead><tbody>${near.map(j => { const a = R.prOffer[k * 6 + j], b = R.want[k * 6 + j]; return `<tr><td>${L[j].name}</td><td><span class="meter red"><i style="width:${pct(a)}"></i></span>${pct(a)}</td><td><span class="meter"><i style="width:${pct(b)}"></i></span>${pct(b)}</td></tr>`; }).join('')}</tbody></table>`;
      h += `<p class="warn" style="margin-top:12px">${BK.CARE[q.kind]}</p>`; }
    box.innerHTML = h + '</div>'; };

  // 끝 --------------------------------------------------------------------
  const ranks = () => L.map((l, k) => ({ k, w: R.wealth(k) })).sort((a, b) => b.w - a.w).map((q, i, all) => ({ ...q, at: 1 + all.filter(o => +o.w.toFixed(1) > +q.w.toFixed(1)).length })); // 살림이 같으면 같은 등수
  const rankHtml = () => `<ol class="rank">${ranks().map(q => `<li class="${q.k === S.me ? 'me' : ''}"><span>${R.alive[q.k] ? q.at : '–'}</span><span>${L[q.k].name} ${q.k === S.me ? '나' : S.names[q.k]} <small>${q.k === S.me ? '' : swatch(BK.KIND_COLOR[S.rec[q.k].kind]) + BK.KINDS[S.rec[q.k].kind] + ', '}배신 ${S.deeds[q.k].stab}번</small></span><b>${R.alive[q.k] ? q.w.toFixed(1) : '멸망'}</b></li>`).join('')}</ol>`;
  const finish = s => { buttons(); if (s.me >= 0) { tale(); reveal(s); look(0); return; } const w = ranks()[0], e = $('end'), t = s.deeds.reduce((a, d) => a + d.stab, 0); e.hidden = false; e.innerHTML = `<div class="ask"><h2>${J(s.names[w.k], '이')} 가장 잘살아요</h2><p>${BK.KINDS[s.rec[w.k].kind]}예요. ${R.year[0]}년 동안 배신이 ${t ? t + '번 있었어요' : '한 번도 없었어요'}.</p>${rankHtml()}<div class="row"><button type="button" class="btn" data-do="again">새 이야기</button><button type="button" class="btn soft" data-do="reign">내가 왕 되기</button></div></div>`; };
  function reveal(s) {
    const me = s.me, dead = !R.alive[me], rk = ranks().find(q => q.k === me).at, foes = L.map((_, k) => k).filter(k => k !== me);
    let near = null; for (const w of s.wants) for (const k of foes) { const p = w.want[k * 6 + me]; if (w.order[k] !== me && w.pact[k * 6 + me] && (!near || p > near.p)) near = { p, k, y: w.y }; }
    const best = app.world.any && store.get('best') || 0, mine = dead ? 0 : R.wealth(me); if (app.world.any && mine > best) store.set('best', mine); // 규칙을 바꾼 판은 기록으로 치지 않음
    const plot = foes.map(k => ({ k, hit: s.wants.filter(w => w.order[k] === me).length, sum: s.wants.reduce((a, w) => a + w.want[k * 6 + me], 0) })).sort((a, b) => b.sum - a.sum), show = s.wants.slice(-24), rows = plot.filter(q => show.some(w => w.adj[q.k * 6 + me])); // 한 번도 이웃이 아니던 나라는 뺌
    const tone = p => p < 0.03 ? '#dfe8e3' : `rgba(74,58,167,${(0.18 + 0.82 * p).toFixed(2)})`;
    $('throne').innerHTML = `<div class="ask"><h2>${dead ? '나라를 잃었어요' : rk === 1 ? '가장 잘사는 나라가 됐어요' : `여섯 나라 중 ${rk}등이에요`}</h2><p>${homeSay()} ${R.year[0]}년 동안 다스렸고 살림은 ${mine.toFixed(1)}이에요.${mine > best && best ? ' 내 최고 기록이에요!' : best ? ` 내 최고 기록은 ${Math.max(best, mine).toFixed(1)}이에요.` : ''}${backLink()}</p>${rankHtml()}
      <h3>누가 내 등을 노렸나</h3><p><small>이웃한 왕마다 해마다 나를 칠 마음이에요${s.wants.length > 24 ? '(마지막 24년)' : ''}. 짙을수록 컸고, 붉은 밑줄은 나와 맹약한 해, ✂는 정말 친 해예요.</small></p>
      <table class="grid" aria-label="해마다 나를 칠 마음"><tbody>${(rows.length ? rows : plot).map(q => `<tr><th scope="row">${L[q.k].name}</th>${show.map(w => { const p = w.want[q.k * 6 + me], on = w.adj[q.k * 6 + me]; return `<td class="${on ? '' : 'gone'}${w.pact[q.k * 6 + me] ? ' bond' : ''}" title="${w.y}년째 ${pct(p)}" style="${on ? 'background-color:' + tone(p) : ''}">${w.order[q.k] === me ? '✂' : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table>
      <p>${near && near.p >= 0.1 ? `${near.y}년째, ${L[near.k].name} ${J(s.names[near.k], '은')} 맹약을 맺고도 당신을 칠 마음이 ${pct(near.p)}였어요. 그해는 참았어요.` : plot[0].hit ? `${L[plot[0].k].name} ${J(s.names[plot[0].k], '이')} 당신을 가장 많이 노렸어요.` : '맹약한 왕 가운데 당신을 크게 노린 왕은 없었어요.'}</p>
      <p><small>AI 왕의 결정은 해마다 당신보다 먼저 정해 봉해 둬요. 당신이 무엇을 고르는지는 보지 못해요.</small></p>
      <div class="row"><button type="button" class="btn" data-do="reign">다시 왕 되기</button></div></div>`; }

  // 왕 되기 ----------------------------------------------------------------
  const throne = () => { const b = app.world.any && store.get('best'); $('throne').innerHTML = `<h2>어느 나라를 다스릴까요?</h2><p><b>막이 내릴 때 살림이 가장 많으면 이겨요.</b> 살림은 곳간과 땅을 더한 값이에요. 이웃과 맹약하면 해마다 살림이 3씩 늘지만, 맹약한 이웃끼리는 문을 열어 두니 서로 찌르기도 쉬워요. 땅을 다 잃으면 거기서 끝나요. ${app.world.rules.known ? `이 규칙에서는 ${Math.round(app.world.rules.len)}년째에 막이 내려요. 다른 왕들도 알고 있어요.` : '언제 막이 내릴지는 아무도 몰라요.'}${b ? ` 내 최고 기록은 살림 ${b.toFixed(1)}이에요.` : ''}</p><div class="pick6">${L.map((l, k) => `<button type="button" data-reign="${k}">${face(k)}${l.name}</button>`).join('')}</div><p><small>${app.world.any ? '어떤 왕들이 모인 세상에 떨어질지는 막이 내리면 알려 줘요.' : '지금 상대: ' + app.world.name + ' <button type="button" class="link" data-do="anyworld">기본 규칙의 세상들로 돌아가기</button>'}</small></p>`; $('tale2').innerHTML = ''; $('care2').innerHTML = ''; };
  let answer = null, keys = false; const askIn = () => { if (keys && !$('throne').contains(document.activeElement)) { const b = $('throne').querySelector('button'); if (b) b.focus(); keys = false; } return new Promise(f => { answer = f; }); }; // 자판으로 하는 사람은 다음 물음의 첫 단추로 데려감
  const nears = s => L.map((_, j) => j).filter(j => j !== s.me && R.alive[j] && R.adj[s.me * 6 + j]);
  const deed = (s, j) => { const m = s.me * 6 + j, d = s.deeds[j], a = []; if (s.streak[m]) a.push(`나와 맹약 ${s.streak[m]}년째`); a.push(d.stab ? `배신 ${d.stab}번` : '배신한 적 없음'); if (d.raid) a.push(`침략 ${d.raid}번`); a.push(`땅 ${R.land[j]}`); return a.join(', '); };
  const purse = s => `<p><b>살림 ${R.wealth(s.me).toFixed(1)}</b> <small>곳간 ${R.grain[s.me].toFixed(1)} + 땅 ${R.land[s.me]}조각</small></p>`;
  const plus = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1);
  // 휴대폰: 물을 때는 물음이, 명령이 드러날 때는 지도가 보이게 함
  const phone = () => matchMedia('(max-width: 960px)').matches, look = up => { if (phone()) setTimeout(() => { if (app.tab === 'reign') up ? window.scrollTo({ top: 0, behavior: 'smooth' }) : $('panel').scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); };
  // 지난해 나에게 생긴 일. 살림이 왜 늘고 줄었는지 바로 알게 함
  const recap = s => { const g = s.log.find(q => q.y === R.year[0]), mine = g ? g.ev.filter(e => e.who && e.who.includes(s.me)) : [], sent = g ? g.ev.flatMap(e => e.aid || []).filter(q => q.k === s.me) : [], held = sent.filter(q => q.held).length; if (!R.year[0]) return ''; const kept = L.map((_, j) => j).filter(j => j !== s.me && s.streak[s.me * 6 + j]).length;
    return `<div class="recap"><p><b>지난해 살림 ${plus(R.wealth(s.me) - s.had)}</b>${s.thirst || kept ? ` <small>${[kept ? `지켜진 맹약 ${kept}개` : '', s.thirst ? '가뭄이라 덜 거둠' : ''].filter(Boolean).join(', ')}</small>` : ''}</p>${mine.map(e => `<p>${e.html.replace(/<\/?b>/g, '')}</p>`).join('')}${sent.length ? `<p>${sent.length > 1 ? `원군을 ${sent.length}번 보내 ${held ? held + '번 막아 냈다' : '한 번도 막지 못했다'}` : held ? '내가 보낸 원군이 막아 냈다' : '원군을 보냈지만 막지 못했다'}.</p>` : ''}</div>`; };
  async function askOffers(s, yr) { const on = new Set(nears(s).filter(j => !s.no || !s.no.has(j))); const draw = () => { $('throne').innerHTML = `<div class="ask"><h2>${yr}년째, 누구에게 손을 내밀까요?</h2>${recap(s)}${purse(s)}${app.world.rules.known ? `<p>막은 ${Math.round(app.world.rules.len)}년째에 내려요.</p>` : ''}${R.dry[0] ? '<p>올해는 가뭄이에요. 거둘 것이 적어요.</p>' : ''}${nears(s).map(j => `<button type="button" class="opt" data-offer="${j}" aria-pressed="${on.has(j)}">${face(j)}<span><b>${L[j].name} ${s.names[j]}</b><small>${deed(s, j)}</small></span><em>${on.has(j) ? '내밀기 ✓' : '안 내밀기'}</em></button>`).join('')}<div class="row"><button type="button" class="btn" data-do="send">사절 보내기</button></div><p><small>나라를 눌러 바꿔요. 둘 다 손을 내밀어야 맹약이 맺어져요.${R.year[0] ? '' : ' 지도에서 왕을 누르면 그 나라가 그동안 한 일이 나와요.'}</small></p></div>`; };
    if (R.year[0]) look(0);
    for (;;) { draw(); const a = await askIn(); if (!alive(s)) return on; if (a === 'send') break; if (typeof a === 'number') on.has(a) ? on.delete(a) : on.add(a); } s.no = new Set([...(s.no || [])].filter(j => !nears(s).includes(j)).concat(nears(s).filter(j => !on.has(j)))); s.had = R.wealth(s.me); s.thirst = R.dry[0]; $('throne').innerHTML = `<div class="ask"><h2>사절이 떠났어요</h2>${purse(s)}</div>`; look(1); return on; }
  const edge = (a, v, aid) => { const p = R.pact[a * 6 + v], A = R.land[a], D = R.land[v] * (p ? 0.45 : 2.2) + aid * (p ? 0.3 : 1); return A * A / (A * A + D * D); }; // 다른 원군은 빼고 셈
  const odds = (s, v) => edge(s.me, v, 0);
  async function askOrder(s) { let t = -1; const m = s.me, bond = nears(s).filter(j => R.pact[m * 6 + j]), shy = nears(s).filter(j => R.offer[m * 6 + j] && !R.offer[j * 6 + m]), came = nears(s).filter(j => !R.offer[m * 6 + j] && R.offer[j * 6 + m]), list = l => l.map(j => L[j].name).join(', '); const draw = () => { $('throne').innerHTML = `<div class="ask"><h2>아무도 모르게 명령을 내리세요</h2><p>${bond.length ? `올해 맹약한 나라: <b>${list(bond)}</b>` : '올해는 맹약한 나라가 없어요.'}${shy.length ? ` 내 손을 잡지 않은 나라: ${list(shy)}.` : ''}${came.length ? ` 내가 거절한 나라: ${list(came)}.` : ''}</p><button type="button" class="opt" data-order="-1" aria-pressed="${t < 0}"><span></span><span><b>가만히 있기</b><small>${bond.length ? `맹약이 지켜지면 살림 +${bond.length * 3}` : '곳간을 지켜요'}, 맹약한 나라가 부르면 원군을 보낼 수 있어요</small></span><em>${t < 0 ? '선택' : ''}</em></button>${nears(s).map(j => { const p = R.pact[m * 6 + j]; return `<button type="button" class="opt hit" data-order="${j}" aria-pressed="${t === j}">${face(j)}<span><b>${L[j].name} ${p ? '등 찌르기' : '치기'}</b><small>성공 ${pct(odds(s, j))}, 원군이 오면 낮아져요. 이기면 살림 ${+(app.world.rules.rich * (p ? 5 : 1)).toFixed(1)}까지와 땅 1조각</small></span><em>${t === j ? '선택' : ''}</em></button>`; }).join('')}${nears(s).length ? `<p><small>군대를 내면 살림이 1 들고, 지면 2를 더 잃어요. ${bond.length ? '등을 찌르면 그 나라와 맹약한 몫 3이 사라지고 ' : '먼저 치면 '}나쁜 소문이 나요.</small></p>` : ''}<div class="row"><button type="button" class="btn" data-do="seal">명령 봉인하기</button></div></div>`; };
    look(0);
    for (;;) { draw(); const a = await askIn(); if (!alive(s)) return -1; if (a === 'seal') break; if (typeof a === 'number') t = a; } $('throne').innerHTML = `<div class="ask"><h2>명령을 봉했어요</h2>${purse(s)}</div>`; look(1); return t; }
  async function askHelp(s, a, v) { $('throne').innerHTML = `<div class="ask"><h2>${J(L[v].name, '이')} 도와 달라고 해요</h2><p>${J(L[a].name, '이')} ${R.pact[a * 6 + v] ? '맹약한 ' : ''}${J(L[v].name, '을')} 치고 있어요. 원군을 보내면 살림이 0.7 들고, 막을 확률이 ${pct(1 - edge(a, v, 0))}에서 ${pct(1 - edge(a, v, R.land[s.me]))}로 올라가요.${R.pact[a * 6 + v] ? ' 기습이라 원군이 큰 힘을 내지 못해요.' : ''}</p><div class="row"><button type="button" class="btn" data-do="aid">원군 보내기</button><button type="button" class="btn soft" data-do="noaid">모른 척하기</button></div></div>`; for (;;) { const q = await askIn(); if (!alive(s)) return false; if (q === 'aid' || q === 'noaid') { $('throne').innerHTML = `<div class="ask"><h2>${q === 'aid' ? '원군이 떠났어요' : '모른 척했어요'}</h2>${purse(s)}</div>`; return q === 'aid'; } } }

  // 단추와 탭 ---------------------------------------------------------------
  const buttons = () => { $('go').textContent = S && S.ended ? '다시 보기' : app.paused ? '이어 보기' : '멈춤'; $('speed').textContent = app.speed + '배속'; $('again').hidden = app.tab === 'reign'; $('go').hidden = app.tab === 'reign'; };
  const stop = () => { runId++; if (wake) wake(); if (answer) { const f = answer; answer = null; f(null); } };
  app.tabTo = t => { if (t === app.tab && S) return; app.tab = t; for (const k of ['watch', 'reign', 'lab']) { const on = k === t; $('tab-' + k).setAttribute('aria-selected', on); $('tab-' + k).tabIndex = on ? 0 : -1; $('page-' + k).hidden = !on; } $('labStage').hidden = t !== 'lab'; $('mapBox').hidden = $('play').hidden = t === 'lab'; $('cut').hidden = true;
    document.body.classList.toggle('lab', t === 'lab');
    if (phone()) scrollTo(0, 0); else if ($('panel').getBoundingClientRect().top < 0) $('panel').scrollIntoView({ block: 'start' }); // 아래까지 내려 읽다가 탭을 바꾸면 위부터
    stop(); if (t === 'watch') story(-1); if (t === 'reign') { S = newCast(1, -1); S.pick = -1; S.stage = '나라를 고르세요'; S.between = true; paint(); throne(); $('when').textContent = '다스릴 나라를 고르세요'; } if (t === 'lab') { $('when').textContent = '규칙을 바꾸면 누가 살아남을까요?'; BK.lab.open(); } buttons(); };
  app.useWorld = (w, tab) => { app.world = w; app.tab = ''; app.tabTo(tab); };
  const say = v => { if (answer) { const f = answer; answer = null; f(v); } };
  const bind = () => {
    $('tabs').addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) app.tabTo(b.id.slice(4)); });
    $('tabs').addEventListener('keydown', e => { const o = ['watch', 'reign', 'lab'], i = o.indexOf(app.tab), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = o[(i + d + 3) % 3]; app.tabTo(n); $('tab-' + n).focus(); } });
    $('go').addEventListener('click', () => { if (S.ended) { const s = S.seed; stop(); story(-1, s); return; } app.paused = !app.paused; buttons(); });
    $('speed').addEventListener('click', () => { app.speed = app.speed === 1 ? 2 : app.speed === 2 ? 5 : 1; buttons(); });
    $('sound').addEventListener('click', () => { const on = BK.sound.toggle(); $('sound').textContent = on ? '소리 끄기' : '소리 켜기'; $('sound').setAttribute('aria-pressed', on); if (on) BK.sound('sew'); });
    $('again').addEventListener('click', () => { stop(); story(-1); });
    const pick = k => { S.pick = S.pick === k ? -1 : k; paint({ torn: S.torn, hit: S.hit, seal: S.seal }); };
    const show = () => { const c = $(S.me >= 0 ? 'care2' : 'care'); if (S.pick >= 0 && c.firstElementChild) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; // 지도에서 고르면 라벨이 보이는 데까지
    $('quilt').addEventListener('click', e => { const g = e.target.closest('[data-king]'), p = e.target.closest('.patch'); if (g || p) { pick(+(g ? g.dataset.king : p.dataset.k)); show(); } });
    $('quilt').addEventListener('keydown', e => { const g = e.target.closest('[data-king]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(+g.dataset.king); show(); } });
    $('panel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.who) { pick(+d.who); const f = $('cast').querySelector(`[data-who="${d.who}"]`); if (f) f.focus(); } else if (d.shut) pick(S.pick); else if (d.offer) { say(+d.offer); refocus(`[data-offer="${d.offer}"]`); } else if (d.order) { say(+d.order); refocus(`[data-order="${d.order}"]`); } else if (d.reign) { stop(); story(+d.reign); } else if (d.do === 'anyworld') { app.world = ANY; const t = app.tab; app.tab = ''; app.tabTo(t); } else if (d.do === 'again') { stop(); story(-1); } else if (d.do === 'reign') { if (app.tab === 'reign') { stop(); throne(); S.ended = true; $('when').textContent = '다스릴 나라를 고르세요'; } else app.tabTo('reign'); } else if (d.do) { keys = e.detail === 0; say(d.do); } });
    const refocus = q => setTimeout(() => { const f = $('throne').querySelector(q); if (f) f.focus(); }, 0); };
  app.state = () => ({ R, S });
  const fail = m => { $('when').textContent = '게임을 켜지 못했어요'; $('cast').innerHTML = `<p id="err">이 브라우저에서 게임을 켜지 못했어요. 최신 크롬, 엣지, 사파리, 파이어폭스에서 다시 열어 주세요. <small>${String(m).slice(0, 160)}</small></p>`; };
  app.ready = BK.makeRealm().then(r => { R = r; bind(); app.tab = ''; app.tabTo(location.hash === '#lab' ? 'lab' : location.hash === '#reign' ? 'reign' : 'watch'); }).catch(e => { fail(e && e.message || e); throw e; });
})();
