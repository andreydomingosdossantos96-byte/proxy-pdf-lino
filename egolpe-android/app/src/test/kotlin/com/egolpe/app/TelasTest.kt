package com.egolpe.app

import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.runtime.Composable
import app.cash.paparazzi.DeviceConfig
import app.cash.paparazzi.Paparazzi
import com.egolpe.app.dados.Alerta
import com.egolpe.app.dados.Contagem
import com.egolpe.app.ui.comp.Aba
import com.egolpe.app.ui.tema.TemaEGolpe
import com.egolpe.app.ui.telas.Entrada
import com.egolpe.app.ui.telas.EstadoAjustes
import com.egolpe.app.ui.telas.EstadoInicio
import com.egolpe.app.ui.telas.EstadoPermissoes
import com.egolpe.app.ui.telas.Principal
import com.egolpe.app.ui.telas.TelaAjustes
import com.egolpe.app.ui.telas.TelaBoasVindas
import com.egolpe.app.ui.telas.TelaInicio
import com.egolpe.app.ui.telas.TelaPermissoes
import com.egolpe.app.ui.telas.TelaResultado
import com.egolpe.app.ui.telas.TelaVerificar
import com.egolpe.motor.Motor
import org.junit.Rule
import org.junit.Test
import java.time.LocalDate
import java.time.ZoneId

/**
 * Desenha cada tela no computador, sem celular, com o mesmo motor de desenho do Android Studio.
 * Gravar as imagens:  ./gradlew :app:recordPaparazziDebug   (ficam em app/src/test/snapshots/images/)
 * Conferir se mudou:  ./gradlew :app:verifyPaparazziDebug
 */
class TelasTest {
    @get:Rule
    val paparazzi = Paparazzi(deviceConfig = CELULAR, maxPercentDifference = 0.1)

    private fun foto(nome: String, altura: Int = CELULAR.screenHeight, fonte: Float = 1f, conteudo: @Composable () -> Unit) {
        paparazzi.unsafeUpdateConfig(CELULAR.copy(screenHeight = altura, fontScale = fonte))
        paparazzi.snapshot(nome) { TemaEGolpe { conteudo() } }
    }

    private val golpe = "Oi mãe, troquei de número, salva esse aqui. Tô num aperto, preciso pagar um boleto hoje. Consegue me fazer um pix de 850? Amanhã te devolvo"
    private val suspeito = "Seu CPF está pendente. Regularize hoje para evitar o bloqueio."
    private val normal = "Oi! A reunião de amanhã foi para as 15h, tudo bem?"
    // hoje às 14h: os horários na imagem saem iguais em qualquer dia em que o teste rodar
    private val agora = LocalDate.now().atTime(14, 0).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()

    private fun alerta(texto: String, origem: String, remetente: String, minutosAtras: Long): Alerta {
        val r = Motor.analisar(texto)
        return Alerta(texto.hashCode().toString(), agora - minutosAtras * 60_000, origem, remetente, texto, r.nivel.valor, r.pontos, r.categoria)
    }

    @Test fun boasVindas() = foto("01-boas-vindas") { TelaBoasVindas {} }

    @Test fun permissoes() = foto("02-permissoes", altura = 3300) {
        TelaPermissoes(EstadoPermissoes(lerNotificacoes = false, avisos = true, androidNovo = true), {}, {}, {}, {})
    }

    @Test fun inicio() = foto("03-inicio", altura = 2340) {
        val lista = listOf(
            alerta(golpe, "WhatsApp", "+55 11 98765-4321", 12),
            alerta("CORREIOS: sua encomenda esta retida. Pague a taxa em correios-entrega.xyz", "SMS", "29120", 95),
            alerta(suspeito, "SMS", "28777", 300),
        )
        Principal(Aba.INICIO, {}) { TelaInicio(EstadoInicio(true, true, Contagem(128, 3), lista), {}, {}, {}) }
    }

    @Test fun inicioDesligado() = foto("03b-inicio-desligado", altura = 2340) {
        Principal(Aba.INICIO, {}) { TelaInicio(EstadoInicio(false, true, Contagem(0, 0), emptyList()), {}, {}, {}) }
    }

    @Test fun verificar() = foto("04-verificar") {
        Principal(Aba.VERIFICAR, {}) { TelaVerificar(TextFieldState("Seu Pix de R$ 1.200 foi bloqueado. Acesse bit.ly/pix-liberar para liberar"), {}, {}) }
    }

    @Test fun resultadoGolpe() = foto("05-resultado-golpe", altura = 4300) {
        TelaResultado(Entrada(golpe, "WhatsApp", "+55 11 98765-4321", agora), {}, {}, {})
    }

    @Test fun resultadoJaPaguei() = foto("06-resultado-ja-paguei", altura = 5000) {
        TelaResultado(Entrada(golpe), {}, {}, {}, jaPagueiAberto = true)
    }

    @Test fun resultadoSuspeito() = foto("07-resultado-suspeito", altura = 3300) {
        TelaResultado(Entrada(suspeito), {}, {}, {})
    }

    @Test fun resultadoLinkFalso() = foto("07b-resultado-link", altura = 4300) {
        TelaResultado(Entrada("Banco do Brasil: seu acesso foi bloqueado. Regularize em https://bb-seguranca-atualizacao.top/cliente"), {}, {}, {})
    }

    @Test fun resultadoNormal() = foto("08-resultado-normal") {
        TelaResultado(Entrada(normal), {}, {}, {})
    }

    @Test fun ajustes() = foto("09-ajustes", altura = 3000) {
        Principal(Aba.AJUSTES, {}) { TelaAjustes(EstadoAjustes(true, false, true, "0.1.0"), {}, {}, {}, {}, {}) }
    }

    /** Fonte do sistema no dobro (muitos idosos usam assim): nada pode sumir ou ficar cortado. */
    @Test fun fonteGigante() = foto("10-fonte-gigante", fonte = 2f) {
        TelaResultado(Entrada(golpe), {}, {}, {})
    }

    private companion object {
        // 1080 x 2340 a 420 dpi: celular Android comum (≈ 411 x 891 dp)
        val CELULAR = DeviceConfig.PIXEL_5
    }
}
