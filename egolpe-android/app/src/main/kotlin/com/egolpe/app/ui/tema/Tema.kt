package com.egolpe.app.ui.tema

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import com.egolpe.app.R
import com.egolpe.motor.Nivel

/** Cores do Figma ("É Golpe? — App de proteção", coleção Cores, modo Escuro). */
object Cores {
    val FundoBase = Color(0xFF07090F)
    val FundoSuperficie = Color(0xFF10141F)
    val FundoElevado = Color(0xFF181E2D)
    val LinhaSutil = Color.White.copy(alpha = 0.08f)
    val LinhaForte = Color.White.copy(alpha = 0.16f)
    val TextoPrimario = Color(0xFFF5F7FC)
    val TextoSecundario = Color(0xFFA0A8BD)
    val TextoTerciario = Color(0xFF636C85)
    val TextoSobreClaro = Color(0xFF07090F)
    val Violeta = Color(0xFF8B7BFF)
    val Azul = Color(0xFF4F8BFF)
    val VioletaFundo = Color(0xFF231E4A)
    val Golpe = Color(0xFFFF4D5E)
    val GolpeFundo = Color(0xFF2B0B12)
    val Suspeito = Color(0xFFFFB547)
    val SuspeitoFundo = Color(0xFF2A1E08)
    val Seguro = Color(0xFF3CF0A0)
    val SeguroFundo = Color(0xFF08261B)
    val Branco = Color.White

    /** Vermelho, âmbar e verde são só sinais: nunca decoração. */
    fun sinal(n: Nivel): Color = when (n) {
        Nivel.GOLPE -> Golpe
        Nivel.SUSPEITO -> Suspeito
        Nivel.OK -> Seguro
        else -> Violeta
    }

    fun sinalFundo(n: Nivel): Color = when (n) {
        Nivel.GOLPE -> GolpeFundo
        Nivel.SUSPEITO -> SuspeitoFundo
        Nivel.OK -> SeguroFundo
        else -> VioletaFundo
    }
}

@OptIn(ExperimentalTextApi::class)
private fun bricolage(peso: Int) = Font(
    R.font.bricolage_grotesque,
    weight = FontWeight(peso),
    variationSettings = FontVariation.Settings(FontVariation.weight(peso)),
)

@OptIn(ExperimentalTextApi::class)
private fun figtree(peso: Int) = Font(
    R.font.figtree,
    weight = FontWeight(peso),
    variationSettings = FontVariation.Settings(FontVariation.weight(peso)),
)

val Bricolage = FontFamily(bricolage(700), bricolage(800))
val Figtree = FontFamily(figtree(400), figtree(500), figtree(600), figtree(700))

private val semSobra = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None)

/** Estilos de texto do Figma. Corpo nunca abaixo de 16. */
object Tipos {
    val DisplayXL = TextStyle(fontFamily = Bricolage, fontWeight = FontWeight(800), fontSize = 56.sp, lineHeight = 56.sp, letterSpacing = (-0.03).em, lineHeightStyle = semSobra)
    val DisplayL = TextStyle(fontFamily = Bricolage, fontWeight = FontWeight(800), fontSize = 40.sp, lineHeight = 42.sp, letterSpacing = (-0.025).em, lineHeightStyle = semSobra)
    val NumeroXL = TextStyle(fontFamily = Bricolage, fontWeight = FontWeight(800), fontSize = 44.sp, lineHeight = 44.sp, letterSpacing = (-0.02).em, lineHeightStyle = semSobra)
    val TituloM = TextStyle(fontFamily = Bricolage, fontWeight = FontWeight(700), fontSize = 26.sp, lineHeight = 30.sp, letterSpacing = (-0.015).em, lineHeightStyle = semSobra)
    val TituloS = TextStyle(fontFamily = Figtree, fontWeight = FontWeight(700), fontSize = 19.sp, lineHeight = 24.sp, letterSpacing = (-0.005).em)
    val CorpoL = TextStyle(fontFamily = Figtree, fontWeight = FontWeight(500), fontSize = 18.sp, lineHeight = 26.sp)
    val CorpoM = TextStyle(fontFamily = Figtree, fontWeight = FontWeight(400), fontSize = 16.sp, lineHeight = 23.sp)
    val RotuloM = TextStyle(fontFamily = Figtree, fontWeight = FontWeight(600), fontSize = 14.sp, lineHeight = 18.sp)
    val RotuloCaps = TextStyle(fontFamily = Figtree, fontWeight = FontWeight(700), fontSize = 12.sp, lineHeight = 16.sp, letterSpacing = 0.08.em)
}

@Composable
fun TemaEGolpe(conteudo: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = darkColorScheme(
            primary = Cores.Violeta,
            onPrimary = Cores.Branco,
            secondary = Cores.Azul,
            background = Cores.FundoBase,
            onBackground = Cores.TextoPrimario,
            surface = Cores.FundoSuperficie,
            onSurface = Cores.TextoPrimario,
            surfaceVariant = Cores.FundoElevado,
            onSurfaceVariant = Cores.TextoSecundario,
            outline = Cores.LinhaForte,
            error = Cores.Golpe,
        ),
        content = conteudo,
    )
}
