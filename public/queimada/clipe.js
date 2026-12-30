// Grava cada jogada (câmera + bola + placar) e guarda só a melhor. Fica no celular até a pessoa postar.
import { trilha } from './som.js';

const W = 432, H = 768, FPS = 24;
const TIPOS = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'];
const tipo = window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && TIPOS.find(t => MediaRecorder.isTypeSupported(t));

let tela, g, fluxo, gravador, ultimo = 0, encerrando, melhor;
export const lance = () => melhor;
export function zerar() { parar(); melhor = null; }
export function parar() { clearTimeout(encerrando); encerrando = null; const r = gravador; gravador = null; if (r?.state === 'recording') { r.onstop = null; r.stop(); } }

export function comecar() {
  if (!tipo || gravador) return;
  if (!tela) {
    tela = document.createElement('canvas'); tela.width = W; tela.height = H; g = tela.getContext('2d', { alpha: false });
    fluxo = tela.captureStream(FPS);
  }
  const a = trilha();
  if (a && !fluxo.getAudioTracks().length) fluxo.addTrack(a);
  try {
    const partes = [], r = new MediaRecorder(fluxo, { mimeType: tipo, videoBitsPerSecond: 2_500_000 });
    r.ondataavailable = e => e.data.size && partes.push(e.data);
    r.onerror = parar;
    r.pronto = () => new Blob(partes, { type: tipo.split(';')[0] });
    r.start(); gravador = r;
  } catch { gravador = null; }
}

// nota 0 joga fora. Espera um pouco para o vídeo mostrar a reação.
export function encerrar(nota, legenda) {
  const r = gravador;
  if (!r || encerrando) return Promise.resolve();
  return new Promise(ok => {
    encerrando = setTimeout(() => {
      encerrando = gravador = null;
      if (r.state !== 'recording') return ok();
      r.onstop = () => { if (nota && nota >= (melhor?.nota || 0)) melhor = { nota, legenda, blob: r.pronto() }; ok(); };
      r.stop();
    }, 1900);
  });
}

export function capturar(video, desenho, { eu, ele, placar, recado, pequeno }, t) {
  if (!gravador || t - ultimo < 1000 / FPS - 4) return;
  ultimo = t;
  const cobrir = (img, w, h) => { const k = Math.max(W / w, H / h); g.drawImage(img, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k); };
  if (video.videoWidth) cobrir(video, video.videoWidth, video.videoHeight);
  cobrir(desenho, desenho.width, desenho.height);
  g.fillStyle = '#12463B'; g.fillRect(0, 0, W, 58);
  g.fillStyle = '#F4EBD3'; g.textBaseline = 'middle'; g.font = '800 19px Rubik, sans-serif';
  g.textAlign = 'left'; g.fillText(eu, 16, 30); g.textAlign = 'right'; g.fillText(ele, W - 16, 30);
  g.textAlign = 'center'; g.font = '26px Bungee, sans-serif'; g.fillText(placar, W / 2, 32);
  g.lineJoin = 'round'; g.strokeStyle = '#000'; g.fillStyle = '#fff';
  const letreiro = (txt, y, max) => {
    if (!txt) return;
    let c = max; g.font = `${c}px Bungee, sans-serif`;
    while (c > 14 && g.measureText(txt).width > W - 40) g.font = `${--c}px Bungee, sans-serif`;
    g.lineWidth = c / 5; g.strokeText(txt, W / 2, y); g.fillText(txt, W / 2, y);
  };
  letreiro(recado, 150, 54); letreiro(pequeno, 200, 20);
  g.fillStyle = '#FFC233'; letreiro('QUEIMADA', H - 40, 26);
}

// Imagem vertical com o placar, para quando não houver vídeo.
export function cartao({ titulo, eu, ele, placar, numeros, patente, bola }) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  const d = c.getContext('2d');
  d.fillStyle = '#12463B'; d.fillRect(0, 0, 1080, 1920);
  d.strokeStyle = '#F4EBD3'; d.lineWidth = 14; d.strokeRect(70, 70, 940, 1780);
  d.beginPath(); d.moveTo(70, 700); d.lineTo(1010, 700); d.stroke();
  d.drawImage(bola, 290, 450, 500, 500);
  const txt = (s, x, y, max, cor, fonte = 'Bungee', larg = 860) => {
    let t = max; const f = () => { d.font = `${fonte === 'Rubik' ? '800 ' : ''}${t}px ${fonte}, sans-serif`; }; f();
    while (t > 20 && d.measureText(s).width > larg) { t -= 2; f(); }
    d.fillStyle = cor; d.textAlign = 'center'; d.fillText(s, x, y);
  };
  txt('QUEIMADA', 540, 210, 90, '#FFC233');
  txt(titulo, 540, 360, 130, '#F4EBD3');
  txt(placar, 540, 1190, 220, '#F4EBD3');
  txt(`${eu} contra ${ele}`, 540, 1290, 56, '#F4EBD3', 'Rubik');
  numeros.forEach(([nome, n], i) => { const x = 207 + i * 222; txt(String(n), x, 1500, 110, '#FFC233', 'Bungee', 200); txt(nome, x, 1560, 36, '#F4EBD3', 'Rubik', 200); });
  txt('Patente: ' + patente, 540, 1740, 56, '#F4EBD3', 'Rubik');
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}

export async function postar(blob, texto) {
  const ext = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'image/png': 'png' }[blob.type] || 'bin';
  const f = new File([blob], 'queimada.' + ext, { type: blob.type });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], text: texto }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
