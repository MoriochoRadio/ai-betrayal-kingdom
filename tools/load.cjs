// 브라우저용 파일을 node에서 그대로 읽어 씀
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load(extra) { for (const f of ['src/realm.wasm.js', 'src/part.js', 'src/realm.js'].concat(extra || [])) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), { filename: f }); return globalThis.BK; };
