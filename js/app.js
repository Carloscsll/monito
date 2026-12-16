// Moñito · interfaz y datos
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText.js';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin.js';
import * as M from './media.js?v=1';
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
$('#mute').onclick=()=>{muted=!muted;LS.set('mn-mute',muted);setMuteUI();if(!muted){SFX.chord();MUSIC.start()}else MUSIC.stop()};setMuteUI();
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
  function level() { if (vol && AC) vol.gain.setTargetAtTime(on ? .55 * duck : 0, AC.currentTime, on ? 1.4 : .5) }
  return {
    start() { const a = ac(); if (!a || on) return; if (!bus) build(a); on = true; t0 = a.currentTime + .3; idx = 0; loopN = 0; tick(); clearInterval(timer); timer = setInterval(tick, 150); level() },
    stop() { on = false; clearInterval(timer); level() },
    duck(x) { duck = x; level() },
    get on() { return on },
  };
})();
// arranca con el primer toque (los navegadores no dejan sonar nada antes)
const musicGo = () => { if (!muted && !document.hidden) MUSIC.start() };
addEventListener('pointerdown', musicGo, { once: true }); addEventListener('keydown', musicGo, { once: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) MUSIC.stop(); else if (!muted && AC) MUSIC.start() });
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
const ERRS = { nombre_invalido: 'Ponle un nombre de 1 a 40 letras.', demasiadas_solicitudes: 'Hay mucho movimiento. Espera un minuto e inténtalo otra vez.', arbol_no_existe: 'Ese árbol ya no existe.', arbol_lleno: 'Este árbol ya está lleno de regalos.', llave_invalida: 'Ese enlace de dueño no es válido.', aun_cerrado: 'Todavía no es Navidad. Los regalos se abren el 25 de diciembre.' };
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
  async checkOwner(id, key) { if (API) return rpc('check_owner', { p_tree: id, p_key: key }); return !!local.trees[id] },
  async markOpened(id, gid) { if (id === 'DEMO') { demoOpened.add(gid); return } if (API) { try { await rpc('mark_opened', { p_tree: id, p_key: keys[id], p_gift: gid }) } catch (e) { console.warn(e) } } else { const g = (local.gifts[id] || []).find(x => x.id === gid); if (g) { g.opened = true; saveLocal() } } },
  async deleteGift(id, gid) { if (API) return rpc('delete_gift', { p_tree: id, p_key: keys[id], p_gift: gid }); local.gifts[id] = (local.gifts[id] || []).filter(x => x.id !== gid); saveLocal() }
};
const demoOpened = new Set();
const isOwner = t => t && (t.demo || !!keys[t.id]);
const base = () => location.origin + location.pathname;
const friendLink = t => base() + '#t-' + t.id;
const ownerLink = t => base() + '#o-' + t.id + '-' + keys[t.id];

/* ---------- escena ---------- */
let S = null;
try {
  const mod = await import('./scene.js?v=12');
  S = mod.createScene($('#stage'), $('#labels'));
} catch (e) {
  console.error(e);
  $('#loader').innerHTML = '<div class="l"><p>Tu navegador no pudo dibujar la escena 3D</p><small>Prueba con Chrome, Safari o Edge actualizados, o activa la aceleración por hardware.</small></div>';
  throw e;
}
setTimeout(() => { const L = $('#loader'); gsap.timeline({ onComplete: () => L.classList.add('off') }).to(L.querySelector('svg'), { scale: 1.6, rotate: 20, autoAlpha: 0, duration: .5, ease: 'back.in(2)' }).to(L.querySelectorAll('p,small'), { y: -16, autoAlpha: 0, stagger: .05, duration: .4 }, '<.1').call(() => S.intro()).to(L, { autoAlpha: 0, duration: 1, ease: 'power2.inOut' }, '<') }, 900);

/* ---------- estado ---------- */
let cur = null, curGifts = [], tick = null, poll = null, view = 'home';
const hud = $('#hud');
S.setAvoid(() => [...hud.children, document.querySelector('.top .brand'), document.querySelector('.top .ico')]);
function applyInset() {
  if (document.body.classList.contains('wrapped')) return wrInset();
  const sheetOn = $('#sheet').classList.contains('on'), focus = document.body.classList.contains('focus');
  if (sheetOn) S.setInset(isMobile() ? { bottom: $('#sheet').offsetHeight } : { right: 430 });
  else if (focus) S.setInset({});
  else S.setInset(isMobile() ? { bottom: hud.offsetHeight * .85 } : { left: Math.min(440, innerWidth * .32) });
}
addEventListener('resize', () => applyInset());

