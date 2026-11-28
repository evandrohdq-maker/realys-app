package expo.modules.realysupdater

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Build
import android.os.IBinder
import android.support.v4.media.MediaMetadataCompat
import android.support.v4.media.session.MediaSessionCompat
import android.support.v4.media.session.PlaybackStateCompat
import androidx.core.app.NotificationCompat
import java.net.HttpURLConnection
import java.net.URL

// Player da rádio/música na barra de notificações (e na tela bloqueada), com:
//   ❤ favoritar · ⏯ pausar/tocar · ⏭ próxima (a próxima rádio dos favoritos) · ✕ fechar.
// Tocando, o Android não deixa arrastar o player para fora (é assim em todo app de música);
// pausado, dá para arrastar para o lado e ele fecha. O ✕ fecha sempre.
// Os toques vão para o app pelo evento "onRadioNotif" (RealysUpdaterModule).
class RadioNotifService : Service() {
  companion object {
    const val CANAL = "realyz_player"
    const val ID = 47110
    var listener: ((String) -> Unit)? = null
    private var session: MediaSessionCompat? = null
    private var titulo = ""
    private var sub = ""
    private var tocando = true
    private var favorito = false
    private var artUrl: String? = null
    private var art: Bitmap? = null
    private var artDe: String? = null

    fun show(ctx: Context, t: String, s: String, playing: Boolean, fav: Boolean, arte: String?) {
      titulo = t; sub = s; tocando = playing; favorito = fav
      if (arte != artUrl) { art = null; artDe = null }
      artUrl = arte
      val i = Intent(ctx, RadioNotifService::class.java).setAction("mostrar")
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && playing) ctx.startForegroundService(i) else ctx.startService(i)
      } catch (e: Throwable) {
        // Sem poder abrir o serviço agora (app em segundo plano): só atualiza a notificação.
        try { (ctx.getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(ID, montar(ctx)) } catch (e2: Throwable) {}
      }
    }

    fun hide(ctx: Context) {
      try { ctx.startService(Intent(ctx, RadioNotifService::class.java).setAction("sumir")) } catch (e: Throwable) {}
      try { (ctx.getSystemService(NOTIFICATION_SERVICE) as NotificationManager).cancel(ID) } catch (e: Throwable) {}
    }

