package expo.modules.realysupdater

import android.app.Activity
import android.content.Intent
import android.os.Bundle

// Segurar o botão do fone (com fio ou Bluetooth) chama a Lotus.
// Quando a pessoa segura o botão do fone, o Android pede para abrir um assistente de voz
// (VOICE_COMMAND, VOICE_SEARCH_HANDS_FREE ou WEB_SEARCH). O Realyz se oferece para atender: na 1ª vez
// o Android pergunta qual app usar (escolhendo Realyz e "Sempre", fica assim).
// Esta tela não aparece: marca o pedido, traz o Realyz para a frente e fecha. O app abre a Lotus ouvindo.
class VozFoneActivity : Activity() {
  companion object {
    @Volatile var pendente = false
    @Volatile var listener: (() -> Unit)? = null
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    pendente = true
    try {
      listener?.invoke()
    } catch (e: Throwable) {}
    try {
      val abrir = packageManager.getLaunchIntentForPackage(packageName)
      if (abrir != null) {
        abrir.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
        abrir.putExtra("realyz_lotus_fone", true)
        startActivity(abrir)
      }
    } catch (e: Throwable) {}
    finish()
    overridePendingTransition(0, 0)
  }
}
