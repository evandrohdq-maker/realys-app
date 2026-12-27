package expo.modules.realysupdater

import android.app.PendingIntent
import android.app.PictureInPictureParams
import android.content.pm.ActivityInfo
import android.content.pm.PackageManager
import android.view.View
import android.view.WindowManager
import android.view.WindowInsets
import android.view.WindowInsetsController
import android.util.Rational
import android.graphics.Rect
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.media.AudioManager
import android.os.SystemClock
import android.view.KeyEvent
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File

// Atualização do próprio Re@lys pelo instalador de pacotes do Android (PackageInstaller).
// No Android 12+ o app pede "sem ação do usuário": como é o próprio Re@lys se atualizando,
// com a mesma assinatura, o Android instala por cima sem perguntar.
// Única exigência do Android: a chave "Instalar apps desconhecidos" do Re@lys ligada uma vez.
// Se o Android ainda assim exigir confirmação, abre a tela normal dele (nunca trava).
class RealysUpdaterModule : Module() {
  private val tickHandler = Handler(Looper.getMainLooper())
  @Volatile private var tickOn = false
  private val tick: Runnable = object : Runnable {
    override fun run() {
      if (!tickOn) return
      try {
        sendEvent("onBgTick", mapOf("t" to System.currentTimeMillis()))
      } catch (e: Throwable) {}
      tickHandler.postDelayed(this, 1000)
    }
  }

  // Onde o player está na tela (px). O Android anima a janelinha a partir daqui: assim, ao sair do
  // app, só o player encolhe para a janelinha, sem o app inteiro aparecer antes.
  @Volatile private var pipRect: Rect? = null
  private var autoOn = false
  private var autoW = 16
  private var autoH = 9
  private fun pipParams(w: Int, h: Int, auto: Boolean?): PictureInPictureParams {
    val b = PictureInPictureParams.Builder().setAspectRatio(Rational(w, h))
    pipRect?.let { b.setSourceRectHint(it) }
    if (auto != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      b.setAutoEnterEnabled(auto)
      b.setSeamlessResizeEnabled(false)
    }
    return b.build()
  }

