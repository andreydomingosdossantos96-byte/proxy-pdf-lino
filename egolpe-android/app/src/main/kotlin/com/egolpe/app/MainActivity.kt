package com.egolpe.app

import android.Manifest
import android.app.Application
import android.content.ActivityNotFoundException
import android.content.ClipboardManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.text.input.clearText
import androidx.compose.foundation.text.input.rememberTextFieldState
import androidx.compose.foundation.text.input.setTextAndPlaceCursorAtEnd
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.MutableState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.platform.LocalContext
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import com.egolpe.app.alerta.Alertas
import com.egolpe.app.dados.Ajustes
import com.egolpe.app.dados.Alerta
import com.egolpe.app.dados.Historico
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
import com.egolpe.app.vigia.VigiaNotificacoes
import com.egolpe.motor.Motor
import java.util.UUID

class EGolpeApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Alertas.criarCanais(this)
    }
}

/** Algo que chegou de fora: um texto compartilhado ou o toque num alerta. */
sealed interface Pedido {
    data class Texto(val texto: String) : Pedido
    data class DoAlerta(val id: String) : Pedido
}

class MainActivity : ComponentActivity() {
    private val retomadas = mutableIntStateOf(0)
    private val pedido = mutableStateOf<Pedido?>(null)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
            navigationBarStyle = SystemBarStyle.dark(android.graphics.Color.TRANSPARENT),
        )
        super.onCreate(savedInstanceState)
        VigiaNotificacoes.religar(this)
        if (savedInstanceState == null) tratar(intent)
        setContent { TemaEGolpe { App(this, retomadas.intValue, pedido) } }
    }

    override fun onResume() {
        super.onResume()
        retomadas.intValue++
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        tratar(intent)
    }

    private fun tratar(i: Intent?) {
        if (i == null) return
        if (i.action == Intent.ACTION_SEND) {
            val t = i.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()
            if (!t.isNullOrBlank()) pedido.value = Pedido.Texto(t)
        } else {
            i.getStringExtra(Alertas.EXTRA_ALERTA)?.let { pedido.value = Pedido.DoAlerta(it) }
        }
    }
}

private sealed interface Tela {
    data object BoasVindas : Tela
    data object Permissoes : Tela
    data class Abas(val aba: Aba) : Tela
    data class Resultado(val entrada: Entrada) : Tela
}

/** Mensagem do botão "Ver como é um alerta". */
private const val EXEMPLO = "Oi mãe, troquei de número, salva esse aqui. Tô num aperto, preciso pagar um boleto hoje. Consegue me fazer um pix de 850? Amanhã te devolvo"

