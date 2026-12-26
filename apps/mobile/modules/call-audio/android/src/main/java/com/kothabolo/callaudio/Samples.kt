package com.kothabolo.callaudio

import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.min
import kotlin.math.sqrt

/** Gemini uses whole numbers of two bytes, the small byte first. */
internal fun ShortArray.toBytes(count: Int): ByteArray {
  val bytes = ByteBuffer.allocate(count * 2).order(ByteOrder.LITTLE_ENDIAN)
  for (index in 0 until count) bytes.putShort(this[index])
  return bytes.array()
}

internal fun ByteArray.toSamples(): ShortArray {
  val samples = ShortArray(size / 2)
  ByteBuffer.wrap(this).order(ByteOrder.LITTLE_ENDIAN).asShortBuffer().get(samples)
  return samples
}

/** How loud it is, from 0 to 1. The website uses the same scale. */
internal fun loudness(samples: ShortArray, count: Int): Double {
  if (count == 0) return 0.0
  var sum = 0.0
  for (index in 0 until count) sum += samples[index].toDouble() * samples[index]
  return min(1.0, sqrt(sum / count) / 32_768 * 6)
}
