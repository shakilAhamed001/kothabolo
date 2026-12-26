package com.kothabolo.callaudio

import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build

private val EARPHONES = setOf(
  AudioDeviceInfo.TYPE_WIRED_HEADSET,
  AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
  AudioDeviceInfo.TYPE_USB_HEADSET,
  AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
  26 // TYPE_BLE_HEADSET, new in Android 12
)

/** Puts the phone in "call" mode, with the sound on earphones if there are any, or else the loudspeaker. */
class CallRoute(private val manager: AudioManager, private val onLost: () -> Unit) {
  private val oldMode = manager.mode

  // Another app, such as a phone call, needs the sound now.
  private val listener = AudioManager.OnAudioFocusChangeListener { change ->
    if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) onLost()
  }
  private val attributes = AudioAttributes.Builder()
    .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
    .build()
  private val focus =
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
        .setAudioAttributes(attributes)
        .setOnAudioFocusChangeListener(listener)
        .build()
    } else {
      null
    }

  @Suppress("DEPRECATION")
  fun open() {
    val answer =
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        manager.requestAudioFocus(focus!!)
      } else {
        manager.requestAudioFocus(listener, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
      }
    check(answer != AudioManager.AUDIOFOCUS_REQUEST_FAILED) { "Another call is using the sound" }
    manager.mode = AudioManager.MODE_IN_COMMUNICATION
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      val devices = manager.availableCommunicationDevices
      val best = devices.firstOrNull { it.type in EARPHONES }
        ?: devices.firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
      best?.let { manager.setCommunicationDevice(it) }
    } else {
      val earphones = manager.getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { it.type in EARPHONES }
      manager.isSpeakerphoneOn = !earphones
    }
  }

  @Suppress("DEPRECATION")
  fun close() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      manager.clearCommunicationDevice()
    } else {
      manager.isSpeakerphoneOn = false
    }
    manager.mode = oldMode
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.abandonAudioFocusRequest(focus!!)
    } else {
      manager.abandonAudioFocus(listener)
    }
  }
}
