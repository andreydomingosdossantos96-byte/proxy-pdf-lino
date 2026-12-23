package com.egolpe.motor

import java.text.Normalizer

/*
 * É Golpe? — motor de detecção, versão Kotlin.
 *
 * É uma tradução linha a linha de egolpe/motor.js (o motor do site).
 * Os dois precisam responder igual: o teste MotorParidadeTest compara as respostas
 * com egolpe-android/motor/src/test/resources/paridade.json, que é gerado pelo motor.js
 * (node egolpe/gerar-paridade.js). Mudou um, mude o outro e gere o arquivo de novo.
 *
 * Roda no próprio aparelho: nenhuma mensagem sai do celular.
 */

enum class Nivel(val valor: String) {
    VAZIO("vazio"), CONTATO("contato"), OK("ok"), SUSPEITO("suspeito"), GOLPE("golpe");

    companion object {
        fun de(valor: String): Nivel = entries.first { it.valor == valor }
    }
}

data class Motivo(val peso: Int, val cat: String, val texto: String, val id: String)

data class LinkAnalisado(val endereco: String, val oficial: String?, val suspeito: Boolean)

data class Resultado(
    val nivel: Nivel,
    val pontos: Int,
    val categoria: String?,
    val motivos: List<Motivo>,
    val dicas: List<String>,
    val links: List<LinkAnalisado>,
)

object Motor {
    const val VERSAO = "0.3.0"

    // espaços que o JavaScript entende como \s (o \s do Java só pega os de ASCII)
    private const val ESPACOS = "\\s\\u00A0\\u1680\\u2000-\\u200A\\u2028\\u2029\\u202F\\u205F\\u3000\\uFEFF"

    private fun re(padrao: String) = Regex(padrao)
    private fun rei(padrao: String) = Regex(padrao, RegexOption.IGNORE_CASE)

    // ---------- utilidades ----------
    private val ACENTOS = re("[\\u0300-\\u036f]")
    private val ASPAS = re("[\\u2018\\u2019\\u201C\\u201D]")
    private val VARIOS_ESPACOS = re("[$ESPACOS]+")

    fun normalizar(s: String?): String =
        Normalizer.normalize(s ?: "", Normalizer.Form.NFD)
            .replace(ACENTOS, "")
            .replace(ASPAS, "'")
            .lowercase()
            .replace(VARIOS_ESPACOS, " ")
            .trim(' ')

    private fun aparar(s: String): String = s.replace(re("^[$ESPACOS]+|[$ESPACOS]+$"), "")

    // ---------- links ----------
    private val TLD_SET = ("com br net org xyz top click online site shop live buzz icu info io co me ly gd cc tk ml ga cf gq app link store vip club " +
        "cfd sbs rest lol monster pro biz us ru cn in tv ws today life world digital tech website space fun work win bid cyou " +
        "page dev ai mx ar pt es uk de fr it eu org gov edu mobi tel asia one email support help services center agency news").split(" ").toSet()

    private val TLD_SUSPEITO = ("xyz top click online site shop live buzz icu monster cfd sbs rest lol tk ml ga cf gq vip club work fun space website store bid win cyou support help services center email")
        .split(" ").toSet()

    private val ENCURTADORES = listOf(
        "bit.ly", "bitly.com", "tinyurl.com", "cutt.ly", "is.gd", "t.co", "rb.gy", "encurtador.com.br", "encurta.net",
        "tiny.cc", "ow.ly", "shorturl.at", "s.id", "abre.ai", "goo.su", "u.to", "t.ly", "v.gd", "clck.ru", "qrco.de", "l1nk.dev",
        "linktr.ee", "bre.is", "encr.pw", "migre.me", "short.gy", "shre.ink", "tny.im", "x.gd",
    )

    private class Marca(val nome: String, val oficiais: List<String>, val tokens: List<String>, val sub: Boolean)

