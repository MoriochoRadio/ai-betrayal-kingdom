// 조각보 지도: 땅은 천 조각, 왕은 단추, 맹약은 붉은 바느질, 배신은 터진 실밥
(function () {
  'use strict';
  const BK = globalThis.BK, W = 8, H = 6, C = 100, M = 26, r = BK.rng(77);
  const V = []; for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) { const e = x === 0 || x === W, f = y === 0 || y === H; V.push([M + x * C + (r() - 0.5) * (e ? 8 : 30), M + y * C * 0.96 + (r() - 0.5) * (f ? 8 : 26)]); }
  const at = (x, y) => V[y * (W + 1) + x], n1 = v => v.toFixed(1);
  const corners = t => { const x = t % W, y = Math.floor(t / W); return [at(x, y), at(x + 1, y), at(x + 1, y + 1), at(x, y + 1)]; };
  const mid = t => { const p = corners(t); return [(p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4]; };
  const inset = (p, d) => { const c = [0, 1].map(k => (p[0][k] + p[1][k] + p[2][k] + p[3][k]) / 4); return p.map(q => { const l = Math.hypot(q[0] - c[0], q[1] - c[1]); return [q[0] + (c[0] - q[0]) * d / l, q[1] + (c[1] - q[1]) * d / l]; }); };
  const poly = p => p.map(q => n1(q[0]) + ',' + n1(q[1])).join(' ');
  const EDGES = []; for (let t = 0; t < 48; t++) { const p = corners(t); if (t % W < W - 1) EDGES.push([t, t + 1, p[1], p[2]]); if (t + W < 48) EDGES.push([t, t + W, p[3], p[2]]); }
  const PAT = {
    dot: m => `<pattern id="f0" width="22" height="22" patternUnits="userSpaceOnUse"><rect width="22" height="22" fill="${m.base}"/><circle cx="6" cy="6" r="3.4" fill="${m.mark}"/><circle cx="17" cy="17" r="3.4" fill="${m.mark}"/></pattern>`,
    stripe: m => `<pattern id="f1" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><rect width="14" height="14" fill="${m.base}"/><rect width="2.6" height="14" fill="${m.mark}"/></pattern>`,
    gingham: m => `<pattern id="f2" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="${m.base}"/><rect width="13" height="26" fill="${m.mark}" opacity=".42"/><rect width="26" height="13" fill="${m.mark}" opacity=".42"/></pattern>`,
    cross: m => `<pattern id="f3" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${m.base}"/><path d="M4 4l5 5M9 4l-5 5M13 13l4 4M17 13l-4 4" stroke="${m.mark}" stroke-width="1.6"/></pattern>`,
    wave: m => `<pattern id="f4" width="24" height="14" patternUnits="userSpaceOnUse"><rect width="24" height="14" fill="${m.base}"/><path d="M0 8q6-7 12 0t12 0" fill="none" stroke="${m.mark}" stroke-width="2.4"/></pattern>`,
    tri: m => `<pattern id="f5" width="24" height="22" patternUnits="userSpaceOnUse"><rect width="24" height="22" fill="${m.base}"/><path d="M3 9l4-7 4 7zM15 20l4-7 4 7z" fill="${m.mark}"/></pattern>` };
  BK.fabricDefs = () => BK.LANDS.map(l => PAT[l.art](l)).join('');
  // 붉은 실: 경계를 넘나드는 갈지자 바늘땀
  const stitch = (a, b, k) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, n = Math.max(4, Math.round(L / 11)), s = []; for (let i = 0; i <= n; i++) { const d = 8 + (L - 16) * i / n, w = (i % 2 ? 1 : -1) * k; s.push(n1(a[0] + ux * d - uy * w) + ' ' + n1(a[1] + uy * d + ux * w)); } return 'M' + s.join('L'); };
  const seat = (owner, k) => { let sx = 0, sy = 0, n = 0; const c = []; for (let t = 0; t < 48; t++) if (owner[t] === k) { const m = mid(t); c.push([t, m]); sx += m[0]; sy += m[1]; n++; } if (!n) return null; sx /= n; sy /= n; c.sort((a, b) => Math.hypot(a[1][0] - sx, a[1][1] - sy) - Math.hypot(b[1][0] - sx, b[1][1] - sy)); return { t: c[0][0], x: c[0][1][0], y: c[0][1][1] }; };
  BK.seats = owner => BK.LANDS.map((_, k) => seat(owner, k));
  // 단추 왕. 구멍 둘이 눈이고 실이 눈썹
  BK.button = (k, mood, R) => { const L = BK.LANDS[k], dark = ['#8A4B12', '#7D1F45', '#4C6B3C', '#123F57'].includes(L.btn), hole = dark ? '#0B1F1C' : '#3A2A14', line = dark ? '#FFF6DE' : '#3A2A14', e = R * 0.33, h = R * 0.15;
    const eye = s => mood === 'hurt' ? `<path d="M${-e * s - h} ${-h}l${2 * h} ${2 * h}M${-e * s + h} ${-h}l${-2 * h} ${2 * h}" stroke="${line}" stroke-width="${R * 0.09}" stroke-linecap="round"/>` : `<circle cx="${e * s}" cy="0" r="${h}" fill="${hole}" stroke="${line}" stroke-width="${R * 0.05}"/>`;
    const brow = mood === 'sly' ? `M${-e * 1.7} ${-R * 0.42}L${-e * 0.4} ${-R * 0.22}M${e * 1.7} ${-R * 0.42}L${e * 0.4} ${-R * 0.22}` : mood === 'hurt' ? `M${-e * 1.6} ${-R * 0.2}L${-e * 0.5} ${-R * 0.4}M${e * 1.6} ${-R * 0.2}L${e * 0.5} ${-R * 0.4}` : `M${-e * 1.6} ${-R * 0.33}h${e * 1.1}M${e * 0.5} ${-R * 0.33}h${e * 1.1}`;
    const mouth = mood === 'sly' ? `M${-R * 0.22} ${R * 0.4}q${R * 0.3} ${R * 0.1} ${R * 0.46} ${-R * 0.12}` : mood === 'hurt' ? `M${-R * 0.2} ${R * 0.46}q${R * 0.2} ${-R * 0.18} ${R * 0.4} 0` : `M${-R * 0.2} ${R * 0.38}q${R * 0.2} ${R * 0.14} ${R * 0.4} 0`;
    return `<path d="M${-R * 0.52} ${-R * 0.82}l${-R * 0.06} ${-R * 0.5}l${R * 0.3} ${R * 0.22}l${R * 0.28} ${-R * 0.36}l${R * 0.28} ${R * 0.36}l${R * 0.3} ${-R * 0.22}l${-R * 0.06} ${R * 0.5}z" fill="#F7F4E3" stroke="#14302C" stroke-width="1.5" stroke-linejoin="round"/><circle r="${R}" fill="${L.btn}" stroke="#14302C" stroke-width="1.5"/><circle r="${R * 0.8}" fill="none" stroke="${line}" stroke-opacity=".45" stroke-width="${R * 0.06}"/>${eye(-1)}${eye(1)}<path d="${brow}" stroke="${line}" stroke-width="${R * 0.09}" stroke-linecap="round" fill="none"/><path d="${mouth}" stroke="${line}" stroke-width="${R * 0.08}" stroke-linecap="round" fill="none"/>`; };
  const scissors = '<g class="snip"><g class="blade a"><path d="M0 0L34 -7L36 -3L2 4z" fill="#D5DEE0" stroke="#14302C" stroke-width="1.4"/><circle cx="-9" cy="7" r="7" fill="none" stroke="#14302C" stroke-width="8"/><circle cx="-9" cy="7" r="7" fill="none" stroke="#F7F4E3" stroke-width="5"/></g><g class="blade b"><path d="M0 0L34 7L36 3L2 -4z" fill="#EEF3F3" stroke="#14302C" stroke-width="1.4"/><circle cx="-9" cy="-7" r="7" fill="none" stroke="#14302C" stroke-width="8"/><circle cx="-9" cy="-7" r="7" fill="none" stroke="#F7F4E3" stroke-width="5"/></g></g>';
  /* s: { owner, pact(36), fresh(36, 새 맹약), torn:[[a,v]], hits:[{a,v,stab,help:[]}], mood[6], me, pick, names, seal(명령 봉인 중), fell:[t] } */
  BK.drawQuilt = s => {
    const o = s.owner, seats = BK.seats(o), torn = new Set((s.torn || []).map(p => Math.min(...p) * 6 + Math.max(...p))), out = [];
    out.push(`<defs>${BK.fabricDefs()}<filter id="soft" x="-5%" y="-5%" width="110%" height="112%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#06201C" flood-opacity=".5"/></filter></defs>`);
    out.push('<g filter="url(#soft)">');
    for (let t = 0; t < 48; t++) { const p = corners(t), L = BK.LANDS[o[t]]; out.push(`<g class="patch${s.fell && s.fell.includes(t) ? ' new' : ''}" data-k="${o[t]}"><polygon points="${poly(inset(p, 3))}" fill="url(#f${o[t]})" stroke="${L.mark}" stroke-width="1.5" stroke-linejoin="round"/><polygon points="${poly(inset(p, 11))}" fill="none" stroke="${L.art === 'cross' ? '#8C7B5C' : '#fff'}" stroke-opacity=".6" stroke-width="1.4" stroke-dasharray="5 4"/></g>`); }
    out.push('</g><g class="threads">');
    for (const [a, b, p, q] of EDGES) { const i = o[a], j = o[b]; if (i === j) continue; const key = Math.min(i, j) * 6 + Math.max(i, j);
      if (torn.has(key)) { const c = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L; for (let k = 0; k < 6; k++) { const d = (k - 2.5) * L / 7, w = k % 2 ? 1 : -1, x = c[0] + ux * d, y = c[1] + uy * d; out.push(`<path class="shred s${k % 3}" d="M${n1(x)} ${n1(y)}q${n1(-uy * 9 * w)} ${n1(ux * 9 * w)} ${n1(ux * 7 - uy * 15 * w)} ${n1(uy * 7 + ux * 15 * w)}"/>`); } }
      else if (s.pact && s.pact[i * 6 + j]) { const d = stitch(p, q, 6.5); out.push(`<path class="thread back" d="${d}"/><path class="thread${s.fresh && s.fresh[i * 6 + j] ? ' sew' : ''}" pathLength="100" d="${d}"/>`); } }
    out.push('</g>');
    const top = []; if (s.hits) for (const h of s.hits) { const A = seats[h.a], B = seats[h.v]; if (!A || !B) continue; const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy), g = Math.atan2(dy, dx) * 180 / Math.PI, x1 = A.x + dx / L * 36, y1 = A.y + dy / L * 36, x2 = B.x - dx / L * 34, y2 = B.y - dy / L * 34, mx = A.x + dx * 0.52, my = A.y + dy * 0.52;
      out.push(`<path class="chalk${h.stab ? ' stab' : ''}" d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}"/>`);
      for (const k of h.help || []) { const Hh = seats[k]; if (Hh) out.push(`<path class="aid" d="M${n1(Hh.x)} ${n1(Hh.y)}Q${n1((Hh.x + B.x) / 2 + 20)} ${n1((Hh.y + B.y) / 2 - 26)} ${n1(B.x)} ${n1(B.y)}"/>`); }
      top.push(`<g transform="translate(${n1(mx)} ${n1(my)}) rotate(${n1(g)}) scale(1.3)">${scissors}</g>`); }
    out.push('<g class="kings">');
    seats.forEach((c, k) => { if (!c) return; const L = BK.LANDS[k], big = 27, nm = L.name, me = s.me === k, w = me ? 78 : 58;
      out.push(`<g class="king${s.pick === k ? ' pick' : ''}" data-king="${k}" role="button" tabindex="0" aria-label="${nm} ${s.names ? s.names[k] : ''}${me ? ', 나' : ''}" transform="translate(${n1(c.x)} ${n1(c.y - 6)})"><circle class="halo" r="${big + 8}"/>${BK.button(k, s.mood ? s.mood[k] : '', big)}${s.seal && s.seal[k] ? '<g class="seal" transform="translate(24 -20)"><rect x="-13" y="-9" width="26" height="18" rx="2" fill="#F7F4E3" stroke="#14302C" stroke-width="1.5"/><path d="M-13 -9L0 2L13 -9" fill="none" stroke="#14302C" stroke-width="1.5"/><circle cy="2" r="4.4" fill="#D93844"/></g>' : ''}<g transform="translate(0 ${big + 15})"><rect x="${-w / 2}" y="-11" width="${w}" height="22" fill="${me ? '#D93844' : '#F7F4E3'}" stroke="#14302C" stroke-width="1.2"/><text y="5.5" text-anchor="middle" class="tag" fill="${me ? '#fff' : '#14302C'}">${nm}${me ? ' 나' : ''}</text></g></g>`); });
    out.push('</g>'); return out.concat(top).join('');
  };
  BK.QUILT_BOX = '0 0 852 630';
})();
