// Moñito · interfaz y datos
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText.js';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin.js';
import * as M from './media.js?v=2';
import { badText } from './filtro.js?v=1';
gsap.registerPlugin(SplitText, DrawSVGPlugin);
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const rid = n => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < n; i++) s += a[Math.floor(Math.random() * a.length)]; return s };
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };
const toast = (t, ms = 2800) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), ms) };
$('#toast').addEventListener('click', e => e.currentTarget.classList.remove('on'));
const parseDate = s => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1) };
const fmtDate = s => parseDate(s).toLocaleDateString('es', { day: 'numeric', month: 'long' });
const localISO = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
// todos los regalos se abren en Navidad: el próximo 25 de diciembre (hoy, si hoy es Navidad)
const defaultOpen = () => { const n = new Date(); let y = n.getFullYear(); if (n > new Date(y, 11, 25, 23, 59, 59)) y++; return y + '-12-25' };
const toXmas = s => { const d = parseDate(s), y = d.getFullYear(); return (d > new Date(y, 11, 25) ? y + 1 : y) + '-12-25' };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) gsap.globalTimeline.timeScale(20);
gsap.defaults({ ease: 'power3.out', duration: .7 });
/* título: letras que suben desde una máscara por palabra */
function splitChars(el) { return SplitText.create(el, { type: 'words,chars', mask: 'words', wordsClass: 'wm' }).chars }
/* entrada escalonada del texto de la izquierda */
function revealHud(soft) {
  const h = hud.querySelector('h1'), rest = [...hud.children].filter(c => c !== h);
  gsap.killTweensOf(hud.querySelectorAll('*'));
  if (soft) { gsap.from(rest, { autoAlpha: 0, y: 10, stagger: .04, duration: .5 }); return }
  const tl = gsap.timeline();
  if (!booted) { booted = true; tl.delay(2.1) }
  if (h) tl.from(splitChars(h), { yPercent: 105, stagger: .018, duration: 1.1, ease: 'expo.out' });
  const code = hud.querySelector('.code'); if (code) tl.from(code, { autoAlpha: 0, letterSpacing: '.5em', duration: 1.1, ease: 'expo.out' }, .4);
  tl.from(rest, { autoAlpha: 0, y: 22, stagger: .08, duration: .8 }, h ? '-=.7' : 0);
  const btns = hud.querySelectorAll('.btn'); if (btns.length) tl.from(btns, { scale: .85, duration: .7, stagger: .06, ease: 'back.out(2)' }, '<.1');
}
let lastHud = '', booted = false;
/* botones magnéticos: siguen un poco al puntero */
if (matchMedia('(pointer: fine)').matches && !reduce) {
  document.addEventListener('pointermove', e => {
    const b = e.target.closest?.('.btn'); document.querySelectorAll('.btn.mag').forEach(o => { if (o !== b) { o.classList.remove('mag'); gsap.to(o, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.35)' }) } });
    if (!b) return; b.classList.add('mag'); const r = b.getBoundingClientRect();
    gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .4, duration: .4, ease: 'power3.out' });
  });
}
/* el moño de la carga se dibuja solo */
{ const L = document.querySelector('#loader'), parts = L.querySelectorAll('svg path, svg rect');
  gsap.timeline().fromTo(parts, { drawSVG: '50% 50%', fillOpacity: 0 }, { drawSVG: '0% 100%', duration: 1, stagger: .12, ease: 'power2.inOut' }).to(parts, { fillOpacity: 1, duration: .5, stagger: .06 }, '-=.3')
    .from(L.querySelector('p'), { autoAlpha: 0, y: 8, duration: .9, ease: 'power2.out' }, .3); }
const isMobile = () => innerWidth <= 760;
const daysTo = s => { const d = Math.max(0, Math.ceil((parseDate(s) - Date.now()) / 864e5)); return d === 0 ? 'horas' : d === 1 ? '1 día' : d + ' días' };
/* ---------- sound ---------- */
let AC=null,muted=LS.get('mn-mute',false);
const ac=()=>{if(muted)return null;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}};
function tone(f,t0,dur,type='sine',vol=.18){const a=ac();if(!a)return;const o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.value=f;const t=a.currentTime+t0;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(a.destination);o.start(t);o.stop(t+dur+.05)}
function bell(f=880,t0=0,v=.14){tone(f,t0,1.4,'sine',v);tone(f*2.76,t0,.6,'sine',v*.35);tone(f*5.4,t0,.25,'sine',v*.15)}
function noise(t0,dur,freq,vol=.25){const a=ac();if(!a)return;const b=a.createBuffer(1,a.sampleRate*dur,a.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);const s=a.createBufferSource();s.buffer=b;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=freq;f.Q.value=.8;const g=a.createGain();g.gain.value=vol;s.connect(f).connect(g).connect(a.destination);s.start(a.currentTime+t0)}
const SFX={
  jingle(){[0,.07,.14,.21].forEach((t,i)=>bell(1800+i*120,t,.04))},
  shake(){noise(0,.18,900,.18);[0,.06,.12].forEach(t=>bell(2200,t,.03))},
  rip(){noise(0,.45,2400,.35);noise(.1,.3,1200,.25)},
  pop(){tone(520,0,.12,'triangle',.25);tone(900,.04,.15,'triangle',.18)},
  magic(){[523,659,784,1047,1319].forEach((f,i)=>bell(f,i*.09,.09))},
  thud(){tone(110,0,.25,'sine',.35);noise(0,.12,300,.2)},
  tick(){tone(1400,0,.03,'square',.03)},
  chord(){[392,494,587,784].forEach((f,i)=>bell(f,i*.03,.08))},
  chirp(){[880,1320,1760,1480].forEach((f,i)=>tone(f*(.9+Math.random()*.2),i*.055,.07,'sine',.16))},
  motif(){[[784,0],[988,.12],[1175,.24],[1568,.42],[1175,.62],[1568,.74]].forEach(([f,t])=>bell(f,t,.1))}
};
const setMuteUI=()=>{$('#mute').setAttribute('aria-label',muted?'Sonido desactivado':'Sonido activado');$('#wave').style.opacity=muted?0:1};
$('#mute').onclick=()=>{muted=!muted;LS.set('mn-mute',muted);setMuteUI();if(!muted){unlockAudio();SFX.chord();MUSIC.start()}else{MUSIC.stop();keepAlive&&keepAlive.pause()}};setMuteUI();
/* ---------- música de fondo: «Noche de paz» (Gruber, 1818, dominio público) en caja de música ---------- */
const MUSIC = (() => {
  const E = .4, BAR = 6, LOOP = 27 * BAR; // corchea de 0.4 s, compás de 6/8, 24 compases + respiro
  const mid = n => 440 * 2 ** ((n - 69) / 12);
  const mel = [[67,3],[69,1],[67,2],[64,6],[67,3],[69,1],[67,2],[64,6],[74,4],[74,2],[71,6],[72,4],[72,2],[67,6],
    [69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],[69,4],[69,2],[72,3],[71,1],[69,2],[67,3],[69,1],[67,2],[64,6],
    [74,4],[74,2],[77,3],[74,1],[71,2],[72,6],[76,6],[72,3],[67,1],[64,2],[67,3],[65,1],[62,2],[60,12]];
  const CH = { C: [48, 55, 60, 64], G: [43, 55, 59, 62], G7: [43, 53, 59, 62], F: [41, 53, 57, 60], Am: [45, 57, 60, 64] };
  const prog = 'C C C C G G C C F F C C F F C C G G7 C Am C G7 C C'.split(' ');
  const ev = []; let t = 0; mel.forEach(([n, d]) => { ev.push({ t, k: 'm', n, d }); t += d });
  prog.forEach((c, i) => ev.push({ t: i * BAR, k: 'c', c })); ev.sort((a, b) => a.t - b.t);
  let bus = null, vol = null, on = false, t0 = 0, idx = 0, loopN = 0, timer = null, duck = 1;
  function build(a) {
    vol = a.createGain(); vol.gain.value = 0;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800;
    const rv = a.createConvolver(), len = a.sampleRate * 3, ir = a.createBuffer(2, len, a.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3 }
    rv.buffer = ir; const wet = a.createGain(); wet.gain.value = .45;
    bus = a.createGain(); bus.connect(lp); lp.connect(vol); lp.connect(rv); rv.connect(wet); wet.connect(vol); vol.connect(a.destination);
  }
  function box(a, f, at, v) { // caja de música: fundamental suave y armónicos que se apagan rápido
    [[1, 1, 2.6], [2, .22, 1.1], [3.01, .07, .5], [4.2, .035, .3]].forEach(([m, g, d]) => {
      const o = a.createOscillator(), e = a.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(v * g, at + .008); e.gain.exponentialRampToValueAtTime(.0001, at + d);
      o.connect(e); e.connect(bus); o.start(at); o.stop(at + d + .05) });
  }
  function pad(a, notes, at, dur) { // colchón cálido, casi un murmullo
    notes.forEach((n, i) => [-6, 6].forEach(det => {
      const o = a.createOscillator(), e = a.createGain(), f = a.createBiquadFilter(); o.type = i === 0 ? 'sine' : 'triangle'; o.frequency.value = mid(n); o.detune.value = det;
      f.type = 'lowpass'; f.frequency.value = 700; const g = i === 0 ? .05 : .018;
      e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(g, at + 1.2); e.gain.setValueAtTime(g, at + dur - .6); e.gain.linearRampToValueAtTime(0, at + dur + .8);
      o.connect(f); f.connect(e); e.connect(bus); o.start(at); o.stop(at + dur + 1) }));
  }
  function tick() {
    const a = AC; if (!a || !on) return; const horizon = a.currentTime + .6;
    while (true) {
      const e = ev[idx], at = t0 + (loopN * LOOP + e.t) * E; if (at > horizon) break;
      if (e.k === 'm') box(a, mid(e.n + (loopN % 2 ? 0 : 12)), at, loopN % 2 ? .07 : .055);
      else pad(a, CH[e.c], at, BAR * E);
      if (++idx >= ev.length) { idx = 0; loopN++ }
    }
  }
  function level() { if (vol && AC) vol.gain.setTargetAtTime(on ? .8 * duck : 0, AC.currentTime, on ? 1.4 : .5) }
  return {
    start() { const a = ac(); if (!a || on) return; if (!bus) build(a); on = true; t0 = a.currentTime + .3; idx = 0; loopN = 0; tick(); clearInterval(timer); timer = setInterval(tick, 150); level() },
    stop() { on = false; clearInterval(timer); level() },
    duck(x) { duck = x; level() },
    get on() { return on },
  };
})();
// arranca con el primer toque (los navegadores no dejan sonar nada antes)
// En iPhone, Web Audio se calla con el interruptor de silencio; un <audio> mudo en bucle
// cambia la sesión a "reproducción" y así la música sí se oye.
let keepAlive = null;
function silentWav() { const n = 4000, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' })) }
function unlockAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) { }
  if (!keepAlive) { keepAlive = new Audio(silentWav()); keepAlive.loop = true; keepAlive.setAttribute('playsinline', ''); }
  keepAlive.play().catch(() => { });
}
const UNLOCK = ['pointerup', 'touchend', 'click', 'keydown'];
const musicGo = () => {
  if (muted || document.hidden) return;
  unlockAudio(); MUSIC.start(); if (AC && AC.state !== 'running') AC.resume();
  setTimeout(() => { if (AC && AC.state === 'running') UNLOCK.forEach(t => removeEventListener(t, musicGo, true)) }, 300);
};
UNLOCK.forEach(t => addEventListener(t, musicGo, true));
document.addEventListener('visibilitychange', () => { if (document.hidden) { MUSIC.stop(); keepAlive && keepAlive.pause() } else if (!muted && AC) { unlockAudio(); MUSIC.start() } });
new MutationObserver(() => { const c = document.body.classList; MUSIC.duck(c.contains('playing') ? 0 : c.contains('reading') ? .35 : 1) }).observe(document.body, { attributes: true, attributeFilter: ['class'] });


/* ---------- fx particles ---------- */
const fc=$('#fx'),fx=fc.getContext('2d');let parts=[],fxOn=false;
const PALETTE=['#ff4b3e','#ffd54a','#2fbf71','#4fa3ff','#ff8fb1','#ffffff'];
function heart(c,x,y,s){c.beginPath();c.moveTo(x,y+s*.3);c.bezierCurveTo(x,y,x-s*.5,y,x-s*.5,y+s*.3);c.bezierCurveTo(x-s*.5,y+s*.6,x,y+s*.8,x,y+s);c.bezierCurveTo(x,y+s*.8,x+s*.5,y+s*.6,x+s*.5,y+s*.3);c.bezierCurveTo(x+s*.5,y,x,y,x,y+s*.3);c.fill()}
function starP(c,x,y,r){c.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.fill()}
function burst(kind){
  if(reduce)return;const W=fc.width,H=fc.height,d=devicePixelRatio;
  const add=p=>parts.push(Object.assign({life:0,max:200+Math.random()*120,rot:Math.random()*6,vr:(Math.random()-.5)*.3},p));
  if(kind==='confetti'){for(let i=0;i<220;i++){const side=i%2;add({k:'rect',x:side?W:0,y:H*.75,vx:(side?-1:1)*(6+Math.random()*12)*d,vy:-(10+Math.random()*12)*d,g:.32*d,s:(6+Math.random()*6)*d,c:PALETTE[i%6]})}}
  if(kind==='hearts'){for(let i=0;i<90;i++)add({k:'heart',x:Math.random()*W,y:H+20*d,vx:(Math.random()-.5)*2*d,vy:-(3+Math.random()*5)*d,g:-.0*d,s:(14+Math.random()*22)*d,c:['#ff4b6e','#ff8fb1','#ff2d55','#ffc2d1'][i%4],max:260})}
  if(kind==='snow'){for(let i=0;i<260;i++)add({k:'dot',x:Math.random()*W,y:-Math.random()*H*.6,vx:(Math.random()-.5)*d,vy:(1+Math.random()*3)*d,g:0,s:(2+Math.random()*5)*d,c:'#ffffff',max:340})}
  if(kind==='stars'){for(let i=0;i<120;i++)add({k:'star',x:Math.random()*W,y:-Math.random()*H*.5,vx:(Math.random()-.5)*1.5*d,vy:(2+Math.random()*4)*d,g:.02*d,s:(5+Math.random()*9)*d,c:['#ffe9a8','#ffd54a','#ffffff'][i%3],max:300})}
  if(kind==='fireworks'){for(let b=0;b<6;b++){setTimeout(()=>{const cx=W*(.15+Math.random()*.7),cy=H*(.15+Math.random()*.35),col=PALETTE[b%6];SFX.thud();for(let i=0;i<70;i++){const a=i/70*Math.PI*2,sp=(2+Math.random()*5)*d;add({k:'dot',x:cx,y:cy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:.06*d,s:(2+Math.random()*2.5)*d,c:col,max:90+Math.random()*50,trail:1})}},b*420)}}
  if(!fxOn){fxOn=true;requestAnimationFrame(fxLoop)}
}
function fxLoop(){fx.clearRect(0,0,fc.width,fc.height);parts=parts.filter(p=>p.life<p.max&&p.y<fc.height+80);for(const p of parts){p.life++;p.vx*=.99;p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;fx.globalAlpha=Math.max(0,1-p.life/p.max);fx.fillStyle=p.c;if(p.k==='rect'){fx.save();fx.translate(p.x,p.y);fx.rotate(p.rot);fx.fillRect(-p.s/2,-p.s/4,p.s,p.s/2*Math.abs(Math.cos(p.life/8)));fx.restore()}else if(p.k==='heart'){p.x+=Math.sin(p.life/20);heart(fx,p.x,p.y,p.s)}else if(p.k==='star'){fx.save();fx.translate(p.x,p.y);fx.rotate(p.rot);starP(fx,0,0,p.s);fx.restore()}else{p.x+=p.k==='dot'&&!p.trail?Math.sin(p.life/25)*.6:0;fx.beginPath();fx.arc(p.x,p.y,p.s,0,7);fx.fill()}}fx.globalAlpha=1;if(parts.length)requestAnimationFrame(fxLoop);else{fxOn=false;fx.clearRect(0,0,fc.width,fc.height)}}
const sizeFx = () => { fc.width = innerWidth * devicePixelRatio; fc.height = innerHeight * devicePixelRatio; }; addEventListener('resize', sizeFx); sizeFx();

