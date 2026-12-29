import { criar, achar } from './detector.js';
let detector;
onmessage = async ({ data }) => {
  try {
    if (data.criar) {
      const novo = await criar(data.criar);
      detector?.close();
      detector = novo;
      postMessage({ pronto: true });
      return;
    }
    const caixas = achar(detector, data.img);
    data.img.close?.();
    postMessage({ caixas });
  } catch (e) { postMessage({ erro: String(e?.message || e) }); }
};