/* ---------- rutas ---------- */
async function route() {
  const h = location.hash.slice(1); clearInterval(poll); clearInterval(tick); closeSheet(true);
  const o = h.match(/^o-([A-Za-z0-9]{4,8})-([A-Za-z0-9]{16,64})$/);
  if (o) { const id = o[1].toUpperCase(); try { if (await store.checkOwner(id, o[2])) { keys[id] = o[2]; saveKeys(); toast('Listo, este árbol ya es tuyo en este dispositivo') } else toast(ERRS.llave_invalida) } catch (e) { toast(errMsg(e)) } history.replaceState(null, '', '#t-' + id); return openTree(id) }
  if (h.startsWith('t-')) return openTree(h.slice(2).toUpperCase());
  renderHome();
}
addEventListener('hashchange', route);
$('#goHome').onclick = () => { if (document.body.classList.contains('focus')) return; location.hash = '' };

/* ---------- inicio ---------- */
function renderHome() {
  view = 'home'; cur = null; document.title = 'Moñito';
  S.setTree('pine', { shape: 'classic', foliage: '#1d5a44', topper: 'star', lights: 'multi' }); S.setGifts(DEMO_GIFTS, { growTo: 12 });
  setTimeout(() => { if (view === 'home') S.say('¡Hola! Soy Moñito. Haz tu árbol: empieza pelón y cada regalo lo decora.', 6000) }, booted ? 600 : 4600);
  const mine = Object.keys(keys);
  hud.innerHTML = `<h1>Regalos que<br>se abren<br><em>en Navidad</em></h1>
    <p class="lead">Planta tu árbol, comparte el enlace y deja que cada persona te envuelva un regalo con una carta dentro. Todos se abren el 25 de diciembre. Ni un día antes, ni para ti.</p>
    <div class="row"><button class="btn pri" id="hCreate">Crear mi árbol</button><button class="btn sec" id="hCode">Tengo un código</button></div>
    <div class="row" style="margin-top:6px"><button class="link" id="hDemo">Abrir un regalo de muestra</button></div>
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
async function makeVideo() {
  if (S.recording()) return;
  const t = cur, n = curGifts.length, names = canRead() ? [...new Set(curGifts.map(g => g.from).filter(Boolean))] : [];
  const R = $('#rec'), pv = $('#recPv'); pv.innerHTML = ''; $('#recActs').hidden = true; $('#recT').textContent = 'Grabando tu historia…'; $('#recBar').style.width = '0'; R.classList.add('on');
  await document.fonts?.load('italic 400 80px Newsreader'); await document.fonts?.load('700 60px "Bricolage Grotesque"'); await document.fonts?.load('italic 500 40px Newsreader');
  const fired = new Set(), once = (k, f) => { if (!fired.has(k)) { fired.add(k); f() } };
  const SEC = 12, host = location.host || 'monito';
  const fade = (e, a, b) => Math.max(0, Math.min(1, (e - a) / .5, (b - e) / .5));
  const text = (c, str, x, y, font, color, a = 1, align = 'center') => { c.globalAlpha = a; c.font = font; c.fillStyle = color; c.textAlign = align; c.shadowColor = '#0009'; c.shadowBlur = 24; c.fillText(str, x, y); c.shadowBlur = 0; c.globalAlpha = 1 };
  let r;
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
        text(c, n === 1 ? '1 persona me dejó un regalo' : `${n} personas me dejaron un regalo`, w / 2, h - 300, 'italic 400 50px Newsreader', '#f6f0e4', a2);
        names.slice(0, 8).forEach((nm, i) => { const ai = Math.min(a2, Math.max(0, (e - 4.6 - i * .35) / .4)); text(c, nm, w / 2 + ((i % 2) ? 120 : -120), h - 230 + Math.floor(i / 2) * 52, 'italic 500 40px Newsreader', '#e9b949', ai) });
      }
      const a3 = fade(e, 8.6, 99); if (a3) { c.globalAlpha = a3 * .55; c.fillStyle = '#050b0e'; c.fillRect(0, h * .55, w, h * .45); c.globalAlpha = 1; text(c, '¿Me dejas un regalo?', w / 2, h - 250, '700 58px "Bricolage Grotesque"', '#f6f0e4', a3); text(c, 'Hazte tu árbol en', w / 2, h - 175, '500 28px "Bricolage Grotesque"', '#c9d6d0', a3); text(c, host, w / 2, h - 130, '700 34px "Bricolage Grotesque"', '#e9b949', a3) }
    } });
  } catch (e) { R.classList.remove('on'); toast(e.message === 'sin_video' ? 'Tu navegador no puede grabar video. Prueba con Chrome o Safari.' : 'No se pudo grabar el video.', 4500); return }
  const url = URL.createObjectURL(r.blob), file = new File([r.blob], `monito-${t.id.toLowerCase()}.${r.ext}`, { type: r.blob.type });
  pv.innerHTML = ''; const v = document.createElement('video'); v.src = url; v.autoplay = v.loop = v.muted = v.playsInline = true; pv.append(v);
  $('#recT').textContent = 'Tu historia está lista'; $('#recActs').hidden = false; $('#recSave').href = url; $('#recSave').download = file.name;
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
  let html = `<h1>${esc(t.name)}</h1>` + meta + (isOpenDay() && !t.demo ? '' : growHTML(n, own, t));
  const firstView = lastHud !== 't' + t.id;
  if (own) {
    if (open && n && opened === n) html += `<p class="lead">Abriste todos tus regalos. Te armamos un resumen de tu Navidad.</p><div class="row"><button class="btn hot" id="wrOpen">Tu Navidad, desenvuelta</button><button class="link" id="openNext">Volver a leer las cartas</button>${t.demo ? '<button class="link" id="mkOwn">Crear mi árbol</button>' : ''}</div>`;
    else if (open) html += n ? `<p class="lead">Toca un regalo para abrirlo. Sacúdelo un poco antes.</p><div class="row"><button class="btn hot" id="openNext">Abrir el siguiente (${n - opened})</button>${t.demo ? '<button class="link" id="mkOwn">Crear mi árbol</button>' : ''}</div>` : `<p class="lead">Este año no llegaron regalos a tu árbol. Comparte el enlace para el próximo.</p>${shareHTML(t)}`;
    else if (isOpenDay()) { html += `<p class="lead">Preparando tus regalos…</p>`; setTimeout(refresh, 300) }
    else html += `<div class="count" id="count">${countHTML()}</div><p class="lead" style="margin-bottom:12px">${n ? 'Puedes sacudirlos para adivinar. Abrirlos, no.' : 'Comparte tu árbol: cada persona que entre podrá dejarte un regalo.'}</p>${shareHTML(t)}`;
    if (!t.demo) html += `<div class="row" style="margin-top:10px"><button class="link" id="lookEdit">Personalizar mi árbol</button>${n ? '<button class="link" id="mkVideo">Video para historias</button>' : ''}</div>`;
    else html += `<div class="row" style="margin-top:10px"><button class="link" id="mkVideo">Video para historias</button></div>`;
  } else {
    const mineHere = curGifts.filter(g => sent.has(g.id)).length;
    html += `<p class="lead">Elige la caja, el moño y escribe una carta. Solo ${esc(t.name.replace(/^el árbol de /i, '') || 'el dueño')} podrá leerla, y no antes del ${fmtDate(t.openDate)}.</p>
      ${isOpenDay() ? '' : `<div class="count" id="count">${countHTML()}</div>`}
      <div class="row"><button class="btn pri" id="leave">Dejar un regalo</button><button class="link" id="mkOwn">Crea el tuyo</button></div>
      ${mineHere ? `<div class="meta" style="border:0;margin-top:6px">Ya dejaste <b>${mineHere}</b> aquí. Lo verás con etiqueta dorada.</div>` : ''}`;
  }
  hud.innerHTML = html;
  const on = (s, f) => { const el = $(s); if (el) el.onclick = f };
  on('#leave', startWizard); on('#lookEdit', openLook); on('#mkVideo', makeVideo); on('#wrOpen', openWrapped);
  if (firstView) mascotGreet(t, own, n, open);
  on('#openNext', () => openGift(curGifts.find(x => !x.opened) || curGifts[0]));
  on('#mkOwn', () => { location.hash = ''; setTimeout(openCreate, 80) });
  const copy = async (v, msg) => { try { await navigator.clipboard.writeText(v); toast(msg) } catch (e) { toast(v, 6000) } SFX.pop() };
  on('#copyLink', () => copy(friendLink(t), 'Enlace copiado. Pásalo a tus amigos'));
  on('#nativeShare', async () => { try { await navigator.share({ title: t.name, text: 'Déjame un regalo bajo mi árbol', url: friendLink(t) }) } catch (e) { } });
  on('#copyOwner', () => copy(ownerLink(t), 'Enlace de dueño copiado. No lo compartas'));
  applyInset(); revealHud(lastHud === 't' + t.id); lastHud = 't' + t.id;
}
const shareHTML = t => `<div class="share"><button class="btn pri" id="copyLink">Copiar enlace</button><a class="btn sec" href="https://wa.me/?text=${encodeURIComponent('Déjame un regalo bajo mi árbol: ' + friendLink(t))}" target="_blank" rel="noopener">WhatsApp</a>${navigator.share ? '<button class="btn sec" id="nativeShare">Compartir</button>' : ''}<span class="code">${esc(t.id)}</span></div><details><summary>Abrir tu árbol en otro dispositivo</summary><p style="margin:4px 0 10px">Este enlace te hace dueño del árbol. Guárdalo y no lo compartas.</p><button class="btn sec" id="copyOwner">Copiar enlace de dueño</button></details>`;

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
  $('#fWho').textContent = 'De parte de ' + (g.from || 'alguien'); $('#fTip').textContent = 'Toca para sacudirlo';
  SFX.jingle(); await S.focusGift(g.id); busy = false;
}
async function tapGift() {
  if (busy || !og || $('#letter').classList.contains('on')) return;
  taps++; S.jolt(og.id, taps); SFX.shake(); if (navigator.vibrate) try { navigator.vibrate(25 + taps * 10) } catch (e) { }
  $('#fTip').textContent = taps === 1 ? 'Otra vez…' : taps === 2 ? '¡Una más y se abre!' : '';
  if (taps < 3) return;
  busy = true; setTimeout(SFX.rip, 200);
  await S.unwrap(og.id); SFX.magic();
  showLetter(); busy = false;
}
function showLetter() {
  const L = $('#letter'), who = cur && !cur.demo && /^el árbol de /i.test(cur.name) ? cur.name.replace(/^el árbol de /i, '') : 'ti';
  $('#lTo').textContent = 'Para ' + who + ','; $('#lFrom').textContent = '— ' + (og.from || 'Alguien');
  $('#lActs').classList.remove('on'); $('#lDel').hidden = !!cur.demo; $('#lDel').textContent = 'Borrar este regalo';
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
$('#lDel').onclick = async () => { if (!delArm) { delArm = true; $('#lDel').textContent = '¿Seguro? Toca otra vez para borrarlo'; return } try { await store.deleteGift(cur.id, og.id); curGifts = curGifts.filter(x => x.id !== og.id); toast('Regalo borrado'); closeOpen() } catch (e) { toast(errMsg(e)) } };
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (document.body.classList.contains('focus')) closeOpen(); else if ($('.dlg.on')) closeDlg(); else if ($('#sheet').classList.contains('on')) closeSheet() });

/* ---------- diálogos ---------- */
let lastFocus = null;
function openDlg(id) { lastFocus = document.activeElement; const d = $('#' + id); d.classList.add('on'); gsap.fromTo(d.querySelector('.card'), { y: 40, scale: .9, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: .7, ease: 'back.out(1.6)' }); gsap.from(d.querySelectorAll('.card > *'), { y: 12, autoAlpha: 0, stagger: .05, delay: .12, duration: .5 }); setTimeout(() => $('#' + id).querySelector('input,button:not([data-close])')?.focus(), 60) }
function closeDlg() { document.querySelectorAll('.dlg.on').forEach(d => d.classList.remove('on')); document.querySelectorAll('.err').forEach(e => e.textContent = ''); lastFocus?.focus?.() }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeDlg);
document.querySelectorAll('.dlg').forEach(d => d.addEventListener('click', e => { if (e.target === d) closeDlg() }));
$('#fCode').onsubmit = e => { e.preventDefault(); const raw = $('#kCode').value.trim(); const o = raw.match(/o-([A-Za-z0-9]{4,8})-([A-Za-z0-9]{16,64})/); if (o) { closeDlg(); location.hash = 'o-' + o[1] + '-' + o[2]; return }
  const c = (raw.match(/t-([A-Za-z0-9]{4,8})/)?.[1] || raw).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length < 4) { $('#kErr').textContent = 'Ese código se ve incompleto.'; return } closeDlg(); location.hash = 't-' + c };
$('#keyCopy').onclick = async () => { const v = $('#keyLink').value; try { await navigator.clipboard.writeText(v); toast('Enlace de dueño copiado') } catch (e) { $('#keyLink').select(); toast('Selecciónalo y cópialo') } SFX.pop() };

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
    B.innerHTML = (mediaOK() ? `<div class="lbl">¿Qué le vas a dejar?</div><div class="tiles kinds">${KINDS.filter(x => x[0] !== 'audio' || M.canRecord).map(([kk, l, price]) => `<button class="tile" ${pressed(k === kk)} data-kind="${kk}">${ICON[kk]}${l}<small>${price ? '$' + price : 'gratis'}</small></button>`).join('')}</div>${mediaPanel()}` : '')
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
  const btn = $('#shNext'); btn.disabled = true; let r;
  try { r = await store.createTree(name, date, newTree.style); keys[r.id] = r.owner_key; await store.setLook(r.id, newTree.style, newTree.look) } catch (e) { $('#shErr').textContent = errMsg(e); btn.disabled = false; return }
  btn.disabled = false; keys[r.id] = r.owner_key; names[r.id] = name; saveKeys(); closeSheet(true); SFX.magic();
  history.replaceState(null, '', '#t-' + r.id); await openTree(r.id); S.sparkleAtTree(); burst('stars');
  $('#keyLink').value = ownerLink(cur); setTimeout(() => openDlg('d-key'), 900);
}

/* foto, audio o video de paga */
const svgI = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = { letter: svgI('<rect x="3.5" y="6" width="17" height="12" rx="2"/><path d="M4 7.5l8 6 8-6"/>'), photo: svgI('<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M21 15.5l-5-4.5-9 8"/>'),
  audio: svgI('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0013 0M12 17.5V21"/>'), video: svgI('<rect x="3" y="6" width="13" height="12" rx="2.5"/><path d="M16 10.5l5-3v9l-5-3z"/>'), up: svgI('<path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"/>') };
const KINDS = [['letter', 'Carta', 0], ['photo', 'Foto', 10], ['audio', 'Audio', 15], ['video', 'Video', 25]];
const NOUN = { photo: 'foto', audio: 'audio', video: 'video' };
const PRICE = k => KINDS.find(x => x[0] === k)?.[2] || 0;
const mediaOK = () => API && cur && !cur.demo;
const PROVS = [['mercadopago', 'Mercado Pago', 'Saldo, tarjeta o SPEI'], ['stripe', 'Tarjeta', 'Crédito o débito']];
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
  const choose = pv.length > 1 ? `<div class="lbl">Pagar con</div><div class="tiles pays">${pv.map(([id, l, d]) => `<button class="tile" ${pressed(sel === id)} data-prov="${id}">${l}<small>${d}</small></button>`).join('')}</div>` : '';
  return h + choose + `<p class="mnote pay">Pagas $${PRICE(k)} MXN${pv.length === 1 ? ' con ' + pv[0][1] : ''}. Solo quien recibe el regalo podrá verlo, a partir del 25 de diciembre. Se borra el 1 de febrero.</p>`;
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
const PAY_ERR = { pagos_no_configurados: 'Los pagos todavía no están activos. Por ahora deja una carta.', pago_no_disponible: 'El servicio de pago no respondió. Inténtalo en un momento.', archivo_pesado: 'El archivo es muy pesado. Graba algo más corto.', tipo_invalido: 'Ese tipo de archivo no se puede enviar.', falta_firma: 'Firma tu regalo para que sepa de quién es.' };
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
    LS.set('mn-name', wz.from.trim()); return paid ? wrapPaid() : wrap();
  }
  step++; renderSheet(); SFX.tick();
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
