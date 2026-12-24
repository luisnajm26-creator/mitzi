import { create } from 'zustand'
import { db, type BookRecord, type ProgressRecord, type ReviewRecord } from './db'
import { refreshCollections } from './collections'

interface LibraryState {
  books: BookRecord[]
  progress: Record<string, ProgressRecord>
  /** tus calificaciones, por libro (0 estrellas: dijiste «Ahora no» al terminarlo) */
  reviews: Record<string, ReviewRecord>
  loaded: boolean
  scanning: { done: number; total: number } | null
  /** archivos que no se pudieron leer, con el motivo */
  failed: { name: string; reason: string }[]
}

export const useLibrary = create<LibraryState>(() => ({
  books: [],
  progress: {},
  reviews: {},
  loaded: false,
  scanning: null,
  failed: [],
}))

/** Orden del carrusel: lo último que leíste primero, luego lo más nuevo. */
const byRecent = (a: BookRecord, b: BookRecord) =>
  (b.lastOpenedAt ?? 0) - (a.lastOpenedAt ?? 0) || b.addedAt - a.addedAt || a.title.localeCompare(b.title)

/** Nombre legible de una ruta o de una dirección content:// de Android. */
const fileName = (path: string) => decodeURIComponent(path).split(/[\\/:]/).pop() || path

/** Califica un libro (0 estrellas la quita); se sincroniza como lo demás. */
export async function saveReview(bookId: string, stars: number, text?: string) {
  const record: ReviewRecord = { bookId, stars, text: text?.trim() || undefined, updatedAt: Date.now() }
  await db.reviews.put(record)
  useLibrary.setState(s => ({ reviews: { ...s.reviews, [bookId]: record } }))
}

export async function refreshLibrary() {
  const [books, progress, failed, reviews] = await Promise.all([
    db.books.filter(b => !b.missing).toArray(),
    db.progress.toArray(),
    db.files.filter(f => f.bookId === '!error').toArray(),
    db.reviews.toArray(),
    refreshCollections(),
  ])
  books.sort(byRecent)
  useLibrary.setState({
    books,
    progress: Object.fromEntries(progress.map(p => [p.bookId, p])),
    reviews: Object.fromEntries(reviews.map(r => [r.bookId, r])),
    failed: failed.map(f => ({ name: f.name ?? fileName(f.path), reason: f.error ?? 'Motivo desconocido' })),
    loaded: true,
  })
}
