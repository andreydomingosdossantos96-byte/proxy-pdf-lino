package com.egolpe.app.dados

import android.content.Context
import android.content.SharedPreferences
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.ZoneId

/**
 * Um alerta guardado no aparelho. O texto da mensagem só é guardado quando ela foi
 * marcada como golpe ou suspeita (para a pessoa poder ver o porquê depois).
 * Mensagens normais nunca são guardadas: só somamos 1 no contador do dia.
 */
data class Alerta(
    val id: String,
    val quando: Long,
    val origem: String,
    val remetente: String?,
    val texto: String,
    val nivel: String,
    val pontos: Int,
    val categoria: String?,
    val demonstracao: Boolean = false,
)

data class Contagem(val verificadas: Int, val alertas: Int)

/** Histórico local (SharedPreferences privadas do app, fora de qualquer backup). */
class Historico private constructor(ctx: Context) {
    private val prefs: SharedPreferences = ctx.getSharedPreferences("historico", Context.MODE_PRIVATE)
    private val _versao = MutableStateFlow(0)

    /** Muda a cada gravação, para a tela se atualizar sozinha. */
    val versao: StateFlow<Int> = _versao

    private fun hoje() = LocalDate.now(ZoneId.systemDefault()).toString()

    @Synchronized
    fun alertas(): List<Alerta> {
        val arr = runCatching { JSONArray(prefs.getString(CHAVE_ALERTAS, "[]")) }.getOrElse { JSONArray() }
        return (0 until arr.length()).mapNotNull { i -> runCatching { deJson(arr.getJSONObject(i)) }.getOrNull() }
    }

    fun alerta(id: String): Alerta? = alertas().firstOrNull { it.id == id }

    /** Já existe um alerta com este mesmo texto, da mesma conversa, nos últimos 30 minutos? */
    fun repetido(remetente: String?, texto: String, agora: Long): Boolean =
        alertas().any { it.remetente == remetente && it.texto == texto && agora - it.quando < 30 * 60_000L }

    @Synchronized
    fun adicionar(a: Alerta) {
        val lista = listOf(a) + alertas().filter { it.id != a.id }
        val arr = JSONArray()
        lista.take(MAXIMO).forEach { arr.put(paraJson(it)) }
        val ed = prefs.edit().putString(CHAVE_ALERTAS, arr.toString())
        if (!a.demonstracao) somarHoje(ed, 0, 1)
        ed.apply()
        _versao.value++
    }

    @Synchronized
    fun contarVerificadas(n: Int) {
        if (n <= 0) return
        val ed = prefs.edit()
        somarHoje(ed, n, 0)
        ed.apply()
        _versao.value++
    }

    private fun somarHoje(ed: SharedPreferences.Editor, verificadas: Int, alertas: Int) {
        val c = contagemHoje()
        ed.putString(CHAVE_DIA, hoje())
            .putInt(CHAVE_VERIFICADAS, c.verificadas + verificadas)
            .putInt(CHAVE_ALERTAS_DIA, c.alertas + alertas)
    }

    @Synchronized
    fun contagemHoje(): Contagem =
        if (prefs.getString(CHAVE_DIA, null) != hoje()) Contagem(0, 0)
        else Contagem(prefs.getInt(CHAVE_VERIFICADAS, 0), prefs.getInt(CHAVE_ALERTAS_DIA, 0))

    @Synchronized
    fun apagarTudo() {
        prefs.edit().clear().apply()
        _versao.value++
    }

    private fun paraJson(a: Alerta) = JSONObject()
        .put("id", a.id).put("quando", a.quando).put("origem", a.origem)
        .put("remetente", a.remetente ?: JSONObject.NULL).put("texto", a.texto)
        .put("nivel", a.nivel).put("pontos", a.pontos)
        .put("categoria", a.categoria ?: JSONObject.NULL).put("demo", a.demonstracao)

    private fun deJson(o: JSONObject) = Alerta(
        id = o.getString("id"),
        quando = o.getLong("quando"),
        origem = o.getString("origem"),
        remetente = if (o.isNull("remetente")) null else o.getString("remetente"),
        texto = o.getString("texto"),
        nivel = o.getString("nivel"),
        pontos = o.getInt("pontos"),
        categoria = if (o.isNull("categoria")) null else o.getString("categoria"),
        demonstracao = o.optBoolean("demo", false),
    )

    companion object {
        private const val MAXIMO = 60
        private const val CHAVE_ALERTAS = "alertas"
        private const val CHAVE_DIA = "dia"
        private const val CHAVE_VERIFICADAS = "verificadas"
        private const val CHAVE_ALERTAS_DIA = "alertas_dia"

        @Volatile private var instancia: Historico? = null
        fun de(ctx: Context): Historico =
            instancia ?: synchronized(this) { instancia ?: Historico(ctx.applicationContext).also { instancia = it } }
    }
}

/** Preferências da pessoa. */
class Ajustes private constructor(ctx: Context) {
    private val prefs = ctx.getSharedPreferences("ajustes", Context.MODE_PRIVATE)
    private val _versao = MutableStateFlow(0)
    val versao: StateFlow<Int> = _versao

    var avisarSuspeitas: Boolean
        get() = prefs.getBoolean("avisar_suspeitas", true)
        set(v) { prefs.edit().putBoolean("avisar_suspeitas", v).apply(); _versao.value++ }

    var boasVindasVistas: Boolean
        get() = prefs.getBoolean("boas_vindas", false)
        set(v) { prefs.edit().putBoolean("boas_vindas", v).apply(); _versao.value++ }

    var pediuAvisos: Boolean
        get() = prefs.getBoolean("pediu_avisos", false)
        set(v) { prefs.edit().putBoolean("pediu_avisos", v).apply() }

    companion object {
        @Volatile private var instancia: Ajustes? = null
        fun de(ctx: Context): Ajustes =
            instancia ?: synchronized(this) { instancia ?: Ajustes(ctx.applicationContext).also { instancia = it } }
    }
}
