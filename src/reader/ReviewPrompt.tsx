import { useState } from 'react'
import { saveReview } from '../library/store'
import { Stars } from '../ui/controls'

/** Al llegar al final de un libro: estrellas y unas palabras (una sola vez; «Ahora no» también cuenta). */
export function ReviewPrompt({ bookId, onDone }: { bookId: string; onDone(): void }) {
  const [stars, setStars] = useState(0)
  const [text, setText] = useState('')
  const finish = (n: number) => {
    saveReview(bookId, n, n ? text : undefined)
    onDone()
  }
  return (
    <div className="review-card" role="dialog" aria-label="Calificar el libro">
      <strong>¿Qué te pareció?</strong>
      <Stars value={stars} size={30} onChange={setStars} />
      {stars > 0 && <textarea value={text} onChange={e => setText(e.target.value)} maxLength={280} rows={2} placeholder="Unas palabras (opcional)" />}
      <div className="review-actions">
        <button className="ghost-button small" onClick={() => finish(0)}>
          Ahora no
        </button>
        <button className="read-button small" disabled={!stars} onClick={() => finish(stars)}>
          Guardar
        </button>
      </div>
    </div>
  )
}
