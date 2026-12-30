// 각 파일을 페이지에서 실행하고, 같은 글자를 모아 웹 워커에도 넘깁니다.
(function (root) {
  root.BK = root.BK || {};
  root.BK_PARTS = [];
  root.BK_PART = def => { root.BK_PARTS.push('(' + def + ')(self);'); def(root); };
  root.BK.workerSource = () => 'self.BK={};self.REALM_WASM=' + JSON.stringify(root.REALM_WASM || '') + ';' + root.BK_PARTS.join('\n');
})(typeof globalThis !== 'undefined' ? globalThis : self);