    private fun acao(ctx: Context, a: String, req: Int): PendingIntent {
      val i = Intent(ctx, RadioNotifService::class.java).setAction("acao").putExtra("a", a)
      val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0)
      return PendingIntent.getService(ctx, req, i, flags)
    }

    private fun canal(ctx: Context) {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val nm = ctx.getSystemService(NOTIFICATION_SERVICE) as NotificationManager
        if (nm.getNotificationChannel(CANAL) == null) {
          val c = NotificationChannel(CANAL, "Player de rádio e música", NotificationManager.IMPORTANCE_LOW)
          c.setShowBadge(false)
          c.setSound(null, null)
          nm.createNotificationChannel(c)
        }
      }
    }

    private fun sessao(ctx: Context): MediaSessionCompat {
      session?.let { return it }
      val s = MediaSessionCompat(ctx.applicationContext, "RealyzRadio")
      s.setCallback(object : MediaSessionCompat.Callback() {
        override fun onPlay() { listener?.invoke("play") }
        override fun onPause() { listener?.invoke("pause") }
        override fun onSkipToNext() { listener?.invoke("next") }
        override fun onStop() { listener?.invoke("close") }
      })
      s.isActive = true
      session = s
      return s
    }

    fun montar(ctx: Context): Notification {
      canal(ctx)
      val s = sessao(ctx)
      s.setMetadata(
        MediaMetadataCompat.Builder()
          .putString(MediaMetadataCompat.METADATA_KEY_TITLE, titulo)
          .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, sub)
          .apply { art?.let { putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, it) } }
          .build()
      )
      s.setPlaybackState(
        PlaybackStateCompat.Builder()
          .setActions(PlaybackStateCompat.ACTION_PLAY or PlaybackStateCompat.ACTION_PAUSE or PlaybackStateCompat.ACTION_PLAY_PAUSE or PlaybackStateCompat.ACTION_SKIP_TO_NEXT or PlaybackStateCompat.ACTION_STOP)
          .setState(if (tocando) PlaybackStateCompat.STATE_PLAYING else PlaybackStateCompat.STATE_PAUSED, PlaybackStateCompat.PLAYBACK_POSITION_UNKNOWN, 1f)
          .build()
      )
      val abrir = ctx.packageManager.getLaunchIntentForPackage(ctx.packageName)?.let {
        PendingIntent.getActivity(ctx, 9, it, PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0))
      }
      var icone = ctx.resources.getIdentifier("notification_icon", "drawable", ctx.packageName)
      if (icone == 0) icone = ctx.applicationInfo.icon
      return NotificationCompat.Builder(ctx, CANAL)
        .setSmallIcon(icone)
        .setContentTitle(titulo)
        .setContentText(sub)
        .setLargeIcon(art)
        .setContentIntent(abrir)
        .setDeleteIntent(acao(ctx, "close", 5))
        .setOnlyAlertOnce(true)
        .setShowWhen(false)
        .setOngoing(tocando)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setColor(0xFFB8860B.toInt())
        .addAction(if (favorito) android.R.drawable.btn_star_big_on else android.R.drawable.btn_star_big_off, if (favorito) "Favorita" else "Favoritar", acao(ctx, "fav", 1))
        .addAction(if (tocando) android.R.drawable.ic_media_pause else android.R.drawable.ic_media_play, if (tocando) "Pausar" else "Tocar", acao(ctx, if (tocando) "pause" else "play", 2))
        .addAction(android.R.drawable.ic_media_next, "Próxima", acao(ctx, "next", 3))
        .addAction(android.R.drawable.ic_menu_close_clear_cancel, "Fechar", acao(ctx, "close", 4))
        .setStyle(
          androidx.media.app.NotificationCompat.MediaStyle()
            .setMediaSession(s.sessionToken)
            .setShowActionsInCompactView(1, 2, 3)
        )
        .build()
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      "mostrar" -> {
        val n = montar(this)
        if (tocando) {
          try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK)
            else startForeground(ID, n)
          } catch (e: Throwable) {
            (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(ID, n)
          }
        } else {
          // Pausado: o player fica, mas sai do primeiro plano (assim dá para arrastar e fechar).
          try {
            if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_DETACH) else pararPrimeiroPlano(false)
          } catch (e: Throwable) {}
          (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(ID, n)
        }
        carregarArte()
      }
      "acao" -> {
        val a = intent.getStringExtra("a") ?: ""
        val l = listener
        if (l != null) l.invoke(a)
        // Sem o app vivo para atender: fechar ainda fecha.
        if (a == "close") parar()
      }
      "sumir" -> parar()
    }
    return START_NOT_STICKY
  }

  @Suppress("DEPRECATION")
  private fun pararPrimeiroPlano(tirar: Boolean) = stopForeground(tirar)

  private fun parar() {
    try {
      if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE) else pararPrimeiroPlano(true)
    } catch (e: Throwable) {}
    try { (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).cancel(ID) } catch (e: Throwable) {}
    try { session?.isActive = false; session?.release() } catch (e: Throwable) {}
    session = null
    stopSelf()
  }

  // Logo da rádio / capa da música no player (baixa uma vez por endereço).
  private fun carregarArte() {
    val u = artUrl
    if (u.isNullOrEmpty() || u == artDe || !u.startsWith("http")) return
    artDe = u
    Thread {
      try {
        val c = URL(u).openConnection() as HttpURLConnection
        c.connectTimeout = 6000
        c.readTimeout = 8000
        val b = c.inputStream.use { BitmapFactory.decodeStream(it) }
        if (b != null && artDe == u) {
          art = b
          (getSystemService(NOTIFICATION_SERVICE) as NotificationManager).notify(ID, montar(this))
        }
      } catch (e: Throwable) {}
    }.start()
  }

  override fun onDestroy() {
    try { session?.release() } catch (e: Throwable) {}
    session = null
    super.onDestroy()
  }
}