/* ---------- catálogo ---------- */
const COLORS = ['#b8302a', '#d9879c', '#c9a03c', '#8fa58f', '#24513f', '#2f7f86', '#1e2b4f', '#9c93cf', '#5b2e5e', '#4a2430', '#efe6d6', '#1d1d1f'];
const RIBBONS = ['#d4af37', '#c0c4cc', '#f4efe6', '#e48ea6', '#b8302a', '#24513f', '#1d1d1f'];
const PATTERNS = [['solid', 'Liso'], ['stripes', 'Rayas'], ['dots', 'Lunares'], ['checks', 'Cuadros'], ['stars', 'Estrellas'], ['zig', 'Zigzag']];
const FINISHES = [['matte', 'Mate', 'aterciopelado'], ['gloss', 'Brillante', 'charol'], ['metal', 'Metálico', 'espejo'], ['holo', 'Holográfico', 'tornasol']];
const SHAPE_UI = [['cube', 'Cubo', '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z M4 7.5l8 4.5 8-4.5 M12 12v9"/>'], ['tall', 'Alta', '<path d="M8 3h8v18H8z M8 7h8"/>'], ['flat', 'Plana', '<path d="M3 10l9-4 9 4-9 4z M3 10v4l9 4 9-4v-4"/>'], ['round', 'Redonda', '<ellipse cx="12" cy="7" rx="8" ry="3"/><path d="M4 7v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7"/>']];
const SURPRISES = [['confetti', 'Confeti'], ['hearts', 'Corazones'], ['snow', 'Nevada'], ['fireworks', 'Fuegos artificiales'], ['stars', 'Lluvia de estrellas']];
const TREE_SHAPES = [['classic', 'Clásico', '<path d="M12 3 5 13h4l-3 5h12l-3-5h4z"/>'], ['slim', 'Esbelto', '<path d="M12 2 8 12h2.5L8 19h8l-2.5-7H16z"/>'], ['plump', 'Frondoso', '<path d="M12 4C6 8 4 13 6 17h12c2-4 0-9-6-13z"/>'], ['layered', 'Pastel', '<path d="M8 6h8M6 10h12M4 14h16M3 18h18"/>']];
const FOLIAGE = [['#1d5a44', 'pino'], ['#2f7f6a', 'abeto'], ['#7fa58f', 'salvia'], ['#e8eef0', 'nevado'], ['#e7a1b5', 'rosa'], ['#2a4d7a', 'azul noche'], ['#c9a24a', 'dorado'], ['#7a4fa0', 'uva']];
const TOPPERS = [['star', 'Estrella', '<path d="m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'], ['bow', 'Moño', '<path d="M12 11c-3-4-8-4-8 0s5 4 8 0zm0 0c3-4 8-4 8 0s-5 4-8 0zm-1 1-3 8m5-8 3 8"/>'], ['heart', 'Corazón', '<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>'], ['moon', 'Luna', '<path d="M15 4a8 8 0 1 0 5 13A7 7 0 0 1 15 4z"/>']];
const LIGHTS_UI = [['warm', 'Cálidas', '#ffd88a'], ['multi', 'De colores', 'conic-gradient(#ff5a4a,#ffd25e,#8affc1,#6fb5ff,#ff9ccc,#ff5a4a)'], ['cold', 'Frías', '#bfe3ff'], ['pink', 'Rosas', '#ff9ccc']];
const DEFAULT_LOOK = { shape: 'classic', foliage: '#1d5a44', topper: 'star', lights: 'warm' };
const topperName = l => ({ star: 'la estrella', bow: 'el moño de la punta', heart: 'el corazón de la punta', moon: 'la luna de la punta' }[l?.topper] || 'la punta');
const MILESTONES = [[1, () => 'su primer adorno'], [3, () => 'las luces'], [5, () => 'la guirnalda dorada'], [8, l => topperName(l)], [12, () => 'su tamaño completo']];
const STYLES = [['pine', 'Bosque', 'atardecer de pino', '#2a6c52'], ['snowy', 'Nevado', 'noche de nieve', '#5d7ea0'], ['blush', 'Rosa', 'cielo de algodón', '#e9a7b8'], ['night', 'Medianoche', 'luces doradas', '#21496f']];
const colorName = c => ({ '#b8302a': 'Lacre', '#d9879c': 'Rosa viejo', '#c9a03c': 'Mostaza', '#8fa58f': 'Salvia', '#24513f': 'Pino', '#2f7f86': 'Petróleo', '#1e2b4f': 'Marino', '#9c93cf': 'Lavanda', '#5b2e5e': 'Ciruela', '#4a2430': 'Vino', '#efe6d6': 'Hueso', '#1d1d1f': 'Tinta', '#d4af37': 'Latón', '#c0c4cc': 'Plata', '#f4efe6': 'Marfil', '#e48ea6': 'Chicle' }[c] || '');

/* ---------- datos ---------- */
const CFG = window.MONITO_CONFIG || {};
const API = !!(CFG.supabaseUrl && CFG.supabaseKey && !/TU-PROYECTO|PEGA/.test(CFG.supabaseUrl + CFG.supabaseKey));
const local = { trees: LS.get('mn-trees', {}), gifts: LS.get('mn-gifts', {}) };
const saveLocal = () => { LS.set('mn-trees', local.trees); LS.set('mn-gifts', local.gifts) };
const keys = LS.get('mn-keys', {}), names = LS.get('mn-names', {});
const saveKeys = () => { LS.set('mn-keys', keys); LS.set('mn-names', names) };
const sent = new Set(LS.get('mn-sent', []));
const DEMO = { id: 'DEMO', name: 'El árbol de muestra', openDate: localISO(new Date()), style: 'snowy', demo: true, isOpen: true, canRead: true, look: { shape: 'classic', foliage: '#2f7f6a', topper: 'bow', lights: 'multi' } };
const demoDay = d => new Date(+defaultOpen().slice(0, 4), 11, d, 18).getTime();
const DEMO_GIFTS = [
  { id: 'd1', createdAt: demoDay(2), from: 'Lucía', shape: 'cube', finish: 'gloss', color: '#b8302a', ribbon: '#d4af37', pattern: 'solid', surprise: 'confetti', message: '¡Feliz Navidad! Gracias por ser la persona que siempre contesta a las 2am. Este año fue raro, pero contigo fue mejor. Te quiero mucho.' },
  { id: 'd2', createdAt: demoDay(5), from: 'Mateo', shape: 'tall', finish: 'matte', color: '#24513f', ribbon: '#f4efe6', pattern: 'stripes', surprise: 'fireworks', message: 'Te debo una pizza desde marzo. Considera este regalo un recordatorio oficial. Que el 2027 venga con menos tráfico y más viajes.' },
  { id: 'd3', createdAt: demoDay(1), from: 'Mamá', shape: 'round', finish: 'matte', color: '#d9879c', ribbon: '#b8302a', pattern: 'dots', surprise: 'hearts', message: 'Mi niño, estoy muy orgullosa de ti. Ven a cenar el 24 y trae hambre.' },
  { id: 'd4', createdAt: demoDay(9), from: 'Sofi', shape: 'flat', finish: 'holo', color: '#9c93cf', ribbon: '#c0c4cc', pattern: 'solid', surprise: 'snow', message: 'Ojalá nieve donde estés. Si no, aquí te mando un poquito.' },
  { id: 'd5', createdAt: demoDay(14), from: 'Diego', shape: 'cube', finish: 'metal', color: '#c9a03c', ribbon: '#1d1d1f', pattern: 'stars', surprise: 'stars', message: 'Brindo por más noches de juegos de mesa donde siempre pierdes. Feliz Navidad, campeón.' },
  { id: 'd6', createdAt: demoDay(18), from: 'Vale', shape: 'tall', finish: 'gloss', color: '#2f7f86', ribbon: '#e48ea6', pattern: 'checks', surprise: 'confetti', message: 'Para la persona más paciente que conozco: gracias por escuchar todos mis audios de 7 minutos.' }];
