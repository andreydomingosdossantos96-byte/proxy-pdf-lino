package com.egolpe.app.vigia

import android.app.Notification
import android.content.ComponentName
import android.content.Context
import android.provider.Telephony
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.egolpe.app.alerta.Alertas
import com.egolpe.app.dados.Ajustes
import com.egolpe.app.dados.Alerta
import com.egolpe.app.dados.Historico
import com.egolpe.motor.Motor
import com.egolpe.motor.Nivel
import java.util.UUID
import java.util.concurrent.Executors

/**
 * Recebe as notificações do aparelho e olha só as do WhatsApp, Telegram e SMS.
 * Lê o texto que a notificação já mostra, analisa no próprio celular e, se parecer golpe, avisa.
 * Nada é enviado para fora: o app nem tem permissão de internet.
 */
class VigiaNotificacoes : NotificationListenerService() {

    private val fila = Executors.newSingleThreadExecutor { r -> Thread(r, "egolpe-vigia") }
    private val dedup = Deduplicador()
    @Volatile private var smsPadrao: String? = null

    override fun onListenerConnected() {
        smsPadrao = runCatching { Telephony.Sms.getDefaultSmsPackage(this) }.getOrNull()
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        if (sbn.packageName == packageName) return
        val origem = Fontes.origem(sbn.packageName, smsPadrao) ?: return
        val leitura = runCatching { ler(sbn) }.getOrNull() ?: return
        fila.execute {
            try {
                processar(this, origem, leitura, dedup)
            } catch (t: Throwable) {
                Log.w(TAG, "falha ao analisar notificação", t)
            }
        }
    }

    override fun onDestroy() {
        fila.shutdown()
        super.onDestroy()
    }

    private fun ler(sbn: StatusBarNotification): Leitura {
        val n = sbn.notification
        val ex = n.extras
        val estilo = NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(n)
        val mensagens = estilo?.messages.orEmpty().mapNotNull { m ->
            val texto = m.text?.toString() ?: return@mapNotNull null
            Mensagem(m.person?.name?.toString(), texto, m.timestamp)
        }
        return Leitura(
            pacote = sbn.packageName,
            titulo = ex.getCharSequence(Notification.EXTRA_TITLE)?.toString(),
            texto = ex.getCharSequence(Notification.EXTRA_TEXT)?.toString(),
            textoGrande = ex.getCharSequence(Notification.EXTRA_BIG_TEXT)?.toString(),
            linhas = ex.getCharSequenceArray(Notification.EXTRA_TEXT_LINES)?.map { it.toString() }.orEmpty(),
            mensagens = mensagens,
            conversa = estilo?.conversationTitle?.toString(),
            resumoDeGrupo = n.flags and Notification.FLAG_GROUP_SUMMARY != 0,
            permanente = n.flags and Notification.FLAG_ONGOING_EVENT != 0,
            categoria = n.category,
        )
    }

    companion object {
        private const val TAG = "EGolpe"

        /** A análise em si, separada do serviço para poder ser usada pelo botão "Ver como é um alerta". */
        fun processar(ctx: Context, origem: Origem, leitura: Leitura, dedup: Deduplicador) {
            val ext = Extrator.extrair(leitura) ?: return
            val novas = dedup.novas(ext.chaves)
            if (novas == 0) return
            val historico = Historico.de(ctx)
            historico.contarVerificadas(novas)

            val r = Motor.analisar(ext.texto)
            val avisa = r.nivel == Nivel.GOLPE || (r.nivel == Nivel.SUSPEITO && Ajustes.de(ctx).avisarSuspeitas)
            if (!avisa) return
            val agora = System.currentTimeMillis()
            if (historico.repetido(ext.remetente, ext.texto, agora)) return
            val alerta = Alerta(
                id = UUID.randomUUID().toString(),
                quando = agora,
                origem = origem.nome,
                remetente = ext.remetente,
                texto = ext.texto,
                nivel = r.nivel.valor,
                pontos = r.pontos,
                categoria = r.categoria,
            )
            historico.adicionar(alerta)
            Alertas.avisar(ctx, alerta)
        }

        fun ligado(ctx: Context): Boolean =
            ctx.packageName in NotificationManagerCompat.getEnabledListenerPackages(ctx)

        /** Depois de atualizar o app o Android às vezes esquece de religar o serviço. */
        fun religar(ctx: Context) {
            if (!ligado(ctx)) return
            try {
                requestRebind(ComponentName(ctx, VigiaNotificacoes::class.java))
            } catch (_: RuntimeException) {
                // alguns aparelhos recusam; o serviço volta sozinho na próxima notificação
            }
        }
    }
}
