// Moñito · grabar y comprimir foto, audio y video en el propio teléfono antes de subirlos.
export const MAX_BYTES = 4 * 1024 * 1024;
export const LIMIT = { audio: 50, video: 25 };
export const canRecord = typeof window.MediaRecorder === 'function' && !!navigator.mediaDevices?.getUserMedia;

const base = m => String(m || '').split(';')[0].trim().toLowerCase();
const CANDIDATES = {
  video: ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'],
  audio: ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'],
};
export function pickMime(kind) {
  if (!canRecord) return '';
  return CANDIDATES[kind].find(m => { try { return MediaRecorder.isTypeSupported(m) } catch (e) { return false } }) || '';
}

export function mediaError(e) {
  const n = e?.name || '', m = String(e?.message || e);
  if (n === 'NotAllowedError' || n === 'SecurityError') return 'Necesitamos permiso para usar la cámara o el micrófono. Actívalo en la configuración de tu navegador e inténtalo otra vez.';
  if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'No encontramos cámara o micrófono en este dispositivo.';
  if (n === 'NotReadableError') return 'Otra app está usando la cámara o el micrófono. Ciérrala e inténtalo otra vez.';
  if (/pesado/.test(m)) return 'Quedó muy pesado. Graba algo un poco más corto.';
  if (/ilegible/.test(m)) return 'No pudimos leer ese archivo. Prueba con otro.';
  return 'No se pudo grabar. Inténtalo otra vez.';
}

export function openStream(kind) {
  const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  return navigator.mediaDevices.getUserMedia(kind === 'video'
    ? { audio, video: { facingMode: 'user', width: { ideal: 540 }, height: { ideal: 960 }, aspectRatio: { ideal: 9 / 16 }, frameRate: { ideal: 30, max: 30 } } }
    : { audio: { ...audio, channelCount: 1 } });
}
export const closeStream = s => s?.getTracks().forEach(t => t.stop());

// Graba un stream con calidad ligera. Se detiene solo al llegar a `max` segundos.
export function record(stream, kind, { max, onTick } = {}) {
  const mime = pickMime(kind);
  const opts = kind === 'video' ? { videoBitsPerSecond: 700_000, audioBitsPerSecond: 64_000 } : { audioBitsPerSecond: 48_000 };
  if (mime) opts.mimeType = mime;
  const rec = new MediaRecorder(stream, opts), chunks = [];
  let t0 = 0, iv = 0, resolve, reject;
  const done = new Promise((a, b) => { resolve = a; reject = b });
  rec.ondataavailable = e => { if (e.data?.size) chunks.push(e.data) };
  rec.onerror = e => { clearInterval(iv); reject(e.error || e) };
  rec.onstop = () => {
    clearInterval(iv);
    const type = base(rec.mimeType || mime) || (kind === 'video' ? 'video/webm' : 'audio/webm');
    const blob = new Blob(chunks, { type }), dur = Math.min(max || 1e9, (performance.now() - t0) / 1000);
    if (!blob.size) return reject(new Error('vacío'));
    if (blob.size > MAX_BYTES) return reject(new Error('pesado'));
    resolve({ blob, mime: type, dur, url: URL.createObjectURL(blob) });
  };
  rec.start(1000); t0 = performance.now();
  iv = setInterval(() => { const s = (performance.now() - t0) / 1000; onTick?.(s); if (max && s >= max) stop() }, 200);
  function stop() { clearInterval(iv); if (rec.state !== 'inactive') rec.stop() }
  return { stop, done };
}

// Foto: se respeta la orientación, se reduce a 1280 px y se guarda en JPEG ligero (~200 KB).
export async function photoFromFile(file) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }) } catch (e) {
    src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('ilegible')); i.src = URL.createObjectURL(file) });
  }
  const w = src.width, h = src.height; if (!w || !h) throw new Error('ilegible');
  const s = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * s); c.height = Math.round(h * s);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  src.close?.();
  let blob = null;
  for (const q of [.82, .7, .55]) { blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (blob && blob.size <= MAX_BYTES) break }
  if (!blob || blob.size > MAX_BYTES) throw new Error('pesado');
  return { blob, mime: 'image/jpeg', url: URL.createObjectURL(blob) };
}

