package expo.modules.realysupdater

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs

// Telinha por cima do jogo durante a live de tela (estilo das plataformas de stream):
//   - Bolinha (minimizada): ponto vermelho "AO VIVO", tempo e quantas pessoas assistem.
//     A borda mostra o sinal: verde = chegando bem, amarelo = internet fraca, vermelho = caiu.
//     Presente grande faz a bolinha piscar dourada. Dá para arrastar para qualquer canto.
//   - Um toque abre o painel transparente: últimos comentários correndo, presentes e curtidas,
//     e os botões microfone, pausar a tela, abrir o Realyz e encerrar (encerrar pede dois toques).
//   - O painel fecha sozinho depois de 6 s sem toque.
// Precisa da permissão "Sobrepor a outros apps" (o app pede antes de começar).
// O que aparece na tela também vai para a live: por isso a bolinha é pequena e o painel fecha sozinho.
object LiveOverlay {
  var onAction: ((String) -> Unit)? = null

  private val main = Handler(Looper.getMainLooper())
  private var wm: WindowManager? = null
  private var root: LinearLayout? = null
  private var lp: WindowManager.LayoutParams? = null
  private var bubble: FrameLayout? = null
  private var bubbleBg: GradientDrawable? = null
  private var bubbleTime: TextView? = null
  private var bubbleViewers: TextView? = null
  private var panel: LinearLayout? = null
  private var head: TextView? = null
  private var signal: TextView? = null
  private var lines: LinearLayout? = null
  private var giftLine: TextView? = null
  private var micBtn: TextView? = null
  private var pauseBtn: TextView? = null
  private var endBtn: TextView? = null
  private var endArmed = false
  private var conn = "ok"
  private val collapse = Runnable { setExpanded(false) }
  private val unflash = Runnable { paintBorder() }
  private val disarm = Runnable {
    endArmed = false
    endBtn?.text = "■ Encerrar"
  }

