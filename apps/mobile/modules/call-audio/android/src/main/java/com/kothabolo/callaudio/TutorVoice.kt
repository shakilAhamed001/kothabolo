package com.kothabolo.callaudio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import java.util.ArrayDeque
import kotlin.concurrent.thread
import kotlin.math.min

/** Gemini sends 24,000 samples a second. */
private const val RATE = 24_000
/** A fiftieth of a second. Small pieces let the tutor stop quickly. */
private const val PIECE = RATE / 50
/** The next words may be a moment late. That is not the end of the sentence. */
private const val PAUSE_PIECES = 15

/** Plays the tutor's voice. Silence is played in between, so the first word never gets cut off. */
class TutorVoice(private val onSpeaking: (Boolean) -> Unit, private val onLevel: (Double) -> Unit) {
  private val waiting = ArrayDeque<ShortArray>()
  /** How much of the first waiting part has been played. */
  private var used = 0
  @Volatile private var open = true

  private val track = AudioTrack.Builder()
    .setAudioAttributes(
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
        .build()
    )
    .setAudioFormat(
      AudioFormat.Builder()
        .setSampleRate(RATE)
        .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
        .build()
    )
    .setBufferSizeInBytes(
      maxOf(
        AudioTrack.getMinBufferSize(RATE, AudioFormat.CHANNEL_OUT_MONO, AudioFormat.ENCODING_PCM_16BIT),
        PIECE * 2 * 4
      )
    )
    .setTransferMode(AudioTrack.MODE_STREAM)
    .build()

  private val worker = thread(name = "KothaBoloTutor") {
    track.play()
    val piece = ShortArray(PIECE)
    var quiet = PAUSE_PIECES
    while (open) {
      val filled = take(piece)
      if (filled > 0) {
        if (quiet >= PAUSE_PIECES) onSpeaking(true)
        quiet = 0
        onLevel(loudness(piece, PIECE))
      } else if (quiet < PAUSE_PIECES) {
        quiet += 1
        if (quiet == 1) onLevel(0.0)
        if (quiet == PAUSE_PIECES) onSpeaking(false)
      }
      if (track.write(piece, 0, PIECE) < 0) break
    }
  }

  /** Fills the piece with waiting sound, and the rest with silence. Returns how much was sound. */
  private fun take(piece: ShortArray): Int = synchronized(waiting) {
    var filled = 0
    while (filled < piece.size) {
      val next = waiting.peekFirst() ?: break
      val count = min(piece.size - filled, next.size - used)
      next.copyInto(piece, filled, used, used + count)
      filled += count
      used += count
      if (used == next.size) {
        waiting.removeFirst()
        used = 0
      }
    }
    piece.fill(0, filled)
    filled
  }

  fun play(sound: ByteArray) {
    val samples = sound.toSamples()
    if (samples.isNotEmpty()) synchronized(waiting) { waiting.addLast(samples) }
  }

  /** The student interrupted, so the tutor stops at once. */
  fun silence() = synchronized(waiting) {
    waiting.clear()
    used = 0
  }

  fun close() {
    if (!open) return
    open = false
    track.pause() // Wakes up the worker, which may be waiting for room.
    track.flush()
    worker.join(500)
    track.release()
  }
}
