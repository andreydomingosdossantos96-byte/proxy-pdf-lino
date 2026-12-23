/*
 * É Golpe? — motor de detecção.
 * Roda no próprio aparelho: nenhuma mensagem é enviada para servidor.
 * Uso no navegador: EGolpe.analisar(texto). No Node: require('./motor.js').analisar(texto).
 */
(function (raiz) {
  'use strict';

  // ---------- utilidades ----------
  function normalizar(s) {
    return String(s || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u2018\u2019\u201C\u201D]/g, "'")
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();
  }

  // ---------- links ----------
  var TLDS = ('com br net org xyz top click online site shop live buzz icu info io co me ly gd cc tk ml ga cf gq app link store vip club ' +
    'cfd sbs rest lol monster pro biz us ru cn in tv ws today life world digital tech website space fun work win bid cyou ' +
    'page dev ai mx ar pt es uk de fr it eu org gov edu mobi tel asia one email support help services center agency news').split(' ');
  var TLD_SET = {};
  TLDS.forEach(function (t) { TLD_SET[t] = true; });

  var TLD_SUSPEITO = {};
  'xyz top click online site shop live buzz icu monster cfd sbs rest lol tk ml ga cf gq vip club work fun space website store bid win cyou support help services center email'
    .split(' ').forEach(function (t) { TLD_SUSPEITO[t] = true; });

  var ENCURTADORES = ['bit.ly', 'bitly.com', 'tinyurl.com', 'cutt.ly', 'is.gd', 't.co', 'rb.gy', 'encurtador.com.br', 'encurta.net',
    'tiny.cc', 'ow.ly', 'shorturl.at', 's.id', 'abre.ai', 'goo.su', 'u.to', 't.ly', 'v.gd', 'clck.ru', 'qrco.de', 'l1nk.dev',
    'linktr.ee', 'bre.is', 'encr.pw', 'migre.me', 'short.gy', 'shre.ink', 'tny.im', 'x.gd'];

  // marca -> { domínios oficiais, como reconhecer no endereço, nome bonito }
  var MARCAS = [
    { nome: 'Caixa', oficiais: ['caixa.gov.br'], tokens: ['caixa', 'caixatem', 'caixagov'], sub: false },
    { nome: 'Banco do Brasil', oficiais: ['bb.com.br'], tokens: ['bancodobrasil'], sub: true },
    // "bb" só vale como palavra inteira do endereço (bb-seguranca.top), nunca dentro de outra (hobby.com)
    { nome: 'Banco do Brasil', oficiais: ['bb.com.br'], tokens: ['bb'], sub: false },
    { nome: 'Itaú', oficiais: ['itau.com.br', 'itau.com'], tokens: ['itau'], sub: true },
    { nome: 'Bradesco', oficiais: ['bradesco.com.br', 'bradesco'], tokens: ['bradesco'], sub: true },
    { nome: 'Santander', oficiais: ['santander.com.br', 'santander.com'], tokens: ['santander'], sub: true },
    { nome: 'Nubank', oficiais: ['nubank.com.br', 'nu.com.br'], tokens: ['nubank'], sub: true },
    { nome: 'C6 Bank', oficiais: ['c6bank.com.br'], tokens: ['c6bank'], sub: true },
    { nome: 'Sicredi', oficiais: ['sicredi.com.br'], tokens: ['sicredi'], sub: true },
    { nome: 'Sicoob', oficiais: ['sicoob.com.br'], tokens: ['sicoob'], sub: true },
    { nome: 'PicPay', oficiais: ['picpay.com', 'picpay.com.br'], tokens: ['picpay'], sub: true },
    { nome: 'Mercado Livre', oficiais: ['mercadolivre.com.br', 'mercadolivre.com', 'mercadopago.com.br', 'mercadopago.com', 'mercadolibre.com'], tokens: ['mercadolivre', 'mercado-livre', 'mercadopago', 'mercado-pago'], sub: true },
    { nome: 'Correios', oficiais: ['correios.com.br'], tokens: ['correios', 'correio'], sub: true },
    { nome: 'Serasa', oficiais: ['serasa.com.br', 'serasaexperian.com.br'], tokens: ['serasa'], sub: true },
    { nome: 'Shopee', oficiais: ['shopee.com.br', 'shopee.com'], tokens: ['shopee'], sub: true },
    { nome: 'Magalu', oficiais: ['magazineluiza.com.br', 'magalu.com', 'magalu.com.br'], tokens: ['magalu', 'magazineluiza'], sub: true },
    { nome: 'Amazon', oficiais: ['amazon.com.br', 'amazon.com'], tokens: ['amazon'], sub: true },
    { nome: 'Netflix', oficiais: ['netflix.com'], tokens: ['netflix'], sub: true },
    { nome: 'iFood', oficiais: ['ifood.com.br'], tokens: ['ifood'], sub: true },
    { nome: 'WhatsApp', oficiais: ['whatsapp.com', 'wa.me', 'whatsapp.net'], tokens: ['whatsapp', 'whats'], sub: true },
    { nome: 'Detran', oficiais: ['gov.br'], tokens: ['detran'], sub: true },
    { nome: 'INSS', oficiais: ['gov.br'], tokens: ['inss'], sub: true },
    { nome: 'Receita Federal', oficiais: ['gov.br'], tokens: ['receita', 'receitafederal'], sub: false },
    { nome: 'Pix / Banco Central', oficiais: ['bcb.gov.br'], tokens: ['pix', 'bacen', 'bancocentral'], sub: false },
    { nome: 'Governo Federal', oficiais: ['gov.br'], tokens: ['gov', 'govbr', 'gov-br'], sub: false }
  ];

  var EMAIL_GRATIS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.br', 'bol.com.br', 'uol.com.br', 'live.com', 'icloud.com', 'protonmail.com'];

  function dominioTermina(host, d) {
    return host === d || host.slice(-(d.length + 1)) === '.' + d;
  }

  function extrairLinks(original) {
    var texto = String(original || '');
    var achados = [];
    var re = /((?:https?:\/\/)?(?:www\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}(?::\d{2,5})?(?:\/[^\s<>"')\]]*)?)/gi;
    var m;
    while ((m = re.exec(texto)) !== null) {
      var bruto = m[1];
      var antes = texto.charAt(m.index - 1);
      var depois = texto.charAt(m.index + bruto.length);
      var disfarce = null;
      // truque do "@": em https://banco.com.br@site-falso.xyz o site de verdade é o que vem depois do @
      if (depois === '@' && /^https?:\/\/[^\/]+$/i.test(bruto)) continue;
      if (antes === '@') {
        var falso = /https?:\/\/([^\s@\/]+)@$/i.exec(texto.slice(0, m.index));
        if (!falso) continue; // é e-mail, tratado à parte
        disfarce = falso[1].toLowerCase().replace(/^www\./, '');
      }
      var semProto = bruto.replace(/^https?:\/\//i, '');
      var host = semProto.split(/[\/:?#]/)[0].toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
      var partes = host.split('.');
      var tld = partes[partes.length - 1];
      var temProto = disfarce !== null || /^https?:\/\//i.test(bruto);
      if (!temProto && !TLD_SET[tld]) continue;
      if (/^\d+$/.test(partes[0]) && partes.length < 4) continue; // valores como 1.500
      achados.push({ bruto: bruto, host: host, tld: tld, temProto: temProto, disfarce: disfarce });
    }
    var reIp = /https?:\/\/(\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?[^\s]*/gi;
    while ((m = reIp.exec(texto)) !== null) {
      achados.push({ bruto: m[0], host: m[1], tld: '', temProto: true, ip: true });
    }
    // remove repetidos
    var vistos = {};
    return achados.filter(function (l) {
      if (vistos[l.host + l.bruto]) return false;
      vistos[l.host + l.bruto] = true;
      return true;
    });
  }

  function extrairEmails(original) {
    var re = /[a-z0-9._%+-]+@([a-z0-9.-]+\.[a-z]{2,})/gi;
    var lista = [];
    var m;
    while ((m = re.exec(String(original || ''))) !== null) lista.push({ email: m[0], dominio: m[1].toLowerCase() });
    return lista;
  }

  function tokensHost(host) {
    return host.split(/[.-]/);
  }

  function analisarLink(l) {
    var sinais = [];
    var host = l.host;
    if (l.ip) {
      sinais.push({ peso: 30, cat: 'link', texto: 'O link é um endereço só de números (' + host + '). Sites de verdade usam nome.' });
      return { sinais: sinais, oficial: null };
    }
    if (host.indexOf('xn--') !== -1) {
      sinais.push({ peso: 30, cat: 'link', texto: 'O endereço usa letras disfarçadas para imitar outro site.' });
    }
    if (l.disfarce) {
      sinais.push({ peso: 55, cat: 'link', texto: 'O link tem um truque com "@": parece ser ' + l.disfarce + ', mas o site de verdade é ' + host + '.' });
    }
    for (var i = 0; i < ENCURTADORES.length; i++) {
      if (dominioTermina(host, ENCURTADORES[i])) {
        sinais.push({ peso: 25, cat: 'link', texto: 'É um link encurtado (' + ENCURTADORES[i] + '): ele esconde para onde você vai de verdade.' });
        break;
      }
    }
    var oficial = null;
    var toks = tokensHost(host);
    var hostSemPontos = host.replace(/[.-]/g, '');
    for (var j = 0; j < MARCAS.length; j++) {
      var mk = MARCAS[j];
      var ehOficial = mk.oficiais.some(function (d) { return dominioTermina(host, d); });
      var usaMarca = mk.tokens.some(function (t) {
        if (toks.indexOf(t) !== -1) return true;
        return mk.sub && hostSemPontos.indexOf(t.replace(/-/g, '')) !== -1;
      });
      if (!usaMarca) continue;
      if (ehOficial) { oficial = mk.nome; continue; }
      if (mk.nome === 'Governo Federal') {
        sinais.push({ peso: 55, cat: 'link', texto: 'O link finge ser do governo, mas sites do governo sempre terminam em .gov.br (este é ' + host + ').' });
      } else {
        sinais.push({ peso: 55, cat: 'link', texto: 'O link usa o nome ' + mk.nome + ', mas não é o site oficial (' + mk.oficiais[0] + '). Este é ' + host + '.' });
      }
      break;
    }
    if (!oficial && TLD_SUSPEITO[l.tld]) {
      sinais.push({ peso: 20, cat: 'link', texto: 'O site termina em ".' + l.tld + '", final muito usado por sites de golpe.' });
    }
    if (!oficial && (host.match(/-/g) || []).length >= 3) {
      sinais.push({ peso: 10, cat: 'link', texto: 'O endereço é longo e cheio de hífens, típico de site falso.' });
    }
    return { sinais: sinais, oficial: oficial };
  }

  // ---------- regras de texto ----------
  var PEDIDO_DINHEIRO = /\b(pix|transfer\w*|deposit\w*|me empresta\w*|emprest\w* (um|uma|r\$)|manda(r)? (um )?dinheiro|pagar (um |uma |o |a )?(boleto|conta)|faz(er)? (um |uma )?(pix|transferencia)|chave pix|consegue me (mandar|passar|fazer|arrumar))/;
  var LINK_PALAVRA = /(clique|clica|acesse|acessa|entre (no|pelo) link|link abaixo|no link|pelo link)/;

  var REGRAS = [
    {
      id: 'taxa', cat: 'taxa', peso: 60,
      re: [
        /\b(taxa|tarifa|pagamento|pagar|deposito|deposite|custo)\b[^.!?\n]{0,60}\b(liberar|liberacao|desbloque\w*|resgat\w*|sacar|saque|liberad\w*|receber (o|seu|sua|os|as)|antecipad\w*)/,
        /\b(liberar|liberacao|desbloque\w*|resgat\w*|saque|sacar|receber)\b[^.!?\n]{0,60}\b(taxa|tarifa)\b/
      ],
      texto: 'Pede uma taxa para liberar dinheiro. Ninguém cobra taxa para liberar dinheiro que é seu.'
    },
    {
      id: 'codigo', cat: 'codigo', peso: 65,
      // tira avisos legítimos ("não informe este código") antes de procurar o pedido
      prepara: function (t) { return t.replace(/(nao|nunca|jamais) (informe|compartilhe|passe|envie|repasse|forneca|mostre|fale)[^.!?\n]*/g, ' '); },
      re: [
        /(me (passa|passar|manda|mandar|envia|enviar|informa|informar|fala|falar|diz|dizer)|pode (me )?(passar|mandar|enviar|informar|confirmar|falar)|poderia (me )?(passar|mandar|enviar|informar|confirmar|falar)|passe|envie|informe|repasse)[^.!?\n]{0,40}\bcodigo/,
        /\bcodigo\b[^.!?\n]{0,60}(me (passa|manda|envia|informa|fala|diz)|poderia (me )?(passar|mandar|enviar|informar|confirmar|falar)|pode (me )?(passar|mandar|enviar|informar|confirmar|falar)|repassar|confirmar (pra|para|com) (mim|nos|a gente))/,
        /\bcodigo\b[^.!?\n]{0,40}que (te )?(chegou|enviamos|foi enviado|vai chegar|voce recebeu|recebeu)[^.!?\n]{0,40}(passa|manda|envia|informa|fala|diz|confirma)/
      ],
      texto: 'Pede um código que chegou por SMS. Com esse código, o golpista rouba seu WhatsApp ou sua conta.'
    },
    {
      id: 'dados', cat: 'dados', peso: 60,
      re: [
        /(informe|informar|confirme|confirmar|digite|digitar|atualize|atualizar|passe|passar|envie|enviar|me (passa|manda|fala)|precisamos d[oa]s?)[^.!?\n]{0,40}(senha|token|cvv|codigo de seguranca|dados do (seu )?cartao|numero do (seu )?cartao|assinatura eletronica)/
      ],
      texto: 'Pede senha, token ou dados do cartão. Banco nunca pede isso por mensagem ou ligação.'
    },
    {
      id: 'remoto', cat: 'remoto', peso: 60,
      re: [/(anydesk|any desk|teamviewer|team viewer|rustdesk|acesso remoto|(baix\w*|instal\w*) (o |um |esse )?(app|aplicativo)[^.!?\n]{0,30}(seguranca|suporte|protecao|atendimento))/],
      texto: 'Pede para instalar um aplicativo. Com ele, o golpista controla seu celular e sua conta.'
    },
    {
      id: 'contaSegura', cat: 'central', peso: 70,
      re: [/(conta (segura|de seguranca|protegida|transitoria|reserva|cofre)|transferi\w* (o |todo o |seu )?(saldo|dinheiro|valores?) (para|pra)|proteger (o |seu |sua )?(saldo|dinheiro))/],
      texto: 'Pede para transferir seu dinheiro para uma "conta segura". Isso não existe: é o golpe da falsa central.'
    },
    {
      id: 'central', cat: 'central', peso: 30,
      re: [/(central de (seguranca|atendimento|fraudes?|prevencao)|setor de (seguranca|fraudes?|prevencao)|departamento de (seguranca|fraudes?)|(compra|transacao|movimentacao|transferencia|pix)s? (suspeita|nao reconhecida|atipica|nao autorizada)|tentativa de (acesso|invasao)|seu cartao foi (clonado|bloqueado)|sua conta (foi|sera|esta) (bloqueada|suspensa|invadida|comprometida|desativada)|(seu acesso|seu cadastro|sua chave pix|seu pix|seu token|seu aplicativo|seu app|sua senha)[^!?\n]{0,30}? (foi|sera|esta|vai ser) (bloquead|suspens|desativad|restrit|cancelad|expirad)\w*|caso nao (reconheca|tenha reconhecido)|se nao (reconhece|reconhecer))/],
      texto: 'Fala de compra suspeita ou conta bloqueada. É o começo do golpe da falsa central do banco.'
    },
    {
      id: 'numeroNovo', cat: 'parente', peso: 35,
      re: [/(troquei de (numero|celular|chip|zap|whats)|meu numero novo|(esse|este) (e|eh) (o )?meu (novo )?numero|meu (celular|telefone) (quebrou|caiu|foi roubado|estragou|molhou)|salv[ae] (esse|este|meu) (novo )?numero|(e|eh) meu novo numero|novo numero|numero novo|perdi meu (celular|chip)|to sem (celular|meu celular))/],
      texto: 'Diz que trocou de número. É o jeito clássico do golpe do falso parente começar.'
    },
    {
      id: 'tarefa', cat: 'tarefa', peso: 55,
      re: [
        /(curtir|curtindo|curtidas|avaliar|avaliando|avaliacoes|seguir perfis|assistir videos|assistindo videos|tarefas? (simples|online|diarias|faceis))[^.!?\n]{0,80}(ganh\w*|receb\w*|renda|comiss\w*|r\$|reais|por dia|lucro)/,
        /(ganh\w*|renda extra|r\$ ?\d+)[^.!?\n]{0,80}(curtir|curtindo|curtidas|avaliar|avaliando|seguir perfis|assistir|assistindo|tarefas?)/
      ],
      texto: 'Promete dinheiro para curtir, avaliar ou fazer "tarefas". Depois pedem que você "invista" e somem.'
    },
    {
      id: 'rendaFacil', cat: 'tarefa', peso: 25,
      re: [/(renda extra|ganhe? (ate )?r\$ ?[\d.,]+ (por|ao|em) (dia|hora|semana)|trabalh\w* (de|em) casa e ganh|sem experiencia[^.!?\n]{0,40}ganh|dinheiro facil)/],
      texto: 'Promete dinheiro fácil e rápido.'
    },
    {
      id: 'investimento', cat: 'investimento', peso: 55,
      re: [/((rendimento|lucro|retorno|ganho)s? (garantid\w*|certo|fixo)|\d+ ?% (ao|por) (dia|semana)|dobr\w* (o )?seu dinheiro|multiplic\w* (o )?seu dinheiro|robo (de|do) (investimento|trade|cripto|apostas?)|sem risco[^.!?\n]{0,40}(lucro|ganh|invest)|invista r\$ ?[\d.,]+[^.!?\n]{0,60}(receba|ganhe|retorno|lucro)|receba r\$ ?[\d.,]+ em \d+ ?(h|horas|dias))/],
      texto: 'Promete lucro garantido ou rápido. Investimento de verdade nunca garante lucro.'
    },
    {
      id: 'valores', cat: 'valores', peso: 25,
      re: [/(valores? a receber|dinheiro esquecido|valor(es)? esquecidos?|indenizacao|restituicao|ressarcimento|beneficio (liberado|disponivel|aprovado|bloqueado)|saque (liberado|disponivel|aprovado)|pis\/?pasep|abono (salarial )?(liberado|disponivel)|fgts (liberado|disponivel))/],
      texto: 'Fala de dinheiro a receber ou benefício liberado, tema preferido dos golpistas.'
    },
    {
      id: 'entrega', cat: 'entrega', peso: 35,
      re: [/(correios|encomenda|pacote|objeto|remessa|entrega|pedido|rastreio)[^.!?\n]{0,80}(taxa|tributa\w*|retid\w*|pendente|aguardando pagamento|nao (pode ser|foi|pode|sera) entregue|endereco (incompleto|incorreto)|reenvio|alfandega|desembaraco|imposto de importacao|bloquead\w*|devolvid\w*)/],
      texto: 'Diz que uma encomenda está retida ou com taxa pendente. Golpe muito comum por SMS.'
    },
    {
      id: 'premio', cat: 'premio', peso: 30,
      re: [/(voce (foi )?(ganhou|sorteado|selecionado|contemplado)|parabens[^.!?\n]{0,50}(ganhou|sorteado|selecionad|contemplad|premi)|premio (de|no valor)|foi sorteado|ganhador)/],
      texto: 'Diz que você ganhou um prêmio ou sorteio.'
    },
    {
      id: 'emprestimo', cat: 'emprestimo', peso: 25,
      re: [/(emprestimo|credito|financiamento)[^.!?\n]{0,60}(aprovado|liberado|pre-? ?aprovado|sem consulta|negativad\w*|disponivel)/],
      texto: 'Oferece empréstimo já aprovado, até para negativado.'
    },
    {
      id: 'vaga', cat: 'vaga', peso: 55,
      re: [/(vaga|emprego|contratacao|processo seletivo|home office)[^.!?\n]{0,120}(taxa|curso obrigatorio|uniforme|deposito|kit (de trabalho|inicial))|(garantir|reservar|confirmar) (a |sua )?vaga[^.!?\n]{0,60}(pagar|pagamento|pix|taxa|deposit)/],
      texto: 'Oferece vaga de emprego, mas pede pagamento. Empresa séria não cobra para contratar.'
    },
    {
      id: 'ameaca', cat: 'ameaca', peso: 30,
      re: [/(nome (sera|vai ser|esta sendo) (negativado|protestado|incluido)|cpf (sera |vai ser |esta |foi )?(bloqueado|suspenso|cancelado|irregular|pendente|negativado)|cnh (sera |vai ser |esta |foi )?(suspensa|bloqueada|cassada)|mandado de (prisao|busca)|processo (judicial )?contra voce|intimacao|ultimo aviso|aviso final|regularize (agora|hoje|imediatamente|ja)|evite (o |a )?(bloqueio|protesto|multa|suspensao|cancelamento))/],
      texto: 'Ameaça com bloqueio de CPF, CNH, protesto ou processo para te assustar.'
    },
    {
      id: 'chantagem', cat: 'chantagem', peso: 55,
      re: [/(videos? intimos?|fotos? intimas?|gravei voce|hackeei|invadi (seu|sua)|tenho acesso (ao|a) (seu|sua)|vou (divulgar|espalhar|mandar|enviar)[^.!?\n]{0,30}(contatos|familia|amigos))/],
      texto: 'Ameaça espalhar fotos ou vídeos. É chantagem em massa: mandam a mesma mensagem para milhares de pessoas.'
    },
    {
      id: 'urgencia', cat: 'geral', peso: 12,
      re: [/(urgente|urgencia|imediatamente|agora mesmo|o quanto antes|ultimas? (horas|vagas|unidades)|so hoje|apenas hoje|expira (hoje|em)|em ate \d+ ?(h|hs|horas|minutos)|prazo final|nao perca|corre que|o mais rapido)/],
      texto: 'Cria pressa ("urgente", "só hoje"). Golpista quer que você aja sem pensar.'
    },
    {
      id: 'segredo', cat: 'geral', peso: 15,
      re: [/(nao (conta|fala|comenta|diz)[^.!?\n]{0,15}(pra|para) ninguem|nao (conta|fala|comenta) (pra|para) (o |a )?(mae|pai|vo|familia)|(e|eh) segredo|em sigilo)/],
      texto: 'Pede segredo. Isso serve para ninguém te alertar.'
    },
    {
      id: 'saudacao', cat: 'geral', peso: 6,
      re: [/(prezad[oa]\(?a?\)? cliente|car[oa]\(?a?\)? cliente|caro usuario|prezado usuario|caro\(a\)|cliente (especial|vip))/],
      texto: 'Começa com "prezado cliente", sem seu nome.'
    }
  ];

  var DICAS = {
    parente: 'Ligue para a pessoa no número antigo ou faça uma pergunta que só ela saberia responder. Não mande dinheiro antes de ouvir a voz dela.',
    taxa: 'Não pague nada. Dinheiro que é seu não precisa de taxa para ser liberado.',
    codigo: 'Nunca passe códigos que chegam por SMS. Ative a confirmação em duas etapas no WhatsApp: Configurações > Conta > Confirmação em duas etapas.',
    dados: 'Não informe nada. Banco nunca pede senha, token ou dados do cartão por mensagem ou ligação.',
    remoto: 'Não instale nenhum aplicativo que pedirem. Se já instalou, desligue a internet do celular e ligue para o seu banco.',
    central: 'Não ligue para o número da mensagem e não clique no link. Ligue para o número que está atrás do seu cartão ou abra o aplicativo do banco.',
    tarefa: 'Ninguém paga para você curtir vídeos. Os primeiros pagamentos pequenos são isca para você depositar dinheiro depois.',
    investimento: 'Não existe lucro garantido. Antes de investir, confira se a empresa é autorizada no site da CVM (gov.br/cvm).',
    valores: 'Consulte só no site oficial: valoresareceber.bcb.gov.br. O Banco Central não manda links e não cobra taxa.',
    entrega: 'Não pague pelo link da mensagem. Para conferir uma encomenda, digite você mesmo o endereço oficial (correios.com.br) ou abra o app da loja.',
    premio: 'Prêmio de verdade não cobra frete nem taxa. Se você não se inscreveu em nada, desconfie.',
    emprestimo: 'Empréstimo de verdade nunca pede pagamento antecipado. Procure seu banco diretamente.',
    vaga: 'Não pague nada para conseguir emprego. Pesquise a empresa no Reclame Aqui antes de mandar documentos.',
    ameaca: 'Órgão público não ameaça por mensagem com link. Confira digitando o site oficial, que sempre termina em .gov.br.',
    chantagem: 'Não pague e não responda. Essa mensagem é enviada para milhares de pessoas ao mesmo tempo.',
    link: 'Não clique. Para conferir, digite você mesmo o endereço oficial da empresa no navegador.',
    geral: 'Na dúvida, não pague e não clique. Confirme por ligação com a pessoa ou a empresa, usando um número que você já conhece.'
  };

  // ---------- análise principal ----------
  function analisar(entrada) {
    var original = String(entrada || '').trim();
    var t = normalizar(original);

    if (t.length < 4) {
      return { nivel: 'vazio', pontos: 0, motivos: [], dicas: [], links: [] };
    }

    // só um telefone ou chave Pix, sem texto
    var soNumero = /^\+?[\d\s().-]{8,20}$/.test(original);
    var soChaveAleatoria = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(original);
    var soEmail = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(original);
    if (soNumero || soChaveAleatoria || soEmail) {
      return {
        nivel: 'contato', pontos: 0, motivos: [], links: [],
        dicas: [
          'Ainda não temos uma lista de números e chaves Pix denunciados. Ela está sendo montada.',
          'Antes de pagar um Pix, confira o nome que aparece na tela do banco. Se for de outra pessoa ou empresa, pare.',
          'Para checar a mensagem inteira, cole o texto que recebeu junto com o número.'
        ]
      };
    }

    var motivos = [];
    var cats = {};
    function marca(peso, cat, texto, id) {
      motivos.push({ peso: peso, cat: cat, texto: texto, id: id || cat });
      cats[cat] = (cats[cat] || 0) + peso;
    }

    var bateu = {};
    REGRAS.forEach(function (r) {
      var alvo = r.prepara ? r.prepara(t) : t;
      for (var i = 0; i < r.re.length; i++) {
        if (r.re[i].test(alvo)) {
          bateu[r.id] = true;
          marca(r.peso, r.cat, r.texto, r.id);
          return;
        }
      }
    });

    var pedeDinheiro = PEDIDO_DINHEIRO.test(t);
    var pedeClique = LINK_PALAVRA.test(t);

    // links
    var links = extrairLinks(original);
    var linkRuim = false;
    var oficiais = [];
    var linksAnalisados = links.map(function (l) {
      var a = analisarLink(l);
      if (a.oficial) oficiais.push(a.oficial);
      a.sinais.forEach(function (s) { linkRuim = true; marca(s.peso, s.cat, s.texto, 'link'); });
      return { endereco: l.host, oficial: a.oficial, suspeito: a.sinais.length > 0 };
    });
    var temLinkNaoOficial = linksAnalisados.some(function (l) { return !l.oficial; });
    // "clique/acesse" só pesa se a mensagem não trouxer apenas links oficiais
    var cliqueSuspeito = temLinkNaoOficial || (pedeClique && !oficiais.length);

    // e-mails gratuitos se passando por empresa
    var emails = extrairEmails(original);
    var falaDeEmpresa = /(banco|caixa|itau|bradesco|santander|nubank|correios|receita|inss|detran|governo|gov|serasa|central|suporte|atendimento|seguranca)/.test(t);
    emails.forEach(function (e) {
      if (EMAIL_GRATIS.indexOf(e.dominio) !== -1 && falaDeEmpresa) {
        marca(25, 'link', 'Diz ser de uma empresa ou órgão, mas usa e-mail gratuito (' + e.dominio + ').', 'email');
      }
    });

    // combinações que tornam o golpe quase certo
    if (bateu.numeroNovo && pedeDinheiro) marca(30, 'parente', 'Diz que trocou de número e, na mesma conversa, pede dinheiro.', 'combo-parente');
    else if (bateu.numeroNovo && /(favor|ajuda|preciso|emergencia|aperto)/.test(t)) marca(15, 'parente', 'Diz que trocou de número e já pede um favor.', 'combo-parente2');
    // ligar para o número do verso do cartão é o conselho certo, não o golpe
    var mandaLigar = /(ligue|ligar|liga|disque|entre em contato|responda|digite|tecle|0800|4004|3003)/.test(t) && !/(verso|atras) do (seu )?cartao/.test(t);
    if (bateu.central && (mandaLigar || links.length)) {
      marca(25, 'central', 'Manda você ligar para um número ou clicar num link que ela mesma passou.', 'combo-central');
    }
    if (bateu.valores && cliqueSuspeito) marca(20, 'valores', 'Oferece dinheiro a receber por um link que não é o oficial.', 'combo-valores');
    if (bateu.entrega && (cliqueSuspeito || pedeDinheiro)) marca(20, 'entrega', 'Pede pagamento ou clique para liberar a entrega.', 'combo-entrega');
    if (bateu.premio && (/(frete|taxa|pix|resgat|retir)/.test(t) || temLinkNaoOficial)) marca(25, 'premio', 'Pede frete, taxa ou clique para você receber o prêmio.', 'combo-premio');
    if (bateu.emprestimo && /(taxa|antecipad|deposito|seguro|pagar|pagamento|boleto)/.test(t)) marca(35, 'emprestimo', 'Pede pagamento antes de liberar o empréstimo.', 'combo-emprestimo');
    if (bateu.ameaca && cliqueSuspeito) marca(15, 'ameaca', 'Usa a ameaça para fazer você clicar num link.', 'combo-ameaca');
    if (bateu.urgencia && pedeDinheiro) marca(10, 'geral', 'Junta pressa com pedido de dinheiro.', 'combo-pressa');
    if (linkRuim && Object.keys(cats).some(function (c) { return c !== 'link' && c !== 'geral'; })) {
      marca(10, 'link', 'Junta uma história suspeita com um link suspeito.', 'combo-link');
    }
    if (links.length && !linkRuim && temLinkNaoOficial && Object.keys(cats).length) {
      marca(5, 'link', 'Pede para você abrir um link.', 'link-generico');
    }
    if (pedeDinheiro && !motivos.length) {
      // só um pedido de dinheiro, sem nenhum outro sinal: comum entre amigos
      marca(8, 'geral', 'Pede dinheiro ou Pix. Confirme se é mesmo quem você pensa.', 'dinheiro');
    }

    var pontos = motivos.reduce(function (s, m) { return s + m.peso; }, 0);
    var nivel = pontos >= 55 ? 'golpe' : pontos >= 25 ? 'suspeito' : 'ok';

    // categoria principal: a história do golpe (parente, entrega...) vale mais que "link" ou "geral"
    var principal = null;
    var historias = Object.keys(cats).filter(function (c) { return c !== 'link' && c !== 'geral'; });
    var candidatas = historias.length ? historias : Object.keys(cats).filter(function (c) { return c !== 'geral'; });
    if (!candidatas.length) candidatas = Object.keys(cats);
    candidatas.forEach(function (c) {
      if (!principal || cats[c] > cats[principal]) principal = c;
    });

    // motivos para mostrar: sem combinações repetidas, do mais forte ao mais fraco
    var mostrar = motivos.slice().sort(function (a, b) { return b.peso - a.peso; });

    var dicas = [];
    if (nivel !== 'ok') {
      if (principal && DICAS[principal]) dicas.push(DICAS[principal]);
      Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).forEach(function (c) {
        if (dicas.length < 3 && DICAS[c] && dicas.indexOf(DICAS[c]) === -1 && c !== 'geral') dicas.push(DICAS[c]);
      });
      if (dicas.length < 3) dicas.push(DICAS.geral);
    } else {
      if (pedeDinheiro) dicas.push('Antes de pagar um Pix, confira o nome que aparece na tela do banco.');
      if (oficiais.length && !temLinkNaoOficial) dicas.push('O link aponta para o site oficial de ' + oficiais[0] + '. Mesmo assim, prefira abrir o aplicativo da empresa.');
      dicas.push(DICAS.geral);
    }

    return {
      nivel: nivel,
      pontos: pontos,
      categoria: principal,
      motivos: mostrar,
      dicas: dicas,
      links: linksAnalisados
    };
  }

  var api = { analisar: analisar, normalizar: normalizar, extrairLinks: extrairLinks, versao: '0.3.0' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.EGolpe = api;
})(typeof window !== 'undefined' ? window : this);
