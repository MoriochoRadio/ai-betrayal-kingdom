// 네이티브로 키운 세상(왕 240명씩)을 data/worlds.js 로 담음: node tools/pack-worlds.cjs 폴더 개수
const fs = require('fs'), path = require('path'), BK = require('./load.cjs')(), [dir, n] = process.argv.slice(2), w = [];
for (let i = 1; i <= +n; i++) { const b = fs.readFileSync(path.join(dir, i + '.bin')); w.push(BK.pack(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)))); }
fs.writeFileSync(path.join(__dirname, '../data/worlds.js'), '// 기본 규칙에서 600세대 키운 열두 세상의 왕들(세상마다 240명). tools/pack-worlds.cjs 가 만든 파일입니다.\nBK.WORLDS = ' + JSON.stringify(w) + ';\n');