    private val MARCAS = listOf(
        Marca("Caixa", listOf("caixa.gov.br"), listOf("caixa", "caixatem", "caixagov"), false),
        Marca("Banco do Brasil", listOf("bb.com.br"), listOf("bancodobrasil"), true),
        // "bb" só vale como palavra inteira do endereço (bb-seguranca.top), nunca dentro de outra (hobby.com)
        Marca("Banco do Brasil", listOf("bb.com.br"), listOf("bb"), false),
        Marca("Itaú", listOf("itau.com.br", "itau.com"), listOf("itau"), true),
        Marca("Bradesco", listOf("bradesco.com.br", "bradesco"), listOf("bradesco"), true),
        Marca("Santander", listOf("santander.com.br", "santander.com"), listOf("santander"), true),
        Marca("Nubank", listOf("nubank.com.br", "nu.com.br"), listOf("nubank"), true),
        Marca("C6 Bank", listOf("c6bank.com.br"), listOf("c6bank"), true),
        Marca("Sicredi", listOf("sicredi.com.br"), listOf("sicredi"), true),
        Marca("Sicoob", listOf("sicoob.com.br"), listOf("sicoob"), true),
        Marca("PicPay", listOf("picpay.com", "picpay.com.br"), listOf("picpay"), true),
        Marca("Mercado Livre", listOf("mercadolivre.com.br", "mercadolivre.com", "mercadopago.com.br", "mercadopago.com", "mercadolibre.com"), listOf("mercadolivre", "mercado-livre", "mercadopago", "mercado-pago"), true),
        Marca("Correios", listOf("correios.com.br"), listOf("correios", "correio"), true),
        Marca("Serasa", listOf("serasa.com.br", "serasaexperian.com.br"), listOf("serasa"), true),
        Marca("Shopee", listOf("shopee.com.br", "shopee.com"), listOf("shopee"), true),
        Marca("Magalu", listOf("magazineluiza.com.br", "magalu.com", "magalu.com.br"), listOf("magalu", "magazineluiza"), true),
        Marca("Amazon", listOf("amazon.com.br", "amazon.com"), listOf("amazon"), true),
        Marca("Netflix", listOf("netflix.com"), listOf("netflix"), true),
        Marca("iFood", listOf("ifood.com.br"), listOf("ifood"), true),
        Marca("WhatsApp", listOf("whatsapp.com", "wa.me", "whatsapp.net"), listOf("whatsapp", "whats"), true),
        Marca("Detran", listOf("gov.br"), listOf("detran"), true),
        Marca("INSS", listOf("gov.br"), listOf("inss"), true),
        Marca("Receita Federal", listOf("gov.br"), listOf("receita", "receitafederal"), false),
        Marca("Pix / Banco Central", listOf("bcb.gov.br"), listOf("pix", "bacen", "bancocentral"), false),
        Marca("Governo Federal", listOf("gov.br"), listOf("gov", "govbr", "gov-br"), false),
    )

