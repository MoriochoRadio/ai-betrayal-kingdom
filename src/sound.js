// 소리: 바느질, 가위질, 행군. 녹음 없이 그때그때 만들어 냄. 처음에는 꺼져 있음
(function () {
  'use strict';
  const BK = globalThis.BK; let ctx = null, on = false;
  const tone = (f, t, d, v, type, to) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02); };
  const hiss = (t, d, v, f, q) => { const n = Math.floor(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), p = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; p.type = 'bandpass'; p.frequency.value = f; p.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(p).connect(g).connect(ctx.destination); s.start(t); };
  const PLAY = {
    sew: t => { for (let i = 0; i < 5; i++) { hiss(t + i * 0.11, 0.05, 0.16, 3200, 2); tone(520 + i * 70, t + i * 0.11, 0.09, 0.05, 'triangle'); } },
    rip: t => { hiss(t, 0.09, 0.5, 5200, 3); hiss(t + 0.17, 0.09, 0.5, 5600, 3); hiss(t + 0.36, 0.5, 0.45, 1500, 0.7); tone(196, t + 0.36, 0.9, 0.16, 'sawtooth', 92); tone(207, t + 0.36, 0.9, 0.12, 'sawtooth', 98); },
    march: t => { for (let i = 0; i < 4; i++) tone(120, t + i * 0.16, 0.12, 0.2, 'sine', 62); },
    end: t => { [392, 494, 587, 784].forEach((f, i) => tone(f, t + i * 0.14, 0.6, 0.07, 'triangle')); } };
  BK.sound = k => { if (!on || !k || !PLAY[k]) return; try { PLAY[k](ctx.currentTime + 0.02); } catch (e) { /* 소리가 막혀도 게임은 이어짐 */ } };
  BK.sound.toggle = () => { if (on) return on = false; try { ctx = ctx || new (globalThis.AudioContext || globalThis.webkitAudioContext)(); ctx.resume(); on = true; } catch (e) { on = false; } return on; };
})();
