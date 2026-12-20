import { digits, money } from './format.js';

export function waLink(phone, text = '') {
  const n = digits(phone);
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}

const pcs = (it) => (it.pieces ? ` (${it.pieces} ${it.pieces === 1 ? 'unidade' : 'peças'})` : '');

/**
 * Monta a mensagem do pedido. Sem emojis de propósito: alguns aparelhos
 * mostram "?" no lugar deles quando chegam pelo link do WhatsApp.
 */
export function orderMessage({ lines, form, closedLabel }) {
  const out = [];
  out.push('Olá, Sushi da Joh! Quero fazer um pedido pelo site:');
  if (closedLabel) out.push(`_(Vi que vocês estão fechados agora: ${closedLabel}. Pode ser agendado?)_`);
  out.push('');
  let total = 0;
  let hasQuote = false;
  for (const l of lines) {
    const priced = typeof l.item.price === 'number';
    if (priced) total += l.item.price * l.qty;
    else hasQuote = true;
    const value = priced ? money(l.item.price * l.qty) : (l.item.price_note || 'sob orçamento').toLowerCase();
    out.push(`*${l.qty}x ${l.item.name}*${pcs(l.item)} - ${value}`);
    if (l.note) out.push(`   Obs.: ${l.note}`);
  }
  out.push('');
  out.push(`*Subtotal:* ${money(total)}${hasQuote ? ' + itens sob orçamento' : ''}`);
  out.push('Entrega: taxa a combinar');
  out.push('');
  if (form.name) out.push(`*Nome:* ${form.name}`);
  if (form.address) out.push(`*Endereço:* ${form.address}${form.district ? ` - ${form.district}` : ''}`);
  if (form.reference) out.push(`*Referência:* ${form.reference}`);
  if (form.payment) {
    let p = form.payment;
    if (form.payment === 'Dinheiro' && form.change) p += ` (troco para ${form.change})`;
    out.push(`*Pagamento:* ${p}`);
  }
  if (form.notes) out.push(`*Observações:* ${form.notes}`);
  return out.join('\n');
}

export function customOrderMessage(item) {
  return `Olá, Sushi da Joh! Vi no site e quero encomendar: *${item.name}*.\nPode me passar os detalhes e o orçamento?\n\nData que eu preciso: \nQuantidade de pessoas: `;
}

export function helloMessage() {
  return 'Olá, Sushi da Joh! Vim pelo site e queria fazer um pedido.';
}
