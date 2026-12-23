package com.egolpe.app.ui.comp

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.egolpe.app.Textos
import com.egolpe.app.dados.Alerta
import com.egolpe.app.ui.tema.Cores
import com.egolpe.app.ui.tema.Icones
import com.egolpe.app.ui.tema.Tipos
import com.egolpe.motor.Motivo
import com.egolpe.motor.Nivel
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.format.DateTimeFormatter

private val raioCartao = RoundedCornerShape(24.dp)

/**
 * Coluna que rola quando não cabe (fonte grande, tela pequena) e, quando cabe, ocupa a tela toda,
 * para um Spacer(Modifier.weight(1f)) poder empurrar os botões para baixo.
 */
@Composable
fun ColunaRolavel(modifier: Modifier = Modifier, lateral: Dp = 24.dp, conteudo: @Composable ColumnScope.() -> Unit) {
    BoxWithConstraints(modifier) {
        val minimo = maxHeight
        Column(
            Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .heightIn(min = minimo)
                .padding(horizontal = lateral),
            content = conteudo,
        )
    }
}

@Composable
fun Cartao(
    modifier: Modifier = Modifier,
    fundo: Color = Cores.FundoSuperficie,
    borda: Color = Cores.LinhaSutil,
    preenchimento: Dp = 20.dp,
    conteudo: @Composable ColumnScope.() -> Unit,
) {
    Column(
        modifier
            .clip(raioCartao)
            .background(fundo)
            .border(1.dp, borda, raioCartao)
            .padding(preenchimento),
        content = conteudo,
    )
}

enum class TipoBotao { PRIMARIO, MARCA, CONTORNO, PERIGO }

