package com.egolpe.app.ui.telas

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.egolpe.app.Textos
import com.egolpe.app.ui.comp.Botao
import com.egolpe.app.ui.comp.BotaoTexto
import com.egolpe.app.ui.comp.Cabecalho
import com.egolpe.app.ui.comp.Cartao
import com.egolpe.app.ui.comp.CartaoMotivo
import com.egolpe.app.ui.comp.ColunaRolavel
import com.egolpe.app.ui.comp.Medidor
import com.egolpe.app.ui.comp.Pilula
import com.egolpe.app.ui.comp.Secao
import com.egolpe.app.ui.comp.TipoBotao
import com.egolpe.app.ui.comp.quandoCurto
import com.egolpe.app.ui.tema.Cores
import com.egolpe.app.ui.tema.Icones
import com.egolpe.app.ui.tema.Tipos
import com.egolpe.motor.Motor
import com.egolpe.motor.Nivel

/** O que vai ser analisado e de onde veio (origem e remetente só existem quando veio de um alerta). */
data class Entrada(val texto: String, val origem: String? = null, val remetente: String? = null, val quando: Long? = null)

@Composable
fun TelaResultado(
    entrada: Entrada,
    aoVoltar: () -> Unit,
    aoAvisarFamilia: (String) -> Unit,
    aoVerificarOutra: () -> Unit,
    jaPagueiAberto: Boolean = false,
) {
    val r = remember(entrada.texto) { Motor.analisar(entrada.texto) }
    val nivel = r.nivel
    val cor = Cores.sinal(nivel)
    var jaPaguei by rememberSaveable { mutableStateOf(jaPagueiAberto) }
    val temRisco = nivel == Nivel.GOLPE || nivel == Nivel.SUSPEITO

    Box(
        Modifier
            .fillMaxSize()
            .background(Cores.FundoBase)
            .background(Brush.verticalGradient(0f to Cores.sinalFundo(nivel), 0.45f to Cores.FundoBase)),
    ) {
        ColunaRolavel(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding()) {
            Cabecalho(null, aoVoltar)
            Spacer(Modifier.height(4.dp))
            if (nivel == Nivel.GOLPE || nivel == Nivel.SUSPEITO || nivel == Nivel.OK) {
                Medidor(r.pontos, nivel, Modifier.align(Alignment.CenterHorizontally))
                Spacer(Modifier.height(18.dp))
            }
            Text(Textos.titulo(r), style = Tipos.DisplayL.copy(fontSize = Tipos.TituloM.fontSize * 1.3f, lineHeight = Tipos.TituloM.lineHeight * 1.3f), color = Cores.TextoPrimario, modifier = Modifier.semantics { heading() })
            Spacer(Modifier.height(10.dp))
            Text(Textos.subtitulo(nivel), style = Tipos.CorpoL, color = if (temRisco) cor else Cores.TextoSecundario)

            if (entrada.origem != null) {
                Spacer(Modifier.height(18.dp))
                Mensagem(entrada)
            }

            if (r.motivos.isNotEmpty()) {
                Spacer(Modifier.height(28.dp))
                Secao(if (nivel == Nivel.GOLPE) "Por que parece golpe" else "O que chamou a atenção")
                Spacer(Modifier.height(14.dp))
                Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
                    // mesmo texto pode aparecer duas vezes (dois links com o mesmo problema): mostra uma vez
                    r.motivos.distinctBy { it.texto }.forEach { CartaoMotivo(it) }
                }
            }

            if (r.links.isNotEmpty()) {
                Spacer(Modifier.height(26.dp))
                Secao("Links na mensagem")
                Spacer(Modifier.height(10.dp))
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    r.links.forEach { l ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(Icones.Link, contentDescription = null, tint = Cores.TextoSecundario, modifier = Modifier.size(18.dp))
                            Spacer(Modifier.width(10.dp))
                            Text(l.endereco, style = Tipos.CorpoM, color = Cores.TextoPrimario, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                            Spacer(Modifier.width(8.dp))
                            when {
                                l.suspeito -> Pilula("Suspeito", Nivel.GOLPE)
                                l.oficial != null -> Pilula("Oficial", Nivel.OK)
                                else -> Pilula("Desconhecido", Nivel.VAZIO)
                            }
                        }
                    }
                }
            }

            if (r.dicas.isNotEmpty()) {
                Spacer(Modifier.height(28.dp))
                Secao("O que fazer")
                Spacer(Modifier.height(12.dp))
                Cartao(Modifier.fillMaxWidth()) {
                    r.dicas.forEachIndexed { i, d ->
                        if (i > 0) Spacer(Modifier.height(14.dp))
                        Row(verticalAlignment = Alignment.Top) {
                            Box(
                                Modifier.size(28.dp).clip(CircleShape).background(Cores.VioletaFundo),
                                contentAlignment = Alignment.Center,
                            ) { Text("${i + 1}", style = Tipos.RotuloM, color = Cores.Violeta) }
                            Spacer(Modifier.width(12.dp))
                            Text(d, style = Tipos.CorpoM, color = Cores.TextoPrimario, modifier = Modifier.weight(1f))
                        }
                    }
                }
            }

            Spacer(Modifier.weight(1f))
            Spacer(Modifier.height(28.dp))
            if (temRisco) {
                Botao("Avisar a família", { aoAvisarFamilia(Textos.avisoFamilia(r, entrada.texto)) }, tipo = TipoBotao.PRIMARIO, icone = Icones.Compartilhar)
                Spacer(Modifier.height(10.dp))
                Botao(if (jaPaguei) "Fechar" else "Já paguei. E agora?", { jaPaguei = !jaPaguei }, tipo = TipoBotao.CONTORNO)
                AnimatedVisibility(jaPaguei) {
                    Cartao(Modifier.fillMaxWidth().padding(top = 12.dp), fundo = Cores.GolpeFundo, borda = Cores.Golpe.copy(alpha = 0.35f)) {
                        Text("Aja rápido, nesta ordem:", style = Tipos.TituloS, color = Cores.TextoPrimario)
                        Textos.JA_PAGUEI.forEachIndexed { i, passo ->
                            Spacer(Modifier.height(10.dp))
                            Text("${i + 1}. $passo", style = Tipos.CorpoM, color = Cores.TextoPrimario)
                        }
                    }
                }
            } else {
                Botao("Verificar outra mensagem", aoVerificarOutra, tipo = TipoBotao.PRIMARIO, icone = Icones.Lupa)
            }
            Spacer(Modifier.height(8.dp))
            if (temRisco) BotaoTexto("Verificar outra mensagem", aoVerificarOutra)
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
private fun Mensagem(e: Entrada) {
    val forma = RoundedCornerShape(20.dp)
    Column(
        Modifier
            .fillMaxWidth()
            .clip(forma)
            .background(Cores.FundoSuperficie)
            .border(1.dp, Cores.LinhaSutil, forma)
            .padding(16.dp),
    ) {
        Text(
            listOfNotNull(e.origem, e.remetente, e.quando?.let { quandoCurto(it) }).joinToString(" · "),
            style = Tipos.RotuloM,
            color = Cores.TextoSecundario,
        )
        Spacer(Modifier.height(6.dp))
        Text(e.texto, style = Tipos.CorpoM, color = Cores.TextoPrimario, maxLines = 8, overflow = TextOverflow.Ellipsis)
    }
}
