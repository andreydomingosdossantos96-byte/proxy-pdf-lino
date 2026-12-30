// Câmera, giroscópio e a fila de detecção.
import { recorte, proximoPerto, paraInteira, matriz, IDENTIDADE } from './regras.js';

export const video = document.getElementById('camera');
const agora = () => performance.now();

// ---- giroscópio ----
let giros = [];
export const temGiro = () => giros.length > 0;
export async function ligarGiro() {
  const D = window.DeviceOrientationEvent;
  if (!D) return;
  // No iPhone a permissão só pode ser pedida dentro de um toque.
  // Se for negada, só não chegam eventos e o jogo segue sem giro.
  try { await D.requestPermission?.(); } catch {}
  addEventListener('deviceorientation', e => {
    if (e.beta == null) return;
    giros.push({ t: agora(), m: matriz(e.alpha || 0, e.beta, e.gamma) });
    if (giros.length > 40) giros.shift();
  });
}
export function giroEm(t = agora()) {
  if (!giros.length) return IDENTIDADE;
  for (let i = giros.length - 1; i >= 0; i--) if (giros[i].t <= t) return giros[i].m;
  return giros[0].m;
}

// ---- câmera ----
export async function ligarCamera() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem-camera');
  if (video.srcObject?.active) return;
  video.srcObject = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 }, resizeMode: 'none' },
  });
  await video.play();
}

// ---- detecção ----
const ATRASO_CAMERA = 60; // a imagem mostrada é um pouco mais velha que o giro
let worker, local, ligado = false;
let tempos = [];
export const visao = { parada: false, caixas: [], t: 0, giro: IDENTIDADE, ms: 0, tipo: 'cpu', erro: '' };

// Cada modelo fica no seu próprio worker: o MediaPipe não carrega duas vezes no mesmo.
function novoWorker() {
  const w = new Worker(new URL('./detector-worker.js', import.meta.url), { type: 'module' });
  let espera;
  const fim = (campo, v) => { const e = espera; espera = null; e?.[campo](v); };
  w.onmessage = ({ data }) => data.erro ? fim('falha', new Error(data.erro)) : fim('ok', data);
  w.onerror = e => fim('falha', new Error(e.message || 'worker'));
  return {
    pedir: (msg, transferir = []) => new Promise((ok, falha) => { espera = { ok, falha }; w.postMessage(msg, transferir); }),
    fechar: () => w.terminate(),
  };
}

export async function carregarDetector() {
  if (worker || local) return;
  if (escolha() === 'gpu') {
    const w = novoWorker();
    try {
      await w.pedir({ criar: 'gpu' });
      const c = document.createElement('canvas'); c.width = c.height = 320; c.getContext('2d');
      const img = await createImageBitmap(c);
      await w.pedir({ img }, [img]); // a primeira compila: melhor aqui, na tela de carregar
      worker = w; visao.tipo = 'gpu';
      return;
    } catch (e) { console.warn('placa de vídeo não serviu:', e); w.fechar(); escolha('cpu'); }
  }
  const w = novoWorker();
  try {
    await w.pedir({ criar: 'cpu' });
    worker = w;
  } catch (e) {
    // Navegadores mais antigos não deixam rodar em segundo plano.
    console.warn('detector em segundo plano falhou:', e);
    w.fechar();
    const d = await import('./detector.js');
    const det = await d.criar('cpu');
    local = img => d.achar(det, img);
  }
}

const tela = document.createElement('canvas');
const ctx = tela.getContext('2d', { willReadFrequently: true });

let perto = false;
async function umaVez() {
  const vw = video.videoWidth, vh = video.videoHeight, r = recorte(perto, vw, vh), e = 320 / Math.max(r.w, r.h);
  tela.width = Math.round(r.w * e);
  tela.height = Math.round(r.h * e);
  ctx.drawImage(video, r.x, r.y, r.w, r.h, 0, 0, tela.width, tela.height);
  const t = agora(), giro = giroEm(t - ATRASO_CAMERA);
  let caixas;
  if (worker) {
    const img = await createImageBitmap(tela);
    ({ caixas } = await worker.pedir({ img }, [img]));
  } else caixas = local(tela);
  perto = proximoPerto(perto, caixas);
  caixas = caixas.map(c => paraInteira(c, r, vw, vh));
  tempos.push(agora() - t);
  if (tempos.length > 15) tempos.shift();
  visao.ms = Math.round([...tempos].sort((a, b) => a - b)[tempos.length >> 1]);
  Object.assign(visao, { caixas, t, giro });
}

// Se o processador for lento, mede a placa de vídeo na tela de fim de jogo e guarda a escolha
// para a próxima abertura. Nunca durante a partida: a primeira vez trava por segundos.
const escolha = v => { try { if (v) localStorage.setItem('queimadaDetector', v); return localStorage.getItem('queimadaDetector'); } catch { return null; } };
export async function testarPlaca() {
  if (!worker || visao.ms < 120 || escolha()) return;
  escolha('cpu'); // se a placa derrubar a página, não tenta de novo
  const gpu = novoWorker(), medidas = [], processador = visao.ms;
  try {
    await gpu.pedir({ criar: 'gpu' });
    for (let i = 0; i < 12; i++) {
      const img = await createImageBitmap(tela), t = agora();
      await gpu.pedir({ img }, [img]);
      if (i > 3) medidas.push(agora() - t);
    }
    if (medidas.sort((x, y) => x - y)[medidas.length >> 1] < processador * .75) escolha('gpu');
  } catch (e) { console.warn('placa de vídeo não serviu:', e); }
  gpu.fechar();
}

export async function rodarDeteccao() {
  if (ligado) return;
  ligado = true;
  let falhas = 0;
  for (;;) {
    if (video.readyState >= 2 && video.videoWidth && !document.hidden && !visao.parada) {
      try {
        await umaVez();
        falhas = 0; visao.erro = '';
      } catch (e) {
        if (++falhas > 5) visao.erro = String(e.message || e);
        // a placa pode cair quando o celular troca de aplicativo: volta para o processador
        if (falhas === 3 && visao.tipo === 'gpu') { worker.fechar(); worker = null; visao.tipo = 'cpu'; tempos = []; escolha('cpu'); await carregarDetector().catch(() => {}); }
        await new Promise(r => setTimeout(r, 200));
      }
    }
    await new Promise(r => setTimeout(r, worker ? 5 : 40));
  }
}
