import { useEffect, useState } from 'react'
import { Section } from '../../ui/controls'
import { downloadVoice, NEURAL_VOICES, removeVoice, storedVoices } from './neural'

/**
 * Voces neuronales: se descargan una vez (de Hugging Face) y después leen sin internet, en la PC
 * y en el teléfono. Aparecen en la barra de lectura en voz alta junto a las del sistema.
 */
export function NeuralVoicesSection() {
  const [stored, setStored] = useState<Set<string> | null>(null)
  const [busy, setBusy] = useState<Record<string, number | string>>({})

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
      <ul className="neural-voices">
        {NEURAL_VOICES.map(v => {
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
                <button onClick={() => remove(v.id)}>Quitar</button>
              ) : (
                <button onClick={() => download(v.id)} disabled={!stored}>
                  Descargar
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </Section>
  )
}
