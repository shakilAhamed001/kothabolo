package com.kothabolo.callaudio

import android.annotation.SuppressLint
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.media.audiofx.AcousticEchoCanceler
import android.media.audiofx.NoiseSuppressor
import kotlin.concurrent.thread

private const val RATE = 16_000
/** A twentieth of a second. */
private const val CHUNK = RATE / 20

/** Sends the student's voice in small pieces. The app asks for the permission before this. */
@SuppressLint("MissingPermission")
class Microphone(
  onSound: (ByteArray) -> Unit,
  onLevel: (Double) -> Unit,
  onLost: () -> Unit
) {
  @Volatile var muted = false
  @Volatile private var open = true

  private val record = AudioRecord(
    // Tuned for calls: phones remove the echo of their own loudspeaker here.
    MediaRecorder.AudioSource.VOICE_COMMUNICATION,
    RATE,
    AudioFormat.CHANNEL_IN_MONO,
    AudioFormat.ENCODING_PCM_16BIT,
    maxOf(
      AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT),
      CHUNK * 2 * 4
    )
  )
  private val worker: Thread

  init {
    if (record.state != AudioRecord.STATE_INITIALIZED) {
      record.release()
      throw IllegalStateException("AudioRecord did not start")
    }
    if (AcousticEchoCanceler.isAvailable()) AcousticEchoCanceler.create(record.audioSessionId)?.enabled = true
    if (NoiseSuppressor.isAvailable()) NoiseSuppressor.create(record.audioSessionId)?.enabled = true
    record.startRecording()
    if (record.recordingState != AudioRecord.RECORDSTATE_RECORDING) {
      record.release()
      throw IllegalStateException("The microphone is in use")
    }
    worker = thread(name = "KothaBoloMicrophone") {
      val samples = ShortArray(CHUNK)
      while (open) {
        val count = record.read(samples, 0, CHUNK)
        if (!open) break
        if (count < 0) {
          onLost()
          break
        }
        if (muted) samples.fill(0)
        onSound(samples.toBytes(count))
        onLevel(loudness(samples, count))
      }
    }
  }

  fun close() {
    if (!open) return
    open = false
    record.stop() // Wakes up the worker, which may be waiting for sound.
    worker.join(500)
    record.release()
  }
}
