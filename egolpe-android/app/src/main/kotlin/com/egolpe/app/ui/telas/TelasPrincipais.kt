package com.egolpe.app.ui.telas

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.input.TextFieldState
import androidx.compose.foundation.text.input.clearText
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.egolpe.app.dados.Alerta
import com.egolpe.app.dados.Contagem
import com.egolpe.app.ui.comp.Aba
import com.egolpe.app.ui.comp.BarraNavegacao
import com.egolpe.app.ui.comp.Botao
import com.egolpe.app.ui.comp.BotaoTexto
import com.egolpe.app.ui.comp.Cartao
import com.egolpe.app.ui.comp.ColunaRolavel
import com.egolpe.app.ui.comp.Interruptor
import com.egolpe.app.ui.comp.LinhaAlerta
import com.egolpe.app.ui.comp.LinhaOpcao
import com.egolpe.app.ui.comp.Orbe
import com.egolpe.app.ui.comp.Secao
import com.egolpe.app.ui.comp.TipoBotao
import com.egolpe.app.ui.tema.Cores
import com.egolpe.app.ui.tema.Icones
import com.egolpe.app.ui.tema.Tipos
import com.egolpe.motor.Motor

/** Estrutura das três abas: conteúdo em cima, barra de navegação embaixo. */
@Composable
fun Principal(aba: Aba, aoEscolher: (Aba) -> Unit, conteudo: @Composable () -> Unit) {
    Column(Modifier.fillMaxSize().background(Cores.FundoBase)) {
        Box(Modifier.weight(1f).fillMaxWidth()) { conteudo() }
        BarraNavegacao(aba, aoEscolher)
    }
}

data class EstadoInicio(
    val protecaoLigada: Boolean,
    val avisosLigados: Boolean,
    val contagem: Contagem,
    val alertas: List<Alerta>,
)