const ERRS = { texto_no_permitido: 'Ese texto tiene palabras que no se permiten en Moñito. Cámbialas para continuar.', nombre_invalido: 'Ponle un nombre de 1 a 40 letras.', demasiadas_solicitudes: 'Hay mucho movimiento. Espera un minuto e inténtalo otra vez.', arbol_no_existe: 'Ese árbol ya no existe.', arbol_lleno: 'Este árbol ya está lleno de regalos.', llave_invalida: 'Ese enlace de dueño no es válido.', aun_cerrado: 'Todavía no es Navidad. Los regalos se abren el 25 de diciembre.' };
const errMsg = e => { const m = String(e && e.message || e); const k = Object.keys(ERRS).find(k => m.includes(k)); return k ? ERRS[k] : (/Failed to fetch|NetworkError|Load failed/.test(m) ? 'Sin conexión. Revisa tu internet.' : 'Algo salió mal. Inténtalo otra vez.') };
async function rpc(fn, args) {
  const h = { 'apikey': CFG.supabaseKey, 'Content-Type': 'application/json' }; if (/^eyJ/.test(CFG.supabaseKey)) h.Authorization = 'Bearer ' + CFG.supabaseKey;
  const r = await fetch(CFG.supabaseUrl.replace(/\/+$/, '') + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(args) });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null } catch (e) { }
  if (!r.ok) throw new Error((j && (j.message || j.hint)) || ('HTTP ' + r.status)); return j;
}
async function mediaApi(action, body) {
  const r = await fetch(CFG.supabaseUrl.replace(/\/+$/, '') + '/functions/v1/media', { method: 'POST', headers: { 'Content-Type': 'application/json', 'apikey': CFG.supabaseKey }, body: JSON.stringify({ action, ...body }) });
  const j = await r.json().catch(() => null); if (!r.ok) throw new Error((j && j.error) || ('HTTP ' + r.status)); return j;
}
const norm = g => ({ id: String(g.id), from: g.from || '', message: g.message || '', media: g.media || null, mediaGone: !!g.media_gone, shape: g.shape || 'cube', finish: g.finish || 'matte', color: g.color, ribbon: g.ribbon, pattern: g.pattern || 'solid', surprise: g.surprise || 'confetti', opened: !!g.opened, createdAt: Date.parse(g.created_at) || g.createdAt || 0 });
const store = {
  async fetchTree(id) {
    if (id === 'DEMO') return { tree: DEMO, gifts: DEMO_GIFTS.map(g => ({ ...g, opened: demoOpened.has(g.id) })) };
    if (API) {
      const j = await rpc('get_tree', { p_id: id }); if (!j) return null;
      const t = { id: j.id, name: j.name, openDate: j.open_date, style: j.style, tz: j.tz, isOpen: !!j.is_open, look: { ...DEFAULT_LOOK, ...(j.look || {}) } };
      let gifts = (j.gifts || []).map(norm); const key = keys[t.id];
      if (key && t.isOpen) { try { gifts = (await rpc('owner_gifts', { p_tree: t.id, p_key: key }) || []).map(norm); t.canRead = true } catch (e) { if (/llave_invalida/.test(e.message)) { delete keys[t.id]; saveKeys() } } }
      return { tree: t, gifts };
    }
    const t0 = local.trees[id]; if (!t0) return null; const t = { ...t0, openDate: toXmas(t0.openDate) };
    return { tree: { look: { ...DEFAULT_LOOK }, ...t, isOpen: Date.now() >= parseDate(t.openDate).getTime(), canRead: true }, gifts: (local.gifts[id] || []).map(norm) };
  },
  async createTree(name, openDate, style) {
    const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch (e) { return 'UTC' } })();
    if (API) return rpc('create_tree', { p_name: name, p_open_date: openDate, p_style: style, p_tz: tz });
    const id = rid(6), key = rid(24).toLowerCase(); local.trees[id] = { id, name, openDate: defaultOpen(), style, tz }; saveLocal(); return { id, owner_key: key };
  },
  async addGift(id, g) {
    if (API) return rpc('add_gift', { p_tree: id, p_from: g.from, p_message: g.message, p_shape: g.shape, p_finish: g.finish, p_color: g.color, p_ribbon: g.ribbon, p_pattern: g.pattern, p_surprise: g.surprise });
    const gid = rid(10); (local.gifts[id] = local.gifts[id] || []).push({ ...g, id: gid, createdAt: Date.now() }); saveLocal(); return gid;
  },
  async setLook(id, style, l) {
    if (API) return rpc('set_tree_look', { p_tree: id, p_key: keys[id], p_style: style, p_shape: l.shape, p_foliage: l.foliage, p_topper: l.topper, p_lights: l.lights });
    if (local.trees[id]) { local.trees[id].style = style; local.trees[id].look = { ...l }; saveLocal() }
  },
  async rotateKey(id) { if (API) return rpc('rotate_owner_key', { p_tree: id, p_key: keys[id] }); return 'L' + Math.random().toString(36).slice(2).padEnd(18, 'x') },
  async checkOwner(id, key) { if (API) return rpc('check_owner', { p_tree: id, p_key: key }); return !!local.trees[id] },
  async markOpened(id, gid) { if (id === 'DEMO') { demoOpened.add(gid); return } if (API) { try { await rpc('mark_opened', { p_tree: id, p_key: keys[id], p_gift: gid }) } catch (e) { console.warn(e) } } else { const g = (local.gifts[id] || []).find(x => x.id === gid); if (g) { g.opened = true; saveLocal() } } },
  async reportGift(id, gid) { if (API) return rpc('report_gift', { p_tree: id, p_key: keys[id], p_gift: gid, p_reason: 'contenido ofensivo' }); local.gifts[id] = (local.gifts[id] || []).filter(x => x.id !== gid); saveLocal() },
  async deleteGift(id, gid) { if (API) return rpc('delete_gift', { p_tree: id, p_key: keys[id], p_gift: gid }); local.gifts[id] = (local.gifts[id] || []).filter(x => x.id !== gid); saveLocal() }
};
const demoOpened = new Set();
const isOwner = t => t && (t.demo || !!keys[t.id]);
const base = () => location.origin + location.pathname;
// enlace corto para amigos: monito-dph.pages.dev/CODIGO (en pruebas locales usa el sitio real)
const SITE = /^(localhost|127\.|\[::1\])/.test(location.host) ? 'https://monito-dph.pages.dev' : location.origin;
const friendLink = t => SITE + '/' + t.id;
const shareMsg = () => '¡Hola! 🎄 Armé mi arbolito de Navidad en Moñito. ¿Me dejas un regalito? Puede ser una cartita, una foto o lo que tú quieras. Lo abro hasta el 25 de diciembre, así que va a ser sorpresa 🎁';
const prettyLink = t => friendLink(t).replace(/^https?:\/\//, '');
// el enlace de dueño dice "llave-secreta" para que nadie lo confunda con el de amigos
const ownerLink = t => base() + '#llave-secreta-' + t.id + '-' + keys[t.id];
const OWNER_RE = /(?:^|#)(?:o|llave-secreta)-([A-Za-z0-9]{4,8})-([A-Za-z0-9]{16,64})/;

/* ---------- escena ---------- */
let S = null;
try {
  const mod = await import('./scene.js?v=22');
  S = mod.createScene($('#stage'), $('#labels'));
} catch (e) {
  console.error(e);
  $('#loader').innerHTML = '<div class="l"><p>Tu navegador no pudo dibujar la escena 3D</p><small>Prueba con Chrome, Safari o Edge actualizados, o activa la aceleración por hardware.</small></div>';
  throw e;
}
setTimeout(() => { const L = $('#loader'); gsap.timeline({ onComplete: () => L.classList.add('off') }).to(L.querySelector('svg'), { scale: 1.6, rotate: 20, autoAlpha: 0, duration: .5, ease: 'back.in(2)' }).to(L.querySelectorAll('p,small'), { y: -16, autoAlpha: 0, stagger: .05, duration: .4 }, '<.1').call(() => S.intro()).to(L, { autoAlpha: 0, duration: 1, ease: 'power2.inOut' }, '<') }, 900);

/* ---------- estado ---------- */
let cur = null, curGifts = [], tick = null, poll = null, view = 'home', hudMin = false;
const hud = $('#hud');
S.setAvoid(() => [...hud.children, document.querySelector('.top .brand'), document.querySelector('.top .ico')]);
function applyInset() {
  if (document.body.classList.contains('wrapped')) return wrInset();
  const sheetOn = $('#sheet').classList.contains('on'), focus = document.body.classList.contains('focus');
  if (sheetOn) S.setInset(isMobile() ? { bottom: $('#sheet').offsetHeight } : { right: 430 });
  else if (focus) S.setInset({});
  else if (isMobile() && view === 'tree' && hudMin) S.setInset({ bottom: hud.offsetHeight + 10 });
  else S.setInset(isMobile() ? { bottom: Math.min(hud.offsetHeight, innerHeight * .62) * .85 } : { left: Math.min(440, innerWidth * .32) });
}
addEventListener('resize', () => applyInset());

/* ---------- rutas ---------- */
async function route() {
  const short = location.pathname.match(/^\/([A-Za-z0-9]{6})\/?$/);
  if (short) history.replaceState(null, '', '/' + location.search + '#t-' + short[1].toUpperCase());
  // si había un regalo abierto (p. ej. con "atrás" del navegador), cerrarlo sin animación
  if (document.body.classList.contains('focus')) {
    typer?.kill(); typer = null; og = null; $('#lMedia').querySelectorAll('video,audio').forEach(x => x.pause());
    const L = $('#letter'); L.classList.remove('on', 'gs'); gsap.set(L, { clearProps: 'all' }); $('#lActs').classList.remove('on');
    document.body.classList.remove('reading', 'playing', 'focus'); S.unfocus();
  }
  const h = location.hash.slice(1); clearInterval(poll); clearInterval(tick); closeSheet(true);
  const o = h.match(OWNER_RE);
  if (o) {
    // quitar la llave de la barra de direcciones de inmediato
    const id = o[1].toUpperCase(), k = o[2]; history.replaceState(null, '', '#t-' + id);
    if (keys[id] === k) return openTree(id);
    // en un dispositivo nuevo, primero se ve como invitado y se pregunta: así un enlace publicado por error no convierte en dueño a cualquiera
    await openTree(id); if (cur && cur.id === id) askClaim(id, k); return;
  }
  if (h.startsWith('t-')) return openTree(h.slice(2).toUpperCase());
  renderHome();
}
addEventListener('hashchange', route);
$('#goHome').onclick = () => { if (document.body.classList.contains('focus')) return; location.hash = '' };

/* ---------- inicio ---------- */
function renderHome() {
  view = 'home'; cur = null; document.title = 'Moñito'; hudMin = false; hud.classList.remove('tree', 'min');
  S.setTree('pine', { shape: 'classic', foliage: '#1d5a44', topper: 'star', lights: 'multi' }); S.setGifts(DEMO_GIFTS, { growTo: 12 });
  setTimeout(() => { if (view === 'home') S.say('¡Hola! Soy Moñito. Haz tu árbol: empieza pelón y cada regalo lo decora.', 6000) }, booted ? 600 : 4600);
  const mine = Object.keys(keys);
  hud.innerHTML = `<h1>Regalos que<br>se abren<br><em>en Navidad</em></h1>
    <p class="lead">Tu árbol empieza sencillo y crece con cada regalo que te dejan: primero un adorno, luego las luces, la guirnalda dorada y la punta. Comparte tu enlace y el 25 de diciembre abres todas las cartas juntas, ni un día antes.</p>
    <div class="row"><button class="btn pri" id="hCreate">Crear mi árbol</button><button class="btn sec" id="hCode">Tengo un código</button></div>
    <div class="row" style="margin-top:6px"><button class="link" id="hDemo">Abrir un regalo de muestra</button><a class="link legal" href="/legal">Privacidad y términos</a></div>
    ${mine.length ? `<div class="meta" style="margin-top:12px">Tus árboles</div><div class="chips">${mine.map(id => `<button class="chip" data-t="${esc(id)}">${esc(names[id] || id)}</button>`).join('')}</div>` : ''}`;
  $('#hCreate').onclick = openCreate; $('#hCode').onclick = () => openDlg('d-code'); $('#hDemo').onclick = () => { SFX.chord(); location.hash = 't-DEMO' };
  hud.querySelectorAll('[data-t]').forEach(b => b.onclick = () => location.hash = 't-' + b.dataset.t);
  applyInset(); revealHud(lastHud === 'home'); lastHud = 'home';
}

/* ---------- árbol ---------- */
async function refresh() {
  if (!cur || cur.demo) return; const id = cur.id; let r; try { r = await store.fetchTree(id) } catch (e) { return }
  if (!r || !cur || cur.id !== id || document.body.classList.contains('focus') || document.body.classList.contains('drawer')) return;
  const before = curGifts.map(g => g.id + g.opened + !!g.message).join(); cur = r.tree; curGifts = r.gifts;
  if (before !== curGifts.map(g => g.id + g.opened + !!g.message).join()) renderTree();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh() });
async function openTree(id) {
  view = 'tree'; cur = null;
  hud.innerHTML = `<h1 style="font-size:40px">Buscando el árbol…</h1>`; S.setGifts([], {});
  let r; try { r = await store.fetchTree(id) } catch (e) { hud.innerHTML = `<h1>No pudimos cargar el árbol</h1><p class="lead">${esc(errMsg(e))}</p><button class="btn pri" id="retry">Reintentar</button>`; $('#retry').onclick = () => openTree(id); return }
  if (!r) { hud.innerHTML = `<h1>No encontramos ese árbol</h1><p class="lead">Revisa el código: son 6 letras y números.</p><div class="row"><button class="btn pri" id="nf">Crear mi árbol</button><button class="btn sec" id="nf2">Probar otro código</button></div>`; $('#nf').onclick = () => { location.hash = ''; setTimeout(openCreate, 60) }; $('#nf2').onclick = () => openDlg('d-code'); applyInset(); return }
  cur = r.tree; curGifts = r.gifts; if (keys[cur.id]) { names[cur.id] = cur.name; saveKeys() }
  document.title = cur.name + ' · Moñito';
  S.setTree(cur.style || 'pine', cur.look || DEFAULT_LOOK);
  renderTree();
  tick = setInterval(renderCount, 1000);
  if (!cur.demo) poll = setInterval(() => { if (!document.hidden) refresh() }, 20000);
}
const isOpenDay = () => cur && (cur.demo || cur.isOpen || Date.now() >= parseDate(cur.openDate).getTime());
const canRead = () => cur && (cur.demo || cur.canRead);
function countHTML() {
  const ms = parseDate(cur.openDate) - Date.now();
  const d = Math.max(0, Math.floor(ms / 864e5)), h = Math.max(0, Math.floor(ms / 36e5) % 24), m = Math.max(0, Math.floor(ms / 6e4) % 60), s = Math.max(0, Math.floor(ms / 1e3) % 60);
  return [[d, 'días'], [h, 'horas'], [m, 'min'], [s, 'seg']].map(([v, l]) => `<div><b>${String(v).padStart(2, '0')}</b><span>${l}</span></div>`).join('');
}
function renderCount() {
  if (!cur) return; const el = $('#count'); if (!el) return;
  if (Date.now() >= parseDate(cur.openDate).getTime()) { clearInterval(tick); refresh().then(() => { renderTree(); S.sparkleAtTree(); burst('fireworks') }); return }
  const tmp = document.createElement('div'); tmp.innerHTML = countHTML();
  const nb = tmp.querySelectorAll('b'), ob = el.querySelectorAll('b');
  if (ob.length !== nb.length) { el.innerHTML = tmp.innerHTML; return }
  ob.forEach((b, i) => {
    const v = nb[i].textContent; if (b.textContent === v) return;
    b.innerHTML = `<i>${v}</i>`; gsap.fromTo(b.firstChild, { yPercent: -100 }, { yPercent: 0, duration: .55, ease: 'back.out(2.4)' }); gsap.fromTo(b.firstChild, { opacity: 0 }, { opacity: 1, duration: .3, ease: 'none' });
  });
}
/* crecimiento del árbol */
function growHTML(n, own, t) {
  const next = MILESTONES.find(([k]) => k > n), done = MILESTONES.filter(([k]) => k <= n).length;
  const dots = MILESTONES.map(([k]) => `<i class="${k <= n ? 'on' : ''}"></i>`).join('');
  let msg;
  if (!next) msg = own ? '<b>Tu árbol está completo.</b> Cada regalo nuevo le suma un adorno.' : '<b>Este árbol ya está completo.</b> Tu regalo le suma un adorno más.';
  else if (own) msg = n === 0 ? `<b>Tu árbol está pelón.</b> Con el primer regalo recibe ${next[1](t.look)}.` : `${next[0] - n === 1 ? 'Falta' : 'Faltan'} <b>${next[0] - n}</b> ${next[0] - n === 1 ? 'regalo' : 'regalos'} para ${next[1](t.look)}.`;
  else msg = next[0] - n === 1 ? `<b>Tu regalo le da ${next[1](t.look)}.</b>` : `Faltan <b>${next[0] - n}</b> regalos para ${next[1](t.look)}.`;
  return `<div class="grow" aria-label="${done} de ${MILESTONES.length} etapas"><div class="dots">${dots}</div><p>${msg}</p></div>`;
}
const crossed = (a, b) => MILESTONES.filter(([k]) => k > a && k <= b).pop();
const MASCOT_LINES = ['¡Hola! Me llamo Moñito.', 'Me encanta envolver cosas.', 'Psst… sacude un regalo.', 'Cada regalo es un adorno nuevo.', '¿Ya compartiste tu enlace?', 'Hoy huele a galletas.'];
function mascotGreet(t, own, n, open) {
  const seenKey = 'mn-seen-' + t.id, seen = LS.get(seenKey, null); if (!t.demo && own) LS.set(seenKey, n);
  const who = t.name.replace(/^el árbol de /i, '');
  if (t.demo) return S.say('Este árbol es de prueba. Toca un regalo para abrirlo.', 5000);
  if (own && seen !== null && n > seen) { const m = crossed(seen, n); setTimeout(() => { S.hop(2); SFX.motif() }, 900); return S.say(`¡Llegaron ${n - seen} ${n - seen === 1 ? 'regalo nuevo' : 'regalos nuevos'}!${m ? ' Tu árbol ganó ' + m[1](t.look) + '.' : ''}`, 6500) }
  if (own && open && n) return S.say('¡Hoy es el día! Ábrelos uno por uno.', 5500);
  if (own && !n) return S.say('Tu árbol está pelón. Comparte el enlace: cada regalo lo decora.', 7000);
  if (own) return S.say(`Vas en ${n} ${n === 1 ? 'regalo' : 'regalos'}. ¡Que sigan llegando!`, 5000);
  return S.say(`¡Hola! ¿Le dejas algo a ${who}?`, 5500);
}

/* video para historias */
async function makeImage() {
  if (S.recording()) return;
  const t = cur, n = curGifts.length, host = SITE.replace(/^https?:\/\//, '');
  const R = $('#rec'), pv = $('#recPv'); pv.innerHTML = ''; $('#recActs').hidden = true; $('#recT').textContent = 'Preparando tu imagen…'; $('#recBar').parentElement.hidden = true; R.classList.add('on');
  await document.fonts?.load('italic 400 80px Newsreader'); await document.fonts?.load('700 60px "Bricolage Grotesque"'); await document.fonts?.load('600 52px Fraunces'); await document.fonts?.load('600 40px "Bricolage Grotesque"');
  const text = (c, str, x, y, font, color, al = 'left') => { c.font = font; c.fillStyle = color; c.textAlign = al; c.fillText(str, x, y) };
  const CREAM = '#f6f0e4', GOLD = '#e9b949', SOFT = '#b9c7c0';
  const now = new Date(), d = Math.ceil((new Date(now.getFullYear(), 11, 25) - now) / 864e5);
  let blob;
  try {
    blob = await S.snapshot({ overlay: (c, w, h) => {
      // papel picado: un hilo con banderitas
      const cols = ['#e2557a', '#e9b949', '#3fb6a8', '#8a6ad8', '#f08a3c', '#5cc08a'], N = 11;
      c.strokeStyle = '#ffffff55'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, 90); c.quadraticCurveTo(w / 2, 170, w + 20, 90); c.stroke();
      for (let k = 0; k < N; k++) { const u = (k + .5) / N, x = u * w, y = 90 + 4 * u * (1 - u) * 40; c.fillStyle = cols[k % cols.length]; c.globalAlpha = .9; c.beginPath(); c.moveTo(x - 30, y); c.lineTo(x + 30, y); c.lineTo(x + 30, y + 58); for (let z = 0; z < 4; z++) c.lineTo(x + 30 - (z + .5) * 15, y + (z % 2 ? 58 : 50)); c.lineTo(x - 30, y + 58); c.closePath(); c.fill(); c.globalAlpha = 1 }
      // nieve suave alrededor (lejos de los textos)
      c.fillStyle = '#ffffff'; for (let k = 0; k < 70; k++) { const x = (Math.sin(k * 91.7) * .5 + .5) * w, y = 330 + (Math.sin(k * 37.3) * .5 + .5) * 900, r = 1.5 + (k % 4); c.globalAlpha = .12 + (k % 5) * .05; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill() } c.globalAlpha = 1;
      text(c, 'Moñito', w / 2, 300, '600 58px Fraunces', CREAM, 'center');
      c.shadowColor = '#000c'; c.shadowBlur = 24;
      let fs = 118; c.font = `italic 500 ${fs}px Newsreader`; while (c.measureText(t.name).width > w - 120 && fs > 60) { fs -= 4; c.font = `italic 500 ${fs}px Newsreader` }
      text(c, t.name, w / 2, 1385, `italic 500 ${fs}px Newsreader`, CREAM, 'center');
      text(c, n ? (n === 1 ? 'Tiene 1 regalo esperando' : `Tiene ${n} regalos esperando`) : 'Todavía no tiene regalos', w / 2, 1462, '500 46px "Bricolage Grotesque"', '#dfe8e3', 'center');
      text(c, d > 1 ? `Faltan ${d} días para abrirlos` : d === 1 ? 'Mañana se abren' : 'Hoy se abren', w / 2, 1530, 'italic 500 56px Newsreader', GOLD, 'center');
      c.shadowBlur = 0;
      // etiqueta de regalo con el enlace
      const lk = prettyLink(t); let ls = 54; c.font = `700 ${ls}px "Bricolage Grotesque"`; while (c.measureText(lk).width > 700 && ls > 30) { ls -= 2; c.font = `700 ${ls}px "Bricolage Grotesque"` }
      const tw = Math.max(c.measureText(lk).width + 170, 600), th = 200, cx = w / 2 + 20, cy = 1712;
      c.save(); c.translate(cx, cy); c.rotate(-.03);
      c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.moveTo(-tw / 2 + 46, 0); c.bezierCurveTo(-tw / 2 - 40, -40, -tw / 2 - 60, -150, -tw / 2 - 10, -210); c.stroke();
      c.shadowColor = '#0009'; c.shadowBlur = 30; c.shadowOffsetY = 10; c.fillStyle = '#f6efe0';
      c.beginPath(); c.moveTo(-tw / 2 + 60, -th / 2); c.lineTo(tw / 2 - 22, -th / 2); c.quadraticCurveTo(tw / 2, -th / 2, tw / 2, -th / 2 + 22); c.lineTo(tw / 2, th / 2 - 22); c.quadraticCurveTo(tw / 2, th / 2, tw / 2 - 22, th / 2); c.lineTo(-tw / 2 + 60, th / 2); c.lineTo(-tw / 2, 0); c.closePath(); c.fill();
      c.shadowColor = 'transparent'; c.fillStyle = '#15291f'; c.beginPath(); c.arc(-tw / 2 + 46, 0, 13, 0, 7); c.fill();
      c.strokeStyle = '#b8302a55'; c.lineWidth = 2; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(-tw / 2 + 80, -th / 2 + 18); c.lineTo(tw / 2 - 18, -th / 2 + 18); c.moveTo(-tw / 2 + 80, th / 2 - 18); c.lineTo(tw / 2 - 18, th / 2 - 18); c.stroke(); c.setLineDash([]);
      text(c, 'Déjame un regalo en', 40, -18, '600 40px "Bricolage Grotesque"', '#b8302a', 'center');
      text(c, lk, 40, 52, `700 ${ls}px "Bricolage Grotesque"`, '#15211c', 'center');
      c.restore();
    } });
  } catch (e) { R.classList.remove('on'); $('#recBar').parentElement.hidden = false; toast('No se pudo crear la imagen.', 4000); return }
  const url = URL.createObjectURL(blob), file = new File([blob], `monito-${t.id.toLowerCase()}.jpg`, { type: 'image/jpeg' });
  const im = document.createElement('img'); im.src = url; im.alt = 'Imagen de tu árbol con tu código'; im.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block'; pv.append(im);
  $('#recT').textContent = 'Tu imagen está lista'; $('#recActs').hidden = false; $('#recImg').hidden = true;
  const save = $('#recSave'); save.href = url; save.download = file.name;
  // en iPhone: el menú de compartir con solo la imagen trae "Guardar imagen", que la manda directo a Fotos
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const toPhotos = ios && navigator.canShare && navigator.canShare({ files: [file] });
  save.textContent = toPhotos ? 'Guardar en Fotos' : 'Guardar imagen';
  save.onclick = toPhotos ? async e => { e.preventDefault(); try { await navigator.share({ files: [file] }) } catch (er) { } } : null;
  $('#recT').textContent = toPhotos ? 'Toca Guardar en Fotos y elige "Guardar imagen"' : 'Tu imagen está lista';
  const share = $('#recShare'); share.textContent = 'Compartir'; share.hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
  share.onclick = async () => { try { await navigator.share({ files: [file], title: t.name, text: shareMsg() + '\n' + friendLink(t) }) } catch (e) { } };
  $('#recClose').onclick = () => { R.classList.remove('on'); $('#recBar').parentElement.hidden = false; URL.revokeObjectURL(url) };
  gsap.from(im, { scale: .92, autoAlpha: 0, duration: .5, ease: 'back.out(1.6)' }); SFX.chord();
}
async function makeVideo() {
  $('#recSave').textContent = 'Descargar video'; $('#recSave').onclick = null; $('#recShare').textContent = 'Compartir video';
  if (S.recording()) return;
  const t = cur, n = curGifts.length, names = canRead() ? [...new Set(curGifts.map(g => g.from).filter(Boolean))] : [];
  const R = $('#rec'), pv = $('#recPv'); pv.innerHTML = ''; $('#recActs').hidden = true; $('#recT').textContent = 'Grabando tu historia…'; $('#recBar').style.width = '0'; R.classList.add('on');
  await document.fonts?.load('italic 400 80px Newsreader'); await document.fonts?.load('700 60px "Bricolage Grotesque"'); await document.fonts?.load('italic 500 40px Newsreader');
  const fired = new Set(), once = (k, f) => { if (!fired.has(k)) { fired.add(k); f() } };
  const SEC = 12, host = SITE.replace(/^https?:\/\//, '');
  const fade = (e, a, b) => Math.max(0, Math.min(1, (e - a) / .5, (b - e) / .5));
  const text = (c, str, x, y, font, color, a = 1, align = 'center') => { c.globalAlpha = a; c.font = font; c.fillStyle = color; c.textAlign = align; c.shadowColor = '#0009'; c.shadowBlur = 24; c.fillText(str, x, y); c.shadowBlur = 0; c.globalAlpha = 1 };
  let r, snap = null;
  try {
    r = await S.record({ sec: SEC, overlay: (c, e, w, h) => {
      if (!pv.firstChild) pv.append(c.canvas);
      $('#recBar').style.width = Math.min(100, e / SEC * 100) + '%';
      once('h1', () => { S.hop(); SFX.chirp() }); if (e > 3.2) once('s1', () => { S.sparkleAtTree(); SFX.magic() }); if (e > 6.5) once('h2', () => { S.hop(2); SFX.motif() }); if (e > 9) once('s2', () => S.sparkleAtTree());
      const g = c.createLinearGradient(0, 0, 0, h * .3); g.addColorStop(0, '#000a'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(0, 0, w, h * .3);
      const g2 = c.createLinearGradient(0, h * .62, 0, h); g2.addColorStop(0, '#0000'); g2.addColorStop(1, '#000c'); c.fillStyle = g2; c.fillRect(0, h * .62, w, h * .38);
      text(c, 'Moñito', w / 2, 70, '600 40px Fraunces', '#f6f0e4', .9);
      const a1 = fade(e, .3, 4.2); if (a1) { text(c, t.name, w / 2, 170, 'italic 400 70px Newsreader', '#f6f0e4', a1); text(c, t.demo ? 'un árbol de muestra' : 'se abre el ' + fmtDate(t.openDate), w / 2, 222, '500 28px "Bricolage Grotesque"', '#e9b949', a1) }
      const a2 = fade(e, 4, 8.6); if (a2) {
        if (!n) { text(c, 'Mi árbol está pelón', w / 2, h - 300, 'italic 400 54px Newsreader', '#f6f0e4', a2); text(c, 'cada regalo lo decora', w / 2, h - 235, '500 30px "Bricolage Grotesque"', '#e9b949', a2) }
        else text(c, n === 1 ? '1 persona me dejó un regalo' : `${n} personas me dejaron un regalo`, w / 2, h - 300, 'italic 400 50px Newsreader', '#f6f0e4', a2);
        names.slice(0, 8).forEach((nm, i) => { const ai = Math.min(a2, Math.max(0, (e - 4.6 - i * .35) / .4)); text(c, nm, w / 2 + ((i % 2) ? 120 : -120), h - 230 + Math.floor(i / 2) * 52, 'italic 500 40px Newsreader', '#e9b949', ai) });
      }
      const a3 = fade(e, 8.6, 99); if (a3) {
        const gd = c.createLinearGradient(0, h * .4, 0, h * .62); gd.addColorStop(0, '#050b0e00'); gd.addColorStop(1, '#050b0e'); c.globalAlpha = a3 * .75; c.fillStyle = gd; c.fillRect(0, h * .4, w, h * .6); c.globalAlpha = 1;
        text(c, '¿Me dejas un regalo?', w / 2, h - 360, '700 58px "Bricolage Grotesque"', '#f6f0e4', a3);
        text(c, 'Entra a ' + host, w / 2, h - 290, '500 30px "Bricolage Grotesque"', '#c9d6d0', a3);
        text(c, 'y escribe mi código', w / 2, h - 245, '500 30px "Bricolage Grotesque"', '#c9d6d0', a3);
        c.globalAlpha = a3; c.fillStyle = '#f6f0e4'; c.beginPath(); c.roundRect(w / 2 - 240, h - 205, 480, 116, 58); c.fill(); c.globalAlpha = 1;
        text(c, t.id.split('').join(' '), w / 2, h - 122, '700 70px "Bricolage Grotesque"', '#18211e', a3);
        if (e > SEC - .7) once('snap', () => c.canvas.toBlob(b => { snap = b }, 'image/png'));
      }
    } });
  } catch (e) { R.classList.remove('on'); toast(e.message === 'sin_video' ? 'Tu navegador no puede grabar video. Prueba con Chrome o Safari.' : 'No se pudo grabar el video.', 4500); return }
  const url = URL.createObjectURL(r.blob), file = new File([r.blob], `monito-${t.id.toLowerCase()}.${r.ext}`, { type: r.blob.type });
  pv.innerHTML = ''; const v = document.createElement('video'); v.src = url; v.autoplay = v.loop = v.muted = v.playsInline = true; pv.append(v);
  $('#recT').textContent = 'Tu historia está lista'; $('#recActs').hidden = false; $('#recSave').href = url; $('#recSave').download = file.name;
  const img = $('#recImg'); img.hidden = !snap;
  if (snap) { const imgFile = new File([snap], `monito-${t.id.toLowerCase()}.png`, { type: 'image/png' }), iurl = URL.createObjectURL(snap);
    img.onclick = async () => { if (navigator.canShare && navigator.canShare({ files: [imgFile] })) { try { await navigator.share({ files: [imgFile], title: t.name }) } catch (e) { } } else { const a = document.createElement('a'); a.href = iurl; a.download = imgFile.name; a.click() } } }
  const share = $('#recShare'); share.hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
  share.onclick = async () => { try { await navigator.share({ files: [file], title: t.name }) } catch (e) { } };
  $('#recClose').onclick = () => { R.classList.remove('on'); URL.revokeObjectURL(url) };
  gsap.from(v, { scale: .9, autoAlpha: 0, duration: .6, ease: 'back.out(1.6)' }); SFX.chord();
}

function renderTree() {
  if (!cur || view !== 'tree') return;
  const t = cur, own = isOwner(t), open = isOpenDay() && canRead(), n = curGifts.length, opened = curGifts.filter(g => g.opened).length;
  S.setGifts(curGifts, { labels: own && open, mine: sent });
  const meta = `<div class="meta">${t.demo ? 'Árbol de ejemplo, con cartas inventadas · ' : ''}<b>${n}</b> ${n === 1 ? 'regalo' : 'regalos'} bajo el árbol · ${open || isOpenDay() ? 'ya se pueden abrir' : 'se abren el ' + fmtDate(t.openDate)}</div>`;
  if (firstViewOf(t)) hudMin = false;
  const togTxt = hudMin ? 'Mostrar opciones' : (own ? 'Ver mi árbol' : 'Ver el árbol');
  let html = `<button class="hudtog" id="hudTog" aria-expanded="${!hudMin}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${hudMin ? '<path d="M6 15l6-6 6 6"/>' : '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'}</svg>${togTxt}</button>${hudMin ? '<span class="hudhint">Arrastra para girarlo · toca los regalos</span>' : ''}<h1>${esc(t.name)}</h1>` + meta + (isOpenDay() && !t.demo ? '' : growHTML(n, own, t));
  const firstView = lastHud !== 't' + t.id;
  if (own) {
    if (open && n && opened === n) html += `<p class="lead">Abriste todos tus regalos. Te armamos un resumen de tu Navidad.</p><div class="row"><button class="btn hot" id="wrOpen">Tu Navidad, desenvuelta</button><button class="link" id="openNext">Volver a leer las cartas</button>${t.demo ? '<button class="link" id="mkOwn">Crear mi árbol</button>' : ''}</div>`;
    else if (open) html += n ? `<p class="lead">Toca un regalo para abrirlo. Sacúdelo un poco antes.</p><div class="row"><button class="btn hot" id="openNext">Abrir el siguiente (${n - opened})</button>${t.demo ? '<button class="link" id="mkOwn">Crear mi árbol</button>' : ''}</div>` : `<p class="lead">Este año no llegaron regalos a tu árbol. Comparte el enlace para el próximo.</p>${shareHTML(t)}`;
    else if (isOpenDay()) { html += `<p class="lead">Preparando tus regalos…</p>`; setTimeout(refresh, 300) }
    else html += `<div class="count" id="count">${countHTML()}</div><p class="lead" style="margin-bottom:12px">${n ? 'Puedes sacudirlos para adivinar. Abrirlos, no.' : 'Comparte tu árbol: cada persona que entre podrá dejarte un regalo.'}</p>${shareHTML(t)}`;
    if (!t.demo) html += `<div class="row" style="margin-top:10px"><button class="link" id="lookEdit">Personalizar mi árbol</button>${open && n ? '<button class="link" id="mkVideo">Video para historias</button>' : ''}</div>`;
    else html += `<div class="row" style="margin-top:10px"><button class="link" id="mkVideo">Video para historias</button></div>`;
  } else {
    const mineHere = curGifts.filter(g => sent.has(g.id)).length;
    html += `<p class="lead">Elige la caja, el moño y escribe una carta. Solo ${esc(t.name.replace(/^el árbol de /i, '') || 'el dueño')} podrá leerla, y no antes del ${fmtDate(t.openDate)}.</p>
      ${isOpenDay() ? '' : `<div class="count" id="count">${countHTML()}</div>`}
      <div class="row"><button class="btn pri" id="leave">Dejar un regalo</button><button class="link" id="mkOwn">Crea el tuyo</button></div>
      ${mineHere ? `<div class="meta" style="border:0;margin-top:6px">Ya dejaste <b>${mineHere}</b> aquí. Lo verás con etiqueta dorada.</div>` : ''}`;
  }
  hud.innerHTML = html; hud.classList.add('tree'); hud.classList.toggle('min', hudMin);
  const on = (s, f) => { const el = $(s); if (el) el.onclick = f };
  on('#hudTog', () => setHudMin(!hudMin));
  on('#leave', startWizard); on('#lookEdit', openLook); on('#mkVideo', makeVideo); on('#mkStory', makeImage); on('#wrOpen', openWrapped);
  if (firstView) mascotGreet(t, own, n, open);
  on('#openNext', () => openGift(curGifts.find(x => !x.opened) || curGifts[0]));
  on('#mkOwn', () => { location.hash = ''; setTimeout(openCreate, 80) });
  const copy = async (v, msg) => { try { await navigator.clipboard.writeText(v); toast(msg) } catch (e) { toast(v, 6000) } SFX.pop() };
  on('#copyLink', () => copy(friendLink(t), 'Enlace copiado. Pásalo a tus amigos'));
  on('#nativeShare', async () => { try { await navigator.share({ title: t.name, text: shareMsg(), url: friendLink(t) }) } catch (e) { } });
  on('#copyOwner', () => copy(ownerLink(t), 'Llave copiada. Pégala en tus notas, no en tus redes'));
  on('#rotKey', () => rotateKey(t));
  applyInset(); revealHud(lastHud === 't' + t.id); lastHud = 't' + t.id;
}
const firstViewOf = t => lastHud !== 't' + t.id;
function setHudMin(v) {
  if (hudMin === v || view !== 'tree') return; hudMin = v; SFX.pop();
  renderTree(); S.explore(v);
}
// en celular: si arrastras el árbol, el panel se hace chico para que lo veas completo
{ let sx = 0, sy = 0, down = false;
  const st = document.querySelector('#stage');
  st.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sy = e.clientY });
  st.addEventListener('pointermove', e => { if (down && !hudMin && view === 'tree' && isMobile() && !document.body.classList.contains('focus') && !$('#sheet').classList.contains('on') && Math.hypot(e.clientX - sx, e.clientY - sy) > 18) { down = false; setHudMin(true) } });
  addEventListener('pointerup', () => { down = false });
}
const shareHTML = t => `<div class="share"><button class="btn pri" id="copyLink">Copiar enlace</button>${t.demo ? '' : '<button class="btn sec" id="mkStory">Crear historia</button>'}<a class="btn sec" href="https://wa.me/?text=${encodeURIComponent(shareMsg() + '\n\n' + friendLink(t))}" target="_blank" rel="noopener">WhatsApp</a>${navigator.share ? '<button class="btn sec" id="nativeShare">Compartir</button>' : ''}<span class="code">${esc(t.id)}</span></div><details><summary>Tu llave secreta (no la publiques)</summary><p style="margin:4px 0 10px">Sirve para abrir tus regalos desde otro teléfono. No es para compartir: quien la tenga puede leer tus regalos. Para tus amigos usa siempre <b>Copiar enlace</b>.</p><div class="row"><button class="btn sec" id="copyOwner">Guardar mi llave</button><button class="link" id="rotKey">¿La publicaste por error? Cambiarla</button></div></details>`;

S.onPick(id => {
  if (id === '__focus') return tapGift();
  if (id === '__tree') return SFX.jingle();
  if (id === '__star') return SFX.magic();
  if (typeof id === 'string' && id.startsWith('__orn:')) { SFX.pop(); const g = curGifts.find(x => x.id === id.slice(6)); const showFrom = g?.from && (view === 'home' || (isOwner(cur) && isOpenDay() && g.opened)); return toast(showFrom ? `Este adorno llegó con el regalo de ${g.from}` : 'Cada adorno llegó con un regalo') }
  if (id === '__mascot') { SFX.chirp(); return S.say(MASCOT_LINES[Math.floor(Math.random() * MASCOT_LINES.length)], 3000) }
  if (!id) return;
  if (view === 'home') { S.jolt(id, 1); SFX.shake(); return }
  const g = curGifts.find(x => x.id === id); if (!g || document.body.classList.contains('drawer')) return;
  if (isOwner(cur) && isOpenDay() && canRead()) return openGift(g);
  S.jolt(id, 1); SFX.shake();
  if (isOwner(cur)) { const d = Math.ceil((parseDate(cur.openDate) - Date.now()) / 864e5); toast(['Suena a algo bonito…', 'Mmm, pesa un poquito', '¿Será una carta larga?', 'Paciencia…'][hash(id + Date.now()) % 4] + (d === 1 ? ' Falta 1 día.' : ` Faltan ${d} días.`)) }
  else toast(sent.has(id) ? 'Este es tuyo. Ya está bien envuelto.' : 'Es un regalo para ' + cur.name.replace(/^el árbol de /i, '') + '. Solo se abre en Navidad.');
});

/* ---------- Tu Navidad, desenvuelta (solo cuando ya se abrieron todos) ---------- */
const BOW_D = { l: 'M32 20C26 8 10 2 6 10S14 26 32 20Z', r: 'M32 20C38 8 54 2 58 10S50 26 32 20Z', fl: 'M30 19C24 14 14 11 11 13', fr: 'M34 19C40 14 50 11 53 13', tl: 'M29 22 20 40l5-2.5 3 4.5 5-19Z', tr: 'M35 22l9 18-5-2.5-3 4.5-5-19Z' };
const pl = (n, a, b) => n === 1 ? a : b;
const STOP = new Set('para pero porque como cuando donde este esta estos estas eres somos son sido sido sera será muy más mas todo toda todos todas nada algo aqui aquí allí alli entre sobre desde hasta tanto tanta tienes tengo tiene hace hacer hecho cada otro otra otros otras mismo misma quien quién cual cuál solo sólo también tambien siempre nunca ahora antes después despues contigo conmigo nuestra nuestro nuestros nuestras vuestra ella ellos ellas usted ustedes tuyo tuya mucho mucha muchos muchas poco poca pocos estoy estás estas está estamos están fue fueron era eran haber hemos han has hay año años este feliz navidad'.split(' '));
const allOpened = () => curGifts.length > 0 && curGifts.every(g => g.opened);
function wrapStats(gs, t) {
  const words = g => (g.message || '').trim().split(/\s+/).filter(Boolean).length;
  const people = [...new Map(gs.map(g => [(g.from || 'Alguien').trim().toLowerCase(), (g.from || 'Alguien').trim()])).values()];
  const w = gs.reduce((a, g) => a + words(g), 0);
  const byTime = [...gs].sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const longest = [...gs].sort((a, b) => words(b) - words(a))[0];
  const count = (arr) => { const m = new Map(); arr.forEach(x => m.set(x, (m.get(x) || 0) + 1)); return [...m].sort((a, b) => b[1] - a[1]) };
  const toks = gs.flatMap(g => (g.message || '').toLowerCase().match(/[a-záéíóúüñ]+/g) || []).filter(x => x.length >= 4 && !STOP.has(x));
  const topWord = count(toks)[0];
  const love = gs.reduce((a, g) => a + ((g.message || '').toLowerCase().match(/te (quiero|amo|adoro)/g) || []).length, 0);
  const xmas = parseDate(t.openDate), first = byTime[0];
  const early = first && first.createdAt ? Math.round((xmas - new Date(first.createdAt).setHours(0, 0, 0, 0)) / 864e5) : null;
  const topColor = count(gs.map(g => g.color))[0], topShape = count(gs.map(g => g.shape))[0], topSurprise = count(gs.map(g => g.surprise))[0];
  return { n: gs.length, people, w, minutes: Math.max(1, Math.round(w / 130)), first, early, longest, longestW: longest ? words(longest) : 0,
    topWord: topWord && topWord[1] >= 2 ? topWord : null, love, colors: gs.map(g => g.color), topColor: topColor?.[1] >= 2 ? topColor[0] : null,
    topShape: topShape?.[1] >= 2 ? SHAPE_UI.find(s => s[0] === topShape[0])?.[1] || '' : '', topSurprise: topSurprise?.[1] >= 2 ? SURPRISES.find(s => s[0] === topSurprise[0])?.[1] || '' : '',
    year: xmas.getFullYear(), name: t.name, gifts: gs };
}
const bowSVG = (cls = '') => `<svg class="${cls}" viewBox="0 0 64 44" aria-hidden="true"><path d="${BOW_D.tl}" fill="#c23a31"/><path d="${BOW_D.tr}" fill="#c23a31"/><path d="${BOW_D.l}" fill="#e0453a"/><path d="${BOW_D.r}" fill="#e0453a"/><path d="${BOW_D.fl}M${BOW_D.fr.slice(1)}" fill="none" stroke="#ff9a8c" stroke-width="2" stroke-linecap="round"/><rect x="27" y="14.5" width="10" height="11" rx="4" fill="#a92c25"/></svg>`;
function wrapSlides(st) {
  const S2 = [], quote = (st.longest?.message || '').replace(/\s+/g, ' ');
  S2.push({ cls: 'cover', shot: ['hero'], auto: false, html: `<div class="paper l"></div><div class="paper r"></div><div class="rib v"></div><div class="rib h"></div>${bowSVG('wbow')}<div class="cv"><p class="k">25 de diciembre de ${st.year}</p><h2>Tu Navidad,<em>desenvuelta</em></h2><p class="t">Toca para abrirla</p></div>` });
  S2.push({ key: 'count', shot: ['wide'], bg: '#0b2621', fg: '#f6f0e4', ac: '#f3c969', html: `<p class="k">Este año, bajo tu árbol</p><div class="big" data-n="${st.n}">0</div><p class="t">${pl(st.n, 'regalo con carta', 'regalos con carta')}</p><p class="s">${st.people.length === 1 ? 'Todo de una sola persona. Qué detalle.' : `De ${st.people.length} personas distintas${st.people.length < st.n ? '. Alguien repitió' : ''}.`}</p>` });
  S2.push({ key: 'words', shot: ['lights'], bg: '#101a33', fg: '#f6f0e4', ac: '#ffd6a5', html: `<div class="rain" aria-hidden="true"></div><p class="k">Entre todas tus cartas sumaron</p><div class="big" data-n="${st.w}">0</div><p class="t">${pl(st.w, 'palabra', 'palabras')}</p><p class="s">Leerlas en voz alta toma ${st.minutes <= 1 ? 'como un minuto' : `unos ${st.minutes} minutos`}. Vale la pena hacerlo otra vez.</p>` });
  if (st.first) S2.push({ key: 'first', shot: ['gift', st.first.id], bg: '#2a160f', fg: '#fbf3e6', ac: '#ffcf70', html: `<p class="k">Quien llegó primero</p><div class="name">${esc(st.first.from || 'Alguien')}</div><p class="s">${st.early === null ? 'Fue la primera persona en dejarte algo.' : st.early < 0 ? 'Llegó después de Navidad, pero llegó.' : st.early === 0 ? 'Llegó el mismo día de Navidad, justo a tiempo.' : `Dejó su regalo ${st.early} ${pl(st.early, 'día', 'días')} antes de Navidad. Eso es planear.`}</p>` });
  if (st.longest && st.n > 1) S2.push({ key: 'long', shot: ['gift', st.longest.id], bg: '#17110e', fg: '#fbf3e6', ac: '#963a2c', html: `<div class="note"><p class="k">La carta más larga</p><div class="name">${esc(st.longest.from || 'Alguien')}</div><p class="t">${st.longestW} ${pl(st.longestW, 'palabra', 'palabras')}</p><blockquote>${esc(quote.slice(0, 150))}${quote.length > 150 ? '…' : ''}</blockquote></div>` });
  if (st.topWord || st.love) { const wd = st.topWord ? st.topWord[0] : 'te quiero';
    S2.push({ key: 'word', shot: ['top'], bg: '#2e1233', fg: '#f6f0e4', ac: '#ffb3c7', html: `<div class="mq" aria-hidden="true"><div>${(esc(wd) + ' · ').repeat(8)}</div><div>${(esc(wd) + ' · ').repeat(8)}</div><div>${(esc(wd) + ' · ').repeat(8)}</div></div>` + (st.topWord ? `<p class="k">La palabra que más se repitió</p><div class="word">«${esc(wd)}»</div><p class="s">Aparece ${st.topWord[1]} veces en tus cartas.${st.love ? ` Y te dijeron «te quiero» ${st.love} ${pl(st.love, 'vez', 'veces')}.` : ''}</p>` : `<p class="k">Lo que más te dijeron</p><div class="word">«te quiero»</div><p class="s">${st.love} ${pl(st.love, 'vez', 'veces')}, por escrito. Eso no se borra.</p>`) }); }
  S2.push({ key: 'colors', shot: ['orn'], dur: 9, bg: '#0c1a2e', fg: '#f6f0e4', ac: '#f3c969', html: `<p class="k">Cada regalo se volvió un adorno</p><div class="boxes">${st.gifts.slice(0, 24).map(g => `<button data-id="${esc(g.id)}" style="--c:${esc(g.color || '#b8302a')}" aria-label="Regalo de ${esc(g.from || 'alguien')}"></button>`).join('')}</div><p class="s">${[st.topColor ? `El color que más te regalaron fue <b>${esc(colorName(st.topColor) || 'este')}</b>.` : st.n > 1 ? 'Ninguna caja repitió color.' : '', st.topShape ? `La caja más elegida: <b>${esc(st.topShape.toLowerCase())}</b>.` : '', st.topSurprise ? `La sorpresa más lanzada: <b>${esc(st.topSurprise.toLowerCase())}</b>.` : ''].filter(Boolean).join(' ')}</p><p class="hint">Toca una caja y mira su adorno en tu árbol.</p>` });
  S2.push({ key: 'thanks', shot: ['wide'], dur: 9, bg: '#4a120e', fg: '#fbf3e6', ac: '#ffd98a', html: `<p class="k">Esta Navidad fue mejor gracias a</p><div class="names">${st.people.slice(0, 24).map(p => `<button data-who="${esc(p.toLowerCase())}">${esc(p)}</button>`).join('')}${st.people.length > 24 ? `<button disabled>y ${st.people.length - 24} más</button>` : ''}</div><p class="s">Diles que ya leíste su carta.</p><p class="hint">Toca un nombre para ver su regalo.</p>` });
  S2.push({ key: 'final', cls: 'final', shot: ['hero'], auto: false, bg: '#071614', fg: '#f6f0e4', ac: '#f3c969', html: `<p class="k">Tu tarjeta para compartir</p><div class="card-pv"><img id="wrImg" alt="Tarjeta con el resumen de tu Navidad"></div><div class="row"><button class="btn hot" id="wrShare">Compartir</button><a class="btn sec" id="wrSave" download="mi-navidad-monito.png">Descargar</a></div><button class="link" id="wrAgain">Verlo otra vez</button>` });
  return S2;
}
async function drawCard(st, photo) {
  const BG = '"Bricolage Grotesque"';
  await Promise.all([`800 120px ${BG}`, `700 60px ${BG}`, `500 36px ${BG}`, 'italic 400 104px Newsreader', 'italic 500 56px Newsreader', '600 60px Fraunces'].map(f => document.fonts?.load(f)));
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  if (photo) x.drawImage(photo, 0, 0, W, H); else { const g0 = x.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, '#123832'); g0.addColorStop(1, '#081a18'); x.fillStyle = g0; x.fillRect(0, 0, W, H) }
  let g = x.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, '#040f0dd9'); g.addColorStop(1, '#040f0d00'); x.fillStyle = g; x.fillRect(0, 0, W, 330);
  g = x.createLinearGradient(0, 860, 0, 1290); g.addColorStop(0, '#05121000'); g.addColorStop(.55, '#051210c4'); g.addColorStop(1, '#051210f5'); x.fillStyle = g; x.fillRect(0, 860, W, 430); x.fillStyle = '#051210f5'; x.fillRect(0, 1289, W, H - 1289);
  const T = (s, X, Y, font, col, align = 'left', stretch = 'normal') => { x.font = font; try { x.fontStretch = stretch } catch (e) { } x.fillStyle = col; x.textAlign = align; x.fillText(s, X, Y); try { x.fontStretch = 'normal' } catch (e) { } };
  const fit = (s, font, max, size, stretch = 'normal') => { let z = size; do { x.font = font.replace('$', z); try { x.fontStretch = stretch } catch (e) { } z -= 4 } while (x.measureText(s).width > max && z > 26); return font.replace('$', z + 4) };
  // marca
  x.save(); x.translate(W / 2 - 172, 92); x.scale(1.35, 1.35); [['tl', '#c23a31'], ['tr', '#c23a31'], ['l', '#e0453a'], ['r', '#e0453a']].forEach(([k, col]) => { x.fillStyle = col; x.fill(new Path2D(BOW_D[k])) }); x.fillStyle = '#a92c25'; x.beginPath(); x.roundRect(27, 14.5, 10, 11, 4); x.fill(); x.restore();
  x.shadowColor = '#0009'; x.shadowBlur = 18; T('Moñito', W / 2 + 46, 150, '600 60px Fraunces', '#fbf6ec', 'center'); x.shadowBlur = 0;
  // título
  T('Mi Navidad,', 88, 1120, 'italic 400 104px Newsreader', '#f6f0e4');
  T('desenvuelta', 84, 1238, `800 150px ${BG}`, '#f3c969', 'left', 'condensed');
  T(st.name, 90, 1302, fit(st.name, `500 $px ${BG}`, 900, 36), '#bcd2ca');
  // cifras
  const cells = [[st.n, pl(st.n, 'regalo', 'regalos')], [st.people.length, pl(st.people.length, 'persona', 'personas')], [st.w, pl(st.w, 'palabra', 'palabras')], [st.minutes, pl(st.minutes, 'min de lectura', 'min de lectura')]];
  cells.forEach(([v, l], i) => { const cx = 90 + i * 232; if (i) { x.fillStyle = '#ffffff22'; x.fillRect(cx - 22, 1392, 2, 120) } T(Number(v).toLocaleString('es'), cx, 1468, fit(Number(v).toLocaleString('es'), `800 $px ${BG}`, 200, 104, 'condensed'), '#fbf6ec', 'left', 'condensed'); T(l, cx + 2, 1510, `500 28px ${BG}`, '#bcd2ca') });
  x.fillStyle = '#ffffff22'; x.fillRect(90, 1566, 900, 2);
  T('Llegó primero', 90, 1628, `500 28px ${BG}`, '#bcd2ca'); const fn = st.first?.from || 'Alguien'; T(fn, 90, 1694, fit(fn, 'italic 500 $px Newsreader', 430, 60), '#ffd98a');
  if (st.topWord) { T('Palabra del año', 990, 1628, `500 28px ${BG}`, '#bcd2ca', 'right'); const tw = '«' + st.topWord[0] + '»'; T(tw, 990, 1694, fit(tw, 'italic 500 $px Newsreader', 430, 60), '#ffc2d1', 'right') }
  const cols = st.colors.slice(0, 18), bs = 38, gap = 12;
  cols.forEach((col, i) => { const bx = 90 + i * (bs + gap), by = 1748; x.fillStyle = col; x.beginPath(); x.roundRect(bx, by, bs, bs, 7); x.fill(); x.fillStyle = '#e9c46a'; x.fillRect(bx + bs / 2 - 3, by, 6, bs); x.fillRect(bx, by + bs / 2 - 3, bs, 6) });
  T('Hazte tu árbol en ' + (location.host || 'moñito'), 90, 1862, `700 30px ${BG}`, '#f3c969'); T('25 · 12 · ' + st.year, 990, 1862, `500 30px ${BG}`, '#bcd2ca', 'right');
  return c;
}
let WR = null; const wrSeen = new Set();
function wrInset() { const r = $('#wr .wr-card').getBoundingClientRect(); if (!r.height) return; const d = innerHeight / 2 - (r.top + r.height * .27); S.setInset({ bottom: Math.max(0, d * 2) }) }
function openWrapped() {
  if (!cur || !allOpened() || WR) return; wrSeen.add(cur.id); if (!cur.demo) LS.set('mn-wr-' + cur.id, true);
  const st = wrapStats(curGifts, cur), slides = wrapSlides(st), R = $('#wr');
  let photo = null; try { photo = S.snapshot() } catch (e) { }
  WR = { i: -1, slides, st, tw: null, card: null, fx: [], timers: [] };
  $('#wrBars').innerHTML = slides.map(() => '<i><b></b></i>').join('');
  R.classList.add('on'); document.body.classList.add('wrapped'); S.showMascot(false); wrInset();
  gsap.fromTo(R.querySelector('.wr-card'), { scale: .92, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: .8, ease: 'expo.out' });
  drawCard(st, photo).then(c => { if (!WR) return; WR.card = c; const img = $('#wrImg'); if (img) img.src = c.toDataURL('image/png') });
  wrGo(0); $('#wrNext').focus();
}
function wrClear() { if (!WR) return; WR.tw?.kill(); WR.fx.forEach(t => t.kill()); WR.fx = []; WR.timers.forEach(clearTimeout); WR.timers = [] }
function closeWrapped() { if (!WR) return; wrClear(); WR = null; $('#wr').classList.remove('on'); document.body.classList.remove('wrapped'); S.endCine(); S.showMascot(true); renderTree() }
const wrLater = (fn, ms) => WR && WR.timers.push(setTimeout(fn, ms));
function wrHold() { if (!WR) return; WR.held = true; WR.tw?.pause() }
function wrGo(i, at) {
  if (!WR || i < 0 || i >= WR.slides.length) return; const prev = WR.i; WR.i = i; WR.held = false; wrClear();
  const sl = WR.slides[i], st = WR.st, stage = $('#wrStage'), old = stage.querySelector('.wr-s:not(.out)');
  const el = document.createElement('section'); el.className = 'wr-s ' + (sl.cls || ''); el.setAttribute('aria-roledescription', 'diapositiva'); el.setAttribute('aria-label', `${i + 1} de ${WR.slides.length}`);
  if (sl.bg) el.style.cssText = `--bg:${sl.bg};--fg:${sl.fg};--ac:${sl.ac}`; el.innerHTML = sl.html;
  $('#wrBars').querySelectorAll('i b').forEach((b, k) => gsap.set(b, { width: k < i ? '100%' : '0%' }));
  if (sl.shot) S.shot(...sl.shot);
  const d0 = prev === 0 && i === 1 ? .55 : .2;
  if (old && prev === 0 && i === 1) { // el papel se rompe y aparece tu árbol
    stage.append(el); old.classList.add('out'); stage.append(old); SFX.rip();
    gsap.timeline({ onComplete: () => old.remove() }).to(old.querySelectorAll('.rib, .wbow, .cv'), { scale: 1.25, autoAlpha: 0, duration: .35, ease: 'power2.in' })
      .to(old.querySelector('.paper.l'), { xPercent: -112, rotate: -12, duration: .9, ease: 'expo.in' }, .12).to(old.querySelector('.paper.r'), { xPercent: 112, rotate: 10, duration: .9, ease: 'expo.in' }, .12)
      .set(old, { background: 'transparent' }, .12);
    burst('confetti');
  } else if (old) {
    old.classList.add('out'); stage.append(el);
    const ax = at ? at[0] : 82, ay = at ? at[1] : 55;
    gsap.to(old.children, { autoAlpha: 0, y: -14, duration: .3, ease: 'power2.in' });
    gsap.fromTo(el, { clipPath: `circle(0% at ${ax}% ${ay}%)` }, { clipPath: `circle(150% at ${ax}% ${ay}%)`, duration: 1, ease: 'expo.inOut', onComplete: () => { old.remove(); el.style.clipPath = '' } });
  } else stage.append(el);
  // texto: entra por máscaras, sin efectos raros
  gsap.from(el.querySelectorAll(':scope > .k, :scope > .t, :scope > .s, :scope > .hint, .note, .cv'), { y: 26, autoAlpha: 0, stagger: .08, duration: .9, delay: d0 + .15, ease: 'expo.out' });
  el.querySelectorAll('.name,.word').forEach(n => gsap.from(splitChars(n), { yPercent: 105, stagger: .028, duration: 1, delay: d0 + .3, ease: 'expo.out' }));
  el.querySelectorAll('[data-n]').forEach(b => { const o = { v: 0 }, n = +b.dataset.n; gsap.to(o, { v: n, duration: Math.min(2.4, .9 + n / 300), delay: d0 + .35, ease: 'power3.out', onUpdate: () => b.textContent = Math.round(o.v).toLocaleString('es') }); gsap.from(b, { yPercent: 35, autoAlpha: 0, duration: 1.1, delay: d0 + .25, ease: 'expo.out' }) });
  if (sl.key === 'count') wrLater(() => S.wave(), (d0 + .4) * 1000);
  if (sl.key === 'first') wrLater(() => S.pulse(st.first.id), 1900);
  if (sl.key === 'words') { const rain = el.querySelector('.rain'), pool = [...new Set(st.gifts.flatMap(g => (g.message || '').match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{4,}/g) || []))].sort(() => Math.random() - .5).slice(0, 16);
    pool.forEach((w, k) => { const sp = document.createElement('span'); sp.textContent = w; sp.style.left = ((k % 2 ? 46 : 4) + Math.random() * 30) + '%'; sp.style.top = (10 + (k % 8) * 10.5) + '%'; sp.style.setProperty('--fs', (18 + Math.random() * 16).toFixed(0) + 'px'); rain.append(sp);
      WR.fx.push(gsap.timeline({ repeat: -1, delay: .6 + k * .35, repeatDelay: Math.random() * 2 }).fromTo(sp, { y: 30, autoAlpha: 0 }, { y: -10, autoAlpha: .95, duration: 1.4, ease: 'power2.out' }).to(sp, { y: -50, autoAlpha: 0, duration: 1.6, ease: 'power1.in' }, '+=1.2')) }) }
  if (sl.key === 'word') el.querySelectorAll('.mq div').forEach((r, k) => { WR.fx.push(gsap.fromTo(r, { xPercent: k % 2 ? -50 : 0 }, { xPercent: k % 2 ? 0 : -50, duration: 18 + k * 4, ease: 'none', repeat: -1 })); gsap.from(r, { autoAlpha: 0, duration: 1.2, delay: .3 + k * .15 }) });
  if (sl.key === 'colors') { gsap.from(el.querySelectorAll('.boxes button'), { y: -40, scale: .6, autoAlpha: 0, duration: .9, delay: d0 + .3, stagger: { each: .05, from: 'random' }, ease: 'back.out(2)' });
    el.querySelectorAll('.boxes button').forEach(b => b.onclick = e => { e.stopPropagation(); wrHold(); S.pulse(b.dataset.id); SFX.pop(); gsap.fromTo(b, { scale: .8 }, { scale: 1, duration: .6, ease: 'elastic.out(1.2,.4)' }) }) }
  if (sl.key === 'thanks') { gsap.from(el.querySelectorAll('.names button'), { y: 18, autoAlpha: 0, stagger: .05, duration: .7, delay: d0 + .35, ease: 'expo.out' }); wrLater(() => S.fireworks(), 900);
    el.querySelectorAll('.names button[data-who]').forEach(b => b.onclick = e => { e.stopPropagation(); wrHold(); el.querySelectorAll('.names button').forEach(o => o.classList.toggle('on', o === b)); const g = st.gifts.find(x => (x.from || 'alguien').trim().toLowerCase() === b.dataset.who); if (g) { S.shot('gift', g.id); wrLater(() => S.pulse(g.id), 1500) } SFX.pop() }) }
  if (i === 0) WR.fx.push(gsap.fromTo(el.querySelector('.wbow'), { rotate: -6 }, { rotate: 6, duration: 1.2, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
  if (i > 0 && i < WR.slides.length - 1) SFX.chord(); if (sl.key === 'final') { SFX.motif(); burst('stars') }
  if (sl.key === 'final') {
    if (WR.card) el.querySelector('#wrImg').src = WR.card.toDataURL('image/png');
    const share = el.querySelector('#wrShare'), save = el.querySelector('#wrSave');
    const blob = () => new Promise(r => (WR?.card ? WR.card.toBlob(r, 'image/png') : r(null)));
    const ready = () => blob().then(b => { if (b) save.href = URL.createObjectURL(b); else wrLater(ready, 400) }); ready();
    share.onclick = async () => { const b = await blob(); if (!b) return; const f = new File([b], 'mi-navidad-monito.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Mi Navidad, desenvuelta', text: 'Mira mi Navidad en Moñito' }) } catch (e) { } } else { save.click(); toast('Listo, se descargó tu tarjeta') } };
    el.querySelector('#wrAgain').onclick = () => wrGo(1);
    gsap.from(el.querySelector('.card-pv'), { y: 50, scale: .9, rotate: -3, autoAlpha: 0, duration: 1.2, delay: .25, ease: 'expo.out' });
    gsap.from(el.querySelectorAll('.row .btn, #wrAgain'), { y: 14, autoAlpha: 0, stagger: .07, duration: .7, delay: .7, ease: 'expo.out' });
  }
  const bar = $('#wrBars').querySelectorAll('i b')[i];
  if (sl.auto === false || reduce) { gsap.set(bar, { width: '100%' }); return }
  WR.tw = gsap.fromTo(bar, { width: '0%' }, { width: '100%', duration: sl.dur || 7, ease: 'none', onComplete: () => wrGo(i + 1) });
}
{
  const stage = $('#wrStage'); let downT = 0;
  const back = () => wrGo(Math.max(WR.i === 1 ? 1 : 0, WR.i - 1), [18, 55]);
  $('#wrNext').onclick = () => wrGo(WR.i + 1); $('#wrPrev').onclick = back;
  // toque a la izquierda: atrás; a la derecha: adelante; mantener presionado: pausa
  stage.addEventListener('pointerdown', e => { if (!WR || e.target.closest('button,a')) return; downT = Date.now(); WR.tw?.pause() });
  stage.addEventListener('pointerup', e => { if (!WR || e.target.closest('button,a')) return; if (!WR.held) WR.tw?.resume(); if (Date.now() - downT > 350) return;
    const r = stage.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * 100, py = (e.clientY - r.top) / r.height * 100; px < 30 ? back() : wrGo(WR.i + 1, [px, py]) });
  $('#wrClose').onclick = closeWrapped;
  addEventListener('keydown', e => { if (!WR) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); closeWrapped() } if (e.key === 'ArrowRight') wrGo(WR.i + 1); if (e.key === 'ArrowLeft') back() }, true);
}

