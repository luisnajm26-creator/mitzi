/**
 * Reproduce un audio (una oración) hasta que termina, falla o se llama a `stop`.
 * Lo usan el servidor de voz y las voces neuronales.
 */
export function playBlob(blob: Blob, rate = 1) {
  const url = URL.createObjectURL(blob)
  const audio = new Audio(url)
  audio.playbackRate = rate
  let finish = () => {}
  const done = new Promise<void>(resolve => {
    finish = resolve
    audio.onended = () => resolve()
    audio.onerror = () => resolve()
    audio.play().catch(() => resolve())
  }).finally(() => URL.revokeObjectURL(url))
  return {
    done,
    stop() {
      audio.pause()
      finish()
    },
  }
}
