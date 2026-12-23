/* The booth: turn a photo or the camera into characters. Everything happens in the browser, nothing is sent. */
import { paint } from './resolve.js';
const $ = s => document.querySelector(s), cv = $('#booth'), ctx = cv.getContext('2d'), video = document.createElement('video');
video.playsInline = video.muted = true;
const SETS = { picture: ' .-:+=cosaexzZX0#8&%B@', binary: ' 01', lines: " .'-~:;/|=+#", };
let src = null, stream = null, lines = [], raf = 0, prev = 0;
const say = t => { $('[data-booth-say]').textContent = t; };

function render() {
  if (!src) return;
  const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height; if (!sw) return;
  const cols = +$('#b-size').value, W = 1280, H = Math.round(W * sh / sw), cw = W / cols, rows = Math.round(H / (cw * 1.36)), ch = H / rows;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const word = $('#b-word').value.replace(/\s/g, ''), set = $('#b-set').value, look = $('#b-look').value;
  const o = look === 'colour' ? {} : look === 'ink' ? { ink: '#16200f', paper: '#e6ecee', invert: true } : { ink: '#fdfefe', paper: '#2f7fd0' };
  o.ramp = set === 'word' ? ' ' + (word || 'hello') : SETS[set];
  let from = src; if (stream) { from = document.createElement('canvas'); from.width = 640; from.height = Math.round(640 * sh / sw); const g = from.getContext('2d'); g.translate(640, 0); g.scale(-1, 1); g.drawImage(src, 0, 0, from.width, from.height); }
  lines = paint(ctx, from, cols, rows, cw, ch, o);
}
const loop = t => { raf = 0; if (!stream) return; if (t - prev > 70) { prev = t; render(); } raf = requestAnimationFrame(loop); };
const stop = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; $('[data-cam]').textContent = 'Use the camera'; };

async function file(f) {
  if (!f?.type.startsWith('image/')) { say('That file is not a picture. Try a JPG or PNG.'); return; }
  stop(); const im = new Image(); im.src = URL.createObjectURL(f);
  try { await im.decode(); } catch { say('This picture could not be opened. Try a JPG or PNG.'); return; }
  src = im; render(); say('Done. Change the settings, then save it.'); dispatchEvent(new CustomEvent('creature', { detail: { act: 'Cheer' } }));
}
$('#b-file').addEventListener('change', e => file(e.target.files[0]));
const drop = $('.booth__screen');
['dragover', 'dragenter'].forEach(n => drop.addEventListener(n, e => { e.preventDefault(); drop.classList.add('is-over'); }));
['dragleave', 'drop'].forEach(n => drop.addEventListener(n, () => drop.classList.remove('is-over')));
drop.addEventListener('drop', e => { e.preventDefault(); file(e.dataTransfer.files[0]); });
$('[data-cam]').addEventListener('click', async e => {
  if (stream) { const c = document.createElement('canvas'); c.width = video.videoWidth; c.height = video.videoHeight; const g = c.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(video, 0, 0); stop(); src = c; render(); say('Got it. Change the settings, then save it.'); return; }
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, facingMode: 'user' } }); }
  catch { say('The camera is off for this page. Allow it in the browser, or choose a picture instead.'); return; }
  video.srcObject = stream; await video.play(); src = video; e.target.textContent = 'Take the picture'; say('You are live. Nothing leaves this page.'); raf ||= requestAnimationFrame(loop);
});
document.querySelectorAll('.booth__set select, .booth__set input').forEach(i => i.addEventListener('input', () => { $('#b-word-row').hidden = $('#b-set').value !== 'word'; render(); }));
$('[data-save]').addEventListener('click', () => cv.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'characters.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }));
$('[data-copy]').addEventListener('click', async () => { try { await navigator.clipboard.writeText(lines.join('\n')); say('Copied as text. Paste it somewhere with a fixed-width font.'); } catch { say('The browser did not allow copying. Save the picture instead.'); } });
const demo = new Image(); demo.src = 'resources/web/nac-football.jpg';
Promise.all([demo.decode(), document.fonts.load('700 20px "Martian Mono"')]).then(() => { if (!src) { src = demo; render(); } });
addEventListener('pagehide', stop);
