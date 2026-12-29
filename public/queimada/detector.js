// Acha pessoas na imagem. Tudo roda no aparelho: nenhuma foto sai do celular.
import { FilesetResolver, ObjectDetector } from './lib/vision_bundle.mjs';

const base = new URL('./lib/', import.meta.url).href;

export async function criar(tipo) {
  const arquivos = await FilesetResolver.forVisionTasks(base.replace(/\/$/, ''), true);
  return ObjectDetector.createFromOptions(arquivos, {
    baseOptions: { modelAssetPath: `${base}pessoa-${tipo}.tflite`, delegate: tipo.toUpperCase() },
    runningMode: 'IMAGE', categoryAllowlist: ['person'], scoreThreshold: 0.35, maxResults: 4,
  });
}

// Caixas em fração da imagem (0 a 1), para não depender do tamanho reduzido.
export function achar(detector, img) {
  return detector.detect(img).detections.map(({ boundingBox: b }) => ({
    x: b.originX / img.width, y: b.originY / img.height,
    w: b.width / img.width, h: b.height / img.height,
  }));
}
