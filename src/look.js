// 생김새: 나라(천 여섯 가지), 왕(단추) 이름, 우리말 조사
(function () {
  'use strict';
  const BK = globalThis.BK;
  // 천마다 색과 무늬가 모두 달라 색을 구별하기 어려워도 무늬로 알아볼 수 있음
  BK.LANDS = [
    { name: '골무국', base: '#E8B23A', mark: '#B9801A', btn: '#8A4B12', art: 'dot' },
    { name: '누비국', base: '#3E64AE', mark: '#8FB0E6', btn: '#F2C9A0', art: 'stripe' },
    { name: '매듭국', base: '#F19AB0', mark: '#D9607F', btn: '#7D1F45', art: 'gingham' },
    { name: '솔기국', base: '#F0E8D8', mark: '#B9A98A', btn: '#4C6B3C', art: 'cross' },
    { name: '주름국', base: '#79C4DA', mark: '#2F8CA8', btn: '#123F57', art: 'wave' },
    { name: '시침국', base: '#7B5299', mark: '#C9A3E2', btn: '#F5E27A', art: 'tri' }];
  const NAMES = ['보풀', '자투리', '안감', '소매', '깃털', '심지', '밑단', '호크', '옷핀', '지퍼', '벨벳', '모직', '리넨', '플란넬', '트위드', '광목', '누빔', '레이스', '프릴', '태슬', '방울', '니트', '비단', '삼베', '펠트', '망사', '골덴', '실타래'];
  BK.names = r => { const p = NAMES.slice(); for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p.slice(0, 6).map(n => n + '왕'); };
  BK.KIND_COLOR = ['#D93844', '#D08A00', '#4A3AA7', '#2487C9', '#3C9A74'];
  BK.KIND_ORDER = [0, 2, 1, 3, 4]; // 쌓아 그릴 때의 차례(이웃한 색이 잘 갈리게)
  BK.KIND_SAY = ['맹약하고, 지킨다', '당하면 갚는다', '맹약해 놓고 먼저 찌른다', '맹약 없이 쳐들어간다', '문을 닫고 혼자 산다'];
  // 세탁 라벨의 취급 주의
  BK.CARE = ['오래 두어도 모양이 변하지 않음', '건드리면 건드린 만큼 돌려줌', '등 뒤에 두지 마시오', '다른 옷과 따로 보관하시오', '혼자 두면 편안함'];
  const jong = w => { const c = w.charCodeAt(w.length - 1); if (c >= 48 && c <= 57) return '013678'.includes(w[w.length - 1]); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 > 0; };
  const J = { '이': ['이', '가'], '은': ['은', '는'], '을': ['을', '를'], '과': ['과', '와'] };
  BK.josa = (w, k) => w + J[k][jong(w) ? 0 : 1];
  BK.pct = v => Math.round(v * 100) + '%';
})();
