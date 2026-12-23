package com.egolpe.motor

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

/**
 * Confere que o motor Kotlin responde exatamente igual ao motor.js do site.
 * paridade.json é gerado com: node egolpe/gerar-paridade.js
 */
class MotorParidadeTest {

    private fun lista(a: JSONArray?) = (0 until (a?.length() ?: 0)).map { a!!.get(it) }

    @Test
    fun respondeIgualAoMotorDoSite() {
        val texto = javaClass.getResource("/paridade.json")!!.readText()
        val itens = JSONArray(texto)
        val diferencas = mutableListOf<String>()
        for (i in 0 until itens.length()) {
            val item = itens.getJSONObject(i)
            val msg = item.getString("texto")
            val js = item.getJSONObject("resultado")
            val kt = Motor.analisar(msg)
            val esperado = listOf(
                js.getString("nivel"),
                js.getInt("pontos"),
                js.optString("categoria").takeIf { js.has("categoria") && !js.isNull("categoria") },
                lista(js.optJSONArray("motivos")).map { (it as JSONObject).let { m -> listOf(m.getInt("peso"), m.getString("cat"), m.getString("texto"), m.getString("id")) } },
                lista(js.optJSONArray("dicas")).map { it as String },
                lista(js.optJSONArray("links")).map { (it as JSONObject).let { l -> listOf(l.getString("endereco"), l.optString("oficial").takeIf { !l.isNull("oficial") }, l.getBoolean("suspeito")) } },
            )
            val obtido = listOf(
                kt.nivel.valor,
                kt.pontos,
                kt.categoria,
                kt.motivos.map { listOf(it.peso, it.cat, it.texto, it.id) },
                kt.dicas,
                kt.links.map { listOf(it.endereco, it.oficial, it.suspeito) },
            )
            if (esperado != obtido) diferencas += "\"$msg\"\n  site: $esperado\n  app:  $obtido"
        }
        assertEquals("Mensagens com resposta diferente do site:\n" + diferencas.joinToString("\n"), 0, diferencas.size)
    }

    @Test
    fun acertaOsCasosDeTeste() {
        val arquivo = File(System.getProperty("egolpe.casos") ?: error("propriedade egolpe.casos não definida"))
        val casos = JSONArray(arquivo.readText())
        val falhas = mutableListOf<String>()
        for (i in 0 until casos.length()) {
            val c = casos.getJSONObject(i)
            val r = Motor.analisar(c.getString("texto"))
            if (r.nivel.valor != c.getString("esperado")) falhas += "${c.getString("nome")}: esperado ${c.getString("esperado")}, deu ${r.nivel.valor} (${r.pontos})"
        }
        assertEquals(falhas.joinToString("\n"), 0, falhas.size)
    }
}
