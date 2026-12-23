package com.egolpe.app.ui.tema

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

/**
 * Ícones de traço 2, no estilo do Figma. Desenhos do Lucide (lucide.dev, licença ISC),
 * escritos à mão aqui para não carregar uma biblioteca inteira de ícones.
 */
object Icones {
    private fun circulo(cx: Float, cy: Float, r: Float) = "M${cx - r} ${cy}a$r $r 0 1 0 ${2 * r} 0a$r $r 0 1 0 ${-2 * r} 0"

    private fun icone(nome: String, vararg caminhos: String): ImageVector {
        val b = ImageVector.Builder(nome, 24.dp, 24.dp, 24f, 24f)
        for (d in caminhos) {
            b.addPath(
                pathData = addPathNodes(d),
                fill = null,
                stroke = SolidColor(Color.Black),
                strokeLineWidth = 2f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round,
            )
        }
        return b.build()
    }

    private const val ESCUDO = "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"

    val Escudo by lazy { icone("escudo", ESCUDO) }

    /** Escudo preenchido (para pintar com degradê) e o "certo" na mesma posição, para pôr por cima. */
    val EscudoCheio by lazy {
        ImageVector.Builder("escudo-cheio", 24.dp, 24.dp, 24f, 24f)
            .addPath(pathData = addPathNodes(ESCUDO), fill = SolidColor(Color.Black))
            .build()
    }
    val CertoDoEscudo by lazy { icone("certo-escudo", "m9 12 2 2 4-4") }
    val EscudoOk by lazy { icone("escudo-ok", ESCUDO, "m9 12 2 2 4-4") }
    val EscudoAlerta by lazy { icone("escudo-alerta", ESCUDO, "M12 8v4", "M12 16h.01") }
    val Lupa by lazy { icone("lupa", circulo(11f, 11f, 8f), "m21 21-4.3-4.3") }
    val Casa by lazy {
        icone(
            "casa",
            "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",
            "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
        )
    }
    val Ajustes by lazy {
        icone(
            "ajustes",
            "M21 4h-7", "M10 4H3", "M21 12h-9", "M8 12H3", "M21 20h-5", "M12 20H3",
            "M14 2v4", "M8 10v4", "M16 18v4",
        )
    }
    val SetaDireita by lazy { icone("seta-direita", "m9 18 6-6-6-6") }
    val Voltar by lazy { icone("voltar", "m12 19-7-7 7-7", "M19 12H5") }
    val Link by lazy {
        icone(
            "link",
            "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71",
            "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
        )
    }
    val Balao by lazy { icone("balao", "M7.9 20A9 9 0 1 0 4 16.1L2 22Z") }
    val Telefone by lazy {
        icone(
            "telefone",
            "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
        )
    }
    val Sino by lazy { icone("sino", "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", "M10.3 21a1.94 1.94 0 0 0 3.4 0") }
    val Pessoas by lazy {
        icone(
            "pessoas",
            "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2", circulo(9f, 7f, 4f),
            "M22 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75",
        )
    }
    val Cadeado by lazy {
        icone(
            "cadeado",
            "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z",
            "M7 11V7a5 5 0 0 1 10 0v4",
        )
    }
    val Prancheta by lazy {
        icone(
            "prancheta",
            "M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z",
            "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2",
        )
    }
    val Compartilhar by lazy {
        icone(
            "compartilhar",
            circulo(18f, 5f, 3f), circulo(6f, 12f, 3f), circulo(18f, 19f, 3f),
            "M8.59 13.51l6.83 3.98", "M15.41 6.51l-6.82 3.98",
        )
    }
    val Triangulo by lazy {
        icone("triangulo", "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3", "M12 9v4", "M12 17h.01")
    }
    val Certo by lazy { icone("certo", "M20 6 9 17l-5-5") }
    val Fechar by lazy { icone("fechar", "M18 6 6 18", "m6 6 12 12") }
    val Info by lazy { icone("info", circulo(12f, 12f, 10f), "M12 16v-4", "M12 8h.01") }
    val Lixeira by lazy { icone("lixeira", "M3 6h18", "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6", "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2") }
    val Dinheiro by lazy {
        icone("dinheiro", "M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z", circulo(12f, 12f, 2f), "M6 12h.01", "M18 12h.01")
    }
    val Chave by lazy { icone("chave", circulo(7.5f, 15.5f, 5.5f), "m21 2-9.6 9.6", "m15.5 7.5 3 3L22 7l-3-3") }
    val Celular by lazy { icone("celular", "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z", "M12 18h.01") }
    val Pacote by lazy {
        icone(
            "pacote",
            "M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z",
            "M12 22V12", "m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7",
        )
    }
    val Presente by lazy {
        icone(
            "presente",
            "M20 12v10H4V12", "M2 7h20v5H2z", "M12 22V7",
            "M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z", "M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z",
        )
    }
    val Maleta by lazy {
        icone("maleta", "M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16", "M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z")
    }
    val Grafico by lazy { icone("grafico", "M22 7 13.5 15.5 8.5 10.5 2 17", "M16 7h6v6") }
    val Relogio by lazy { icone("relogio", circulo(12f, 12f, 10f), "M12 6v6l4 2") }

    /** Ícone de cada tipo de sinal do motor. */
    fun daCategoria(cat: String?): ImageVector = when (cat) {
        "parente" -> Pessoas
        "taxa", "valores", "emprestimo" -> Dinheiro
        "codigo" -> Chave
        "dados" -> Cadeado
        "remoto" -> Celular
        "central" -> Telefone
        "tarefa", "investimento" -> Grafico
        "entrega" -> Pacote
        "premio" -> Presente
        "vaga" -> Maleta
        "ameaca", "chantagem" -> Triangulo
        "link" -> Link
        else -> Info
    }
}
