// Gera o arquivo que o app Android usa para conferir que o motor em Kotlin
// responde exatamente igual a este motor.js. Rode depois de mudar o motor.js:
//   node egolpe/gerar-paridade.js
const fs = require('fs');
const path = require('path');
const { analisar } = require('./motor.js');
const casos = require('./casos.json');

// mensagens extras que exercitam partes do motor que os casos não cobrem
const extras = [
  'Acesse http://192.168.10.5/login para regularizar',
  'Sua conta foi bloqueada. Desbloqueie em xn--itu-fla.com',
  'Atualize seus dados em https://www.bb.com.br@golpe-site.xyz/atualizar',
  'Confira em https://correios.com.br/rastreamento',
  'Seu Pix foi recebido! Veja em pix-recebido-confirmacao-cliente-banco.com',
  'Prezado cliente, entre em contato pelo e-mail suporte.bradesco@gmail.com para evitar o bloqueio',
  'Olá, segue o link da reunião: https://meet.google.com/abc-defg-hij',
  'URGENTE: preciso que você faça um pix de 200 agora mesmo',
  'Ganhe 3% ao dia com nosso robô de investimento. Rendimento garantido!',
  'Sua restituição está disponível. Acesse receita-federal-restituicao.site',
  'Você ganhou um prêmio! Retire em premio-clientes.club',
  'Caixa: seu FGTS liberado. Saque em caixatem-saque.online',
  'Oi, tudo bem? Vamos almoçar amanhã?',
  'me empresta 50 até sexta?',
  'Shopee informa: pedido aguardando pagamento. Pague em shopee.com.br/pedidos',
  'Mercado Livre: sua compra foi enviada. Acompanhe em mercadolivre-rastreio.com.br',
  'Seu código é 123456',
  'a3f9c1d2-4b5e-4f60-8a7b-9c0d1e2f3a4b',
  'golpista@hotmail.com',
  '+55 (21) 99876-5432',
  'Oi\u00a0mãe,\u00a0troquei de número. Me\u00a0faz\u00a0um pix?',
  'NETFLIX: seu pagamento falhou, atualize o cartão em netflix-pagamento.com',
  'Detectamos tentativa de acesso na sua conta. Se não reconhece, clique aqui: tinyurl.com/seguranca-conta',
  'Sou do suporte técnico, preciso que instale o aplicativo de segurança para proteger sua conta',
  'Bom dia! Seu pedido de 1.250 unidades foi confirmado.',
  'ifood: ganhe cupom de R$ 50 em ifood-cupons.shop',
  'INSS informa: beneficio aprovado. Acesse gov.br/inss',
  'Para garantir sua vaga você precisa pagar o kit inicial de R$ 120 via pix',
];

const textos = [...casos.map(c => c.texto), ...extras];
const saida = textos.map(texto => ({ texto, resultado: analisar(texto) }));
const destino = path.join(__dirname, '..', 'egolpe-android', 'motor', 'src', 'test', 'resources', 'paridade.json');
fs.mkdirSync(path.dirname(destino), { recursive: true });
fs.writeFileSync(destino, JSON.stringify(saida, null, 1) + '\n');
console.log(`${saida.length} mensagens gravadas em ${path.relative(process.cwd(), destino)}`);