/* ---------- abrir ---------- */
let og = null, taps = 0, busy = false, typer = null, delArm = false;
async function openGift(g) {
  if (!g) return; og = g; taps = 0; busy = true; delArm = false;
  document.body.classList.add('focus'); applyInset();
  $('#fWho').textContent = 'De parte de ' + (g.from || 'alguien'); $('#fTip').textContent = 'Toca el regalo 3 veces'; $('#fTipBox').hidden = false; tapDots();
  SFX.jingle(); await S.focusGift(g.id); busy = false;
}
const tapDots = () => document.querySelectorAll('.focusui .taps i').forEach((d, i) => d.classList.toggle('on', i < taps));
async function tapGift() {
  if (busy || !og || $('#letter').classList.contains('on')) return;
  taps++; S.jolt(og.id, taps); SFX.shake(); if (navigator.vibrate) try { navigator.vibrate(25 + taps * 10) } catch (e) { }
  $('#fTip').textContent = taps === 1 ? '¡Otra vez!' : taps === 2 ? '¡Una más y se abre!' : ''; tapDots(); if (taps >= 3) $('#fTipBox').hidden = true;
  if (taps < 3) return;
  busy = true; setTimeout(SFX.rip, 200);
  await S.unwrap(og.id); SFX.magic();
  showLetter(); busy = false;
}
function showLetter() {
  S.calm();
  const L = $('#letter'), who = cur && !cur.demo && /^el árbol de /i.test(cur.name) ? cur.name.replace(/^el árbol de /i, '') : 'ti';
  $('#lTo').textContent = 'Para ' + who + ','; $('#lFrom').textContent = '— ' + (og.from || 'Alguien');
  $('#lActs').classList.remove('on'); $('#lDel').hidden = $('#lRep').hidden = !!cur.demo; $('#lDel').textContent = 'Borrar este regalo'; $('#lRep').textContent = 'Reportar'; repArm = false;
  const left = curGifts.filter(x => !x.opened && x.id !== og.id).length; $('#lNext').textContent = left ? `Siguiente regalo (${left})` : 'Ver tu Navidad, desenvuelta';
  const MB = $('#lMedia'); MB.hidden = !(og.media || og.mediaGone); MB.className = 'media' + (og.media ? ' ' + og.media : ' gone');
  MB.innerHTML = og.media ? '<div class="ph">Abriendo…</div>' : og.mediaGone ? '<p>Este regalo traía una foto, un audio o un video. Se borró el 1 de febrero, como todos.</p>' : '';
  if (og.media) loadMedia(og, MB);
  const body = $('#lTxt'), paras = (og.message || '').split(/\n+/).map(x => x.trim()).filter(Boolean);
  body.replaceChildren(...(paras.length ? paras : ['']).map(t => { const p = document.createElement('p'); p.textContent = t; return p }));
  L.classList.add('on', 'gs'); document.body.classList.add('reading'); L.scrollTop = 0;
  typer?.kill(); gsap.set(['#lFrom', '#lActs'], { clearProps: 'all' });
  const toW = SplitText.create('#lTo', { type: 'words', mask: 'words' }).words;
  const lines = SplitText.create(body, { type: 'lines', mask: 'lines' }).lines;
  const st = Math.min(.085, 1.7 / Math.max(1, lines.length));
  typer = gsap.timeline({ onComplete: afterLetter })
    .fromTo(L, { autoAlpha: 0, xPercent: -50, yPercent: -43, scale: .95, rotateX: 12, transformPerspective: 1400 }, { autoAlpha: 1, yPercent: -50, scale: 1, rotateX: 0, duration: 1.1, ease: 'expo.out' })
    .from('.letter .seal', { scale: 1.7, autoAlpha: 0, rotate: -18, duration: .75, ease: 'back.out(1.7)' }, .3)
    .from(toW, { yPercent: 105, duration: .85, stagger: .07, ease: 'expo.out' }, .35)
    .from('#lMedia', { y: 26, rotate: -7, autoAlpha: 0, duration: 1, ease: 'expo.out' }, .45)
    .from(lines, { yPercent: 105, duration: 1, stagger: st, ease: 'expo.out' }, .6)
    .fromTo('#lFrom', { autoAlpha: 1, clipPath: 'inset(-10% 100% -10% 0)' }, { clipPath: 'inset(-10% 0% -10% 0)', duration: 1, ease: 'power2.inOut' }, '-=.55');
  if (reduce) typer.progress(1);
  if (!og.opened) { og.opened = true; store.markOpened(cur.id, og.id); const g = curGifts.find(x => x.id === og.id); if (g) g.opened = true }
}
const CAP = { photo: 'Una foto', audio: 'Un audio', video: 'Un video' };
async function loadMedia(g, box) {
  try {
    const r = await mediaApi('view', { tree: cur.id, key: keys[cur.id], gift: g.id }); if (og !== g) return;
    const cap = `<figcaption>${CAP[r.kind] || ''} de ${esc(g.from || 'alguien')}</figcaption>`;
    box.innerHTML = (r.kind === 'photo' ? `<img src="${esc(r.url)}" alt="Foto de ${esc(g.from)}">`
      : r.kind === 'video' ? `<video src="${esc(r.url)}" controls playsinline preload="metadata"></video>`
      : `<div class="aud">${ICON.audio}<audio src="${esc(r.url)}" controls preload="metadata"></audio></div>`) + cap;
    const el = box.querySelector('video,audio'); if (el) { el.onplay = () => document.body.classList.add('playing'); el.onpause = el.onended = () => document.body.classList.remove('playing') }
    gsap.from(box.children, { autoAlpha: 0, y: 8, stagger: .08, duration: .6 });
  } catch (e) { console.warn(e); if (og === g) box.innerHTML = '<p>No se pudo abrir. Cierra la carta y ábrela otra vez.</p>' }
}
function afterLetter() {
  typer = null; if (!og || !$('#letter').classList.contains('on')) return;
  burst(og.surprise || 'confetti'); SFX.chord(); $('#lActs').classList.add('on');
  gsap.from('#lActs > *', { y: 12, autoAlpha: 0, stagger: .06, duration: .6, ease: 'power3.out' });
}
function finishLetter() { if (typer) typer.progress(1) }
$('#letter').addEventListener('click', e => { if (!e.target.closest('button')) finishLetter() });
async function closeOpen(next) {
  typer?.kill(); typer = null; document.body.classList.remove('reading', 'playing'); $('#lMedia').querySelectorAll('video,audio').forEach(x => x.pause());
  const L = $('#letter'); if (L.classList.contains('on')) await gsap.to(L, { autoAlpha: 0, yPercent: -40, scale: .85, rotate: 4, duration: .45, ease: 'power2.in' }); L.classList.remove('on', 'gs'); gsap.set(L, { clearProps: 'all' });
  if (next) { await S.unfocus(true); return openGift(next) }
  document.body.classList.remove('focus'); await S.unfocus(); renderTree();
  if (next === undefined && allOpened() && isOwner(cur) && !wrSeen.has(cur.id) && !LS.get('mn-wr-' + cur.id, false)) { wrSeen.add(cur.id); if (!cur.demo) LS.set('mn-wr-' + cur.id, true); setTimeout(openWrapped, 600) }
}
$('#fClose').onclick = () => closeOpen();
$('#lNext').onclick = async () => { const nx = curGifts.find(x => !x.opened); if (nx) return closeOpen(nx); await closeOpen(null); if (allOpened()) setTimeout(openWrapped, 350) };
$('#lAgain').onclick = () => burst(og.surprise || 'confetti');
let repArm = false;
$('#lRep').onclick = async () => {
  if (!repArm) { repArm = true; $('#lRep').textContent = '¿Reportar por contenido ofensivo? Toca otra vez'; return }
  try { await store.reportGift(cur.id, og.id); curGifts = curGifts.filter(x => x.id !== og.id); toast('Gracias. Quitamos este regalo y lo vamos a revisar.', 4500); closeOpen() } catch (e) { toast(errMsg(e)) }
};
$('#lDel').onclick = async () => { if (!delArm) { delArm = true; $('#lDel').textContent = '¿Seguro? Toca otra vez para borrarlo'; return } try { await store.deleteGift(cur.id, og.id); curGifts = curGifts.filter(x => x.id !== og.id); toast('Regalo borrado'); closeOpen() } catch (e) { toast(errMsg(e)) } };
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (document.body.classList.contains('focus')) closeOpen(); else if ($('.dlg.on')) closeDlg(); else if ($('#sheet').classList.contains('on')) closeSheet() });

