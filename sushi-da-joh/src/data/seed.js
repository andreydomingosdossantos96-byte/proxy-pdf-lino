// Cardápio inicial de EXEMPLO. Nomes, descrições e preços são provisórios:
// a dona troca tudo pelo painel (/admin). As fotos são do Instagram @sushi_da_joh.

export const DEFAULT_SETTINGS = {
  whatsapp: '5569999222717',
  instagram: 'sushi_da_joh',
  city: 'Vista Alegre do Abunã · RO',
  // dias: 0 = domingo ... 6 = sábado
  schedule: { days: [2, 3, 4, 5, 6, 0], open: '18:00', close: '23:00' },
  status: 'auto', // auto | open | closed
  delivery_area: 'Entregamos em Vista Alegre do Abunã. Fora da cidade, chama no WhatsApp que a gente vê.',
  delivery_fee: 'A taxa de entrega é combinada pelo WhatsApp, conforme o bairro.',
  payment: 'Pix, cartão (na entrega) e dinheiro.',
  min_order: '',
  notice: 'Box Love, Buquê e Bolo de Sushi são sob encomenda: peça com pelo menos 1 dia de antecedência.',
};

export const SEED_CATEGORIES = [
  { id: 'c-combos', name: 'Combos', position: 0 },
  { id: 'c-barcas', name: 'Barcas', position: 1 },
  { id: 'c-hot', name: 'Hot Rolls', position: 2 },
  { id: 'c-rolls', name: 'Uramaki & Joe', position: 3 },
  { id: 'c-sashimi', name: 'Sashimi & Niguiri', position: 4 },
  { id: 'c-temaki', name: 'Temaki', position: 5 },
  { id: 'c-encomenda', name: 'Sob encomenda', position: 6 },
];

const img = (n) => `/img/cardapio/${n}.webp`;

export const SEED_ITEMS = [
  // Combos
  { id: 'i-combo-20', category_id: 'c-combos', name: 'Combo Joh', pieces: 20, price: 59.9, description: 'Hot philadelphia, uramaki, niguiri e sashimi de salmão. O jeito mais fácil de provar um pouco de tudo.', badges: ['Mais pedido'], featured: true, image_url: img('hot-e-sashimi') },
  { id: 'i-combo-40', category_id: 'c-combos', name: 'Combo Casal', pieces: 40, price: 109.9, description: 'Quarenta peças sortidas para dividir (ou não). Hots, uramakis, joes e sashimi.', badges: [], featured: false, image_url: '' },
  { id: 'i-combo-60', category_id: 'c-combos', name: 'Combo Família', pieces: 60, price: 159.9, description: 'Para a mesa cheia: sessenta peças variadas, montadas na hora.', badges: [], featured: false, image_url: '' },
  // Barcas
  { id: 'i-barca-salmao', category_id: 'c-barcas', name: 'Barca Salmão', pieces: 50, price: 179.9, description: 'Barca de madeira com rosa de salmão, uramakis, hots e joes. Chega pronta para a foto.', badges: ['Mais pedido'], featured: true, image_url: img('barca-salmao') },
  { id: 'i-barca-especial', category_id: 'c-barcas', name: 'Barca Especial da Joh', pieces: 80, price: 259.9, description: 'A nossa barca mais caprichada: rosas de salmão, hots com tarê, decoração com flores e muito mais.', badges: ['Para festas'], featured: true, image_url: img('barca-especial') },
  // Hot
  { id: 'i-hot-phila', category_id: 'c-hot', name: 'Hot Philadelphia', pieces: 10, price: 29.9, description: 'Salmão e cream cheese, empanado e frito na hora, com molho tarê.', badges: [], featured: false, image_url: '' },
  { id: 'i-hot-camarao', category_id: 'c-hot', name: 'Hot Camarão', pieces: 10, price: 34.9, description: 'Camarão, cream cheese e cebolinha, crocante por fora.', badges: [], featured: false, image_url: '' },
  { id: 'i-hot-banana', category_id: 'c-hot', name: 'Hot Banana com Canela', pieces: 8, price: 24.9, description: 'A sobremesa da casa: banana, canela e leite condensado.', badges: ['Doce'], featured: false, image_url: '' },
  // Rolls
  { id: 'i-uramaki-phila', category_id: 'c-rolls', name: 'Uramaki Philadelphia', pieces: 8, price: 27.9, description: 'Salmão, cream cheese e gergelim por fora.', badges: [], featured: false, image_url: '' },
  { id: 'i-uramaki-skin', category_id: 'c-rolls', name: 'Uramaki Skin', pieces: 8, price: 24.9, description: 'Pele de salmão crocante, cream cheese e cebolinha.', badges: [], featured: false, image_url: '' },
  { id: 'i-joe', category_id: 'c-rolls', name: 'Joe de Salmão com Maracujá', pieces: 4, price: 26.9, description: 'Salmão enrolado com arroz, cream cheese e calda de maracujá.', badges: ['Novo'], featured: false, image_url: '' },
  // Sashimi
  { id: 'i-sashimi', category_id: 'c-sashimi', name: 'Sashimi de Salmão', pieces: 10, price: 39.9, description: 'Fatias de salmão cortadas na hora.', badges: [], featured: false, image_url: '' },
  { id: 'i-niguiri', category_id: 'c-sashimi', name: 'Niguiri de Salmão', pieces: 4, price: 21.9, description: 'Bolinho de arroz com uma fatia generosa de salmão.', badges: [], featured: false, image_url: '' },
  // Temaki
  { id: 'i-temaki-salmao', category_id: 'c-temaki', name: 'Temaki Salmão', pieces: 1, price: 29.9, description: 'Cone de alga com arroz, salmão em cubos e cream cheese.', badges: [], featured: false, image_url: '' },
  { id: 'i-temaki-hot', category_id: 'c-temaki', name: 'Temaki Hot', pieces: 1, price: 32.9, description: 'O temaki de salmão, empanado e frito, com tarê.', badges: [], featured: false, image_url: '' },
  // Encomendas
  { id: 'i-box-love', category_id: 'c-encomenda', name: 'Box Love', pieces: null, price: null, price_note: 'Sob orçamento', description: 'Caixa 21×21 cm recheada de sushis, com decoração romântica de flores. Você escolhe as peças.', badges: ['Presente'], featured: true, made_to_order: true, image_url: img('box-love') },
  { id: 'i-buque', category_id: 'c-encomenda', name: 'Buquê de Sushi', pieces: null, price: null, price_note: 'Sob orçamento', description: 'No lugar das flores, um buquê de sushi. Para quem prefere comer o presente.', badges: ['Presente'], featured: true, made_to_order: true, image_url: img('buque-de-sushi') },
  { id: 'i-bolo', category_id: 'c-encomenda', name: 'Bolo de Sushi', pieces: null, price: null, price_note: 'Sob orçamento', description: 'O bolo de aniversário que todo mundo quer fotografar. Tamanho e recheio a combinar.', badges: ['Aniversário'], featured: false, made_to_order: true, image_url: '' },
].map((it, i) => ({
  price_note: '',
  made_to_order: false,
  available: true,
  ...it,
  position: i,
}));