  fun canDraw(ctx: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(ctx)

  fun openPermission(ctx: Context) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      val i = Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, android.net.Uri.parse("package:" + ctx.packageName))
        .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      ctx.startActivity(i)
    }
  }

  private fun dp(ctx: Context, v: Int): Int =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), ctx.resources.displayMetrics).toInt()

  private fun round(color: Int, radius: Float, stroke: Int = 0, strokeColor: Int = 0) = GradientDrawable().apply {
    setColor(color)
    cornerRadius = radius
    if (stroke > 0) setStroke(stroke, strokeColor)
  }

  private fun label(ctx: Context, size: Float, color: Int = Color.WHITE, bold: Boolean = false) = TextView(ctx).apply {
    setTextColor(color)
    setTextSize(TypedValue.COMPLEX_UNIT_SP, size)
    if (bold) typeface = Typeface.DEFAULT_BOLD
    setShadowLayer(3f, 0f, 1f, Color.argb(160, 0, 0, 0))
  }

  private fun button(ctx: Context, text: String, action: String): TextView = label(ctx, 12f, Color.WHITE, true).apply {
    this.text = text
    gravity = Gravity.CENTER
    setPadding(dp(ctx, 8), dp(ctx, 7), dp(ctx, 8), dp(ctx, 7))
    background = round(Color.argb(70, 255, 255, 255), dp(ctx, 10).toFloat())
    setOnClickListener {
      keepOpen()
      if (action == "end") {
        if (!endArmed) {
          endArmed = true
          this.text = "Toque de novo"
          main.removeCallbacks(disarm)
          main.postDelayed(disarm, 3000)
          return@setOnClickListener
        }
        main.removeCallbacks(disarm)
        endArmed = false
      }
      onAction?.invoke(action)
    }
  }

  private fun paintBorder() {
    val ctx = root?.context ?: return
    val c = when (conn) {
      "fraco" -> Color.rgb(255, 196, 0)
      "caiu" -> Color.rgb(229, 72, 77)
      "pausado" -> Color.rgb(160, 160, 160)
      else -> Color.rgb(48, 209, 88)
    }
    bubbleBg?.setStroke(dp(ctx, 3), c)
  }

  private fun keepOpen() {
    main.removeCallbacks(collapse)
    main.postDelayed(collapse, 6000)
  }

  private fun setExpanded(on: Boolean) {
    panel?.visibility = if (on) View.VISIBLE else View.GONE
    if (on) keepOpen() else main.removeCallbacks(collapse)
    val r = root
    val p = lp
    if (r != null && p != null) try { wm?.updateViewLayout(r, p) } catch (e: Throwable) {}
  }

  @SuppressLint("ClickableViewAccessibility")
  fun show(ctx0: Context): Boolean {
    val ctx = ctx0.applicationContext
    if (!canDraw(ctx)) return false
    main.post {
      if (root != null) {
        root?.visibility = View.VISIBLE
        return@post
      }
      val w = ctx.getSystemService(Context.WINDOW_SERVICE) as WindowManager
      wm = w
      @Suppress("DEPRECATION")
      val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      else WindowManager.LayoutParams.TYPE_PHONE
      val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        type,
        // Não pega o teclado nem os toques fora da telinha: o jogo continua normal.
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
        PixelFormat.TRANSLUCENT
      ).apply {
        gravity = Gravity.TOP or Gravity.START
        x = dp(ctx, 8)
        y = dp(ctx, 90)
      }
      lp = params

      val col = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }

      // Bolinha
      val bg = round(Color.argb(150, 10, 10, 14), dp(ctx, 30).toFloat(), dp(ctx, 3), Color.rgb(48, 209, 88))
      bubbleBg = bg
      val b = FrameLayout(ctx).apply {
        background = bg
        setPadding(dp(ctx, 10), dp(ctx, 6), dp(ctx, 12), dp(ctx, 6))
      }
      val bRow = LinearLayout(ctx).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = Gravity.CENTER_VERTICAL
      }
      val dot = View(ctx).apply { background = round(Color.rgb(255, 59, 92), dp(ctx, 5).toFloat()) }
      bRow.addView(dot, LinearLayout.LayoutParams(dp(ctx, 9), dp(ctx, 9)).apply { rightMargin = dp(ctx, 6) })
      val bt = label(ctx, 12f, Color.WHITE, true).apply { text = "AO VIVO" }
      bubbleTime = bt
      bRow.addView(bt)
      val bv = label(ctx, 12f, Color.rgb(255, 214, 107), true).apply { text = "  👁 0" }
      bubbleViewers = bv
      bRow.addView(bv)
      b.addView(bRow)
      bubble = b
      col.addView(b, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT))

      // Pisca o ponto vermelho, para ficar claro que está transmitindo.
      val blink = object : Runnable {
        var on = true
        override fun run() {
          on = !on
          dot.alpha = if (on) 1f else 0.25f
          if (root != null) main.postDelayed(this, 700)
        }
      }
      main.postDelayed(blink, 700)

      // Painel
      val pn = LinearLayout(ctx).apply {
        orientation = LinearLayout.VERTICAL
        background = round(Color.argb(140, 10, 10, 14), dp(ctx, 14).toFloat())
        setPadding(dp(ctx, 12), dp(ctx, 10), dp(ctx, 12), dp(ctx, 10))
        visibility = View.GONE
        setOnClickListener { keepOpen() }
      }
      head = label(ctx, 13f, Color.WHITE, true).also { pn.addView(it) }
      signal = label(ctx, 11f, Color.rgb(48, 209, 88)).also { pn.addView(it, LinearLayout.LayoutParams(-2, -2).apply { topMargin = dp(ctx, 2) }) }
      giftLine = label(ctx, 12f, Color.rgb(255, 214, 107), true).apply { visibility = View.GONE }.also {
        pn.addView(it, LinearLayout.LayoutParams(-2, -2).apply { topMargin = dp(ctx, 6) })
      }
      val ls = LinearLayout(ctx).apply { orientation = LinearLayout.VERTICAL }
      lines = ls
      pn.addView(ls, LinearLayout.LayoutParams(dp(ctx, 240), -2).apply { topMargin = dp(ctx, 6) })
      val row = LinearLayout(ctx).apply { orientation = LinearLayout.HORIZONTAL }
      val m = button(ctx, "🎙 Mic", "mic").also { micBtn = it }
      val pz = button(ctx, "⏸ Pausar", "pause").also { pauseBtn = it }
      val op = button(ctx, "Realyz", "open")
      val en = button(ctx, "■ Encerrar", "end").also { endBtn = it }
      for (v in listOf(m, pz, op, en)) row.addView(v, LinearLayout.LayoutParams(0, -2, 1f).apply { rightMargin = dp(ctx, 4) })
      pn.addView(row, LinearLayout.LayoutParams(dp(ctx, 260), -2).apply { topMargin = dp(ctx, 8) })
      panel = pn
      col.addView(pn, LinearLayout.LayoutParams(-2, -2).apply { topMargin = dp(ctx, 6) })

      // Arrastar a bolinha (e o painel junto); toque curto abre e fecha o painel.
      var downX = 0f
      var downY = 0f
      var startX = 0
      var startY = 0
      var moved = false
      b.setOnTouchListener { _, e ->
        when (e.action) {
          MotionEvent.ACTION_DOWN -> {
            downX = e.rawX; downY = e.rawY; startX = params.x; startY = params.y; moved = false
            true
          }
          MotionEvent.ACTION_MOVE -> {
            val dx = e.rawX - downX
            val dy = e.rawY - downY
            if (abs(dx) > dp(ctx, 6) || abs(dy) > dp(ctx, 6)) moved = true
            if (moved) {
              params.x = startX + dx.toInt()
              params.y = startY + dy.toInt()
              try { w.updateViewLayout(col, params) } catch (err: Throwable) {}
            }
            true
          }
          MotionEvent.ACTION_UP -> {
            if (!moved) setExpanded(panel?.visibility != View.VISIBLE)
            true
          }
          else -> false
        }
      }

      root = col
      try {
        w.addView(col, params)
      } catch (e: Throwable) {
        root = null
      }
    }
    return true
  }

  // Esconde sem destruir (o Realyz voltou para a frente: a própria tela da live já mostra tudo).
  fun setVisible(on: Boolean) {
    main.post { root?.visibility = if (on) View.VISIBLE else View.GONE }
  }

  fun hide() {
    main.post {
      main.removeCallbacks(collapse)
      main.removeCallbacks(unflash)
      main.removeCallbacks(disarm)
      val r = root
      root = null
      if (r != null) try { wm?.removeView(r) } catch (e: Throwable) {}
      bubble = null; panel = null; lines = null; head = null; signal = null; giftLine = null
      micBtn = null; pauseBtn = null; endBtn = null; bubbleBg = null; endArmed = false
    }
  }

  // Atualiza o que aparece. Chaves: time, viewers, likes, conn ("ok" | "fraco" | "caiu" | "pausado"),
  // signalText, muted, paused, lines (últimos comentários já prontos), gift (texto do presente novo).
  fun update(d: Map<String, Any?>) {
    main.post {
      val ctx = root?.context ?: return@post
      val time = d["time"] as? String ?: ""
      val viewers = (d["viewers"] as? Number)?.toInt() ?: 0
      val likes = (d["likes"] as? Number)?.toInt() ?: 0
      bubbleTime?.text = if (time.isNotEmpty()) "AO VIVO $time" else "AO VIVO"
      bubbleViewers?.text = "  👁 $viewers"
      head?.text = "🔴 AO VIVO $time   👁 $viewers   ❤ $likes"
      (d["conn"] as? String)?.let { conn = it; paintBorder() }
      (d["signalText"] as? String)?.let {
        signal?.text = it
        signal?.setTextColor(when (conn) {
          "fraco" -> Color.rgb(255, 196, 0)
          "caiu" -> Color.rgb(255, 110, 110)
          "pausado" -> Color.rgb(200, 200, 200)
          else -> Color.rgb(48, 209, 88)
        })
      }
      (d["muted"] as? Boolean)?.let { micBtn?.text = if (it) "🔇 Mudo" else "🎙 Mic" }
      (d["paused"] as? Boolean)?.let { pauseBtn?.text = if (it) "▶ Voltar" else "⏸ Pausar" }
      val ls = d["lines"] as? List<*>
      if (ls != null) {
        lines?.removeAllViews()
        for (l in ls.takeLast(4)) {
          val t = label(ctx, 12f).apply {
            text = l?.toString() ?: ""
            maxLines = 2
          }
          lines?.addView(t, LinearLayout.LayoutParams(-1, -2).apply { topMargin = dp(ctx, 2) })
        }
      }
      val gift = d["gift"] as? String
      if (!gift.isNullOrEmpty()) {
        giftLine?.text = "🎁 $gift"
        giftLine?.visibility = View.VISIBLE
        // Presente: a bolinha fica dourada por 2,5 s (dá para notar sem abrir o painel).
        bubbleBg?.setStroke(dp(ctx, 4), Color.rgb(245, 195, 49))
        main.removeCallbacks(unflash)
        main.postDelayed(unflash, 2500)
        main.postDelayed({ giftLine?.visibility = View.GONE }, 6000)
      }
    }
  }
}