@Composable
private fun App(atividade: ComponentActivity, retomadas: Int, pedido: MutableState<Pedido?>) {
    val ctx = LocalContext.current
    val ajustes = remember { Ajustes.de(ctx) }
    val historico = remember { Historico.de(ctx) }
    val versaoHistorico by historico.versao.collectAsState()
    val versaoAjustes by ajustes.versao.collectAsState()

    val protecao = remember(retomadas) { VigiaNotificacoes.ligado(ctx) }
    val avisos = remember(retomadas) { Alertas.podeAvisar(ctx) }
    val alertas = remember(versaoHistorico) { historico.alertas() }
    val contagem = remember(versaoHistorico, retomadas) { historico.contagemHoje() }
    val avisarSuspeitas = remember(versaoAjustes) { ajustes.avisarSuspeitas }

    var pilha by remember { mutableStateOf(listOf(if (ajustes.boasVindasVistas) Tela.Abas(Aba.INICIO) else Tela.BoasVindas)) }
    val campo = rememberTextFieldState()

    fun ir(t: Tela) { pilha = pilha + t }
    fun voltar() { if (pilha.size > 1) pilha = pilha.dropLast(1) else atividade.finish() }
    fun irParaAba(a: Aba) { pilha = listOf(Tela.Abas(a)) }

    // "voltar" numa aba que não é a inicial leva ao Início; no Início (ou nas boas-vindas) sai do app
    val naRaiz = pilha.size == 1 && (pilha.last() == Tela.Abas(Aba.INICIO) || pilha.last() == Tela.BoasVindas)
    BackHandler(enabled = !naRaiz) {
        if (pilha.size == 1) irParaAba(Aba.INICIO) else voltar()
    }

    LaunchedEffect(pedido.value) {
        when (val p = pedido.value) {
            is Pedido.Texto -> ir(Tela.Resultado(Entrada(p.texto)))
            is Pedido.DoAlerta -> historico.alerta(p.id)?.let { ir(Tela.Resultado(Entrada(it.texto, it.origem, it.remetente, it.quando))) }
            null -> Unit
        }
        pedido.value = null
    }

    val pedirAvisos = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok ->
        if (!ok && Build.VERSION.SDK_INT >= 33 &&
            !ActivityCompat.shouldShowRequestPermissionRationale(atividade, Manifest.permission.POST_NOTIFICATIONS)
        ) {
            Atalhos.configAvisos(ctx)
        }
    }

    fun ligarLeitura() = Atalhos.configLeitura(ctx)
    fun ligarAvisos() {
        val falta = Build.VERSION.SDK_INT >= 33 &&
            ContextCompat.checkSelfPermission(ctx, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        if (falta) pedirAvisos.launch(Manifest.permission.POST_NOTIFICATIONS) else Atalhos.configAvisos(ctx)
    }
    fun verExemplo() {
        val r = Motor.analisar(EXEMPLO)
        val a = Alerta(UUID.randomUUID().toString(), System.currentTimeMillis(), "WhatsApp", "+55 11 98765-4321", EXEMPLO, r.nivel.valor, r.pontos, r.categoria, demonstracao = true)
        historico.adicionar(a)
        if (Alertas.podeAvisar(ctx)) Alertas.avisar(ctx, a) else ir(Tela.Resultado(Entrada(a.texto, a.origem, a.remetente, a.quando)))
    }
    fun concluirEntrada() {
        ajustes.boasVindasVistas = true
        pilha = listOf(Tela.Abas(Aba.INICIO))
    }

    when (val tela = pilha.last()) {
        Tela.BoasVindas -> TelaBoasVindas(aoComecar = { ir(Tela.Permissoes) })
        Tela.Permissoes -> TelaPermissoes(
            EstadoPermissoes(protecao, avisos, Build.VERSION.SDK_INT >= 33),
            aoLigarLeitura = ::ligarLeitura,
            aoLigarAvisos = ::ligarAvisos,
            aoAbrirInfoApp = { Atalhos.infoApp(ctx) },
            aoContinuar = ::concluirEntrada,
        )
        is Tela.Resultado -> TelaResultado(
            tela.entrada,
            aoVoltar = ::voltar,
            aoAvisarFamilia = { Atalhos.compartilhar(ctx, it) },
            aoVerificarOutra = { campo.clearText(); irParaAba(Aba.VERIFICAR) },
        )
        is Tela.Abas -> Principal(tela.aba, ::irParaAba) {
            when (tela.aba) {
                Aba.INICIO -> TelaInicio(
                    EstadoInicio(protecao, avisos, contagem, alertas),
                    aoAtivar = { if (!protecao) ligarLeitura() else ligarAvisos() },
                    aoAbrirAlerta = { ir(Tela.Resultado(Entrada(it.texto, it.origem, it.remetente, it.quando))) },
                    aoVerExemplo = ::verExemplo,
                )
                Aba.VERIFICAR -> TelaVerificar(
                    campo,
                    aoColar = { Atalhos.colar(ctx)?.let { campo.setTextAndPlaceCursorAtEnd(it) } },
                    aoVerificar = { campo.text.toString().takeIf { it.isNotBlank() }?.let { ir(Tela.Resultado(Entrada(it))) } },
                )
                Aba.AJUSTES -> TelaAjustes(
                    EstadoAjustes(protecao, avisos, avisarSuspeitas, Atalhos.versao(ctx)),
                    aoProtecao = ::ligarLeitura,
                    aoAvisos = ::ligarAvisos,
                    aoSuspeitas = { ajustes.avisarSuspeitas = it },
                    aoVerExemplo = ::verExemplo,
                    aoApagar = { historico.apagarTudo() },
                )
            }
        }
    }
}

/** Atalhos para telas do Android e outras ações do sistema. */
private object Atalhos {
    private fun abrir(ctx: Context, vararg intents: Intent) {
        for (i in intents) {
            try {
                ctx.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
                return
            } catch (_: ActivityNotFoundException) {
            } catch (_: SecurityException) {
            }
        }
    }

    fun configLeitura(ctx: Context) {
        val geral = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        if (Build.VERSION.SDK_INT >= 30) {
            val direto = Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, ComponentName(ctx, VigiaNotificacoes::class.java).flattenToString())
            abrir(ctx, direto, geral)
        } else {
            abrir(ctx, geral)
        }
    }

    fun configAvisos(ctx: Context) = abrir(
        ctx,
        Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, ctx.packageName),
        Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", ctx.packageName, null)),
    )

    fun infoApp(ctx: Context) = abrir(ctx, Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", ctx.packageName, null)))

    fun compartilhar(ctx: Context, texto: String) {
        val envio = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto)
        abrir(ctx, Intent.createChooser(envio, "Avisar a família"))
    }

    fun colar(ctx: Context): String? {
        val cm = ctx.getSystemService(ClipboardManager::class.java) ?: return null
        return cm.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(ctx)?.toString()?.takeIf { it.isNotBlank() }
    }

    fun versao(ctx: Context): String =
        runCatching { ctx.packageManager.getPackageInfo(ctx.packageName, 0).versionName }.getOrNull() ?: ""
}
