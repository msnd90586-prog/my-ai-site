/**
 * Decodes a base64 string into a Uint8Array.
 */
function decodeBase64(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

/**
 * Decodes raw PCM audio data from the Gemini API into an AudioBuffer.
 * The API returns raw PCM (16-bit, little-endian, usually 24kHz mono).
 */
export async function decodeAudioData(
  base64Data: string,
  ctx: AudioContext,
  sampleRate: number = 24000
): Promise<AudioBuffer> {
  const rawBytes = decodeBase64(base64Data);
  
  // Convert Uint8Array to Int16Array (16-bit PCM)
  const dataInt16 = new Int16Array(rawBytes.buffer);
  
  const numChannels = 1; // Gemini TTS output is mono
  const frameCount = dataInt16.length / numChannels;
  
  // Create an AudioBuffer
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
  
  // Fill the buffer with float data (-1.0 to 1.0)
  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      // Normalize 16-bit integer (-32768 to 32767) to float (-1.0 to 1.0)
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  
  return buffer;
}

/**
 * Plays an AudioBuffer using the provided context.
 * Returns the source node so it can be stopped if needed.
 */
export function playBuffer(
  ctx: AudioContext, 
  buffer: AudioBuffer, 
  onEnded?: () => void
): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.onended = () => {
    if (onEnded) onEnded();
  };
  source.start();
  return source;
}
