import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import type { SpeakOptions, SpeechVoice } from './backends'

/**
 * Voces neuronales dentro de Mitzi, sin servidor: Piper (modelos VITS) corre en la página con
 * onnxruntime-web, y espeak-ng (GPL) convierte el texto en fonemas. Los dos vienen con la app (el
 * motor lo empaqueta Vite; los fonemas, public/voces, los copia scripts/copy-pdfjs-assets.mjs); cada voz se descarga aparte de
 * Hugging Face cuando la eliges y queda guardada en el almacenamiento privado de la página (OPFS).
 */
export const NEURAL_PREFIX = 'neural:'

/** Las voces que se ofrecen: en español e inglés, con licencias que permiten usarlas. */
export const NEURAL_VOICES = [
  { id: 'es_MX-claude-high', name: 'Claude (México)', lang: 'es-MX', mb: 63, license: 'Apache 2.0' },
  { id: 'es_MX-ald-medium', name: 'Ald (México)', lang: 'es-MX', mb: 63, license: 'dominio público' },
  { id: 'es_ES-davefx-medium', name: 'Davefx (España)', lang: 'es-ES', mb: 63, license: 'CC0' },
  { id: 'es_ES-sharvard-medium', name: 'Sharvard (España)', lang: 'es-ES', mb: 77, license: 'CC BY 3.0, Universidad de Edimburgo' },
  // calidad baja (16 kHz): suenan más metálicas, pero pesan menos o leen más rápido en teléfonos lentos
  { id: 'es_ES-mls_10246-low', name: 'MLS 10246 (España)', lang: 'es-ES', mb: 63, license: 'CC BY 4.0, Multilingual LibriSpeech' },
  { id: 'es_ES-mls_9972-low', name: 'MLS 9972 (España)', lang: 'es-ES', mb: 63, license: 'CC BY 4.0, Multilingual LibriSpeech' },
  { id: 'es_ES-carlfm-x_low', name: 'Carlfm (España)', lang: 'es-ES', mb: 28, license: 'dominio público' },
  { id: 'en_GB-alba-medium', name: 'Alba (Reino Unido)', lang: 'en-GB', mb: 63, license: 'CC BY 4.0, Universidad de Edimburgo' },
  { id: 'en_US-ljspeech-medium', name: 'LJ (Estados Unidos)', lang: 'en-US', mb: 63, license: 'dominio público' },
] as const

const piper = () => import('@mintplex-labs/piper-tts-web')

/** El motor y los fonemas se sirven desde la app, nunca desde otro sitio (ver shared/csp.ts). */
function wasmPaths() {
  const base = new URL('./voces/', location.href).href
  return {
    // onnxruntime acepta también { wasm }: el .wasm que empaquetó Vite (el .mjs ya va dentro del paquete)
    onnxWasm: { wasm: new URL(ortWasm, location.href).href } as unknown as string,
    piperWasm: `${base}piper_phonemize.wasm`,
    piperData: `${base}piper_phonemize.data`,
  }
}

/** Tamaño de un archivo guardado de la librería (0 si no está o quedó a medias). */
async function savedSize(name: string) {
  try {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('piper')
    return (await (await dir.getFileHandle(name)).getFile()).size
  } catch {
    return 0
  }
}

/** La librería crea el archivo vacío antes de escribirlo: una voz solo cuenta si el modelo y su configuración tienen contenido. */
const complete = async (id: string) => (await savedSize(`${id}.onnx`)) > 0 && (await savedSize(`${id}.onnx.json`)) > 0

export async function storedVoices(): Promise<string[]> {
  try {
    const listed = await (await piper()).stored()
    const ok = await Promise.all(listed.map(complete))
    return listed.filter((_, i) => ok[i])
  } catch {
    // sin almacenamiento privado (navegador muy viejo): no hay voces neuronales
    return []
  }
}

export async function downloadVoice(id: string, onProgress: (fraction: number) => void) {
  const lib = await piper()
  await lib.download(id, p => p.total && p.url.endsWith('.onnx') && onProgress(p.loaded / p.total))
  // la librería termina sin esperar a que se guarde el archivo: se espera aquí (si no, cerrar la app justo después lo perdería)
  for (let i = 0; i < 150; i++) {
    if (await complete(id)) return
    await new Promise(r => setTimeout(r, 200))
  }
  // no se pudo guardar (por ejemplo, sin espacio): se borra lo que haya quedado
  await lib.remove(id)
  throw new Error('No se pudo guardar la voz')
}

export async function removeVoice(id: string) {
  await (await piper()).remove(id)
}

type Session = Awaited<ReturnType<Awaited<ReturnType<typeof piper>>['TtsSession']['create']>>

export class NeuralSpeech {
  #session: Promise<Session> | null = null
  #voiceId = ''
  /** una sola síntesis a la vez: el motor no acepta dos juntas */
  #queue: Promise<unknown> = Promise.resolve()
  #pre: { key: string; blob: Promise<Blob | null> } | null = null
  #audio: HTMLAudioElement | null = null
  #finish: (() => void) | null = null
  #token = 0

  async voices(): Promise<SpeechVoice[]> {
    const stored = new Set(await storedVoices())
    return NEURAL_VOICES.filter(v => stored.has(v.id)).map(v => ({ id: NEURAL_PREFIX + v.id, name: `${v.name} · neuronal`, lang: v.lang }))
  }

  #synth(voiceId: string, text: string): Promise<Blob | null> {
    const run = this.#queue.then(async () => {
      if (this.#voiceId !== voiceId || !this.#session) {
        const { TtsSession } = await piper()
        // la librería guarda una sola sesión y no cambia de voz sola: se descarta para crear otra
        TtsSession._instance = null
        this.#voiceId = voiceId
        this.#session = TtsSession.create({ voiceId, wasmPaths: wasmPaths() })
      }
      return (await this.#session).predict(text)
    })
    this.#queue = run.catch(() => {})
    return run.catch(() => {
      // la próxima vez se vuelve a crear la sesión
      this.#session = null
      return null
    })
  }

  /** false si no se pudo (para leer esa oración con la voz del sistema). */
  async speak(text: string, { voice, rate, next }: SpeakOptions): Promise<boolean> {
    if (!voice?.startsWith(NEURAL_PREFIX)) return false
    const id = voice.slice(NEURAL_PREFIX.length)
    const token = ++this.#token
    const pre = this.#pre
    this.#pre = null
    const blob = await (pre?.key === id + text ? pre.blob : this.#synth(id, text))
    // se pausó mientras se generaba: no se reproduce, y tampoco hay que leerla con otra voz
    if (token !== this.#token) return true
    if (!blob) return false
    // así no hay silencio entre oraciones: la siguiente se genera mientras suena esta
    if (next) this.#pre = { key: id + next, blob: this.#synth(id, next) }
    const url = URL.createObjectURL(blob)
    try {
      await new Promise<void>(resolve => {
        const audio = new Audio(url)
        audio.playbackRate = rate
        this.#audio = audio
        this.#finish = resolve
        audio.onended = () => resolve()
        audio.onerror = () => resolve()
        audio.play().catch(() => resolve())
      })
    } finally {
      URL.revokeObjectURL(url)
      this.#audio = null
      this.#finish = null
    }
    return true
  }

  stop() {
    this.#token++
    this.#pre = null
    this.#audio?.pause()
    this.#finish?.()
  }
}