    private val EMAIL_GRATIS = listOf("gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "yahoo.com.br", "bol.com.br", "uol.com.br", "live.com", "icloud.com", "protonmail.com")

    private fun dominioTermina(host: String, d: String) = host == d || host.endsWith(".$d")

    private class Link(
        val bruto: String,
        val host: String,
        val tld: String,
        val temProto: Boolean,
        val ip: Boolean = false,
        val disfarce: String? = null,
    )

    private val RE_LINK = rei("((?:https?://)?(?:www\\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z]{2,24}(?::\\d{2,5})?(?:/[^$ESPACOS<>\"')\\]]*)?)")
    private val RE_IP = rei("https?://(\\d{1,3}(?:\\.\\d{1,3}){3})(?::\\d+)?[^$ESPACOS]*")
    private val RE_PROTO = rei("^https?://")
    private val RE_SO_HOST_COM_PROTO = rei("^https?://[^/]+$")
    private val RE_DISFARCE = rei("https?://([^$ESPACOS@/]+)@$")
    private val RE_FIM_HOST = re("[/:?#]")
    private val RE_SO_DIGITOS = re("^\\d+$")

    private fun extrairLinks(original: String): List<Link> {
        val texto = original
        val achados = mutableListOf<Link>()
        for (m in RE_LINK.findAll(texto)) {
            val bruto = m.groupValues[1]
            val antes = if (m.range.first > 0) texto[m.range.first - 1] else null
            val fim = m.range.first + bruto.length
            val depois = if (fim < texto.length) texto[fim] else null
            var disfarce: String? = null
            // truque do "@": em https://banco.com.br@site-falso.xyz o site de verdade é o que vem depois do @
            if (depois == '@' && RE_SO_HOST_COM_PROTO.containsMatchIn(bruto)) continue
            if (antes == '@') {
                val falso = RE_DISFARCE.find(texto.substring(0, m.range.first)) ?: continue // é e-mail, tratado à parte
                disfarce = falso.groupValues[1].lowercase().replace(re("^www\\."), "")
            }
            val semProto = bruto.replace(RE_PROTO, "")
            val host = semProto.split(RE_FIM_HOST)[0].lowercase().replace(re("^www\\."), "").replace(re("\\.$"), "")
            val partes = host.split(".")
            val tld = partes.last()
            val temProto = disfarce != null || RE_PROTO.containsMatchIn(bruto)
            if (!temProto && tld !in TLD_SET) continue
            if (RE_SO_DIGITOS.matches(partes[0]) && partes.size < 4) continue // valores como 1.500
            achados.add(Link(bruto, host, tld, temProto, disfarce = disfarce))
        }
        for (m in RE_IP.findAll(texto)) {
            achados.add(Link(m.value, m.groupValues[1], "", temProto = true, ip = true))
        }
        // remove repetidos
        val vistos = HashSet<String>()
        return achados.filter { vistos.add(it.host + it.bruto) }
    }

    private class Email(val dominio: String)

    private val RE_EMAIL = rei("[a-z0-9._%+-]+@([a-z0-9.-]+\\.[a-z]{2,})")

    private fun extrairEmails(original: String) = RE_EMAIL.findAll(original).map { Email(it.groupValues[1].lowercase()) }.toList()

    private class Sinal(val peso: Int, val cat: String, val texto: String)
    private class AnaliseLink(val sinais: List<Sinal>, val oficial: String?)

    private fun analisarLink(l: Link): AnaliseLink {
        val sinais = mutableListOf<Sinal>()
        val host = l.host
        if (l.ip) {
            sinais.add(Sinal(30, "link", "O link é um endereço só de números ($host). Sites de verdade usam nome."))
            return AnaliseLink(sinais, null)
        }
        if (host.contains("xn--")) {
            sinais.add(Sinal(30, "link", "O endereço usa letras disfarçadas para imitar outro site."))
        }
        if (l.disfarce != null) {
            sinais.add(Sinal(55, "link", "O link tem um truque com \"@\": parece ser ${l.disfarce}, mas o site de verdade é $host."))
        }
        for (e in ENCURTADORES) {
            if (dominioTermina(host, e)) {
                sinais.add(Sinal(25, "link", "É um link encurtado ($e): ele esconde para onde você vai de verdade."))
                break
            }
        }
        var oficial: String? = null
        val toks = host.split(re("[.-]"))
        val hostSemPontos = host.replace(re("[.-]"), "")
        for (mk in MARCAS) {
            val ehOficial = mk.oficiais.any { dominioTermina(host, it) }
            val usaMarca = mk.tokens.any { t -> t in toks || (mk.sub && hostSemPontos.contains(t.replace("-", ""))) }
            if (!usaMarca) continue
            if (ehOficial) { oficial = mk.nome; continue }
            if (mk.nome == "Governo Federal") {
                sinais.add(Sinal(55, "link", "O link finge ser do governo, mas sites do governo sempre terminam em .gov.br (este é $host)."))
            } else {
                sinais.add(Sinal(55, "link", "O link usa o nome ${mk.nome}, mas não é o site oficial (${mk.oficiais[0]}). Este é $host."))
            }
            break
        }
        if (oficial == null && l.tld in TLD_SUSPEITO) {
            sinais.add(Sinal(20, "link", "O site termina em \".${l.tld}\", final muito usado por sites de golpe."))
        }
        if (oficial == null && host.count { it == '-' } >= 3) {
            sinais.add(Sinal(10, "link", "O endereço é longo e cheio de hífens, típico de site falso."))
        }
        return AnaliseLink(sinais, oficial)
    }

    // ---------- regras de texto ----------
    private val PEDIDO_DINHEIRO = re("\\b(pix|transfer\\w*|deposit\\w*|me empresta\\w*|emprest\\w* (um|uma|r\\$)|manda(r)? (um )?dinheiro|pagar (um |uma |o |a )?(boleto|conta)|faz(er)? (um |uma )?(pix|transferencia)|chave pix|consegue me (mandar|passar|fazer|arrumar))")
    private val LINK_PALAVRA = re("(clique|clica|acesse|acessa|entre (no|pelo) link|link abaixo|no link|pelo link)")

    private class Regra(
        val id: String,
        val cat: String,
        val peso: Int,
        val re: List<Regex>,
        val texto: String,
        val prepara: ((String) -> String)? = null,
    )

    private val REGRAS = listOf(
        Regra(
            "taxa", "taxa", 60,
            listOf(
                re("\\b(taxa|tarifa|pagamento|pagar|deposito|deposite|custo)\\b[^.!?\\n]{0,60}\\b(liberar|liberacao|desbloque\\w*|resgat\\w*|sacar|saque|liberad\\w*|receber (o|seu|sua|os|as)|antecipad\\w*)"),
                re("\\b(liberar|liberacao|desbloque\\w*|resgat\\w*|saque|sacar|receber)\\b[^.!?\\n]{0,60}\\b(taxa|tarifa)\\b"),
            ),
            "Pede uma taxa para liberar dinheiro. Ninguém cobra taxa para liberar dinheiro que é seu.",
        ),
        Regra(
            "codigo", "codigo", 65,
            listOf(
                re("(me (passa|passar|manda|mandar|envia|enviar|informa|informar|fala|falar|diz|dizer)|pode (me )?(passar|mandar|enviar|informar|confirmar|falar)|poderia (me )?(passar|mandar|enviar|informar|confirmar|falar)|passe|envie|informe|repasse)[^.!?\\n]{0,40}\\bcodigo"),
                re("\\bcodigo\\b[^.!?\\n]{0,60}(me (passa|manda|envia|informa|fala|diz)|poderia (me )?(passar|mandar|enviar|informar|confirmar|falar)|pode (me )?(passar|mandar|enviar|informar|confirmar|falar)|repassar|confirmar (pra|para|com) (mim|nos|a gente))"),
                re("\\bcodigo\\b[^.!?\\n]{0,40}que (te )?(chegou|enviamos|foi enviado|vai chegar|voce recebeu|recebeu)[^.!?\\n]{0,40}(passa|manda|envia|informa|fala|diz|confirma)"),
            ),
            "Pede um código que chegou por SMS. Com esse código, o golpista rouba seu WhatsApp ou sua conta.",
            // tira avisos legítimos ("não informe este código") antes de procurar o pedido
            prepara = { t -> t.replace(re("(nao|nunca|jamais) (informe|compartilhe|passe|envie|repasse|forneca|mostre|fale)[^.!?\\n]*"), " ") },
        ),
        Regra(
            "dados", "dados", 60,
            listOf(re("(informe|informar|confirme|confirmar|digite|digitar|atualize|atualizar|passe|passar|envie|enviar|me (passa|manda|fala)|precisamos d[oa]s?)[^.!?\\n]{0,40}(senha|token|cvv|codigo de seguranca|dados do (seu )?cartao|numero do (seu )?cartao|assinatura eletronica)")),
            "Pede senha, token ou dados do cartão. Banco nunca pede isso por mensagem ou ligação.",
        ),
        Regra(
            "remoto", "remoto", 60,
            listOf(re("(anydesk|any desk|teamviewer|team viewer|rustdesk|acesso remoto|(baix\\w*|instal\\w*) (o |um |esse )?(app|aplicativo)[^.!?\\n]{0,30}(seguranca|suporte|protecao|atendimento))")),
            "Pede para instalar um aplicativo. Com ele, o golpista controla seu celular e sua conta.",
        ),
        Regra(
            "contaSegura", "central", 70,
            listOf(re("(conta (segura|de seguranca|protegida|transitoria|reserva|cofre)|transferi\\w* (o |todo o |seu )?(saldo|dinheiro|valores?) (para|pra)|proteger (o |seu |sua )?(saldo|dinheiro))")),
            "Pede para transferir seu dinheiro para uma \"conta segura\". Isso não existe: é o golpe da falsa central.",
        ),
        Regra(
            "central", "central", 30,
            listOf(re("(central de (seguranca|atendimento|fraudes?|prevencao)|setor de (seguranca|fraudes?|prevencao)|departamento de (seguranca|fraudes?)|(compra|transacao|movimentacao|transferencia|pix)s? (suspeita|nao reconhecida|atipica|nao autorizada)|tentativa de (acesso|invasao)|seu cartao foi (clonado|bloqueado)|sua conta (foi|sera|esta) (bloqueada|suspensa|invadida|comprometida|desativada)|(seu acesso|seu cadastro|sua chave pix|seu pix|seu token|seu aplicativo|seu app|sua senha)[^!?\\n]{0,30}? (foi|sera|esta|vai ser) (bloquead|suspens|desativad|restrit|cancelad|expirad)\\w*|caso nao (reconheca|tenha reconhecido)|se nao (reconhece|reconhecer))")),
            "Fala de compra suspeita ou conta bloqueada. É o começo do golpe da falsa central do banco.",
        ),
        Regra(
            "numeroNovo", "parente", 35,
            listOf(re("(troquei de (numero|celular|chip|zap|whats)|meu numero novo|(esse|este) (e|eh) (o )?meu (novo )?numero|meu (celular|telefone) (quebrou|caiu|foi roubado|estragou|molhou)|salv[ae] (esse|este|meu) (novo )?numero|(e|eh) meu novo numero|novo numero|numero novo|perdi meu (celular|chip)|to sem (celular|meu celular))")),
            "Diz que trocou de número. É o jeito clássico do golpe do falso parente começar.",
        ),
        Regra(
            "tarefa", "tarefa", 55,
            listOf(
                re("(curtir|curtindo|curtidas|avaliar|avaliando|avaliacoes|seguir perfis|assistir videos|assistindo videos|tarefas? (simples|online|diarias|faceis))[^.!?\\n]{0,80}(ganh\\w*|receb\\w*|renda|comiss\\w*|r\\$|reais|por dia|lucro)"),
                re("(ganh\\w*|renda extra|r\\$ ?\\d+)[^.!?\\n]{0,80}(curtir|curtindo|curtidas|avaliar|avaliando|seguir perfis|assistir|assistindo|tarefas?)"),
            ),
            "Promete dinheiro para curtir, avaliar ou fazer \"tarefas\". Depois pedem que você \"invista\" e somem.",
        ),
        Regra(
            "rendaFacil", "tarefa", 25,
            listOf(re("(renda extra|ganhe? (ate )?r\\$ ?[\\d.,]+ (por|ao|em) (dia|hora|semana)|trabalh\\w* (de|em) casa e ganh|sem experiencia[^.!?\\n]{0,40}ganh|dinheiro facil)")),
            "Promete dinheiro fácil e rápido.",
        ),
        Regra(
            "investimento", "investimento", 55,
            listOf(re("((rendimento|lucro|retorno|ganho)s? (garantid\\w*|certo|fixo)|\\d+ ?% (ao|por) (dia|semana)|dobr\\w* (o )?seu dinheiro|multiplic\\w* (o )?seu dinheiro|robo (de|do) (investimento|trade|cripto|apostas?)|sem risco[^.!?\\n]{0,40}(lucro|ganh|invest)|invista r\\$ ?[\\d.,]+[^.!?\\n]{0,60}(receba|ganhe|retorno|lucro)|receba r\\$ ?[\\d.,]+ em \\d+ ?(h|horas|dias))")),
            "Promete lucro garantido ou rápido. Investimento de verdade nunca garante lucro.",
        ),
        Regra(
            "valores", "valores", 25,
            listOf(re("(valores? a receber|dinheiro esquecido|valor(es)? esquecidos?|indenizacao|restituicao|ressarcimento|beneficio (liberado|disponivel|aprovado|bloqueado)|saque (liberado|disponivel|aprovado)|pis/?pasep|abono (salarial )?(liberado|disponivel)|fgts (liberado|disponivel))")),
            "Fala de dinheiro a receber ou benefício liberado, tema preferido dos golpistas.",
        ),
        Regra(
            "entrega", "entrega", 35,
            listOf(re("(correios|encomenda|pacote|objeto|remessa|entrega|pedido|rastreio)[^.!?\\n]{0,80}(taxa|tributa\\w*|retid\\w*|pendente|aguardando pagamento|nao (pode ser|foi|pode|sera) entregue|endereco (incompleto|incorreto)|reenvio|alfandega|desembaraco|imposto de importacao|bloquead\\w*|devolvid\\w*)")),
            "Diz que uma encomenda está retida ou com taxa pendente. Golpe muito comum por SMS.",
        ),
        Regra(
            "premio", "premio", 30,
            listOf(re("(voce (foi )?(ganhou|sorteado|selecionado|contemplado)|parabens[^.!?\\n]{0,50}(ganhou|sorteado|selecionad|contemplad|premi)|premio (de|no valor)|foi sorteado|ganhador)")),
            "Diz que você ganhou um prêmio ou sorteio.",
        ),
        Regra(
            "emprestimo", "emprestimo", 25,
            listOf(re("(emprestimo|credito|financiamento)[^.!?\\n]{0,60}(aprovado|liberado|pre-? ?aprovado|sem consulta|negativad\\w*|disponivel)")),
            "Oferece empréstimo já aprovado, até para negativado.",
        ),
        Regra(
            "vaga", "vaga", 55,
            listOf(re("(vaga|emprego|contratacao|processo seletivo|home office)[^.!?\\n]{0,120}(taxa|curso obrigatorio|uniforme|deposito|kit (de trabalho|inicial))|(garantir|reservar|confirmar) (a |sua )?vaga[^.!?\\n]{0,60}(pagar|pagamento|pix|taxa|deposit)")),
            "Oferece vaga de emprego, mas pede pagamento. Empresa séria não cobra para contratar.",
        ),
        Regra(
            "ameaca", "ameaca", 30,
            listOf(re("(nome (sera|vai ser|esta sendo) (negativado|protestado|incluido)|cpf (sera |vai ser |esta |foi )?(bloqueado|suspenso|cancelado|irregular|pendente|negativado)|cnh (sera |vai ser |esta |foi )?(suspensa|bloqueada|cassada)|mandado de (prisao|busca)|processo (judicial )?contra voce|intimacao|ultimo aviso|aviso final|regularize (agora|hoje|imediatamente|ja)|evite (o |a )?(bloqueio|protesto|multa|suspensao|cancelamento))")),
            "Ameaça com bloqueio de CPF, CNH, protesto ou processo para te assustar.",
        ),
        Regra(
            "chantagem", "chantagem", 55,
            listOf(re("(videos? intimos?|fotos? intimas?|gravei voce|hackeei|invadi (seu|sua)|tenho acesso (ao|a) (seu|sua)|vou (divulgar|espalhar|mandar|enviar)[^.!?\\n]{0,30}(contatos|familia|amigos))")),
            "Ameaça espalhar fotos ou vídeos. É chantagem em massa: mandam a mesma mensagem para milhares de pessoas.",
        ),
        Regra(
            "urgencia", "geral", 12,
            listOf(re("(urgente|urgencia|imediatamente|agora mesmo|o quanto antes|ultimas? (horas|vagas|unidades)|so hoje|apenas hoje|expira (hoje|em)|em ate \\d+ ?(h|hs|horas|minutos)|prazo final|nao perca|corre que|o mais rapido)")),
            "Cria pressa (\"urgente\", \"só hoje\"). Golpista quer que você aja sem pensar.",
        ),
        Regra(
            "segredo", "geral", 15,
            listOf(re("(nao (conta|fala|comenta|diz)[^.!?\\n]{0,15}(pra|para) ninguem|nao (conta|fala|comenta) (pra|para) (o |a )?(mae|pai|vo|familia)|(e|eh) segredo|em sigilo)")),
            "Pede segredo. Isso serve para ninguém te alertar.",
        ),
        Regra(
            "saudacao", "geral", 6,
            listOf(re("(prezad[oa]\\(?a?\\)? cliente|car[oa]\\(?a?\\)? cliente|caro usuario|prezado usuario|caro\\(a\\)|cliente (especial|vip))")),
            "Começa com \"prezado cliente\", sem seu nome.",
        ),
    )

    private val DICAS = mapOf(
        "parente" to "Ligue para a pessoa no número antigo ou faça uma pergunta que só ela saberia responder. Não mande dinheiro antes de ouvir a voz dela.",
        "taxa" to "Não pague nada. Dinheiro que é seu não precisa de taxa para ser liberado.",
        "codigo" to "Nunca passe códigos que chegam por SMS. Ative a confirmação em duas etapas no WhatsApp: Configurações > Conta > Confirmação em duas etapas.",
        "dados" to "Não informe nada. Banco nunca pede senha, token ou dados do cartão por mensagem ou ligação.",
        "remoto" to "Não instale nenhum aplicativo que pedirem. Se já instalou, desligue a internet do celular e ligue para o seu banco.",
        "central" to "Não ligue para o número da mensagem e não clique no link. Ligue para o número que está atrás do seu cartão ou abra o aplicativo do banco.",
        "tarefa" to "Ninguém paga para você curtir vídeos. Os primeiros pagamentos pequenos são isca para você depositar dinheiro depois.",
        "investimento" to "Não existe lucro garantido. Antes de investir, confira se a empresa é autorizada no site da CVM (gov.br/cvm).",
        "valores" to "Consulte só no site oficial: valoresareceber.bcb.gov.br. O Banco Central não manda links e não cobra taxa.",
        "entrega" to "Não pague pelo link da mensagem. Para conferir uma encomenda, digite você mesmo o endereço oficial (correios.com.br) ou abra o app da loja.",
        "premio" to "Prêmio de verdade não cobra frete nem taxa. Se você não se inscreveu em nada, desconfie.",
        "emprestimo" to "Empréstimo de verdade nunca pede pagamento antecipado. Procure seu banco diretamente.",
        "vaga" to "Não pague nada para conseguir emprego. Pesquise a empresa no Reclame Aqui antes de mandar documentos.",
        "ameaca" to "Órgão público não ameaça por mensagem com link. Confira digitando o site oficial, que sempre termina em .gov.br.",
        "chantagem" to "Não pague e não responda. Essa mensagem é enviada para milhares de pessoas ao mesmo tempo.",
        "link" to "Não clique. Para conferir, digite você mesmo o endereço oficial da empresa no navegador.",
        "geral" to "Na dúvida, não pague e não clique. Confirme por ligação com a pessoa ou a empresa, usando um número que você já conhece.",
    )

    private val RE_SO_NUMERO = re("^\\+?[\\d$ESPACOS().-]{8,20}$")
    private val RE_SO_CHAVE = rei("^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$")
    private val RE_SO_EMAIL = rei("^[^$ESPACOS@]+@[^$ESPACOS@]+\\.[a-z]{2,}$")
    private val RE_FALA_EMPRESA = re("(banco|caixa|itau|bradesco|santander|nubank|correios|receita|inss|detran|governo|gov|serasa|central|suporte|atendimento|seguranca)")
    private val RE_FAVOR = re("(favor|ajuda|preciso|emergencia|aperto)")
    private val RE_LIGUE = re("(ligue|ligar|liga|disque|entre em contato|responda|digite|tecle|0800|4004|3003)")
    private val RE_VERSO_CARTAO = re("(verso|atras) do (seu )?cartao")
    private val RE_FRETE = re("(frete|taxa|pix|resgat|retir)")
    private val RE_PAGAR_ANTES = re("(taxa|antecipad|deposito|seguro|pagar|pagamento|boleto)")

    // ---------- análise principal ----------
    fun analisar(entrada: String?): Resultado {
        val original = aparar(entrada ?: "")
        val t = normalizar(original)

        if (t.length < 4) {
            return Resultado(Nivel.VAZIO, 0, null, emptyList(), emptyList(), emptyList())
        }

        // só um telefone ou chave Pix, sem texto
        val soNumero = RE_SO_NUMERO.containsMatchIn(original)
        val soChaveAleatoria = RE_SO_CHAVE.containsMatchIn(original)
        val soEmail = RE_SO_EMAIL.containsMatchIn(original)
        if (soNumero || soChaveAleatoria || soEmail) {
            return Resultado(
                Nivel.CONTATO, 0, null, emptyList(),
                listOf(
                    "Ainda não temos uma lista de números e chaves Pix denunciados. Ela está sendo montada.",
                    "Antes de pagar um Pix, confira o nome que aparece na tela do banco. Se for de outra pessoa ou empresa, pare.",
                    "Para checar a mensagem inteira, cole o texto que recebeu junto com o número.",
                ),
                emptyList(),
            )
        }

        val motivos = mutableListOf<Motivo>()
        val cats = LinkedHashMap<String, Int>()
        fun marca(peso: Int, cat: String, texto: String, id: String = cat) {
            motivos.add(Motivo(peso, cat, texto, id))
            cats[cat] = (cats[cat] ?: 0) + peso
        }

        val bateu = HashSet<String>()
        for (r in REGRAS) {
            val alvo = r.prepara?.invoke(t) ?: t
            if (r.re.any { it.containsMatchIn(alvo) }) {
                bateu.add(r.id)
                marca(r.peso, r.cat, r.texto, r.id)
            }
        }

        val pedeDinheiro = PEDIDO_DINHEIRO.containsMatchIn(t)
        val pedeClique = LINK_PALAVRA.containsMatchIn(t)

        // links
        val links = extrairLinks(original)
        var linkRuim = false
        val oficiais = mutableListOf<String>()
        val linksAnalisados = links.map { l ->
            val a = analisarLink(l)
            a.oficial?.let { oficiais.add(it) }
            for (s in a.sinais) { linkRuim = true; marca(s.peso, s.cat, s.texto, "link") }
            LinkAnalisado(l.host, a.oficial, a.sinais.isNotEmpty())
        }
        val temLinkNaoOficial = linksAnalisados.any { it.oficial == null }
        // "clique/acesse" só pesa se a mensagem não trouxer apenas links oficiais
        val cliqueSuspeito = temLinkNaoOficial || (pedeClique && oficiais.isEmpty())

        // e-mails gratuitos se passando por empresa
        val falaDeEmpresa = RE_FALA_EMPRESA.containsMatchIn(t)
        for (e in extrairEmails(original)) {
            if (e.dominio in EMAIL_GRATIS && falaDeEmpresa) {
                marca(25, "link", "Diz ser de uma empresa ou órgão, mas usa e-mail gratuito (${e.dominio}).", "email")
            }
        }

        // combinações que tornam o golpe quase certo
        if ("numeroNovo" in bateu && pedeDinheiro) marca(30, "parente", "Diz que trocou de número e, na mesma conversa, pede dinheiro.", "combo-parente")
        else if ("numeroNovo" in bateu && RE_FAVOR.containsMatchIn(t)) marca(15, "parente", "Diz que trocou de número e já pede um favor.", "combo-parente2")
        // ligar para o número do verso do cartão é o conselho certo, não o golpe
        val mandaLigar = RE_LIGUE.containsMatchIn(t) && !RE_VERSO_CARTAO.containsMatchIn(t)
        if ("central" in bateu && (mandaLigar || links.isNotEmpty())) {
            marca(25, "central", "Manda você ligar para um número ou clicar num link que ela mesma passou.", "combo-central")
        }
        if ("valores" in bateu && cliqueSuspeito) marca(20, "valores", "Oferece dinheiro a receber por um link que não é o oficial.", "combo-valores")
        if ("entrega" in bateu && (cliqueSuspeito || pedeDinheiro)) marca(20, "entrega", "Pede pagamento ou clique para liberar a entrega.", "combo-entrega")
        if ("premio" in bateu && (RE_FRETE.containsMatchIn(t) || temLinkNaoOficial)) marca(25, "premio", "Pede frete, taxa ou clique para você receber o prêmio.", "combo-premio")
        if ("emprestimo" in bateu && RE_PAGAR_ANTES.containsMatchIn(t)) marca(35, "emprestimo", "Pede pagamento antes de liberar o empréstimo.", "combo-emprestimo")
        if ("ameaca" in bateu && cliqueSuspeito) marca(15, "ameaca", "Usa a ameaça para fazer você clicar num link.", "combo-ameaca")
        if ("urgencia" in bateu && pedeDinheiro) marca(10, "geral", "Junta pressa com pedido de dinheiro.", "combo-pressa")
        if (linkRuim && cats.keys.any { it != "link" && it != "geral" }) {
            marca(10, "link", "Junta uma história suspeita com um link suspeito.", "combo-link")
        }
        if (links.isNotEmpty() && !linkRuim && temLinkNaoOficial && cats.isNotEmpty()) {
            marca(5, "link", "Pede para você abrir um link.", "link-generico")
        }
        if (pedeDinheiro && motivos.isEmpty()) {
            // só um pedido de dinheiro, sem nenhum outro sinal: comum entre amigos
            marca(8, "geral", "Pede dinheiro ou Pix. Confirme se é mesmo quem você pensa.", "dinheiro")
        }

        val pontos = motivos.sumOf { it.peso }
        val nivel = if (pontos >= 55) Nivel.GOLPE else if (pontos >= 25) Nivel.SUSPEITO else Nivel.OK

        // categoria principal: a história do golpe (parente, entrega...) vale mais que "link" ou "geral"
        var principal: String? = null
        val historias = cats.keys.filter { it != "link" && it != "geral" }
        var candidatas = if (historias.isNotEmpty()) historias else cats.keys.filter { it != "geral" }
        if (candidatas.isEmpty()) candidatas = cats.keys.toList()
        for (c in candidatas) {
            if (principal == null || cats.getValue(c) > cats.getValue(principal)) principal = c
        }

        // motivos para mostrar: do mais forte ao mais fraco
        val mostrar = motivos.sortedByDescending { it.peso }

        val dicas = mutableListOf<String>()
        if (nivel != Nivel.OK) {
            principal?.let { p -> DICAS[p]?.let { dicas.add(it) } }
            for (c in cats.keys.sortedByDescending { cats.getValue(it) }) {
                val d = DICAS[c]
                if (dicas.size < 3 && d != null && d !in dicas && c != "geral") dicas.add(d)
            }
            if (dicas.size < 3) dicas.add(DICAS.getValue("geral"))
        } else {
            if (pedeDinheiro) dicas.add("Antes de pagar um Pix, confira o nome que aparece na tela do banco.")
            if (oficiais.isNotEmpty() && !temLinkNaoOficial) dicas.add("O link aponta para o site oficial de ${oficiais[0]}. Mesmo assim, prefira abrir o aplicativo da empresa.")
            dicas.add(DICAS.getValue("geral"))
        }

        return Resultado(nivel, pontos, principal, mostrar, dicas, linksAnalisados)
    }
}
