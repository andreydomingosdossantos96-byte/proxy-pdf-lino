package com.egolpe.app

import com.egolpe.app.vigia.Deduplicador
import com.egolpe.app.vigia.Extrator
import com.egolpe.app.vigia.Fontes
import com.egolpe.app.vigia.Leitura
import com.egolpe.app.vigia.Mensagem
import com.egolpe.app.vigia.Origem
import com.egolpe.motor.Motor
import com.egolpe.motor.Nivel
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class ExtratorTest {

    private fun zap(vararg msgs: Mensagem, titulo: String = "+55 11 98765-4321") =
        Leitura(pacote = "com.whatsapp", titulo = titulo, texto = msgs.last().texto, mensagens = msgs.toList())

    @Test
    fun reconheceOsAppsCertos() {
        assertEquals(Origem.WHATSAPP, Fontes.origem("com.whatsapp", null))
        assertEquals(Origem.WHATSAPP, Fontes.origem("com.whatsapp.w4b", null))
        assertEquals(Origem.SMS, Fontes.origem("com.google.android.apps.messaging", null))
        assertEquals(Origem.SMS, Fontes.origem("br.com.qualquer.sms", "br.com.qualquer.sms"))
        assertEquals(Origem.TELEGRAM, Fontes.origem("org.telegram.messenger", null))
        assertNull(Fontes.origem("com.instagram.android", "com.google.android.apps.messaging"))
        assertNull(Fontes.origem("com.nu.production", null))
    }

    @Test
    fun juntaAsMensagensSeguidasDaMesmaPessoa() {
        val e = Extrator.extrair(
            zap(
                Mensagem("+55 11 98765-4321", "Oi mãe, troquei de número", 1),
                Mensagem("+55 11 98765-4321", "salva esse aqui", 2),
                Mensagem("+55 11 98765-4321", "consegue me fazer um pix de 850?", 3),
            ),
        )
        assertNotNull(e)
        assertEquals("Oi mãe, troquei de número\nsalva esse aqui\nconsegue me fazer um pix de 850?", e!!.texto)
        assertEquals(3, e.chaves.size)
        // é exatamente o golpe que precisa das três mensagens juntas para ser pego
        assertEquals(Nivel.GOLPE, Motor.analisar(e.texto).nivel)
    }

    @Test
    fun numGrupoNaoMisturaPessoasDiferentes() {
        val e = Extrator.extrair(
            zap(
                Mensagem("Ana", "troquei de número, salva aí", 1),
                Mensagem("Bruno", "alguém faz um pix pro churrasco?", 2),
                titulo = "Família",
            ),
        )
        assertEquals("alguém faz um pix pro churrasco?", e!!.texto)
        assertEquals("Bruno", e.remetente)
    }

    @Test
    fun ignoraQuandoAUltimaMensagemEDaPropriaPessoa() {
        val e = Extrator.extrair(
            zap(
                Mensagem("Mãe", "me manda o código que chegou aí", 1),
                Mensagem(null, "que código?", 2),
            ),
        )
        assertNull(e)
    }

    @Test
    fun appQueNaoDizQuemMandouAindaFunciona() {
        val e = Extrator.extrair(zap(Mensagem(null, "Seu pacote está retido, pague a taxa", 1)))
        assertNotNull(e)
    }

    @Test
    fun usaNoMaximoCincoMensagens() {
        val msgs = (1..9).map { Mensagem("X", "mensagem $it", it.toLong()) }.toTypedArray()
        val e = Extrator.extrair(zap(*msgs))!!
        assertEquals(Extrator.JANELA, e.chaves.size)
        assertEquals("mensagem 5", e.texto.lines().first())
    }

    @Test
    fun smsSemEstiloDeConversaUsaOTextoGrande() {
        val e = Extrator.extrair(
            Leitura(
                pacote = "com.google.android.apps.messaging",
                titulo = "29120",
                texto = "CORREIOS: sua encomenda...",
                textoGrande = "CORREIOS: sua encomenda esta retida. Pague a taxa em correios-entrega.xyz",
            ),
        )!!
        assertEquals("CORREIOS: sua encomenda esta retida. Pague a taxa em correios-entrega.xyz", e.texto)
        assertEquals(Nivel.GOLPE, Motor.analisar(e.texto).nivel)
    }

    @Test
    fun ignoraResumosLigacoesENotificacoesFixas() {
        val base = Leitura(pacote = "com.whatsapp", titulo = "WhatsApp", texto = "5 mensagens de 3 conversas")
        assertNull(Extrator.extrair(base.copy(resumoDeGrupo = true)))
        assertNull(Extrator.extrair(base.copy(permanente = true)))
        assertNull(Extrator.extrair(base.copy(categoria = "call")))
        assertNull(Extrator.extrair(Leitura(pacote = "com.whatsapp", titulo = "x", texto = "   ")))
    }

    @Test
    fun naoAnalisaDuasVezesAMesmaMensagem() {
        val d = Deduplicador()
        val primeira = Extrator.extrair(zap(Mensagem("X", "oi", 1)))!!
        val segunda = Extrator.extrair(zap(Mensagem("X", "oi", 1), Mensagem("X", "tudo bem?", 2)))!!
        assertEquals(1, d.novas(primeira.chaves))
        assertEquals(0, d.novas(primeira.chaves))
        // o WhatsApp repete a anterior junto com a nova: só a nova conta
        assertEquals(1, d.novas(segunda.chaves))
    }

    @Test
    fun deduplicadorEsqueceAsMaisAntigas() {
        val d = Deduplicador(capacidade = 3)
        assertEquals(4, d.novas(listOf("a", "b", "c", "d")))
        assertEquals(1, d.novas(listOf("a")))
        assertEquals(0, d.novas(listOf("d")))
    }
}
