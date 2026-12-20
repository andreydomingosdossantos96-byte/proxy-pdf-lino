// Reduz a foto no próprio aparelho antes de enviar: carrega rápido no site
// e não estoura o plano gratuito do Supabase.

export async function compressImage(file, { max = 1400, quality = 0.82 } = {}) {
  if (!file || !file.type.startsWith('image/')) throw new Error('Escolha um arquivo de imagem (foto).');
  const bitmap = await loadBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  if (bitmap.close) bitmap.close();
  // Safari (iPhone) não gera WebP pelo canvas: nesse caso cai para JPEG.
  let blob = await toBlob(canvas, 'image/webp', quality);
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', quality);
  if (!blob) throw new Error('Não consegui processar essa foto. Tente outra.');
  return blob;
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

async function loadBitmap(file) {
  if ('createImageBitmap' in window) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* tenta pelo <img> */ }
  }
  return await new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Esse formato de foto não abriu aqui. Tente tirar um print ou usar JPG.')); };
    img.src = url;
  });
}
