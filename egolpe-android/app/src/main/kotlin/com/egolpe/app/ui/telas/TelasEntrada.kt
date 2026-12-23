package com.egolpe.app.ui.telas

import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.graphics.BlendMode
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import com.egolpe.app.ui.comp.Botao
import com.egolpe.app.ui.comp.BotaoTexto
import com.egolpe.app.ui.comp.Cartao
import com.egolpe.app.ui.comp.ColunaRolavel
import com.egolpe.app.ui.comp.Interruptor
import com.egolpe.app.ui.comp.LinhaOpcao
import com.egolpe.app.ui.comp.Pilula
import com.egolpe.app.ui.comp.TipoBotao
import com.egolpe.app.ui.tema.Cores
import com.egolpe.app.ui.tema.Icones
import com.egolpe.app.ui.tema.Tipos
import com.egolpe.motor.Nivel

/** Escudo com degradê violeta → azul e o "certo" branco, no centro dos anéis de radar. */
@Composable
fun EscudoMarca(modifier: Modifier = Modifier, tamanho: Int = 96) {
    Box(modifier.size(tamanho.dp), contentAlignment = Alignment.Center) {
        Icon(
            Icones.EscudoCheio,
            contentDescription = null,
            modifier = Modifier
                .size(tamanho.dp)
                .graphicsLayer(compositingStrategy = CompositingStrategy.Offscreen)
                .drawWithContent {
                    drawContent()
                    drawRect(Brush.linearGradient(listOf(Cores.Violeta, Cores.Azul)), blendMode = BlendMode.SrcIn)
                },
        )
        Icon(Icones.CertoDoEscudo, contentDescription = null, tint = Cores.Branco, modifier = Modifier.size(tamanho.dp))
    }
}

@Composable
private fun Radar(modifier: Modifier = Modifier) {
    Box(modifier, contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val r = size.minDimension / 2
            drawCircle(
                Brush.radialGradient(listOf(Cores.Violeta.copy(alpha = 0.28f), Cores.FundoBase.copy(alpha = 0f)), radius = r * 0.9f),
                radius = r * 0.9f,
            )
            for ((i, f) in listOf(0.38f, 0.6f, 0.82f, 1f).withIndex()) {
                drawCircle(Cores.Violeta.copy(alpha = 0.30f - i * 0.065f), radius = r * f, style = Stroke(1.dp.toPx()))
            }
        }
        EscudoMarca()
    }
}

@Composable
fun TelaBoasVindas(aoComecar: () -> Unit) {
    ColunaRolavel(
        Modifier
            .fillMaxSize()
            .background(Cores.FundoBase)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        Spacer(Modifier.height(24.dp))
        Radar(Modifier.fillMaxWidth().height(300.dp))
        Spacer(Modifier.height(16.dp))
        Text("Golpista não avisa.\nA gente avisa.", style = Tipos.DisplayL, color = Cores.TextoPrimario, modifier = Modifier.semantics { heading() })
        Spacer(Modifier.height(16.dp))
        Text(
            "O É Golpe? confere as mensagens que chegam no WhatsApp, no Telegram e no SMS e te avisa na hora quando uma delas tem cara de golpe.",
            style = Tipos.CorpoL,
            color = Cores.TextoSecundario,
        )
        Spacer(Modifier.height(20.dp))
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(Icones.Cadeado, contentDescription = null, tint = Cores.Seguro, modifier = Modifier.size(20.dp))
            Spacer(Modifier.width(10.dp))
            Text("Tudo fica no seu celular. O app nem usa internet.", style = Tipos.RotuloM, color = Cores.TextoPrimario)
        }
        Spacer(Modifier.weight(1f))
        Spacer(Modifier.height(32.dp))
        Botao("Começar", aoComecar, tipo = TipoBotao.PRIMARIO)
        Spacer(Modifier.height(24.dp))
    }
}

data class EstadoPermissoes(
    val lerNotificacoes: Boolean,
    val avisos: Boolean,
    /** Android 13 ou mais novo: pode aparecer o bloqueio de "configuração restrita". */
    val androidNovo: Boolean,
)

