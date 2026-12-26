package com.kothabolo.callaudio

import android.content.Context
import android.media.AudioManager
import android.util.Base64
import android.view.WindowManager
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The microphone and the loudspeaker during a live call. src/lib/live-audio.ts uses it. */
class CallAudioModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private var microphone: Microphone? = null
  private var tutor: TutorVoice? = null
  private var route: CallRoute? = null

  override fun definition() = ModuleDefinition {
    Name("CallAudio")
    Events("onSound", "onStudentLevel", "onTutorLevel", "onSpeaking", "onLost")

    AsyncFunction("start") {
      stop()
      val manager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val lost = { sendEvent("onLost") }
      try {
        route = CallRoute(manager, lost).also { it.open() }
        tutor = TutorVoice(
          onSpeaking = { sendEvent("onSpeaking", mapOf("speaking" to it)) },
          onLevel = { sendEvent("onTutorLevel", mapOf("level" to it)) }
        )
        microphone = Microphone(
          onSound = { sendEvent("onSound", mapOf("sound" to Base64.encodeToString(it, Base64.NO_WRAP))) },
          onLevel = { sendEvent("onStudentLevel", mapOf("level" to it)) },
          onLost = lost
        )
      } catch (error: Exception) {
        stop()
        throw CodedException("ERR_CALL_AUDIO", "The microphone or the loudspeaker could not start.", error)
      }
      keepScreenOn(true)
    }

    Function("setMuted") { muted: Boolean -> microphone?.muted = muted }
    Function("play") { sound: String -> tutor?.play(Base64.decode(sound, Base64.DEFAULT)) }
    Function("silence") { tutor?.silence() }
    Function("stop") { stop() }

    OnDestroy { stop() }
  }

  @Synchronized
  private fun stop() {
    if (route == null) return
    microphone?.close()
    tutor?.close()
    route?.close()
    microphone = null
    tutor = null
    route = null
    keepScreenOn(false)
  }

  private fun keepScreenOn(on: Boolean) {
    val activity = appContext.currentActivity ?: return
    activity.runOnUiThread {
      val flag = WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
      if (on) activity.window.addFlags(flag) else activity.window.clearFlags(flag)
    }
  }
}