// Video de la galería: si ya es corto y ligero se usa tal cual; si no, se recorta a 25 s
// y se vuelve a grabar en el teléfono a 540p (tarda lo que dura el video).
export async function videoFromFile(file, onProgress) {
  const url = URL.createObjectURL(file), v = document.createElement('video');
  v.src = url; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
  await new Promise((res, rej) => { v.onloadedmetadata = res; v.onerror = () => rej(new Error('ilegible')) });
  const dur = v.duration, type = base(file.type);
  if (isFinite(dur) && dur <= LIMIT.video + .5 && file.size <= MAX_BYTES && /^video\/(mp4|webm)$/.test(type)) return { blob: file, mime: type, dur, url };
  if (!canRecord || !HTMLCanvasElement.prototype.captureStream) throw new Error('ilegible');

  const end = Math.min(isFinite(dur) ? dur : LIMIT.video, LIMIT.video);
  const W = v.videoWidth || 540, H = v.videoHeight || 960, s = Math.min(1, 540 / Math.min(W, H), 960 / Math.max(W, H));
  const c = document.createElement('canvas'); c.width = Math.round(W * s / 2) * 2; c.height = Math.round(H * s / 2) * 2;
  const ctx = c.getContext('2d'), tracks = [...c.captureStream(30).getVideoTracks()];
  let ac = null;
  try { ac = new AudioContext(); const d = ac.createMediaStreamDestination(); ac.createMediaElementSource(v).connect(d); tracks.push(...d.stream.getAudioTracks()) } catch (e) { v.muted = true }
  ctx.drawImage(v, 0, 0, c.width, c.height);
  const r = record(new MediaStream(tracks), 'video', { max: end + 1 });
  const next = cb => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(cb) : requestAnimationFrame(cb);
  const step = () => {
    ctx.drawImage(v, 0, 0, c.width, c.height); onProgress?.(Math.min(1, v.currentTime / end));
    if (v.currentTime >= end || v.ended) { v.pause(); r.stop(); return }
    next(step);
  };
  v.onended = () => r.stop();
  await v.play(); next(step);
  try { const out = await r.done; return { ...out, dur: Math.min(out.dur, end) } }
  finally { ac?.close(); URL.revokeObjectURL(url); tracks.forEach(t => t.stop()) }
}

// Tres imágenes pequeñas del video (inicio, mitad y final) para revisarlo antes de pagar.
export async function videoFrames(blob, n = 3) {
  const url = URL.createObjectURL(blob), v = document.createElement('video');
  v.src = url; v.muted = true; v.playsInline = true; v.preload = 'auto';
  try {
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; setTimeout(rej, 8000) });
    let dur = v.duration;
    if (!isFinite(dur)) { v.currentTime = 1e6; await new Promise(r => { v.onseeked = r; setTimeout(r, 2000) }); dur = isFinite(v.duration) ? v.duration : v.currentTime || 1 }
    const s = Math.min(1, 384 / Math.max(v.videoWidth || 384, v.videoHeight || 384));
    const c = document.createElement('canvas'); c.width = Math.round((v.videoWidth || 384) * s); c.height = Math.round((v.videoHeight || 384) * s);
    const out = [];
    for (let i = 0; i < n; i++) {
      v.currentTime = Math.max(0, Math.min(dur - .05, dur * (i + .5) / n));
      await new Promise(r => { v.onseeked = r; setTimeout(r, 2500) });
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); out.push(c.toDataURL('image/jpeg', .7));
    }
    return out;
  } catch (e) { return [] } finally { URL.revokeObjectURL(url) }
}

// Sube con barra de progreso a la URL firmada que da el servidor (válida unos minutos).
export function uploadSigned(url, blob, mime, apikey, onProgress) {
  return new Promise((res, rej) => {
    const fd = new FormData(); fd.append('cacheControl', '3600'); fd.append('', new Blob([blob], { type: mime }));
    const x = new XMLHttpRequest(); x.open('PUT', url);
    x.setRequestHeader('x-upsert', 'true'); if (apikey) x.setRequestHeader('apikey', apikey);
    x.upload.onprogress = e => { if (e.lengthComputable) onProgress?.(e.loaded / e.total) };
    x.onload = () => x.status < 300 ? res() : rej(new Error('subida ' + x.status + ' ' + x.responseText.slice(0, 200)));
    x.onerror = () => rej(new Error('Failed to fetch'));
    x.send(fd);
  });
}

export const fmtTime = s => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