/** Botão grande (62 de altura). A ação mais segura é sempre o botão maior e mais visível. */
@Composable
fun Botao(
    texto: String,
    aoTocar: () -> Unit,
    modifier: Modifier = Modifier,
    tipo: TipoBotao = TipoBotao.PRIMARIO,
    icone: ImageVector? = null,
    ativo: Boolean = true,
) {
    val forma = RoundedCornerShape(31.dp)
    val (fundo, cor) = when (tipo) {
        TipoBotao.PRIMARIO -> Cores.Branco to Cores.TextoSobreClaro
        TipoBotao.MARCA -> Cores.Violeta to Cores.Branco
        TipoBotao.CONTORNO -> Color.Transparent to Cores.TextoPrimario
        TipoBotao.PERIGO -> Cores.Golpe to Cores.Branco
    }
    Row(
        modifier
            .fillMaxWidth()
            .heightIn(min = 62.dp)
            .clip(forma)
            .background(if (ativo) fundo else Cores.FundoElevado)
            .then(if (tipo == TipoBotao.CONTORNO) Modifier.border(1.5.dp, Cores.LinhaForte, forma) else Modifier)
            .clickable(enabled = ativo, role = Role.Button, onClick = aoTocar)
            .padding(horizontal = 24.dp, vertical = 14.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        val c = if (ativo) cor else Cores.TextoTerciario
        if (icone != null) {
            Icon(icone, contentDescription = null, tint = c, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(10.dp))
        }
        Text(texto, style = Tipos.TituloS, color = c, textAlign = TextAlign.Center)
    }
}

/** Botão de texto, para ações secundárias. */
@Composable
fun BotaoTexto(texto: String, aoTocar: () -> Unit, modifier: Modifier = Modifier, cor: Color = Cores.TextoSecundario) {
    Box(
        modifier
            .fillMaxWidth()
            .heightIn(min = 52.dp)
            .clip(RoundedCornerShape(26.dp))
            .clickable(role = Role.Button, onClick = aoTocar),
        contentAlignment = Alignment.Center,
    ) {
        Text(texto, style = Tipos.RotuloM.copy(fontSize = Tipos.CorpoM.fontSize), color = cor)
    }
}

@Composable
fun Pilula(texto: String, nivel: Nivel, modifier: Modifier = Modifier) {
    Text(
        texto.uppercase(),
        style = Tipos.RotuloCaps,
        color = Cores.sinal(nivel),
        maxLines = 1,
        modifier = modifier
            .clip(CircleShape)
            .background(Cores.sinalFundo(nivel))
            .padding(horizontal = 10.dp, vertical = 5.dp),
    )
}

@Composable
fun Secao(texto: String, modifier: Modifier = Modifier) {
    Text(
        texto.uppercase(),
        style = Tipos.RotuloCaps,
        color = Cores.TextoTerciario,
        modifier = modifier.semantics { heading() },
    )
}

/** Quadradinho arredondado com ícone, colorido pelo nível. */
@Composable
fun Selo(icone: ImageVector, cor: Color, fundo: Color, modifier: Modifier = Modifier, tamanho: Dp = 44.dp) {
    Box(
        modifier
            .size(tamanho)
            .clip(RoundedCornerShape(tamanho * 0.32f))
            .background(fundo),
        contentAlignment = Alignment.Center,
    ) {
        Icon(icone, contentDescription = null, tint = cor, modifier = Modifier.size(tamanho * 0.5f))
    }
}

fun quandoCurto(ms: Long): String {
    val z = ZoneId.systemDefault()
    val dt = Instant.ofEpochMilli(ms).atZone(z)
    val hoje = LocalDate.now(z)
    return when (dt.toLocalDate()) {
        hoje -> dt.format(DateTimeFormatter.ofPattern("HH:mm"))
        hoje.minusDays(1) -> "ontem"
        else -> dt.format(DateTimeFormatter.ofPattern("dd/MM"))
    }
}

@Composable
fun LinhaAlerta(a: Alerta, aoTocar: () -> Unit, modifier: Modifier = Modifier) {
    val nivel = Nivel.de(a.nivel)
    Row(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(20.dp))
            .clickable(role = Role.Button, onClick = aoTocar)
            .padding(vertical = 12.dp, horizontal = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Selo(
            if (nivel == Nivel.GOLPE) Icones.EscudoAlerta else Icones.Triangulo,
            Cores.sinal(nivel), Cores.sinalFundo(nivel),
        )
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(
                Textos.rotulo(a.categoria),
                style = Tipos.TituloS.copy(fontSize = Tipos.CorpoL.fontSize),
                color = Cores.TextoPrimario,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            Spacer(Modifier.height(3.dp))
            Text(
                listOfNotNull(a.origem, a.remetente, quandoCurto(a.quando)).joinToString(" · "),
                style = Tipos.RotuloM,
                color = Cores.TextoSecundario,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Spacer(Modifier.height(8.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                Pilula(if (nivel == Nivel.GOLPE) "Golpe provável" else "Suspeita", nivel)
                if (a.demonstracao) Pilula("Exemplo", Nivel.VAZIO)
            }
        }
        Icon(Icones.SetaDireita, contentDescription = null, tint = Cores.TextoTerciario, modifier = Modifier.size(22.dp))
    }
}

@Composable
fun CartaoMotivo(m: Motivo, modifier: Modifier = Modifier) {
    val (titulo, descricao) = Textos.dividir(m.texto)
    Row(modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
        Selo(Icones.daCategoria(m.cat), Cores.TextoPrimario, Cores.FundoElevado, tamanho = 40.dp)
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f).padding(top = 2.dp)) {
            Text(titulo, style = Tipos.TituloS.copy(fontSize = Tipos.CorpoL.fontSize), color = Cores.TextoPrimario)
            if (descricao != null) {
                Spacer(Modifier.height(4.dp))
                Text(descricao, style = Tipos.CorpoM, color = Cores.TextoSecundario)
            }
        }
    }
}

/** Medidor de risco em meia-lua, como no Figma (tela 06). */
@Composable
fun Medidor(pontos: Int, nivel: Nivel, modifier: Modifier = Modifier) {
    val cor = Cores.sinal(nivel)
    // a soma dos sinais pode passar de 100; a escala mostrada vai de 0 a 100
    val nota = pontos.coerceIn(0, 100)
    val fracao = (nota / 100f).coerceAtLeast(0.04f)
    Box(
        modifier
            .width(240.dp)
            .height(140.dp)
            .semantics { contentDescription = "${Textos.risco(nivel)}: $nota pontos de 100" },
        contentAlignment = Alignment.BottomCenter,
    ) {
        Canvas(Modifier.fillMaxSize()) {
            val traco = 18.dp.toPx()
            val lado = size.width - traco
            val topo = Offset(traco / 2, traco / 2)
            val area = Size(lado, lado)
            drawArc(Cores.LinhaSutil, 180f, 180f, false, topo, area, style = Stroke(traco, cap = StrokeCap.Round))
            drawArc(
                Brush.sweepGradient(listOf(cor.copy(alpha = 0.55f), cor), center = Offset(size.width / 2, lado / 2 + traco / 2)),
                180f, 180f * fracao, false, topo, area, style = Stroke(traco, cap = StrokeCap.Round),
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$nota", style = Tipos.NumeroXL, color = Cores.TextoPrimario)
            Text(Textos.risco(nivel).uppercase(), style = Tipos.RotuloCaps, color = cor)
        }
    }
}

/** Esfera de status da tela inicial: verde e pulsando quando a proteção está ligada. */
@Composable
fun Orbe(ligado: Boolean, modifier: Modifier = Modifier) {
    val cor = if (ligado) Cores.Seguro else Cores.Suspeito
    val pulso = rememberInfiniteTransition(label = "pulso")
    val t by pulso.animateFloat(0f, 1f, infiniteRepeatable(tween(2400, easing = LinearEasing), RepeatMode.Restart), label = "t")
    Box(modifier.size(200.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val r = size.minDimension / 2
            if (ligado) {
                for (k in 0..1) {
                    val f = (t + k * 0.5f) % 1f
                    drawCircle(cor.copy(alpha = 0.22f * (1 - f)), radius = r * (0.55f + 0.45f * f), style = Stroke(1.5.dp.toPx()))
                }
            }
            drawCircle(Brush.radialGradient(listOf(cor.copy(alpha = 0.30f), Color.Transparent), radius = r * 0.78f), radius = r * 0.78f)
            drawCircle(
                Brush.radialGradient(
                    listOf(cor.copy(alpha = 0.95f), cor.copy(alpha = 0.55f), Cores.sinalFundo(if (ligado) Nivel.OK else Nivel.SUSPEITO)),
                    center = Offset(size.width * 0.42f, size.height * 0.38f),
                    radius = r * 0.7f,
                ),
                radius = r * 0.44f,
            )
        }
        Icon(
            if (ligado) Icones.EscudoOk else Icones.EscudoAlerta,
            contentDescription = null,
            tint = Cores.TextoSobreClaro,
            modifier = Modifier.size(52.dp),
        )
    }
}

@Composable
fun Interruptor(ligado: Boolean, aoMudar: ((Boolean) -> Unit)?, ativo: Boolean = true) {
    Switch(
        checked = ligado,
        onCheckedChange = aoMudar,
        enabled = ativo,
        colors = SwitchDefaults.colors(
            checkedThumbColor = Cores.Branco,
            checkedTrackColor = Cores.Seguro.copy(alpha = 0.85f),
            checkedBorderColor = Color.Transparent,
            uncheckedThumbColor = Cores.TextoSecundario,
            uncheckedTrackColor = Cores.FundoElevado,
            uncheckedBorderColor = Cores.LinhaForte,
            disabledUncheckedTrackColor = Cores.FundoElevado,
            disabledUncheckedThumbColor = Cores.TextoTerciario,
            disabledUncheckedBorderColor = Cores.LinhaSutil,
        ),
    )
}

/** Linha com título, descrição e algo à direita (interruptor, seta...). */
@Composable
fun LinhaOpcao(
    titulo: String,
    descricao: String?,
    icone: ImageVector?,
    modifier: Modifier = Modifier,
    aoTocar: (() -> Unit)? = null,
    direita: @Composable () -> Unit = {},
) {
    Row(
        modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(16.dp))
            .then(if (aoTocar != null) Modifier.clickable(onClick = aoTocar) else Modifier)
            .padding(vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icone != null) {
            Selo(icone, Cores.Violeta, Cores.VioletaFundo, tamanho = 40.dp)
            Spacer(Modifier.width(14.dp))
        }
        Column(Modifier.weight(1f)) {
            Text(titulo, style = Tipos.TituloS.copy(fontSize = Tipos.CorpoL.fontSize), color = Cores.TextoPrimario)
            if (descricao != null) {
                Spacer(Modifier.height(2.dp))
                Text(descricao, style = Tipos.CorpoM, color = Cores.TextoSecundario)
            }
        }
        Spacer(Modifier.width(12.dp))
        direita()
    }
}

enum class Aba(val rotulo: String) { INICIO("Início"), VERIFICAR("Verificar"), AJUSTES("Ajustes") }

@Composable
fun BarraNavegacao(atual: Aba, aoEscolher: (Aba) -> Unit, modifier: Modifier = Modifier) {
    Row(
        modifier
            .fillMaxWidth()
            .background(Cores.FundoBase)
            .drawBehind { drawLine(Cores.LinhaSutil, Offset.Zero, Offset(size.width, 0f), 1.dp.toPx()) }
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 10.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
    ) {
        for (aba in Aba.entries) {
            val ativa = aba == atual
            val icone = when (aba) {
                Aba.INICIO -> Icones.Casa
                Aba.VERIFICAR -> Icones.Lupa
                Aba.AJUSTES -> Icones.Ajustes
            }
            Column(
                Modifier
                    .weight(1f)
                    .clip(RoundedCornerShape(18.dp))
                    .clickable(role = Role.Tab) { aoEscolher(aba) }
                    .padding(vertical = 6.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Box(
                    Modifier
                        .clip(CircleShape)
                        .background(if (ativa) Cores.VioletaFundo else Color.Transparent)
                        .padding(horizontal = 20.dp, vertical = 6.dp),
                ) {
                    Icon(icone, contentDescription = null, tint = if (ativa) Cores.Violeta else Cores.TextoSecundario, modifier = Modifier.size(24.dp))
                }
                Spacer(Modifier.height(4.dp))
                Text(aba.rotulo, style = Tipos.RotuloM, color = if (ativa) Cores.TextoPrimario else Cores.TextoSecundario)
            }
        }
    }
}

/** Cabeçalho com botão de voltar. */
@Composable
fun Cabecalho(titulo: String?, aoVoltar: () -> Unit, modifier: Modifier = Modifier) {
    Row(modifier.fillMaxWidth().padding(vertical = 8.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier
                .size(48.dp)
                .clip(CircleShape)
                .background(Cores.FundoSuperficie)
                .border(1.dp, Cores.LinhaSutil, CircleShape)
                .clickable(role = Role.Button, onClick = aoVoltar)
                .semantics { contentDescription = "Voltar" },
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icones.Voltar, contentDescription = null, tint = Cores.TextoPrimario, modifier = Modifier.size(22.dp))
        }
        if (titulo != null) {
            Spacer(Modifier.width(14.dp))
            Text(titulo, style = Tipos.TituloS, color = Cores.TextoPrimario)
        }
    }
}