/* ---------- diálogos ---------- */
let lastFocus = null;
function openDlg(id) { lastFocus = document.activeElement; const d = $('#' + id); d.classList.add('on'); gsap.fromTo(d.querySelector('.card'), { y: 40, scale: .9, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: .7, ease: 'back.out(1.6)' }); gsap.from(d.querySelectorAll('.card > *'), { y: 12, autoAlpha: 0, stagger: .05, delay: .12, duration: .5 }); setTimeout(() => $('#' + id).querySelector('input,button:not([data-close])')?.focus(), 60) }
function closeDlg() { document.querySelectorAll('.dlg.on').forEach(d => d.classList.remove('on')); document.querySelectorAll('.err').forEach(e => e.textContent = ''); lastFocus?.focus?.() }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeDlg);
document.querySelectorAll('.dlg').forEach(d => d.addEventListener('click', e => { if (e.target === d) closeDlg() }));
$('#fCode').onsubmit = e => { e.preventDefault(); const raw = $('#kCode').value.trim(); const o = raw.match(OWNER_RE); if (o) { closeDlg(); location.hash = 'llave-secreta-' + o[1] + '-' + o[2]; return }
  const c = (raw.match(/t-([A-Za-z0-9]{4,8})/)?.[1] || raw).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { $('#kErr').textContent = 'Ese código se ve incompleto.'; return } closeDlg(); location.hash = 't-' + c };