  // Microfone ou ligação em uso (ditado do teclado, assistente, outro app gravando, chamada):
  // avisa o app para pausar a TV/rádio e voltar quando o microfone for liberado.
  private val micHandler = Handler(Looper.getMainLooper())
  @Volatile private var micOn = false
  private var micBusy = false
  private fun micBusyNow(): Boolean {
    val am = appContext.reactContext?.getSystemService(Context.AUDIO_SERVICE) as? AudioManager ?: return false
    val rec = try {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && am.activeRecordingConfigurations.isNotEmpty()
    } catch (e: Throwable) {
      false
    }
    val m = am.mode
    return rec || m == AudioManager.MODE_IN_CALL || m == AudioManager.MODE_IN_COMMUNICATION || m == AudioManager.MODE_RINGTONE
  }
  private val micTick: Runnable = object : Runnable {
    override fun run() {
      if (!micOn) return
      val b = micBusyNow()
      if (b != micBusy) {
        micBusy = b
        try {
          sendEvent("onMicBusy", mapOf("busy" to b))
        } catch (e: Throwable) {}
      }
      micHandler.postDelayed(this, 400)
    }
  }

  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "Contexto do app indisponível" }

  // Ouve a entrada e a saída da janelinha sem depender de versão de biblioteca: o Android chama o
  // ouvinte (Consumer do androidx) que é ligado aqui por reflexão. Sem suporte, nada acontece.
  private var pipHooked = false
  private fun hookPip() {
    if (pipHooked) return
    val act = appContext.currentActivity ?: return
    try {
      val consumerCls = Class.forName("androidx.core.util.Consumer")
      var self: Any? = null
      val handler = java.lang.reflect.InvocationHandler { _, method, args ->
        when (method.name) {
          "accept" -> {
            val info = args?.getOrNull(0)
            val inPip = try {
              info?.javaClass?.getMethod("isInPictureInPictureMode")?.invoke(info) as? Boolean ?: false
            } catch (e: Throwable) {
              false
            }
            try {
              sendEvent("onPipChange", mapOf("inPip" to inPip, "closed" to false))
            } catch (e: Throwable) {}
            // Saiu da janelinha: tocou para abrir (o app volta) ou fechou no X (o app fica parado).
            // Confere aqui no Android, sem depender do app, e avisa "fechou" para parar o som.
            if (!inPip) {
              android.os.Handler(android.os.Looper.getMainLooper()).postDelayed({
                val resumed = try {
                  val lc = act.javaClass.getMethod("getLifecycle").invoke(act)
                  val state = lc.javaClass.getMethod("getCurrentState").invoke(lc)
                  state.toString() == "RESUMED"
                } catch (e: Throwable) {
                  act.hasWindowFocus()
                }
                if (!resumed) {
                  try {
                    sendEvent("onPipChange", mapOf("inPip" to false, "closed" to true))
                  } catch (e: Throwable) {}
                }
              }, 600)
            }
            null
          }
          "hashCode" -> System.identityHashCode(self)
          "equals" -> (args?.getOrNull(0) === self)
          "toString" -> "RealysPipListener"
          else -> null
        }
      }
      val proxy = java.lang.reflect.Proxy.newProxyInstance(consumerCls.classLoader, arrayOf(consumerCls), handler)
      self = proxy
      act.javaClass.getMethod("addOnPictureInPictureModeChangedListener", consumerCls).invoke(act, proxy)
      pipHooked = true
    } catch (e: Throwable) {
      // Android ou biblioteca sem o ouvinte: o app usa o plano B (confere ao voltar para o app).
    }
  }

  override fun definition() = ModuleDefinition {
    Name("RealysUpdater")
    Events("onInstallStatus", "onPipChange", "onMicBusy", "onLiveOverlay", "onRadioNotif", "onBgTick", "onVozFone")

    OnCreate {
      // Diagnóstico: se o app cair por erro, guarda o motivo num arquivo para mandar ao servidor
      // na próxima abertura (o administrador vê em /app/erros).
      try {
        val ctx = context.applicationContext
        val antes = Thread.getDefaultUncaughtExceptionHandler()
        if (antes !is CapturaErro) Thread.setDefaultUncaughtExceptionHandler(CapturaErro(ctx, antes))
      } catch (e: Throwable) {}
      // Segurou o botão do fone com o Realyz já aberto: avisa o app na hora (abre a Lotus ouvindo).
      VozFoneActivity.listener = {
        VozFoneActivity.pendente = false
        try {
          sendEvent("onVozFone", mapOf("t" to System.currentTimeMillis()))
        } catch (e: Throwable) {
          VozFoneActivity.pendente = true
        }
      }
      InstallResultReceiver.listener = { status, message ->
        sendEvent("onInstallStatus", mapOf("status" to status, "message" to (message ?: "")))
      }
      // Lives de jogos: transmitir a TELA do celular. O Android exige um serviço em primeiro plano
      // (com aviso na barra de notificações) enquanto a tela é capturada. O react-native-webrtc já
      // traz esse serviço, mas ele vem desligado: aqui ele é ligado (sem depender da versão da biblioteca).
      try {
        val cls = Class.forName("com.oney.WebRTCModule.WebRTCModuleOptions")
        val options = cls.getMethod("getInstance").invoke(null)
        cls.getField("enableMediaProjectionService").setBoolean(options, true)
      } catch (e: Throwable) {
        // biblioteca de vídeo ausente ou diferente: a live de tela fica indisponível, o resto segue normal
      }
    }
    OnDestroy {
      tickOn = false
      tickHandler.removeCallbacks(tick)
      micOn = false
      micHandler.removeCallbacks(micTick)
      InstallResultReceiver.listener = null
      VozFoneActivity.listener = null
      LiveOverlay.onAction = null
      LiveOverlay.hide()
      RadioNotifService.listener = null
    }
    // Avisa o app quando entra e sai da janelinha (picture-in-picture), para ele mostrar só o player.
    OnActivityEntersForeground { hookPip() }

    // O Realyz abriu porque seguraram o botão do fone (com o app fechado)? Responde uma vez só.
    Function("vozFonePendente") {
      val p = VozFoneActivity.pendente
      VozFoneActivity.pendente = false
      p
    }

    // Música de outro app (Spotify, YouTube Music, rádio…) tocando agora?
    // A Lotus usa isso para não pausar a música: com música tocando, o "abrir Lotus" fica desligado.
    Function("isMusicActive") {
      val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
      am?.isMusicActive ?: false
    }

    // Dá "play" de novo no app de música que estava tocando (o microfone do Google pausa a música
    // enquanto ouve a Lotus). É o mesmo botão de play do fone/volante do carro.
    Function("resumeMusic") {
      val am = context.getSystemService(Context.AUDIO_SERVICE) as? AudioManager
      if (am != null && !am.isMusicActive) {
        val t = SystemClock.uptimeMillis()
        am.dispatchMediaKeyEvent(KeyEvent(t, t, KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_MEDIA_PLAY, 0))
        am.dispatchMediaKeyEvent(KeyEvent(t, t, KeyEvent.ACTION_UP, KeyEvent.KEYCODE_MEDIA_PLAY, 0))
      }
    }

    // ---------- Janelinha por cima dos outros apps (picture-in-picture), como no YouTube ----------
    // Usada pela rádio (mostra a logo): o Re@lys inteiro vira uma janelinha no canto da tela, que a
    // pessoa arrasta, fecha no X ou toca para voltar. A TV usa a do próprio player de vídeo.
    Function("canPip") {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
        context.packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)
    }

    // Android 12+: sair do app (botão início) já abre a janelinha sozinho enquanto estiver ligado.
    Function("setAutoPip") { enabled: Boolean, w: Int, h: Int ->
      hookPip()
      autoOn = enabled
      autoW = w
      autoH = h
      val act = appContext.currentActivity
      if (act != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        act.runOnUiThread {
          try {
            act.setPictureInPictureParams(pipParams(w, h, enabled))
          } catch (e: Throwable) {
            // celular sem suporte: a rádio continua tocando com o controle na barra de notificações
          }
        }
        true
      } else {
        false
      }
    }

    // Onde está o player na tela (px; largura 0 = sem lugar marcado). Atualiza a janelinha automática.
    Function("setPipRect") { x: Int, y: Int, w: Int, h: Int ->
      pipRect = if (w > 0 && h > 0) Rect(x, y, x + w, y + h) else null
      val act = appContext.currentActivity
      if (act != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        act.runOnUiThread {
          try {
            act.setPictureInPictureParams(pipParams(autoW, autoH, autoOn))
          } catch (e: Throwable) {}
        }
      }
      true
    }

    // Liga/desliga o vigia do microfone (só enquanto algo toca).
    Function("watchMic") { on: Boolean ->
      micHandler.removeCallbacks(micTick)
      micOn = on
      if (on) {
        micBusy = false
        micHandler.post(micTick)
      }
      true
    }

    // Abre a janelinha agora (botão do player).
    Function("enterPip") { w: Int, h: Int ->
      hookPip()
      val act = appContext.currentActivity
      if (act != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        act.runOnUiThread {
          try {
            act.enterPictureInPictureMode(pipParams(w, h, null))
          } catch (e: Throwable) {}
        }
        true
      } else {
        false
      }
    }

    // Minimizar o Re@lys (botão minimizar do player e voltar 2x): o app vai para segundo plano
    // e o som continua. Com algo tocando e janelinha liberada, vira a janelinha do player;
    // sem janelinha, o app só sai da frente (o som segue, com o controle na barra de notificações).
    Function("minimize") { pip: Boolean, w: Int, h: Int ->
      hookPip()
      val act = appContext.currentActivity
      if (act == null) {
        false
      } else {
        act.runOnUiThread {
          var done = false
          if (pip && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
            act.packageManager.hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE)) {
            done = try {
              act.enterPictureInPictureMode(pipParams(w, h, null))
            } catch (e: Throwable) {
              false
            }
          }
          if (!done) {
            try {
              act.moveTaskToBack(true)
            } catch (e: Throwable) {}
          }
        }
        true
      }
    }

    // Liga o "vigia" que encerra o som quando a pessoa fecha o app (TaskWatcherService).
    Function("watchTask") { on: Boolean ->
      try {
        val i = Intent(context, TaskWatcherService::class.java)
        if (on) context.startService(i) else context.stopService(i)
        true
      } catch (e: Throwable) {
        false
      }
    }

    Function("isInPip") {
      val act = appContext.currentActivity
      act != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && act.isInPictureInPictureMode
    }

    // true no Android 12 ou mais novo: dá para atualizar sem a tela de confirmação.
    // ---------- Vídeo em tela cheia (TV, clipes e lives) ----------
    // O Re@lys é em pé. Com um vídeo aberto, ele passa a girar junto com o celular ("auto", respeita a
    // trava de rotação do Android); o botão de tela cheia deita na marra ("landscape"); ao sair volta em pé.
    Function("setOrientation") { mode: String ->
      val act = appContext.currentActivity
      if (act == null) {
        false
      } else {
        act.runOnUiThread {
          try {
            act.requestedOrientation = when (mode) {
              "auto" -> ActivityInfo.SCREEN_ORIENTATION_FULL_USER
              "landscape" -> ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
              else -> ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
            }
          } catch (e: Throwable) {}
        }
        true
      }
    }

    // Esconde a barra de status e a de navegação enquanto o vídeo está em tela cheia (puxar da borda mostra).
    Function("setImmersive") { on: Boolean ->
      val act = appContext.currentActivity
      if (act == null) {
        false
      } else {
        act.runOnUiThread {
          try {
            val w = act.window
            // Tela cheia de vídeo: usa também a área do entalhe da câmera (notch). Sem isso, deitado,
            // o Android deixa uma faixa preta de um lado em celulares com câmera na tela.
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
              val lp = w.attributes
              lp.layoutInDisplayCutoutMode = if (on) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
              } else WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT
              w.attributes = lp
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
              val c = w.insetsController
              if (c != null) {
                if (on) {
                  c.systemBarsBehavior = WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
                  c.hide(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                } else {
                  c.show(WindowInsets.Type.statusBars() or WindowInsets.Type.navigationBars())
                }
              }
            } else {
              @Suppress("DEPRECATION")
              w.decorView.systemUiVisibility = if (on)
                (View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY or View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or
                  View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION)
              else View.SYSTEM_UI_FLAG_VISIBLE
            }
          } catch (e: Throwable) {}
        }
        true
      }
    }

    // ---------- Player da rádio/música na barra de notificações (RadioNotifService.kt) ----------
    // data: title, subtitle, playing, fav, art (URL da logo/capa).
    Function("radioNotifShow") { data: Map<String, Any> ->
      RadioNotifService.listener = { action ->
        try {
          sendEvent("onRadioNotif", mapOf("action" to action))
        } catch (e: Throwable) {}
      }
      RadioNotifService.show(
        context,
        (data["title"] as? String) ?: "Rádio no Realyz",
        (data["subtitle"] as? String) ?: "Rádio no Realyz",
        (data["playing"] as? Boolean) ?: true,
        (data["fav"] as? Boolean) ?: false,
        data["art"] as? String
      )
    }
    Function("radioNotifHide") { RadioNotifService.hide(context) }
    // Sala de voz da equipe fora do jogo: aviso fixo para o microfone não desligar com o app minimizado.
    Function("salaVoz") { on: Boolean -> if (on) SalaVozService.ligar(context) else SalaVozService.desligar(context) }

    // ---------- Telinha por cima do jogo (live de tela) ----------
    // Ver LiveOverlay.kt. O app liga ao começar a live de tela e atualiza a cada poucos segundos.
    Function("canDrawOverlays") { LiveOverlay.canDraw(context) }
    Function("openOverlayPermission") { LiveOverlay.openPermission(context) }
    Function("liveOverlayShow") {
      LiveOverlay.onAction = { action ->
        // "Realyz": traz o app de volta para a frente na hora (sem esperar o JS).
        if (action == "open") {
          try {
            val i = context.packageManager.getLaunchIntentForPackage(context.packageName)
            if (i != null) {
              i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
              context.startActivity(i)
            }
          } catch (e: Throwable) {}
        }
        try {
          sendEvent("onLiveOverlay", mapOf("action" to action))
        } catch (e: Throwable) {}
      }
      LiveOverlay.show(context)
    }
    // ---------- Relógio que não para em segundo plano ----------
    // Com o jogo aberto, o React Native congela o setInterval/setTimeout do app (eles andam junto com o
    // desenho da tela, que para quando o Realyz vai para trás). Sem relógio, o sinal de vida da live não
    // saía e o servidor encerrava a live ~1 min depois de abrir o jogo. Este relógio nativo bate 1x por
    // segundo enquanto a live está no ar (o serviço da captura de tela mantém o app acordado).
    Function("bgTickStart") {
      if (!tickOn) {
        tickOn = true
        tickHandler.removeCallbacks(tick)
        tickHandler.postDelayed(tick, 1000)
      }
    }
    Function("bgTickStop") {
      tickOn = false
      tickHandler.removeCallbacks(tick)
    }
    Function("liveOverlayUpdate") { data: Map<String, Any> -> LiveOverlay.update(data) }
    Function("liveOverlayVisible") { on: Boolean -> LiveOverlay.setVisible(on) }
    Function("liveOverlayHide") {
      LiveOverlay.hide()
      LiveOverlay.onAction = null
    }

    // Por que o app fechou da última vez: erro guardado pelo CapturaErro e, no Android 11+, o motivo que
    // o próprio Android registrou (falta de memória, travou, erro nativo). Entrega uma vez só.
    Function("ultimoFechamento") {
      val partes = mutableListOf<String>()
      try {
        val f = File(context.filesDir, "realyz-erro.txt")
        if (f.exists()) {
          partes.add(f.readText().take(6000))
          f.delete()
        }
      } catch (e: Throwable) {}
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          val am = context.getSystemService(Context.ACTIVITY_SERVICE) as android.app.ActivityManager
          val prefs = context.getSharedPreferences("realyz-diag", Context.MODE_PRIVATE)
          val visto = prefs.getLong("saida", 0L)
          val r = am.getHistoricalProcessExitReasons(context.packageName, 0, 1).firstOrNull()
          if (r != null && r.timestamp > visto) {
            prefs.edit().putLong("saida", r.timestamp).apply()
            val nomes = mapOf(1 to "saiu normal", 2 to "sinal", 3 to "FALTA DE MEMÓRIA", 4 to "ERRO (Java)", 5 to "ERRO NATIVO", 6 to "TRAVOU (ANR)", 7 to "erro ao iniciar", 8 to "permissão mudou", 9 to "memória demais", 10 to "fechado pela pessoa", 11 to "dependência", 12 to "outro", 13 to "congelado", 14 to "pacote mudou/atualizado")
            partes.add("Android: " + (nomes[r.reason] ?: "motivo ${r.reason}") + " | ${r.description ?: ""} | importância ${r.importance} | memória ${r.pss / 1024} MB | quando ${r.timestamp}")
          }
        }
      } catch (e: Throwable) {}
      partes.joinToString("\n---\n")
    }

    Function("supportsSilentUpdate") { Build.VERSION.SDK_INT >= Build.VERSION_CODES.S }

    // A chave "Instalar apps desconhecidos" do Re@lys está ligada?
    Function("canRequestInstalls") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.O || context.packageManager.canRequestPackageInstalls()
    }

    // Abre direto a chave "Instalar apps desconhecidos" do Re@lys nas configurações.
    Function("openInstallPermission") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val intent = Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + context.packageName))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
    }

    // Copia o APK baixado para uma sessão de instalação, apaga o arquivo e pede a instalação.
    AsyncFunction("install") { fileUri: String ->
      val path = Uri.parse(fileUri).path ?: fileUri
      val apk = File(path)
      if (!apk.exists()) throw IllegalStateException("Arquivo da atualização não encontrado")

      val installer = context.packageManager.packageInstaller
      val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
      params.setAppPackageName(context.packageName)
      params.setSize(apk.length())
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
      }

      val sessionId = installer.createSession(params)
      val session = installer.openSession(sessionId)
      try {
        session.openWrite("realys.apk", 0, apk.length()).use { out ->
          apk.inputStream().use { it.copyTo(out) }
          session.fsync(out)
        }
        // O Android já tem a cópia: o arquivo baixado não serve mais.
        apk.delete()

        val result = Intent(context, InstallResultReceiver::class.java).setPackage(context.packageName)
        var flags = PendingIntent.FLAG_UPDATE_CURRENT
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) flags = flags or PendingIntent.FLAG_MUTABLE
        val pending = PendingIntent.getBroadcast(context, sessionId, result, flags)
        session.commit(pending.intentSender)
      } catch (e: Exception) {
        session.abandon()
        throw e
      } finally {
        session.close()
      }
      sessionId
    }
  }
}

// Guarda o erro que derrubou o app (com o caminho no código) antes de o Android fechar.
class CapturaErro(private val ctx: Context, private val antes: Thread.UncaughtExceptionHandler?) : Thread.UncaughtExceptionHandler {
  override fun uncaughtException(t: Thread, e: Throwable) {
    try {
      val sw = java.io.StringWriter()
      e.printStackTrace(java.io.PrintWriter(sw))
      File(ctx.filesDir, "realyz-erro.txt").writeText("Thread ${t.name}: " + sw.toString().take(6000))
    } catch (x: Throwable) {}
    antes?.uncaughtException(t, e)
  }
}