@Composable
fun TelaPermissoes(
    estado: EstadoPermissoes,
    aoLigarLeitura: () -> Unit,
    aoLigarAvisos: () -> Unit,
    aoAbrirInfoApp: () -> Unit,
    aoContinuar: () -> Unit,
) {
    ColunaRolavel(
        Modifier
            .fillMaxSize()
            .background(Cores.FundoBase)
            .statusBarsPadding()
            .navigationBarsPadding(),
    ) {
        Spacer(Modifier.height(28.dp))
        Text("Duas autorizações e pronto", style = Tipos.DisplayL.copy(fontSize = Tipos.TituloM.fontSize * 1.25f, lineHeight = Tipos.TituloM.lineHeight * 1.25f), color = Cores.TextoPrimario, modifier = Modifier.semantics { heading() })
        Spacer(Modifier.height(10.dp))
        Text("Sem elas o app não consegue te avisar. Você pode desligar quando quiser.", style = Tipos.CorpoL, color = Cores.TextoSecundario)
        Spacer(Modifier.height(24.dp))

        Cartao(Modifier.fillMaxWidth()) {
            LinhaOpcao(
                "Ler as notificações",
                "Para conferir cada mensagem do WhatsApp, Telegram e SMS assim que ela chega.",
                Icones.Balao,
                aoTocar = aoLigarLeitura,
            ) { Interruptor(estado.lerNotificacoes, { aoLigarLeitura() }) }
            if (!estado.lerNotificacoes && estado.androidNovo) {
                Spacer(Modifier.height(10.dp))
                Column(
                    Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(16.dp))
                        .background(Cores.FundoElevado)
                        .padding(14.dp),
                ) {
                    Text("Apareceu \"configuração restrita\"?", style = Tipos.RotuloM, color = Cores.TextoPrimario)
                    Spacer(Modifier.height(4.dp))
                    Text(
                        "Acontece com apps instalados fora da Play Store. Abra as informações do app, toque nos três pontinhos no canto de cima e em \"Permitir configurações restritas\". Depois volte aqui e ligue de novo.",
                        style = Tipos.CorpoM,
                        color = Cores.TextoSecundario,
                    )
                    Spacer(Modifier.height(6.dp))
                    BotaoTexto("Abrir informações do app", aoAbrirInfoApp, cor = Cores.Violeta)
                }
            }
        }
        Spacer(Modifier.height(12.dp))
        Cartao(Modifier.fillMaxWidth()) {
            LinhaOpcao(
                "Mostrar alertas",
                "O aviso aparece no topo da tela, mesmo com o WhatsApp aberto.",
                Icones.Sino,
                aoTocar = aoLigarAvisos,
            ) { Interruptor(estado.avisos, { aoLigarAvisos() }) }
        }
        Spacer(Modifier.height(12.dp))
        Cartao(Modifier.fillMaxWidth(), fundo = Cores.FundoBase) {
            LinhaOpcao("Identificar ligações", "Avisar durante a ligação quando o número for de golpe.", Icones.Telefone) {
                Pilula("Em breve", Nivel.VAZIO)
            }
        }
        Spacer(Modifier.height(20.dp))
        Row(
            Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(20.dp))
                .border(1.dp, Cores.Seguro.copy(alpha = 0.25f), RoundedCornerShape(20.dp))
                .background(Cores.SeguroFundo.copy(alpha = 0.6f))
                .padding(16.dp),
            verticalAlignment = Alignment.Top,
        ) {
            Icon(Icones.Cadeado, contentDescription = null, tint = Cores.Seguro, modifier = Modifier.size(22.dp))
            Spacer(Modifier.width(12.dp))
            Text(
                "Nada sai do seu celular. O app não tem permissão de internet, então não tem como enviar suas mensagens para ninguém. Confira em Configurações > Apps > É Golpe? > Permissões.",
                style = Tipos.CorpoM,
                color = Cores.TextoPrimario,
            )
        }
        Spacer(Modifier.weight(1f))
        Spacer(Modifier.height(28.dp))
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            if (estado.lerNotificacoes) {
                Botao("Pronto", aoContinuar, tipo = TipoBotao.PRIMARIO)
            } else {
                Botao("Ligar a proteção", aoLigarLeitura, tipo = TipoBotao.PRIMARIO)
                BotaoTexto("Fazer depois", aoContinuar)
            }
        }
        Spacer(Modifier.height(20.dp))
    }
}