const clip = async (v, msg) => { try { await navigator.clipboard.writeText(v); toast(msg, 4200) } catch (e) { toast(v, 8000) } SFX.pop() };
$('#keyCopy').onclick = () => { $('#keyLink').classList.add('show'); clip(cur && keys[cur.id] ? ownerLink(cur) : '', 'Llave copiada. Pégala en tus notas, no en tus redes') };
$('#keyPubCopy').onclick = () => cur && clip(friendLink(cur), 'Enlace para amigos copiado. Este sí compártelo');
function askClaim(id, k) {
  $('#claimGuest').onclick = () => { closeDlg(); setTimeout(startWizard, 250) };
  $('#claimMine').onclick = async () => {
    closeDlg();
    try { if (await store.checkOwner(id, k)) { keys[id] = k; saveKeys(); toast('Listo, este árbol ya es tuyo en este dispositivo'); return openTree(id) } toast(ERRS.llave_invalida) } catch (e) { toast(errMsg(e)) }
  };
  // esperar a que termine la pantalla de carga para que el aviso se lea bien
  const show = () => { if (!$('#loader').classList.contains('off')) return setTimeout(show, 200); openDlg('d-claim'); setTimeout(() => $('#claimGuest').focus(), 120) };
  setTimeout(show, 500);
}
async function rotateKey(t) {
  if (!confirm('Se crea una llave nueva y la anterior deja de funcionar en todos lados, también en tus otros teléfonos. ¿Cambiarla?')) return;
  try {
    const k = await store.rotateKey(t.id); if (!k) throw new Error('x');
    keys[t.id] = k; saveKeys(); $('#keyPub').textContent = prettyLink(t); $('#keyLink').textContent = ownerLink(t).replace(/^https?:\/\//, ''); $('#keyLink').classList.remove('show');
    openDlg('d-key'); $('#dkT').textContent = 'Llave nueva lista'; toast('La llave anterior ya no sirve');
  } catch (e) { toast(/function|404|PGRST/i.test(String(e?.message)) ? 'Esta opción se activa en unos minutos. Inténtalo más tarde.' : errMsg(e)) }
}

/* ---------- panel lateral ---------- */
let sheetMode = null, step = 0, wz = {}, newTree = {};
function openSheet(mode) { lastSheet = ''; sheetMode = mode; document.body.classList.add('drawer'); $('#sheet').classList.add('on'); $('#shErr').textContent = ''; renderSheet(); setTimeout(applyInset, 30); S.showMascot(false) }
function closeSheet(silent) {
  if (!sheetMode) return; const mode = sheetMode; sheetMode = null; $('#sheet').classList.remove('on'); document.body.classList.remove('drawer');
  if (mode === 'gift') { S.hideWorkbench(); stopCapture() } if (mode === 'create' && view === 'home' && !silent) S.setTree('pine', { shape: 'classic', foliage: '#1d5a44', topper: 'star', lights: 'multi' });
  if (mode === 'look' && !silent && cur) { S.setTree(cur.style, cur.look); S.setGifts(curGifts, { mine: sent }) }
  applyInset(); S.showMascot(true);
}
$('#shClose').onclick = () => closeSheet();
$('#shBack').onclick = () => { if (step > 0) { step--; renderSheet(); SFX.tick() } else closeSheet() };
$('#shNext').onclick = () => {
  if (sheetMode === 'gift') return wizNext();
  if (sheetMode === 'look') return saveLook();
  if (step === 0) { if (!(newTree.name || '').trim()) { $('#shErr').textContent = 'Ponle nombre a tu árbol.'; $('#cName')?.focus(); return } step = 1; S.setTree(newTree.style, newTree.look); renderSheet(); SFX.tick(); return }
  createSubmit();
};
const pressed = b => `aria-pressed="${b}"`;
let lastSheet = '';
function renderSheet() {
  const B = $('#shBody'); $('#shErr').textContent = '';
  queueMicrotask(() => { const key = sheetMode + step; if (key === lastSheet) return; lastSheet = key; gsap.from(B.children, { y: 18, autoAlpha: 0, stagger: .035, duration: .55, delay: .05 }); gsap.from(['#shT', '#shSub'], { y: 10, autoAlpha: 0, stagger: .06, duration: .5 }) });
  if (sheetMode === 'create' && step === 0) {
    $('#shSteps').innerHTML = '<i class="on"></i><i></i>'; $('#shT').textContent = 'Planta tu árbol'; $('#shSub').textContent = 'Tus amigos verán este nombre al entrar.';
    B.innerHTML = `<div class="lbl">Nombre del árbol</div><input class="field" id="cName" maxlength="40" placeholder="El árbol de Carlos" value="${esc(newTree.name || '')}">
      <div class="xmas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg><div><b>Se abren el 25 de diciembre</b><span>${/^1 /.test(daysTo(newTree.date)) ? 'Falta' : 'Faltan'} ${daysTo(newTree.date)}. Hasta entonces nadie puede abrirlos, ni tú.</span></div></div>`;
    $('#cName').oninput = e => newTree.name = e.target.value;
    $('#shBack').textContent = 'Cancelar'; $('#shNext').textContent = 'Siguiente'; return;
  }
  if (sheetMode === 'create' || sheetMode === 'look') {
    const L = newTree.look, create = sheetMode === 'create';
    $('#shSteps').innerHTML = create ? '<i class="on"></i><i class="on"></i>' : ''; $('#shT').textContent = 'Diseña tu árbol'; $('#shSub').textContent = 'Así se verá cuando lleguen todos los regalos.';
    B.innerHTML = `<div class="lbl">Forma</div><div class="tiles">${TREE_SHAPES.map(([k, l, svg]) => `<button class="tile" ${pressed(L.shape === k)} data-lk="shape" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${svg}</svg>${l}</button>`).join('')}</div>
      <div class="lbl">Color <span>${FOLIAGE.find(f => f[0] === L.foliage)?.[1] || ''}</span></div><div class="sws">${FOLIAGE.map(([c, nm]) => `<button class="sw" ${pressed(L.foliage === c)} data-lk="foliage" data-v="${c}" style="background:${c}" aria-label="${nm}"></button>`).join('')}</div>
      <div class="lbl">Punta</div><div class="tiles">${TOPPERS.map(([k, l, svg]) => `<button class="tile" ${pressed(L.topper === k)} data-lk="topper" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${svg}</svg>${l}</button>`).join('')}</div>
      <div class="lbl">Luces</div><div class="tiles">${LIGHTS_UI.map(([k, l, bg]) => `<button class="tile" ${pressed(L.lights === k)} data-lk="lights" data-v="${k}"><i style="width:22px;height:22px;border-radius:50%;background:${bg};box-shadow:0 0 12px ${k === 'multi' ? '#ffd25e' : bg}"></i>${l}</button>`).join('')}</div>
      <div class="lbl">Cielo <span>${esc(STYLES.find(x => x[0] === newTree.style)[1])}</span></div>
      <div class="tiles two">${STYLES.map(x => `<button class="tile wide" ${pressed(newTree.style === x[0])} data-st="${x[0]}"><span style="display:flex;gap:8px;align-items:center"><i style="width:14px;height:14px;border-radius:50%;background:${x[3]};display:inline-block"></i>${x[1]}</span><small>${x[2]}</small></button>`).join('')}</div>`;
    const pop = sel => { const nb = B.querySelector(sel); if (nb) gsap.fromTo(nb, { scale: .82 }, { scale: 1, duration: .6, ease: 'elastic.out(1.2,.4)', clearProps: 'scale' }) };
    B.querySelectorAll('[data-lk]').forEach(b => b.onclick = () => { const k = b.dataset.lk; L[k] = b.dataset.v; S.setTree(newTree.style, L); SFX.pop(); renderSheet(); pop(`[data-lk="${k}"][data-v="${b.dataset.v}"]`) });
    B.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { newTree.style = b.dataset.st; S.setTree(newTree.style, L); SFX.chord(); renderSheet(); pop(`[data-st="${b.dataset.st}"]`) });
    $('#shBack').textContent = create ? 'Atrás' : 'Cancelar'; $('#shNext').textContent = create ? 'Plantar mi árbol' : 'Guardar diseño'; return;
  }
  const titles = [['Elige la caja', 'Así se verá bajo el árbol.'], ['El moño y la sorpresa', 'La sorpresa estalla al terminar de leer.'], ['Escribe tu carta', 'Solo se podrá leer el ' + fmtDate(cur.openDate) + '.']];
  $('#shSteps').innerHTML = titles.map((_, i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('');
  $('#shT').textContent = titles[step][0]; $('#shSub').textContent = titles[step][1];
  if (step === 0) B.innerHTML = `
    <div class="lbl">Forma</div><div class="tiles">${SHAPE_UI.map(([k, l, svg]) => `<button class="tile" ${pressed(wz.shape === k)} data-k="shape" data-v="${k}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">${svg}</svg>${l}</button>`).join('')}</div>
    <div class="lbl">Acabado</div><div class="tiles two">${FINISHES.map(([k, l, s]) => `<button class="tile wide" ${pressed(wz.finish === k)} data-k="finish" data-v="${k}">${l}<small>${s}</small></button>`).join('')}</div>
    <div class="lbl">Diseño <span>${PATTERNS.find(p => p[0] === wz.pattern)[1]}</span></div><div class="pats">${PATTERNS.map(([k, l]) => `<button class="pat" ${pressed(wz.pattern === k)} data-k="pattern" data-v="${k}" aria-label="${l}" title="${l}" style="background:${wz.color} ${patCSS(k)}"></button>`).join('')}</div>
    <div class="lbl">Color <span>${colorName(wz.color)}</span></div><div class="sws">${COLORS.map(c => `<button class="sw" ${pressed(wz.color === c)} data-k="color" data-v="${c}" style="background:${c}" aria-label="${colorName(c)}"></button>`).join('')}</div>`;
  if (step === 1) B.innerHTML = `
    <div class="lbl">Color del moño <span>${colorName(wz.ribbon)}</span></div><div class="sws">${RIBBONS.map(c => `<button class="sw" ${pressed(wz.ribbon === c)} data-k="ribbon" data-v="${c}" style="background:${c}" aria-label="${colorName(c)}"></button>`).join('')}</div>
    <div class="lbl">Sorpresa al abrir</div><div class="tiles two">${SURPRISES.map(([k, l]) => `<button class="tile wide" ${pressed(wz.surprise === k)} data-k="surprise" data-v="${k}">${l}<small>toca para probar</small></button>`).join('')}</div>`;
  if (step === 2) {
    const k = wz.kind || 'letter', paid = k !== 'letter';
    B.innerHTML = (mediaOK() ? `<div class="lbl">¿Qué le vas a dejar?</div><div class="kinds">${KINDS.filter(x => x[0] !== 'audio' || M.canRecord).map(([kk, l, price]) => `<button class="kind k-${kk}" ${pressed(k === kk)} data-kind="${kk}"><span class="kic">${ICON[kk]}</span><span class="kt"><b>${l}</b><em>${KHINT[kk]}</em></span><small class="kp">${price ? '$' + price : 'Gratis'}</small></button>`).join('')}</div>${mediaPanel()}` : '')
      + `<div class="lbl">${paid ? 'Unas palabras <span>opcional</span>' : 'Tu mensaje'}</div><textarea class="field${paid ? ' short' : ''}" id="wMsg" maxlength="600" placeholder="${paid ? 'Para acompañarlo…' : 'Querido/a…'}">${esc(wz.message)}</textarea><div class="hint" id="wCnt"></div>
      <div class="lbl">Firma</div><input class="field" id="wFrom" maxlength="30" placeholder="Tu nombre" value="${esc(wz.from)}">`;
    const m = $('#wMsg'), cn = () => $('#wCnt').textContent = m.value.length + ' / 600'; cn();
    m.oninput = () => { wz.message = m.value; cn(); LS.set('mn-draft-' + cur.id, m.value) }; $('#wFrom').oninput = e => wz.from = e.target.value;
    B.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => { if (wz.kind === b.dataset.kind || mrec.state === 'recording' || mrec.state === 'processing') return; stopCapture(); setMedia(null); wz.kind = b.dataset.kind; SFX.tick(); renderSheet() });
    B.querySelectorAll('[data-m]').forEach(b => b.onclick = () => mediaAction(b.dataset.m));
    B.querySelectorAll('[data-prov]').forEach(b => b.onclick = () => { wz.prov = b.dataset.prov; LS.set('mn-prov', wz.prov); SFX.tick(); renderSheet() });
    const lv = $('#mLive'); if (lv && mrec.stream) lv.srcObject = mrec.stream;
  }
  B.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k; wz[k] = b.dataset.v;
    if (k === 'surprise') { burst(wz.surprise); SFX.chord() } else if (k === 'ribbon') SFX.pop(); else SFX.tick();
    if (k !== 'surprise') S.showWorkbench(wz); renderSheet();
    const nb = B.querySelector(`[data-k="${k}"][data-v="${b.dataset.v}"]`); if (nb) gsap.fromTo(nb, { scale: .82 }, { scale: 1, duration: .6, ease: 'elastic.out(1.2,.4)', clearProps: 'scale' });
  });
  $('#shBack').textContent = step ? 'Atrás' : 'Cancelar'; $('#shNext').textContent = step < 2 ? 'Siguiente' : wz.kind && wz.kind !== 'letter' ? `Pagar $${PRICE(wz.kind)} y enviar` : 'Envolver regalo';
}
const patCSS = k => ({ solid: '', stripes: ';background-image:repeating-linear-gradient(45deg,#ffffff66 0 4px,transparent 4px 10px)', dots: ';background-image:radial-gradient(#ffffffaa 25%,transparent 28%);background-size:9px 9px', checks: ';background-image:linear-gradient(90deg,#ffffff44 50%,transparent 0),linear-gradient(#ffffff44 50%,transparent 0);background-size:12px 12px', stars: ';background-image:radial-gradient(circle,#fff9 15%,transparent 18%);background-size:14px 14px', zig: ';background-image:linear-gradient(135deg,#ffffff55 25%,transparent 25%),linear-gradient(225deg,#ffffff55 25%,transparent 25%);background-size:12px 12px' }[k] || '');

