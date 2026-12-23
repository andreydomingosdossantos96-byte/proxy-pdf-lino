package com.egolpe.app.alerta

import android.annotation.SuppressLint
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.RingtoneManager
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.egolpe.app.MainActivity
import com.egolpe.app.R
import com.egolpe.app.Textos
import com.egolpe.app.dados.Alerta
import com.egolpe.motor.Motor
import com.egolpe.motor.Nivel

/** Os avisos que o app mostra quando uma mensagem parece golpe. */
object Alertas {
    const val CANAL_GOLPE = "golpe"
    const val CANAL_SUSPEITO = "suspeito"
    const val EXTRA_ALERTA = "com.egolpe.app.ALERTA"

    private const val VERMELHO = 0xFFFF4D5E.toInt()
    private const val AMARELO = 0xFFFFB547.toInt()

    fun criarCanais(ctx: Context) {
        val nm = ctx.getSystemService(NotificationManager::class.java) ?: return
        val golpe = NotificationChannel(CANAL_GOLPE, ctx.getString(R.string.canal_golpe), NotificationManager.IMPORTANCE_HIGH).apply {
            description = ctx.getString(R.string.canal_golpe_desc)
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 350, 150, 350, 150, 350)
            enableLights(true)
            lightColor = VERMELHO
            setSound(
                RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION),
                AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).build(),
            )
        }
        val suspeito = NotificationChannel(CANAL_SUSPEITO, ctx.getString(R.string.canal_suspeito), NotificationManager.IMPORTANCE_DEFAULT).apply {
            description = ctx.getString(R.string.canal_suspeito_desc)
        }
        nm.createNotificationChannels(listOf(golpe, suspeito))
    }

    fun podeAvisar(ctx: Context) = NotificationManagerCompat.from(ctx).areNotificationsEnabled()

    @SuppressLint("MissingPermission") // conferido em podeAvisar()
    fun avisar(ctx: Context, a: Alerta) {
        if (!podeAvisar(ctx)) return
        val r = Motor.analisar(a.texto)
        val golpe = r.nivel == Nivel.GOLPE
        val abrir = Intent(ctx, MainActivity::class.java)
            .putExtra(EXTRA_ALERTA, a.id)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val pi = PendingIntent.getActivity(
            ctx, a.id.hashCode(), abrir,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val de = listOfNotNull(a.origem, a.remetente).joinToString(" · ")
        val motivo = r.motivos.firstOrNull()?.texto
        val dica = r.dicas.firstOrNull()
        val corpo = buildString {
            append(de)
            motivo?.let { append("\n").append(it) }
            dica?.let { append("\n\n").append(it) }
        }
        val n = NotificationCompat.Builder(ctx, if (golpe) CANAL_GOLPE else CANAL_SUSPEITO)
            .setSmallIcon(R.drawable.ic_stat_escudo)
            .setColor(if (golpe) VERMELHO else AMARELO)
            .setContentTitle(Textos.titulo(r))
            .setContentText(listOfNotNull(de, motivo).joinToString(": "))
            .setStyle(NotificationCompat.BigTextStyle().bigText(corpo))
            .setSubText(if (a.demonstracao) "Exemplo" else null)
            .setPriority(if (golpe) NotificationCompat.PRIORITY_HIGH else NotificationCompat.PRIORITY_DEFAULT)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setContentIntent(pi)
            .addAction(0, "Ver por quê", pi)
            .setAutoCancel(true)
            .setWhen(a.quando)
            .setShowWhen(true)
            .build()
        // um aviso por conversa: uma mensagem nova da mesma pessoa substitui o aviso anterior
        val id = (a.origem + "|" + a.remetente).hashCode()
        try {
            NotificationManagerCompat.from(ctx).notify(id, n)
        } catch (_: SecurityException) {
            // a pessoa tirou a autorização de avisos; a tela inicial mostra isso
        }
    }
}