@Composable
fun TelaInicio(
    e: EstadoInicio,
    aoAtivar: () -> Unit,
    aoAbrirAlerta: (Alerta) -> Unit,
    aoVerExemplo: () -> Unit,
) {
    val tudoCerto = e.protecaoLigada && e.avisosLigados
    ColunaRolavel(Modifier.fillMaxSize().statusBarsPadding()) {
        Spacer(Modifier.height(12.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            EscudoMarca(tamanho = 28)
            Spacer(Modifier.width(10.dp))
            Text("É Golpe?", style = Tipos.TituloS, color = Cores.TextoPrimario)
        }
        Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
            Orbe(tudoCerto)
            Text(
                if (tudoCerto) "Proteção ativa" else "Proteção desligada",
                style = Tipos.DisplayL.copy(fontSize = Tipos.TituloM.fontSize * 1.2f, lineHeight = Tipos.TituloM.lineHeight * 1.2f),
                color = Cores.TextoPrimario,
                textAlign = TextAlign.Center,
                modifier = Modifier.semantics { heading() },
            )
            Spacer(Modifier.height(6.dp))
            Text(
                when {
                    tudoCerto -> "Conferindo o WhatsApp, o Telegram e o SMS"
                    !e.protecaoLigada -> "O app não está lendo as mensagens"
                    else -> "Os alertas estão bloqueados"
                },
                style = Tipos.CorpoM,
                color = Cores.TextoSecundario,
                textAlign = TextAlign.Center,
            )
            if (!tudoCerto) {
                Spacer(Modifier.height(16.dp))
                Botao("Ligar agora", aoAtivar, tipo = TipoBotao.MARCA)
            }
        }
        Spacer(Modifier.height(24.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Contador(e.contagem.verificadas, "verificadas hoje", Modifier.weight(1f))
            Contador(e.contagem.alertas, if (e.contagem.alertas == 1) "alerta hoje" else "alertas hoje", Modifier.weight(1f), destaque = e.contagem.alertas > 0)
        }
        Spacer(Modifier.height(28.dp))
        Secao("Últimos alertas")
        Spacer(Modifier.height(6.dp))
        if (e.alertas.isEmpty()) {
            Cartao(Modifier.fillMaxWidth().padding(top = 6.dp)) {
                Text("Nenhum alerta por enquanto", style = Tipos.TituloS, color = Cores.TextoPrimario)
                Spacer(Modifier.height(6.dp))
                Text(
                    "Quando chegar uma mensagem com cara de golpe, o aviso aparece no topo da tela e fica guardado aqui.",
                    style = Tipos.CorpoM,
                    color = Cores.TextoSecundario,
                )
                Spacer(Modifier.height(8.dp))
                BotaoTexto("Ver como é um alerta", aoVerExemplo, cor = Cores.Violeta)
            }
        } else {
            e.alertas.take(10).forEachIndexed { i, a ->
                if (i > 0) HorizontalDivider(color = Cores.LinhaSutil)
                LinhaAlerta(a, { aoAbrirAlerta(a) })
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}

@Composable
private fun Contador(n: Int, rotulo: String, modifier: Modifier = Modifier, destaque: Boolean = false) {
    Cartao(modifier, preenchimento = 18.dp) {
        Text("$n", style = Tipos.NumeroXL, color = if (destaque) Cores.Golpe else Cores.TextoPrimario)
        Spacer(Modifier.height(4.dp))
        Text(rotulo, style = Tipos.RotuloM, color = Cores.TextoSecundario)
    }
}

@Composable
fun TelaVerificar(
    campo: TextFieldState,
    aoColar: () -> Unit,
    aoVerificar: () -> Unit,
) {
    val texto = campo.text
    ColunaRolavel(Modifier.fillMaxSize().statusBarsPadding().imePadding()) {
        Spacer(Modifier.height(28.dp))
        Text("Recebeu algo estranho?", style = Tipos.DisplayL.copy(fontSize = Tipos.TituloM.fontSize * 1.25f, lineHeight = Tipos.TituloM.lineHeight * 1.25f), color = Cores.TextoPrimario, modifier = Modifier.semantics { heading() })
        Spacer(Modifier.height(10.dp))
        Text(
            "Cole aqui a mensagem, o link ou o e-mail. A análise é feita no seu celular.",
            style = Tipos.CorpoL,
            color = Cores.TextoSecundario,
        )
        Spacer(Modifier.height(20.dp))
        val forma = RoundedCornerShape(24.dp)
        Box(
            Modifier
                .fillMaxWidth()
                .heightIn(min = 200.dp)
                .clip(forma)
                .background(Cores.FundoSuperficie)
                .border(1.dp, Cores.LinhaForte, forma)
                .padding(20.dp),
        ) {
            if (texto.isEmpty()) {
                Text("Ex.: Oi mãe, troquei de número. Salva esse aqui...", style = Tipos.CorpoL, color = Cores.TextoTerciario)
            }
            BasicTextField(
                state = campo,
                textStyle = Tipos.CorpoL.copy(color = Cores.TextoPrimario),
                cursorBrush = SolidColor(Cores.Violeta),
                modifier = Modifier.fillMaxWidth().heightIn(min = 160.dp),
            )
        }
        Spacer(Modifier.height(12.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            Botao("Colar", aoColar, Modifier.weight(1f), tipo = TipoBotao.CONTORNO, icone = Icones.Prancheta)
            if (texto.isNotEmpty()) Botao("Limpar", { campo.clearText() }, Modifier.weight(1f), tipo = TipoBotao.CONTORNO, icone = Icones.Fechar)
        }
        Spacer(Modifier.weight(1f))
        Spacer(Modifier.height(24.dp))
        Botao("Verificar", aoVerificar, tipo = TipoBotao.PRIMARIO, icone = Icones.Lupa, ativo = texto.isNotBlank())
        Spacer(Modifier.height(12.dp))
        Text(
            "Dica: no WhatsApp, segure a mensagem, toque em ⋮ > Compartilhar e escolha \"Ver se é golpe\".",
            style = Tipos.RotuloM,
            color = Cores.TextoTerciario,
            textAlign = TextAlign.Center,
            modifier = Modifier.fillMaxWidth(),
        )
        Spacer(Modifier.height(20.dp))
    }
}

data class EstadoAjustes(
    val protecaoLigada: Boolean,
    val avisosLigados: Boolean,
    val avisarSuspeitas: Boolean,
    val versaoApp: String,
)

@Composable
fun TelaAjustes(
    e: EstadoAjustes,
    aoProtecao: () -> Unit,
    aoAvisos: () -> Unit,
    aoSuspeitas: (Boolean) -> Unit,
    aoVerExemplo: () -> Unit,
    aoApagar: () -> Unit,
) {
    var confirmar by remember { mutableStateOf(false) }
    ColunaRolavel(Modifier.fillMaxSize().statusBarsPadding()) {
        Spacer(Modifier.height(28.dp))
        Text("Ajustes", style = Tipos.DisplayL, color = Cores.TextoPrimario, modifier = Modifier.semantics { heading() })
        Spacer(Modifier.height(24.dp))

        Secao("Proteção")
        Spacer(Modifier.height(8.dp))
        Cartao(Modifier.fillMaxWidth(), preenchimento = 16.dp) {
            LinhaOpcao("Ler as notificações", if (e.protecaoLigada) "Ligado" else "Desligado: o app não vê as mensagens", Icones.Balao, aoTocar = aoProtecao) {
                Interruptor(e.protecaoLigada, { aoProtecao() })
            }
            HorizontalDivider(color = Cores.LinhaSutil)
            LinhaOpcao("Mostrar alertas", if (e.avisosLigados) "Ligado" else "Bloqueado nas configurações do Android", Icones.Sino, aoTocar = aoAvisos) {
                Interruptor(e.avisosLigados, { aoAvisos() })
            }
            HorizontalDivider(color = Cores.LinhaSutil)
            LinhaOpcao(
                "Avisar mensagens suspeitas",
                "Além dos golpes prováveis, avisar quando houver só alguns sinais.",
                Icones.Triangulo,
                aoTocar = { aoSuspeitas(!e.avisarSuspeitas) },
            ) { Interruptor(e.avisarSuspeitas, aoSuspeitas) }
            HorizontalDivider(color = Cores.LinhaSutil)
            LinhaOpcao("Ver como é um alerta", "Mostra um alerta de exemplo agora.", Icones.EscudoAlerta, aoTocar = aoVerExemplo) {
                Icon(Icones.SetaDireita, contentDescription = null, tint = Cores.TextoTerciario, modifier = Modifier.size(22.dp))
            }
        }
        Spacer(Modifier.height(24.dp))

        Secao("Privacidade")
        Spacer(Modifier.height(8.dp))
        Cartao(Modifier.fillMaxWidth()) {
            Text(
                "• O app não tem permissão de internet: nada sai do seu celular.\n" +
                    "• Só lê o texto que aparece na notificação do WhatsApp, do Telegram e do SMS. Não abre suas conversas.\n" +
                    "• Mensagens normais não são guardadas. Só as que viraram alerta ficam aqui, para você ver o porquê.",
                style = Tipos.CorpoM,
                color = Cores.TextoSecundario,
            )
            Spacer(Modifier.height(8.dp))
            BotaoTexto("Apagar histórico de alertas", { confirmar = true }, cor = Cores.Golpe)
        }
        Spacer(Modifier.height(24.dp))

        Secao("Sobre")
        Spacer(Modifier.height(8.dp))
        Text(
            "É Golpe? ${e.versaoApp} · motor de detecção ${Motor.VERSAO}\n" +
                "O app usa sinais comuns de golpe e pode errar, para mais ou para menos. Na dúvida, confirme por ligação com alguém de confiança.\n" +
                "Fontes Bricolage Grotesque e Figtree (SIL Open Font License). Ícones no estilo Lucide (ISC).",
            style = Tipos.RotuloM,
            color = Cores.TextoTerciario,
        )
        Spacer(Modifier.height(28.dp))
    }
    if (confirmar) {
        AlertDialog(
            onDismissRequest = { confirmar = false },
            containerColor = Cores.FundoElevado,
            title = { Text("Apagar histórico?", style = Tipos.TituloS, color = Cores.TextoPrimario) },
            text = { Text("Os alertas guardados e os contadores de hoje serão apagados.", style = Tipos.CorpoM, color = Cores.TextoSecundario) },
            confirmButton = { TextButton({ confirmar = false; aoApagar() }) { Text("Apagar", style = Tipos.RotuloM, color = Cores.Golpe) } },
            dismissButton = { TextButton({ confirmar = false }) { Text("Cancelar", style = Tipos.RotuloM, color = Cores.TextoPrimario) } },
        )
    }
}