/* crear árbol */
function openCreate() { newTree = { name: '', date: defaultOpen(), style: 'pine', look: { ...DEFAULT_LOOK } }; step = 0; openSheet('create'); setTimeout(() => $('#cName')?.focus(), 400) }
function openLook() { newTree = { style: cur.style || 'pine', look: { ...DEFAULT_LOOK, ...(cur.look || {}) } }; step = 0; openSheet('look'); S.setGifts(curGifts, { growTo: 12, mine: sent }); S.say('¡Así va a quedar cuando esté completo!', 4000) }
async function saveLook() {
  const btn = $('#shNext'); btn.disabled = true;
  try { await store.setLook(cur.id, newTree.style, newTree.look) } catch (e) { $('#shErr').textContent = errMsg(e); btn.disabled = false; return }
  btn.disabled = false; cur.style = newTree.style; cur.look = { ...newTree.look }; closeSheet(true); renderTree(); S.hop(2); SFX.motif(); toast('Diseño guardado');
}
async function createSubmit() {
  const name = (newTree.name || '').trim(), date = defaultOpen(); if (!name) { step = 0; renderSheet(); $('#shErr').textContent = 'Ponle nombre a tu árbol.'; return }
  if (badText(name)) { step = 0; renderSheet(); $('#shErr').textContent = ERRS.texto_no_permitido; return }
  const btn = $('#shNext'); btn.disabled = true; let r;
  try { r = await store.createTree(name, date, newTree.style); keys[r.id] = r.owner_key; await store.setLook(r.id, newTree.style, newTree.look) } catch (e) { $('#shErr').textContent = errMsg(e); btn.disabled = false; return }
  btn.disabled = false; keys[r.id] = r.owner_key; names[r.id] = name; saveKeys(); closeSheet(true); SFX.magic();
  history.replaceState(null, '', '#t-' + r.id); await openTree(r.id); S.sparkleAtTree(); burst('stars');
  $('#dkT').textContent = '¡Tu árbol está listo!'; $('#keyPub').textContent = prettyLink(cur); $('#keyLink').textContent = ownerLink(cur).replace(/^https?:\/\//, ''); $('#keyLink').classList.remove('show'); setTimeout(() => openDlg('d-key'), 900);
}

/* foto, audio o video de paga */
const svgI = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = { letter: svgI('<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M4 7.5l8 6 8-6"/>'), photo: svgI('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M21 15.5l-5-4.5-9 8"/>'),
  audio: svgI('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>'), video: svgI('<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>'), up: svgI('<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>') };
const KINDS = [['letter', 'Carta', 0], ['photo', 'Foto', 10], ['audio', 'Audio', 15], ['video', 'Video', 25]];
const NOUN = { photo: 'foto', audio: 'audio', video: 'video' };
const KHINT = { letter: 'Solo palabras', photo: 'Un recuerdo', audio: 'Tu voz, 50\u00a0s', video: 'Un saludo, 25\u00a0s' };
const PRICE = k => KINDS.find(x => x[0] === k)?.[2] || 0;
const mediaOK = () => API && cur && !cur.demo;
// Logos de marcas (Simple Icons, CC0)
const LOGO = {"mercadopago": "M11.115 16.479a.93.927 0 0 1-.939-.886c-.002-.042-.006-.155-.103-.155-.04 0-.074.023-.113.059-.112.103-.254.206-.46.206a.816.814 0 0 1-.305-.066c-.535-.214-.542-.578-.521-.725.006-.038.007-.08-.02-.11l-.032-.03h-.034c-.027 0-.055.012-.093.039a.788.786 0 0 1-.454.16.7.699 0 0 1-.253-.05c-.708-.27-.65-.928-.617-1.126.005-.041-.005-.072-.03-.092l-.05-.04-.047.043a.728.726 0 0 1-.505.203.73.728 0 0 1-.732-.725c0-.4.328-.722.732-.722.364 0 .675.27.721.63l.026.195.11-.165c.01-.018.307-.46.852-.46.102 0 .21.016.316.05.434.13.508.52.519.68.008.094.075.1.09.1.037 0 .064-.024.083-.045a.746.744 0 0 1 .54-.225c.128 0 .263.03.402.09.69.293.379 1.158.374 1.167-.058.144-.061.207-.005.244l.027.013h.02c.03 0 .07-.014.134-.035.093-.032.235-.08.367-.08a.944.942 0 0 1 .94.93.936.934 0 0 1-.94.928zm7.302-4.171c-1.138-.98-3.768-3.24-4.481-3.77-.406-.302-.685-.462-.928-.533a1.559 1.554 0 0 0-.456-.07c-.182 0-.376.032-.58.095-.46.145-.918.505-1.362.854l-.023.018c-.414.324-.84.66-1.164.73a1.986 1.98 0 0 1-.43.049c-.362 0-.687-.104-.81-.258-.02-.025-.007-.066.04-.125l.008-.008 1-1.067c.783-.774 1.525-1.506 3.23-1.545h.085c1.062 0 2.12.469 2.24.524a7.03 7.03 0 0 0 3.056.724c1.076 0 2.188-.263 3.354-.795a9.135 9.11 0 0 0-.405-.317c-1.025.44-2.003.66-2.946.66-.962 0-1.925-.229-2.858-.68-.05-.022-1.22-.567-2.44-.57-.032 0-.065 0-.096.002-1.434.033-2.24.536-2.782.976-.528.013-.982.138-1.388.25-.361.1-.673.186-.979.185-.125 0-.35-.01-.37-.012-.35-.01-2.115-.437-3.518-.962-.143.1-.28.203-.415.31 1.466.593 3.25 1.053 3.812 1.089.157.01.323.027.491.027.372 0 .744-.103 1.104-.203.213-.059.446-.123.692-.17l-.196.194-1.017 1.087c-.08.08-.254.294-.14.557a.705.703 0 0 0 .268.292c.243.162.677.27 1.08.271.152 0 .297-.015.43-.044.427-.095.874-.448 1.349-.82.377-.296.913-.672 1.323-.782a1.494 1.49 0 0 1 .37-.05.611.61 0 0 1 .095.005c.27.034.533.125 1.003.472.835.62 4.531 3.815 4.566 3.846.002.002.238.203.22.537-.007.186-.11.352-.294.466a.902.9 0 0 1-.484.15.804.802 0 0 1-.428-.124c-.014-.01-1.28-1.157-1.746-1.543-.074-.06-.146-.115-.22-.115a.122.122 0 0 0-.096.045c-.073.09.01.212.105.294l1.48 1.47c.002 0 .184.17.204.395.012.244-.106.447-.35.606a.957.955 0 0 1-.526.171.766.764 0 0 1-.42-.127l-.214-.206a21.035 20.978 0 0 0-1.08-1.009c-.072-.058-.148-.112-.221-.112a.127.127 0 0 0-.094.038c-.033.037-.056.103.028.212a.698.696 0 0 0 .075.083l1.078 1.198c.01.01.222.26.024.511l-.038.048a1.18 1.178 0 0 1-.1.096c-.184.15-.43.164-.527.164a.8.798 0 0 1-.147-.012c-.106-.018-.178-.048-.212-.089l-.013-.013c-.06-.06-.602-.609-1.054-.98-.059-.05-.133-.11-.21-.11a.128.128 0 0 0-.096.042c-.09.096.044.24.1.293l.92 1.003a.204.204 0 0 1-.033.062c-.033.044-.144.155-.479.196a.91.907 0 0 1-.122.007c-.345 0-.712-.164-.902-.264a1.343 1.34 0 0 0 .13-.576 1.368 1.365 0 0 0-1.42-1.357c.024-.342-.025-.99-.697-1.274a1.455 1.452 0 0 0-.575-.125c-.146 0-.287.025-.42.075a1.153 1.15 0 0 0-.671-.564 1.52 1.515 0 0 0-.494-.085c-.28 0-.537.08-.767.242a1.168 1.165 0 0 0-.903-.43 1.173 1.17 0 0 0-.82.335c-.287-.217-1.425-.93-4.467-1.613a17.39 17.344 0 0 1-.692-.189 4.822 4.82 0 0 0-.077.494l.67.157c3.108.682 4.136 1.391 4.309 1.525a1.145 1.142 0 0 0-.09.442 1.16 1.158 0 0 0 1.378 1.132c.096.467.406.821.879 1.003a1.165 1.162 0 0 0 .415.08c.09 0 .179-.012.266-.034.086.22.282.493.722.668a1.233 1.23 0 0 0 .457.094c.122 0 .241-.022.355-.063a1.373 1.37 0 0 0 1.269.841c.37.002.726-.147.985-.41.221.121.688.341 1.163.341.06 0 .118-.002.175-.01.47-.059.689-.24.789-.382a.571.57 0 0 0 .048-.078c.11.032.234.058.373.058.255 0 .501-.086.75-.265.244-.174.418-.424.444-.637v-.01c.083.017.167.026.251.026.265 0 .527-.082.773-.242.48-.31.562-.715.554-.98a1.28 1.279 0 0 0 .978-.194 1.04 1.04 0 0 0 .502-.808 1.088 1.085 0 0 0-.16-.653c.804-.342 2.636-1.003 4.795-1.483a4.734 4.721 0 0 0-.067-.492 27.742 27.667 0 0 0-5.049 1.62zm5.123-.763c0 4.027-5.166 7.293-11.537 7.293-6.372 0-11.538-3.266-11.538-7.293 0-4.028 5.165-7.293 11.539-7.293 6.371 0 11.537 3.265 11.537 7.293zm.46.004c0-4.272-5.374-7.755-12-7.755S.002 7.277.002 11.55L0 12.004c0 4.533 4.695 8.203 11.999 8.203 7.347 0 12-3.67 12-8.204z", "stripe": "M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z", "applepay": "M2.15 4.318a42.16 42.16 0 0 0-.454.003c-.15.005-.303.013-.452.04a1.44 1.44 0 0 0-1.06.772c-.07.138-.114.278-.14.43-.028.148-.037.3-.04.45A10.2 10.2 0 0 0 0 6.222v11.557c0 .07.002.138.003.207.004.15.013.303.04.452.027.15.072.291.142.429a1.436 1.436 0 0 0 .63.63c.138.07.278.115.43.142.148.027.3.036.45.04l.208.003h20.194l.207-.003c.15-.004.303-.013.452-.04.15-.027.291-.071.428-.141a1.432 1.432 0 0 0 .631-.631c.07-.138.115-.278.141-.43.027-.148.036-.3.04-.45.002-.07.003-.138.003-.208l.001-.246V6.221c0-.07-.002-.138-.004-.207a2.995 2.995 0 0 0-.04-.452 1.446 1.446 0 0 0-1.2-1.201 3.022 3.022 0 0 0-.452-.04 10.448 10.448 0 0 0-.453-.003zm0 .512h19.942c.066 0 .131.002.197.003.115.004.25.01.375.032.109.02.2.05.287.094a.927.927 0 0 1 .407.407.997.997 0 0 1 .094.288c.022.123.028.258.031.374.002.065.003.13.003.197v11.552c0 .065 0 .13-.003.196-.003.115-.009.25-.032.375a.927.927 0 0 1-.5.693 1.002 1.002 0 0 1-.286.094 2.598 2.598 0 0 1-.373.032l-.2.003H1.906c-.066 0-.133-.002-.196-.003a2.61 2.61 0 0 1-.375-.032c-.109-.02-.2-.05-.288-.094a.918.918 0 0 1-.406-.407 1.006 1.006 0 0 1-.094-.288 2.531 2.531 0 0 1-.032-.373 9.588 9.588 0 0 1-.002-.197V6.224c0-.065 0-.131.002-.197.004-.114.01-.248.032-.375.02-.108.05-.199.094-.287a.925.925 0 0 1 .407-.406 1.03 1.03 0 0 1 .287-.094c.125-.022.26-.029.375-.032.065-.002.131-.002.196-.003zm4.71 3.7c-.3.016-.668.199-.88.456-.191.22-.36.58-.316.918.338.03.675-.169.888-.418.205-.258.345-.603.308-.955zm2.207.42v5.493h.852v-1.877h1.18c1.078 0 1.835-.739 1.835-1.812 0-1.07-.742-1.805-1.808-1.805zm.852.719h.982c.739 0 1.161.396 1.161 1.089 0 .692-.422 1.092-1.164 1.092h-.979zm-3.154.3c-.45.01-.83.28-1.05.28-.235 0-.593-.264-.981-.257a1.446 1.446 0 0 0-1.23.747c-.527.908-.139 2.255.374 2.995.249.366.549.769.944.754.373-.014.52-.242.973-.242.454 0 .586.242.98.235.41-.007.667-.366.915-.733.286-.417.403-.82.41-.841-.007-.008-.79-.308-.797-1.209-.008-.754.615-1.113.644-1.135-.352-.52-.9-.578-1.09-.593a1.123 1.123 0 0 0-.092-.002zm8.204.397c-.99 0-1.606.533-1.652 1.256h.777c.072-.358.369-.586.845-.586.502 0 .803.266.803.711v.309l-1.097.064c-.951.054-1.488.484-1.488 1.184 0 .72.548 1.207 1.332 1.207.526 0 1.032-.281 1.264-.727h.019v.659h.788v-2.76c0-.803-.62-1.317-1.591-1.317zm1.94.072l1.446 4.009c0 .003-.073.24-.073.247-.125.41-.33.571-.711.571-.069 0-.206 0-.267-.015v.666c.06.011.267.019.335.019.83 0 1.226-.312 1.568-1.283l1.5-4.214h-.868l-1.012 3.259h-.015l-1.013-3.26zm-1.167 2.189v.316c0 .521-.45.917-1.024.917-.442 0-.731-.228-.731-.579 0-.342.278-.56.769-.593z", "googlepay": "M3.963 7.235A3.963 3.963 0 00.422 9.419a3.963 3.963 0 000 3.559 3.963 3.963 0 003.541 2.184c1.07 0 1.97-.352 2.627-.957.748-.69 1.18-1.71 1.18-2.916a4.722 4.722 0 00-.07-.806H3.964v1.526h2.14a1.835 1.835 0 01-.79 1.205c-.356.241-.814.379-1.35.379-1.034 0-1.911-.697-2.225-1.636a2.375 2.375 0 010-1.517c.314-.94 1.191-1.636 2.225-1.636a2.152 2.152 0 011.52.594l1.132-1.13a3.808 3.808 0 00-2.652-1.033zm6.501.55v6.9h.886V11.89h1.465c.603 0 1.11-.196 1.522-.588a1.911 1.911 0 00.635-1.464 1.92 1.92 0 00-.635-1.456 2.125 2.125 0 00-1.522-.598zm2.427.85a1.156 1.156 0 01.823.365 1.176 1.176 0 010 1.686 1.171 1.171 0 01-.877.357H11.35V8.635h1.487a1.156 1.156 0 01.054 0zm4.124 1.175c-.842 0-1.477.308-1.907.925l.781.491c.288-.417.68-.626 1.175-.626a1.255 1.255 0 01.856.323 1.009 1.009 0 01.366.785v.202c-.34-.193-.774-.289-1.3-.289-.617 0-1.11.145-1.479.434-.37.288-.554.677-.554 1.165a1.476 1.476 0 00.525 1.156c.35.308.785.463 1.305.463.61 0 1.098-.27 1.465-.81h.038v.655h.848v-2.909c0-.61-.19-1.09-.568-1.44-.38-.35-.896-.525-1.551-.525zm2.263.154l1.946 4.422-1.098 2.38h.915L24 9.963h-.965l-1.368 3.391h-.02l-1.406-3.39zm-2.146 2.368c.494 0 .88.11 1.156.33 0 .372-.147.696-.44.973a1.413 1.413 0 01-.997.414 1.081 1.081 0 01-.69-.232.708.708 0 01-.293-.578c0-.257.12-.47.363-.647.24-.173.54-.26.9-.26Z", "visa": "M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z", "mastercard": "M11.343 18.031c.058.049.12.098.181.146-1.177.783-2.59 1.238-4.107 1.238C3.32 19.416 0 16.096 0 12c0-4.095 3.32-7.416 7.416-7.416 1.518 0 2.931.456 4.105 1.238-.06.051-.12.098-.165.15C9.6 7.489 8.595 9.688 8.595 12c0 2.311 1.001 4.51 2.748 6.031zm5.241-13.447c-1.52 0-2.931.456-4.105 1.238.06.051.12.098.165.15C14.4 7.489 15.405 9.688 15.405 12c0 2.31-1.001 4.507-2.748 6.031-.058.049-.12.098-.181.146 1.177.783 2.588 1.238 4.107 1.238C20.68 19.416 24 16.096 24 12c0-4.094-3.32-7.416-7.416-7.416zM12 6.174c-.096.075-.189.15-.28.231C10.156 7.764 9.169 9.765 9.169 12c0 2.236.987 4.236 2.551 5.595.09.08.185.158.28.232.096-.074.189-.152.28-.232 1.563-1.359 2.551-3.359 2.551-5.595 0-2.235-.987-4.236-2.551-5.595-.09-.08-.184-.156-.28-.231z"};
const ico = (n, c = '') => `<svg class="bi ${c}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${LOGO[n]}"/></svg>`;
const PROVS = [
  ['mercadopago', 'Mercado Pago', 'Saldo, tarjeta o SPEI', () => `<span class="pbrand">${ico('mercadopago', 'big')}Mercado Pago</span><span class="pmarks">${ico('visa')}${ico('mastercard')}<em>SPEI</em></span>`],
  ['stripe', 'tarjeta', 'Crédito o débito', () => `<span class="pbrand">${ico('stripe', 'big')}Tarjeta</span><span class="pmarks">${ico('visa')}${ico('mastercard')}${ico('applepay', 'wide')}${ico('googlepay', 'wide')}</span>`],
];
let payProv = ['mercadopago'];  // se actualiza con lo que tenga activo el servidor
const loadProvs = () => mediaApi('config', {}).then(r => { if (Array.isArray(r?.providers) && r.providers.length) { const ch = r.providers.join() !== payProv.join(); payProv = r.providers; if (ch && sheetMode === 'gift' && step === 2 && wz?.kind !== 'letter') renderSheet() } }).catch(() => { });
let mrec = { stream: null, ctl: null, state: 'idle' };
function stopCapture() { try { mrec.ctl?.stop() } catch (e) { } M.closeStream(mrec.stream); mrec = { stream: null, ctl: null, state: 'idle' } }
function setMedia(m) { if (wz.media?.url && wz.media.url !== m?.url) URL.revokeObjectURL(wz.media.url); wz.media = m }
const pickFile = accept => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files?.[0] || null); i.oncancel = () => res(null); i.click() });
function mediaPanel() {
  const k = wz.kind; if (!k || k === 'letter') return '';
  const m = wz.media, st = mrec.state, lim = M.LIMIT[k]; let h = '';
  if (k === 'photo') h = m ? `<div class="mp"><img src="${m.url}" alt="Tu foto"></div><div class="mrow"><button class="btn line" data-m="pick">Cambiar foto</button></div>`
    : `<button class="mbig" data-m="pick">${ICON.photo}Tomar o elegir una foto</button>`;
  if (k === 'audio') h = st === 'recording' ? `<div class="mbig on"><i class="dot"></i><b id="mTime">0:00</b><span>de ${M.fmtTime(lim)}</span></div><div class="mrow"><button class="btn dark" data-m="stop">Detener</button></div>`
    : m ? `<audio controls src="${m.url}"></audio><div class="mrow"><button class="btn line" data-m="rec">Volver a grabar</button></div>`
    : `<button class="mbig" data-m="rec">${ICON.audio}Grabar audio</button><p class="mnote">Hasta ${lim} segundos. Habla cerca del teléfono.</p>`;
  if (k === 'video') {
    if (st === 'ready' || st === 'recording') h = `<div class="mp vid"><video id="mLive" class="live" autoplay muted playsinline></video><span class="mtime">${st === 'recording' ? '<i class="dot"></i>' : ''}<b id="mTime">${M.fmtTime(lim)}</b></span></div>
      <div class="mrow">${st === 'ready' ? '<button class="btn line" data-m="cancel">Cancelar</button><button class="btn hot" data-m="go">Grabar</button>' : '<button class="btn dark" data-m="stop">Detener</button>'}</div>`;
    else if (st === 'processing') h = `<div class="mbig on">Preparando tu video <b id="mPct">0%</b></div><div class="mbar"><i id="mBar"></i></div><p class="mnote">Deja esta pantalla abierta: tarda lo que dura el video.</p>`;
    else if (m) h = `<div class="mp vid"><video src="${m.url}" controls playsinline></video></div><div class="mrow"><button class="btn line" data-m="rec">Grabar otro</button><button class="btn line" data-m="pick">Subir otro</button></div>`;
    else h = `<div class="mrow">${M.canRecord ? `<button class="mbig" data-m="rec">${ICON.video}Grabar</button>` : ''}<button class="mbig" data-m="pick">${ICON.up}Subir de la galería</button></div><p class="mnote">Hasta ${lim} segundos, de preferencia en vertical.</p>`;
  }
  const pv = PROVS.filter(([id]) => payProv.includes(id)), sel = pv.find(x => x[0] === wz.prov) ? wz.prov : pv[0]?.[0];
  const choose = pv.length > 1 ? `<div class="lbl">Pagar con</div><div class="tiles pays">${pv.map(([id, l, d, art]) => `<button class="tile pay-${id}" ${pressed(sel === id)} data-prov="${id}" aria-label="Pagar con ${l}: ${d}">${art()}<small>${d}</small></button>`).join('')}</div>` : '';
  return h + choose + `<p class="mnote pay">Pagas $${PRICE(k)} MXN${pv.length === 1 ? ' con ' + pv[0][1] : ''}. Solo quien recibe el regalo podrá verlo, a partir del 25 de diciembre. Se borra el 1 de febrero. Al pagar aceptas los <a href="/legal#terminos" target="_blank" rel="noopener">términos y la política de reembolsos</a>.</p>`;
}
async function mediaAction(a) {
  const k = wz.kind; $('#shErr').textContent = '';
  try {
    if (a === 'pick') {
      const f = await pickFile(k === 'photo' ? 'image/*' : 'video/*'); if (!f) return;
      if (k === 'photo') { setMedia(await M.photoFromFile(f)); SFX.pop(); return renderSheet() }
      stopCapture(); mrec.state = 'processing'; renderSheet();
      const m = await M.videoFromFile(f, p => { const b = $('#mBar'), t = $('#mPct'); if (b) b.style.width = (p * 100).toFixed(1) + '%'; if (t) t.textContent = Math.round(p * 100) + '%' });
      mrec.state = 'idle'; setMedia(m); SFX.pop(); return renderSheet();
    }
    if (a === 'rec') { stopCapture(); setMedia(null); mrec.stream = await M.openStream(k); if (k === 'audio') return startRec(); mrec.state = 'ready'; return renderSheet() }
    if (a === 'go') return startRec();
    if (a === 'stop') return mrec.ctl?.stop();
    if (a === 'cancel') { stopCapture(); renderSheet() }
  } catch (e) { console.warn(e); stopCapture(); renderSheet(); $('#shErr').textContent = M.mediaError(e) }
}
async function startRec() {
  const k = wz.kind, lim = M.LIMIT[k]; mrec.state = 'recording'; renderSheet(); SFX.tick();
  mrec.ctl = M.record(mrec.stream, k, { max: lim, onTick: s => { const t = $('#mTime'); if (t) t.textContent = M.fmtTime(k === 'video' ? lim - s : s) } });
  let err = null; try { const m = await mrec.ctl.done; setMedia(m); SFX.pop() } catch (e) { err = e } stopCapture(); renderSheet();
  if (err) $('#shErr').textContent = M.mediaError(err);
}
const PAY_ERR = { texto_no_permitido: 'Tu carta tiene palabras que no se permiten en Moñito. Cámbialas para enviarla.', pagos_no_configurados: 'Los pagos todavía no están activos. Por ahora deja una carta.', pago_no_disponible: 'El servicio de pago no respondió. Inténtalo en un momento.', archivo_pesado: 'El archivo es muy pesado. Graba algo más corto.', tipo_invalido: 'Ese tipo de archivo no se puede enviar.', falta_firma: 'Firma tu regalo para que sepa de quién es.' };
const payErr = e => { const m = String(e?.message || e); const k = Object.keys(PAY_ERR).find(k => m.includes(k)); return k ? PAY_ERR[k] : /subida/.test(m) ? 'No se pudo subir el archivo. Revisa tu internet e inténtalo otra vez.' : errMsg(e) };
async function wrapPaid() {
  const k = wz.kind, m = wz.media, btn = $('#shNext'), back = $('#shBack'), err = $('#shErr');
  const g = { from: wz.from.trim(), message: (wz.message || '').trim(), shape: wz.shape, finish: wz.finish, color: wz.color, ribbon: wz.ribbon, pattern: wz.pattern, surprise: wz.surprise };
  const busy = t => { err.classList.toggle('busy', !!t); err.textContent = t };
  btn.disabled = back.disabled = true;
  try {
    busy('Preparando tu regalo…');
    const prov = payProv.includes(wz.prov) ? wz.prov : payProv[0];
    const o = await mediaApi('order', { ...g, tree: cur.id, kind: k, mime: m.mime, size: m.blob.size, site: location.origin, provider: prov });
    await M.uploadSigned(o.upload, m.blob, m.mime, CFG.supabaseKey, p => busy(`Subiendo tu ${NOUN[k]}… ${Math.round(p * 100)}%`));
    busy(`Revisando tu ${NOUN[k]}…`);
    const frames = k === 'video' ? await M.videoFrames(m.blob) : [];
    let pc = null; try { pc = await mediaApi('precheck', { order: o.order, frames }) } catch (e) { console.warn(e) }
    if (pc && pc.ok === false) { busy(''); err.textContent = `Tu ${NOUN[k]} o tu carta parecen tener contenido que no se permite en Moñito (sexual, ofensivo o violento). No se te cobró nada. Cámbialo para enviarlo.`; btn.disabled = back.disabled = false; return }
    LS.set('mn-pay', { order: o.order, tree: cur.id, gift: o.gift, kind: k, at: Date.now() }); LS.set('mn-draft-' + cur.id, '');
    busy(prov === 'stripe' ? 'Te llevamos a pagar con tarjeta…' : 'Te llevamos a Mercado Pago para pagar…'); SFX.chord();
    setTimeout(() => { location.href = o.pay }, 450);
  } catch (e) { console.warn(e); busy(''); err.textContent = payErr(e); btn.disabled = back.disabled = false }
}
// regreso desde Mercado Pago: ?pago=<pedido>&payment_id=…&status=…
function payReturn() {
  const q = new URLSearchParams(location.search), order = q.get('pago'); if (!order) return null;
  const saved = LS.get('mn-pay', null), mine = saved?.order === order ? saved : null;
  const pid = q.get('payment_id') || q.get('collection_id') || '', st = (q.get('status') || q.get('collection_status') || '').toLowerCase();
  history.replaceState(null, '', location.pathname + (mine ? '#t-' + mine.tree : location.hash));
  const sid = q.get('sid') || '';
  return { order, pid: /^\d+$/.test(pid) ? pid : '', sid: /^cs_[A-Za-z0-9_]+$/.test(sid) ? sid : '', st };
}
async function settlePay(p) {
  const failed = /rejected|failure|cancel/.test(p.st), ask = async () => { try { return await mediaApi('status', { order: p.order, payment_id: p.pid || undefined, sid: p.sid || undefined }) } catch (e) { return null } };
  const done = async r => {
    LS.set('mn-pay', null); if (r.gift) { sent.add(String(r.gift)); LS.set('mn-sent', [...sent]) }
    if (cur?.id === r.tree) await refresh();
    burst('stars'); SFX.magic(); toast(`¡Pago confirmado! Tu regalo con ${NOUN[r.kind] || 'sorpresa'} ya está bajo el árbol`, 5500);
  };
  toast('Confirmando tu pago…', 60000);
  let r = null;
  for (let i = 0; i < 6; i++) { r = await ask(); if (r?.status === 'paid' || (failed && i >= 1)) break; await new Promise(z => setTimeout(z, 2000)) }
  if (r?.status === 'paid') return done(r);
  if (failed) return toast('El pago no se completó, así que tu regalo no se envió. Puedes intentarlo otra vez.', 6000);
  toast('Tu pago se sigue confirmando. Puedes cerrar esta página: tu regalo aparecerá solo.', 6000);
  // sigue revisando en silencio unos minutos más
  for (let i = 0; i < 18; i++) { await new Promise(z => setTimeout(z, 10000)); r = await ask(); if (r?.status === 'paid') return done(r) }
}

