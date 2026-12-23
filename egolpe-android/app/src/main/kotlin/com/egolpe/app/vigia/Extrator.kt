package com.egolpe.app.vigia

/*
 * Regras para decidir QUAIS notificações ler e QUE texto analisar.
 * Este arquivo não usa nada do Android, para poder ser testado no computador (ExtratorTest).
 */

enum class Origem(val nome: String) { WHATSAPP("WhatsApp"), TELEGRAM("Telegram"), SMS("SMS") }

object Fontes {
    private val WHATSAPP = setOf("com.whatsapp", "com.whatsapp.w4b")
    private val TELEGRAM = setOf("org.telegram.messenger", "org.telegram.messenger.web")

    // apps de SMS mais comuns no Brasil; o app de SMS padrão do aparelho também conta
    private val SMS = setOf(
        "com.google.android.apps.messaging",
        "com.samsung.android.messaging",
        "com.android.mms",
        "com.android.messaging",
        "com.motorola.messaging",
        "com.oneplus.mms",
    )

    fun origem(pacote: String, smsPadrao: String?): Origem? = when {
        pacote in WHATSAPP -> Origem.WHATSAPP
        pacote in TELEGRAM -> Origem.TELEGRAM
        pacote == smsPadrao || pacote in SMS -> Origem.SMS
        else -> null
    }
}

/** Uma mensagem dentro de uma notificação de conversa. remetente nulo = a própria pessoa (resposta dela). */
data class Mensagem(val remetente: String?, val texto: String, val quando: Long)

/** O que interessa de uma notificação, já tirado do objeto do Android. */
data class Leitura(
    val pacote: String,
    val titulo: String? = null,
    val texto: String? = null,
    val textoGrande: String? = null,
    val linhas: List<String> = emptyList(),
    val mensagens: List<Mensagem> = emptyList(),
    val conversa: String? = null,
    val resumoDeGrupo: Boolean = false,
    val permanente: Boolean = false,
    val categoria: String? = null,
)

/** O texto que vai para o motor, e de quem veio. */
data class Extraido(
    val conversa: String,
    val remetente: String?,
    val texto: String,
    /** uma chave por mensagem, para não analisar a mesma mensagem duas vezes */
    val chaves: List<String>,
)

object Extrator {
    /** Quantas mensagens seguidas da mesma pessoa entram juntas na análise (o golpe costuma vir em partes). */
    const val JANELA = 5

    private val CATEGORIAS_IGNORADAS = setOf("call", "missed_call", "progress", "transport", "sys", "service", "status")

    fun extrair(l: Leitura): Extraido? {
        if (l.resumoDeGrupo || l.permanente) return null
        if (l.categoria in CATEGORIAS_IGNORADAS) return null
        val conversa = (l.conversa ?: l.titulo ?: l.pacote).trim()

        val msgs = l.mensagens.filter { it.texto.isNotBlank() }
        if (msgs.isNotEmpty()) {
            val ultima = msgs.last()
            // se a última mensagem é da própria pessoa (ela respondeu), não há nada novo para checar
            if (ultima.remetente == null && msgs.any { it.remetente != null }) return null
            // só as últimas mensagens seguidas da mesma pessoa: num grupo, não misturar o que cada um disse
            val daPessoa = msgs.takeLastWhile { it.remetente == ultima.remetente }.takeLast(JANELA)
            return Extraido(
                conversa = conversa,
                remetente = ultima.remetente ?: l.titulo,
                texto = daPessoa.joinToString("\n") { it.texto.trim() },
                chaves = daPessoa.map { chave(conversa, it.remetente, it.texto, it.quando) },
            )
        }

        val texto = listOfNotNull(l.textoGrande, l.texto).firstOrNull { it.isNotBlank() }
            ?: l.linhas.filter { it.isNotBlank() }.joinToString("\n").ifBlank { null }
            ?: return null
        return Extraido(conversa, l.titulo, texto.trim(), listOf(chave(conversa, l.titulo, texto, 0)))
    }

    private fun chave(conversa: String, remetente: String?, texto: String, quando: Long) =
        "$conversa\u0000${remetente.orEmpty()}\u0000${texto.trim()}\u0000$quando".hashCode().toString(36) + ":" + texto.length
}

/** Lembra as últimas mensagens já analisadas (o WhatsApp repete as anteriores a cada mensagem nova). */
class Deduplicador(private val capacidade: Int = 600) {
    private val vistas = object : LinkedHashMap<String, Unit>(64, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<String, Unit>?) = size > capacidade
    }

    /** Devolve quantas mensagens são novas e as marca como vistas. */
    @Synchronized
    fun novas(chaves: List<String>): Int {
        var n = 0
        for (c in chaves) if (vistas.put(c, Unit) == null) n++
        return n
    }
}
