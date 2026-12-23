package com.egolpe.app

import com.egolpe.motor.Nivel
import com.egolpe.motor.Resultado

/** Textos que aparecem no alerta e nas telas, a partir do resultado do motor. */
object Textos {

    /** Nome do golpe, para frases como "Tem cara de golpe do falso parente". */
    private val NOMES = mapOf(
        "parente" to "do falso parente",
        "taxa" to "da taxa para liberar dinheiro",
        "codigo" to "do código do WhatsApp",
        "dados" to "do pedido de senha",
        "remoto" to "do aplicativo espião",
        "central" to "da falsa central do banco",
        "tarefa" to "das tarefas pagas",
        "investimento" to "do investimento milagroso",
        "valores" to "dos valores a receber",
        "entrega" to "da encomenda retida",
        "premio" to "do falso prêmio",
        "emprestimo" to "do empréstimo falso",
        "vaga" to "da vaga de emprego falsa",
        "ameaca" to "da ameaça falsa",
        "chantagem" to "da chantagem em massa",
        "link" to "do link falso",
    )

    /** Nome curto, para listas: "Falso parente". */
    private val ROTULOS = mapOf(
        "parente" to "Falso parente",
        "taxa" to "Taxa para liberar dinheiro",
        "codigo" to "Pedido de código",
        "dados" to "Pedido de senha",
        "remoto" to "Aplicativo espião",
        "central" to "Falsa central do banco",
        "tarefa" to "Tarefas pagas",
        "investimento" to "Investimento milagroso",
        "valores" to "Valores a receber",
        "entrega" to "Encomenda retida",
        "premio" to "Falso prêmio",
        "emprestimo" to "Empréstimo falso",
        "vaga" to "Vaga de emprego falsa",
        "ameaca" to "Ameaça falsa",
        "chantagem" to "Chantagem",
        "link" to "Link falso",
    )

    fun rotulo(categoria: String?): String = ROTULOS[categoria] ?: "Sinais de golpe"

    /** Título grande do veredito. */
    fun titulo(r: Resultado): String = titulo(r.nivel, r.categoria)

    fun titulo(nivel: Nivel, categoria: String?): String {
        val nome = NOMES[categoria]
        return when (nivel) {
            Nivel.GOLPE -> if (nome != null) "Pare. Tem cara de golpe $nome." else "Pare. Tem cara de golpe."
            Nivel.SUSPEITO -> if (nome != null) "Cuidado: pode ser o golpe $nome." else "Cuidado: mensagem suspeita."
            Nivel.OK -> "Não achei sinais de golpe."
            Nivel.CONTATO -> "Só o número não dá para checar."
            Nivel.VAZIO -> "Cole uma mensagem para checar."
        }
    }

    fun subtitulo(nivel: Nivel): String = when (nivel) {
        Nivel.GOLPE -> "Não pague, não clique e não passe nenhum código ou senha."
        Nivel.SUSPEITO -> "Encontrei sinais de alerta. Confirme por outro caminho antes de fazer qualquer coisa."
        Nivel.OK -> "Isso não garante que é seguro: golpes novos aparecem todo dia."
        Nivel.CONTATO -> "Cole a mensagem inteira que você recebeu para uma análise melhor."
        Nivel.VAZIO -> ""
    }

    fun risco(nivel: Nivel): String = when (nivel) {
        Nivel.GOLPE -> "Risco alto"
        Nivel.SUSPEITO -> "Risco médio"
        else -> "Risco baixo"
    }

    /** Divide "Primeira frase. Resto." em título e descrição. */
    fun dividir(motivo: String): Pair<String, String?> {
        val i = motivo.indexOf(". ")
        if (i < 0 || i > 90) return motivo to null
        return motivo.substring(0, i + 1) to motivo.substring(i + 2)
    }

    /** Mensagem pronta para mandar à família pelo botão "Avisar a família". */
    fun avisoFamilia(r: Resultado, texto: String): String {
        val trecho = texto.trim().let { if (it.length > 280) it.take(277) + "..." else it }
        val golpe = rotulo(r.categoria)
        return buildString {
            append("⚠️ Cuidado com este golpe ($golpe). Recebi esta mensagem:\n\n")
            append("\"").append(trecho).append("\"\n\n")
            append("Se receber algo parecido, não pague, não clique e não passe códigos. ")
            append("Na dúvida, me liga antes.")
        }
    }

    /** O que fazer se já caiu no golpe. Sem prazos exatos: as regras mudam e variam por banco. */
    val JA_PAGUEI = listOf(
        "Ligue agora para o seu banco, pelo número do cartão ou pelo app, e peça para contestar o Pix pelo MED (Mecanismo Especial de Devolução). Quanto antes, maior a chance de recuperar.",
        "Se passou senha, código ou instalou algum app: troque as senhas, desinstale o app e peça ao banco para bloquear o acesso.",
        "Registre um boletim de ocorrência. Na maioria dos estados dá para fazer pela internet, na Delegacia Virtual.",
        "Guarde prints da conversa, o número e o comprovante. O banco e a polícia vão pedir.",
    )
}
