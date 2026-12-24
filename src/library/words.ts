import { db } from './db'
import { cleanWord } from './review'

/** Al tocar «Definir»: la palabra queda en tu vocabulario (una vez por libro). */
export async function saveWord(bookId: string, text: string) {
  const word = cleanWord(text)
  if (!word || word.length > 60) return
  await db.words.put({ id: `${bookId}:${word}`, bookId, word, updatedAt: Date.now() })
}

/** Se marca borrada (no se elimina) para que el borrado llegue a tus otros equipos. */
export const removeWord = (id: string) => db.words.update(id, { deleted: true, updatedAt: Date.now() })
