import { useEffect, useMemo, useState } from 'react'
import { Section } from '../../ui/controls'
import { downloadVoice, NEURAL_PREFIX, NEURAL_VOICES, NeuralSpeech, removeVoice, storedVoices } from './neural'

const GROUPS = [
  { lang: 'es', label: 'Español' },
  { lang: 'en', label: 'Inglés' },
]

const SAMPLE: Record<string, string> = {
  es: 'Había una vez un faro que miraba el mar todas las noches, esperando un barco que nunca llegaba.',
  en: 'Once upon a time, a lighthouse watched the sea every night, waiting for a ship that never came.',
}

/**
 * Voces neuronales: se descargan una vez (de Hugging Face) y después leen sin internet, en la PC
 * y en el teléfono. Aparecen en la barra de lectura en voz alta junto a las del sistema.
 */
export function NeuralVoicesSection() {
  const [stored, setStored] = useState<Set<string> | null>(null)
  const [busy, setBusy] = useState<Record<string, number | string>>({})
  const [playing, setPlaying] = useState<string | null>(null)
  const speech = useMemo(() => new NeuralSpeech(), [])
  useEffect(() => () => speech.stop(), [speech])

  /** Una frase de prueba para comparar las voces sin abrir un libro. */
  const listen = async (id: string, lang: string) => {
    speech.stop()
    if (playing === id) return setPlaying(null)
    setPlaying(id)
    await speech.speak(SAMPLE[lang.slice(0, 2)] ?? SAMPLE.es, { voice: NEURAL_PREFIX + id, rate: 1 })
    setPlaying(p => (p === id ? null : p))
  }

  useEffect(() => {
    storedVoices().then(list => setStored(new Set(list)))
  }, [])

  const download = async (id: string) => {
    setBusy(b => ({ ...b, [id]: 0 }))
    try {
      await downloadVoice(id, f => setBusy(b => ({ ...b, [id]: f })))
      setStored(s => new Set([...(s ?? []), id]))
      setBusy(({ [id]: _, ...rest }) => rest)
    } catch {
      setBusy(b => ({ ...b, [id]: 'No se pudo descargar. Revisa tu conexión.' }))
    }
  }

  const remove = async (id: string) => {
    await removeVoice(id)
    setStored(s => new Set([...(s ?? [])].filter(x => x !== id)))
  }

  return (
    <Section title="Voces neuronales">
      <p className="voice-server-note">
        Voces que suenan casi humanas y leen sin internet. Cada una se descarga una vez; después elígela en la barra de lectura en voz
        alta.
      </p>
      {GROUPS.map(group => (
        <div key={group.lang}>
          <h4 className="neural-group">{group.label}</h4>
          <ul className="neural-voices">
            {NEURAL_VOICES.filter(v => v.lang.startsWith(group.lang)).map(v => {
              const state = busy[v.id]
              const has = stored?.has(v.id)
              return (
                <li key={v.id}>
                  <span>
                    <strong>{v.name}</strong>
                    <small>
                      {v.mb} MB · {v.license}
                    </small>
                    {typeof state === 'string' && <small className="neural-error">{state}</small>}
                  </span>
                  {typeof state === 'number' ? (
                    <span className="neural-progress" aria-label={`Descargando ${Math.round(state * 100)} %`}>
                      {Math.round(state * 100)} %
                    </span>
                  ) : has ? (
                    <span className="neural-actions">
                      <button onClick={() => listen(v.id, v.lang)} aria-pressed={playing === v.id}>
                        {playing === v.id ? 'Detener' : 'Escuchar'}
                      </button>
                      <button onClick={() => remove(v.id)}>Quitar</button>
                    </span>
                  ) : (
                    <button onClick={() => download(v.id)} disabled={!stored}>
                      Descargar
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </Section>
  )
}
