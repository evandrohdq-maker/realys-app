package expo.modules.realysupdater

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat

// Sala de voz da equipe com o Realyz minimizado: sem um aviso fixo, o Android desliga o microfone de quem sai da tela.
// Liga quando a pessoa sai do jogo falando e desliga quando ela sai da sala (src/vozSala.js).
class SalaVozService : Service() {
  companion object {
    const val CANAL = "realyz_sala_voz"
    const val ID = 47120

    fun ligar(ctx: Context): Boolean = try {
      ctx.startService(Intent(ctx, SalaVozService::class.java)) // o app está na frente neste momento
      true
    } catch (e: Throwable) {
      false
    }

    fun desligar(ctx: Context): Boolean = try {
      ctx.stopService(Intent(ctx, SalaVozService::class.java))
      true
    } catch (e: Throwable) {
      false
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    try {
      if (Build.VERSION.SDK_INT >= 26) {
        (getSystemService(NOTIFICATION_SERVICE) as NotificationManager)
          .createNotificationChannel(NotificationChannel(CANAL, "Sala de voz", NotificationManager.IMPORTANCE_LOW))
      }
      val abrir = packageManager.getLaunchIntentForPackage(packageName)?.let {
        PendingIntent.getActivity(this, 12, it, PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0))
      }
      var icone = resources.getIdentifier("notification_icon", "drawable", packageName)
      if (icone == 0) icone = applicationInfo.icon
      val n = NotificationCompat.Builder(this, CANAL)
        .setSmallIcon(icone)
        .setContentTitle("Você está na sala de voz")
        .setContentText("Toque para voltar ao Realyz")
        .setContentIntent(abrir)
        .setOngoing(true)
        .setShowWhen(false)
        .build()
      val pode = Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
      if (!pode) stopSelf()
      else if (Build.VERSION.SDK_INT >= 30) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
      else startForeground(ID, n)
    } catch (e: Throwable) {
      stopSelf()
    }
    return START_NOT_STICKY
  }
}
