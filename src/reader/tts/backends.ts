import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { platform } from '../../platform'
import { NEURAL_PREFIX, NeuralSpeech } from './neural'

export interface SpeechVoice {
  id: string
  name: string
  lang: string
}

export interface SpeakOptions {
  voice?: string | null
  lang?: string
  rate: number
  /** La oración que sigue: las voces naturales piden su audio mientras suena esta */
  next?: string
}

/** Voz del sistema: Web Speech en PC/navegador, motor de Android en el teléfono. */
export interface SpeechBackend {
  voices(): Promise<SpeechVoice[]>
  /** Se resuelve cuando termina de leer (o cuando se detiene). */
  speak(text: string, options: SpeakOptions): Promise<void>
  stop(): void
}

class WebSpeech implements SpeechBackend {
  async #all() {
    const synth = window.speechSynthesis
    let list = synth.getVoices()
    if (list.length) return list
    // las voces se cargan solas un momento después de abrir la app
    await new Promise<void>(resolve => {
      const done = () => resolve()
      synth.addEventListener('voiceschanged', done, { once: true })
      setTimeout(done, 1500)
    })
    list = synth.getVoices()
    return list
  }

  async voices() {
    return (await this.#all()).map(v => ({ id: v.voiceURI, name: v.name, lang: v.lang }))
  }

  async speak(text: string, { voice, lang, rate }: SpeakOptions) {
    const all = await this.#all()
    const chosen = all.find(v => v.voiceURI === voice) ?? pickVoice(all, lang, v => v.lang)
    return new Promise<void>(resolve => {
      const u = new SpeechSynthesisUtterance(text)
      u.rate = rate
      if (chosen) u.voice = chosen
      u.lang = chosen?.lang ?? lang ?? 'es'
      u.onend = () => resolve()
      u.onerror = () => resolve()
      window.speechSynthesis.speak(u)
    })
  }

  stop() {
    window.speechSynthesis.cancel()
  }
}

class AndroidSpeech implements SpeechBackend {
  #cache: SpeechVoice[] | null = null

  async voices() {
    if (!this.#cache) {
      const { voices } = await TextToSpeech.getSupportedVoices()
      // el plugin elige la voz por su posición en la lista
      this.#cache = voices.map((v, i) => ({ id: String(i), name: v.name, lang: v.lang }))
    }
    return this.#cache
  }

  async speak(text: string, { voice, lang, rate }: SpeakOptions) {
    const all = await this.voices().catch(() => [])
    const chosen = all.find(v => v.id === voice) ?? pickVoice(all, lang, v => v.lang)
    try {
      await TextToSpeech.speak({ text, lang: chosen?.lang ?? lang ?? 'es-ES', rate, voice: chosen ? Number(chosen.id) : undefined })
    } catch {
      // detenido a mitad de una oración
    }
  }

  stop() {
    TextToSpeech.stop().catch(() => {})
  }
}

/** Primera voz del idioma del libro (es-MX, es-ES…), o la primera disponible. */
function pickVoice<T>(all: T[], lang: string | undefined, langOf: (v: T) => string) {
  const base = (lang ?? 'es').toLowerCase().split('-')[0]
  return all.find(v => langOf(v).toLowerCase().startsWith(base)) ?? all[0]
}

// ---------- voces naturales desde un servidor de voz en la PC ----------

/**
 * Servidor de voz local con la API de OpenAI (POST /v1/audio/speech), por ejemplo
 * Kokoro-FastAPI, o VoiceStudio si ofrece esa API. Mitzi no lo incluye: si lo tienes
 * abierto en tu PC, sus voces aparecen junto a las del sistema.
 */
export interface VoiceServerConfig {
  /** p. ej. http://localhost:8880/v1 */
  url: string
  model: string
}

const SERVER_KEY = 'mitzi-servidor-voz'

export function loadVoiceServer(): VoiceServerConfig | null {
  try {
    const c = JSON.parse(localStorage.getItem(SERVER_KEY) ?? 'null') as VoiceServerConfig | null
    return c?.url ? c : null
  } catch {
    return null
  }
}

export function saveVoiceServer(config: VoiceServerConfig | null) {
  try {
    if (config) localStorage.setItem(SERVER_KEY, JSON.stringify(config))
    else localStorage.removeItem(SERVER_KEY)
  } catch {
    // no es grave
  }
}

/** Kokoro nombra sus voces con el idioma delante: ef_dora = español, af_bella = inglés (EE. UU.)… */
const KOKORO_LANG: Record<string, string> = { a: 'en-US', b: 'en-GB', e: 'es', f: 'fr', h: 'hi', i: 'it', j: 'ja', p: 'pt-BR', z: 'zh' }

const SERVER_PREFIX = 'srv:'

