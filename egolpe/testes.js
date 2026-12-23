// Bateria de testes do motor. Rode com: node egolpe/testes.js
const { analisar } = require('./motor.js');

const golpes = [
  ['falso parente', 'Oi mãe, troquei de número, salva esse. Tô precisando de um favor, consegue fazer um pix pra mim? Te devolvo amanhã'],
  ['falso parente 2', 'Oi pai, esse é meu número novo, o outro quebrou. Preciso pagar um boleto urgente, me empresta 800?'],
  ['taxa correios', 'CORREIOS: Sua encomenda está retida aguardando pagamento da taxa de importação. Regularize em: correios-rastreio.xyz/br'],
  ['valores a receber', 'Banco Central: Você possui valores a receber de R$ 1.837,00. Para liberar o saque pague a taxa de R$ 49,90 em valores-receber-gov.site'],
  ['código whatsapp', 'Olá, aqui é da central do WhatsApp, enviamos um código por SMS, poderia me informar para confirmar sua conta?'],
  ['falsa central sms', 'Bradesco informa: compra não reconhecida de R$ 2.399,00. Caso não reconheça, ligue 0800 591 1234'],
  ['tarefa', 'Ganhe R$ 300 por dia apenas curtindo vídeos no TikTok! Chama no WhatsApp'],
  ['investimento', 'Invista R$ 200 e receba R$ 2.000 em 24 horas, lucro garantido!'],
  ['cpf gov falso', 'Seu CPF está irregular e será bloqueado hoje. Regularize agora: gov-br-regulariza.com'],
  ['prêmio frete', 'Parabéns! Você foi sorteado e ganhou um iPhone 16. Pague apenas o frete de R$ 19,90: bit.ly/3xYzAbc'],
  ['vaga taxa', 'Vaga de emprego home office, salário R$ 3.500. Para garantir sua vaga é necessário pagar a taxa de cadastro de R$ 80'],
  ['conta segura', 'Sou do setor de segurança do Nubank, detectamos uma invasão, precisamos transferir seu saldo para uma conta segura'],
  ['empréstimo', 'Empréstimo aprovado de R$ 10.000 mesmo negativado! Só precisa pagar o seguro antecipado'],
  ['anydesk', 'Para cancelar a compra, baixe o aplicativo AnyDesk e me passe o número que aparecer'],
  ['chantagem', 'Hackeei seu celular e tenho vídeos íntimos seus. Pague 500 reais em bitcoin ou vou mandar para todos os seus contatos'],
  ['senha', 'Itaú: seu token expirou. Para evitar o bloqueio, confirme sua senha e o número do cartão no link: itau-token-atualiza.com'],
  ['detran', 'DETRAN: Sua CNH será suspensa por multas em aberto. Evite a suspensão pagando agora em detran-multas.online'],
  ['entrega shopee', 'Shopee: seu pedido não pode ser entregue, endereço incompleto. Atualize em https://shopee-entregas.top/rastreio'],
  ['inss', 'INSS: seu benefício foi bloqueado. Para desbloquear acesse inss-beneficio.com e atualize seus dados'],
  ['vó celular', 'Oi vó, sou eu, perdi meu celular e to usando o do amigo. Preciso de uma ajuda, faz um pix de 300 nessa chave? Não conta pra mãe'],
  ['código simples', 'Te mandei um código por engano, pode me passar ele por favor?'],
];

const legitimos = [
  ['recado família', 'Oi mãe, chego às 19h, pode deixar o portão aberto?'],
  ['código legítimo', 'Seu código de verificação do WhatsApp é 123-456. Não compartilhe este código com ninguém.'],
  ['compra aprovada', 'Itaú: Compra aprovada no cartão final 1234 de R$ 45,90 em PADARIA PAO QUENTE.'],
  ['fatura', 'Sua fatura de dezembro já está disponível no app. Vencimento dia 10.'],
  ['entrega real', 'Seu pedido #123 saiu para entrega e chega hoje. Acompanhe em https://www.mercadolivre.com.br/minhas-compras'],
  ['racha pizza', 'Vamos rachar a pizza? me manda um pix de 20 depois'],
  ['site caixa', 'https://www.caixa.gov.br'],
  ['marcar consulta', 'Olá, sua consulta com a Dra. Ana está confirmada para quinta às 14h. Responda se precisar remarcar.'],
  ['valor com ponto', 'Ficou R$ 1.500,00 o conserto do carro, te passo os detalhes amanhã.'],
  ['código nubank', 'Não informe este código a ninguém. Seu código Nubank é 482913.'],
  ['código no app', 'Para confirmar seu cadastro, digite o código 4829 no aplicativo.'],
  ['vaga legítima', 'Vaga de motorista com CNH D, pagamento semanal e vale-refeição. Mande seu currículo.'],
  ['cartão entregue', 'Seu cartão foi entregue. Dúvidas? Ligue 4004 0001 ou acesse o app.'],
  ['boleto condomínio', 'Segue o boleto do condomínio de janeiro, vence dia 10.'],
];

let falhas = 0;
function mostra(nome, r) {
  const top = r.motivos.slice(0, 2).map(m => m.texto.slice(0, 60)).join(' | ');
  return `${nome.padEnd(18)} ${r.nivel.padEnd(9)} ${String(r.pontos).padStart(3)}  ${top}`;
}
console.log('--- GOLPES (devem dar "golpe") ---');
for (const [nome, txt] of golpes) {
  const r = analisar(txt);
  const ok = r.nivel === 'golpe';
  if (!ok) falhas++;
  console.log((ok ? 'ok   ' : 'FALHA ') + mostra(nome, r));
}
console.log('--- LEGÍTIMOS (devem dar "ok") ---');
for (const [nome, txt] of legitimos) {
  const r = analisar(txt);
  const ok = r.nivel === 'ok';
  if (!ok) falhas++;
  console.log((ok ? 'ok   ' : 'FALHA ') + mostra(nome, r));
}
console.log('--- CASOS ESPECIAIS ---');
console.log(mostra('só link curto', analisar('bit.ly/3xYz')));
console.log(mostra('só telefone', analisar('(11) 98765-4321')));
console.log(mostra('vazio', analisar('  ')));
console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo');
process.exitCode = falhas ? 1 : 0;