/* dejar regalo */
function startWizard() {
  wz = { shape: 'cube', finish: 'gloss', color: COLORS[hash(Date.now()) % COLORS.length], ribbon: '#d4af37', pattern: 'solid', surprise: 'confetti', message: LS.get('mn-draft-' + cur.id, ''), from: LS.get('mn-name', ''), kind: 'letter', media: null, prov: LS.get('mn-prov', 'mercadopago') };
  if (mediaOK()) loadProvs();
  step = 0; openSheet('gift'); S.showWorkbench(wz);
}
async function wizNext() {
  if (step === 2) {
    const paid = wz.kind && wz.kind !== 'letter';
    if (paid && mrec.state !== 'idle') { $('#shErr').textContent = mrec.state === 'processing' ? 'Espera a que termine de prepararse.' : 'Termina de grabar primero.'; return }
    if (paid && !wz.media) { $('#shErr').textContent = wz.kind === 'photo' ? 'Elige una foto primero.' : `Graba tu ${NOUN[wz.kind]} primero.`; return }
    if (!paid && (wz.message || '').trim().length < 3) { $('#shErr').textContent = 'Escribe al menos unas palabras.'; $('#wMsg').focus(); return }
    if (!(wz.from || '').trim()) { $('#shErr').textContent = 'Firma tu regalo para que sepa de quién es.'; $('#wFrom').focus(); return }
    if (badText(wz.from + ' ' + (wz.message || ''))) { $('#shErr').textContent = 'Tu carta tiene palabras que no se permiten en Moñito. Cámbialas para enviarla.'; return }
    LS.set('mn-name', wz.from.trim());
    if (!paid && !(await letterOK())) return;
    return paid ? wrapPaid() : wrap();
  }
  step++; renderSheet(); SFX.tick();
}
// revisión con IA de la carta antes de envolverla (si el servicio no responde, se envía y se revisa después)
async function letterOK() {
  if (!API) return true;
  const btn = $('#shNext'), err = $('#shErr'); btn.disabled = true; err.classList.add('busy'); err.textContent = 'Revisando tu carta…';
  let r = null;
  try { r = await Promise.race([mediaApi('check', { from: wz.from.trim(), message: (wz.message || '').trim() }), new Promise(z => setTimeout(() => z(null), 5000))]) } catch (e) { }
  btn.disabled = false; err.classList.remove('busy'); err.textContent = '';
  if (r && r.ok === false) { err.textContent = 'Tu carta parece tener contenido que no se permite en Moñito (sexual, ofensivo o violento). Cámbiala para enviarla.'; return false }
  return true;
}
async function wrap() {
  const g = { from: wz.from.trim(), message: wz.message.trim(), shape: wz.shape, finish: wz.finish, color: wz.color, ribbon: wz.ribbon, pattern: wz.pattern, surprise: wz.surprise };
  $('#sheet').classList.remove('on'); applyInset();
  let id = null, err = null; const save = store.addGift(cur.id, g).then(x => id = String(x), e => err = e);
  const anim = S.wrapWorkbench({ ...g, id: 'new' }, g.message, g.from, curGifts.length);
  setTimeout(() => noise(0, .3, 3000, .15), 1900); setTimeout(SFX.thud, 3300); setTimeout(() => noise(0, .4, 1800, .2), 3800); setTimeout(() => { SFX.pop(); SFX.jingle() }, 4400); setTimeout(SFX.thud, 6100);
  await Promise.all([save, anim]);
  if (err) { toast(errMsg(err) + ' Tu carta sigue aquí.', 4500); step = 2; $('#sheet').classList.add('on'); S.showWorkbench(wz); renderSheet(); $('#shErr').textContent = errMsg(err); applyInset(); return }
  sent.add(id); LS.set('mn-sent', [...sent]); LS.set('mn-draft-' + cur.id, '');
  curGifts = [...curGifts, { ...g, id, message: '', from: '', opened: false, createdAt: Date.now() }];
  sheetMode = null; document.body.classList.remove('drawer');
  S.setGifts(curGifts, { mine: sent, instant: true }); await S.hideWorkbench(); S.showMascot(true);
  renderTree(); toast('Tu regalo ya está bajo el árbol', 3200);
  const m = crossed(curGifts.length - 1, curGifts.length);
  setTimeout(() => { S.hop(2); SFX.motif(); S.say(m ? `¡Tu regalo le dio ${m[1](cur.look)}!` : '¡Quedó precioso! Ya es un adorno más del árbol.', 5500) }, 500);
}

/* ---------- arranque ---------- */
['400 20px Newsreader', 'italic 400 20px Newsreader', '700 20px "Bricolage Grotesque"'].forEach(f => document.fonts?.load(f));
const PR = payReturn();
route().then(() => { if (PR) settlePay(PR) });