/** Pide la lista de voces al servidor (también sirve para «Probar conexión»). */
export async function serverVoices(config: VoiceServerConfig): Promise<SpeechVoice[]> {
  const res = await fetch(`${config.url.replace(/\/$/, '')}/audio/voices`)
  if (!res.ok) throw new Error(`El servidor respondió ${res.status}`)
  const body = (await res.json()) as { voices?: (string | { id?: string; name?: string })[]; data?: { id?: string; name?: string }[] }
  const list = body.voices ?? body.data ?? []
  return list
    .map(v => (typeof v === 'string' ? v : (v.id ?? v.name ?? '')))
    .filter(Boolean)
    .map(name => ({ id: SERVER_PREFIX + name, name: `${name} · natural`, lang: KOKORO_LANG[name[0]] ?? '' }))
}

class ServerSpeech {
  #audio: HTMLAudioElement | null = null
  #finish: (() => void) | null = null
  #request: AbortController | null = null
  /** Audio de la oración siguiente, pedido mientras suena la actual */
  #pre: { key: string; blob: Promise<Blob | null> } | null = null

  async voices() {
    const config = loadVoiceServer()
    return config ? serverVoices(config) : []
  }

  #fetch(config: VoiceServerConfig, text: string, voice: string, rate: number, signal: AbortSignal) {
    return fetch(`${config.url.replace(/\/$/, '')}/audio/speech`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: config.model, input: text, voice: voice.slice(SERVER_PREFIX.length), speed: rate, response_format: 'mp3' }),
      signal,
    }).then(res => (res.ok ? res.blob() : null))
  }

  /** Devuelve false si el servidor no contestó (para leer esa oración con la voz del sistema). */
  async speak(text: string, { voice, rate, next }: SpeakOptions): Promise<boolean> {
    const config = loadVoiceServer()
    if (!config || !voice) return false
    const request = new AbortController()
    this.#request = request
    const key = (t: string) => `${voice}|${rate}|${t}`
    const pre = this.#pre
    this.#pre = null
    try {
      const blob = await (pre?.key === key(text) ? pre.blob : this.#fetch(config, text, voice, rate, request.signal))
      // si se pausó mientras el servidor generaba el audio, no se reproduce
      if (request.signal.aborted) return true
      if (!blob) return false
      // así no hay silencio entre oraciones: el servidor genera la siguiente mientras suena esta
      if (next) this.#pre = { key: key(next), blob: this.#fetch(config, next, voice, rate, request.signal).catch(() => null) }
      const url = URL.createObjectURL(blob)
      await new Promise<void>(resolve => {
        const audio = new Audio(url)
        this.#audio = audio
        this.#finish = resolve
        audio.onended = () => resolve()
        audio.onerror = () => resolve()
        audio.play().catch(() => resolve())
      })
      URL.revokeObjectURL(url)
      return true
    } catch {
      // pausado a mitad de la petición: no hay que leerla con otra voz
      return request.signal.aborted
    } finally {
      this.#audio = null
      this.#finish = null
    }
  }

  stop() {
    this.#pre = null
    this.#request?.abort()
    this.#audio?.pause()
    this.#finish?.()
  }
}

/** Las voces del sistema, las neuronales descargadas y las del servidor de voz (si hay uno). */
class MixedSpeech implements SpeechBackend {
  #system: SpeechBackend | null
  #server = new ServerSpeech()
  #neural = new NeuralSpeech()

  constructor(system: SpeechBackend | null) {
    this.#system = system
  }

  async voices() {
    const [neural, natural, system] = await Promise.all([
      this.#neural.voices().catch(() => []),
      this.#server.voices().catch(() => []),
      this.#system?.voices() ?? Promise.resolve([]),
    ])
    return [...neural, ...natural, ...system]
  }

  async speak(text: string, options: SpeakOptions) {
    // si el servidor se cerró, sigue la voz del sistema (si no, se saltaría oraciones sin leerlas)
    if (options.voice?.startsWith(SERVER_PREFIX) && (await this.#server.speak(text, options))) return
    if (options.voice?.startsWith(NEURAL_PREFIX) && (await this.#neural.speak(text, options))) return
    const own = options.voice?.startsWith(SERVER_PREFIX) || options.voice?.startsWith(NEURAL_PREFIX)
    await this.#system?.speak(text, { ...options, voice: own ? null : options.voice })
  }

  stop() {
    this.#system?.stop()
    this.#server.stop()
    this.#neural.stop()
  }
}

export function createSpeechBackend(): SpeechBackend {
  // las del sistema (motor de Android o de la PC) más las neuronales; el servidor de voz solo se configura en la PC
  return new MixedSpeech(platform.kind === 'android' ? new AndroidSpeech() : 'speechSynthesis' in window ? new WebSpeech() : null)
}
