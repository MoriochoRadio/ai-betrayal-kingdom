// 진짜 브라우저 대신 jsdom에서 페이지 전체를 켭니다. (글꼴과 배치, 움직임은 확인하지 못함)
const { JSDOM, VirtualConsole } = require('jsdom'), fs = require('fs'), path = require('path'), { Worker: NodeWorker } = require('worker_threads'), ROOT = path.join(__dirname, '..');
module.exports = async opt => {
  const o = Object.assign({ hash: '', instant: true }, opt), errors = [], vc = new VirtualConsole(); vc.on('jsdomError', e => { if (!/Could not load|Not implemented/.test(e.message)) errors.push(e.message + ' ' + (e.detail && e.detail.stack || '')); });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<link[^>]+>/g, ''), srcs = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  const dom = new JSDOM(html.replace(/<script src="[^"]+"><\/script>/g, ''), { url: 'https://example.test/' + o.hash, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc }), w = dom.window, crew = new Set(), blobs = {}; let id = 0;
  for (const k of ['Float32Array', 'Uint8Array', 'Float64Array', 'Int32Array', 'ArrayBuffer', 'WebAssembly']) w[k] = globalThis[k];
  w.matchMedia = () => ({ matches: false }); w.Element.prototype.scrollIntoView = () => {}; w.SVGElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
  w.Blob = class { constructor(p) { this.text = p.join(''); } }; w.URL.createObjectURL = b => { blobs['blob:' + ++id] = b.text; return 'blob:' + id; };
  w.Worker = class { constructor(u) { this.n = new NodeWorker("const {parentPort:p}=require('worker_threads');globalThis.self=globalThis;globalThis.BK_IS_WORKER=true;globalThis.postMessage=m=>p.postMessage(m);p.on('message',d=>globalThis.onmessage({data:d}));\n" + blobs[u], { eval: true }); crew.add(this.n); this.n.on('message', d => this.onmessage && this.onmessage({ data: d })); this.n.on('error', e => { errors.push('worker ' + e.stack); if (this.onerror) this.onerror({ message: e.message }); }); } postMessage(m) { this.n.postMessage(m); } terminate() { this.n.terminate(); } };
  for (const s of srcs) { w.eval(fs.readFileSync(path.join(ROOT, s), 'utf8') + '\n//# sourceURL=' + s); if (s === 'src/app.js') { w.BK.app.instant = o.instant; await w.BK.app.ready; } }
  const $ = q => w.document.querySelector(q), wait = ms => new Promise(f => setTimeout(f, ms)), until = async (f, ms, what) => { const t = Date.now(); while (!f()) { if (errors.length) throw new Error(errors.join('\n').slice(0, 1500)); if (Date.now() - t > ms) throw new Error('기다리다 끝남: ' + what); await wait(15); } };
  return { w, $, BK: w.BK, app: w.BK.app, errors, wait, until, close() { for (const n of crew) n.terminate(); w.close(); } };
};
