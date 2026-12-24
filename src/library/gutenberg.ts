/**
 * Catálogo de Project Gutenberg (libros de dominio público, gratis y legales) por su OPDS: un feed
 * Atom que la app lee directo (Gutenberg permite pedirlo desde otras páginas). La descarga del
 * EPUB no lo permite, por eso la hace la parte nativa (`platform.downloadGutenberg`).
 */
const SITE = 'https://www.gutenberg.org'

export type CatalogLang = 'es' | 'en' | 'todos'

export interface CatalogBook {
  /** número del libro en Gutenberg */
  id: number
  title: string
  author: string
}

export interface CatalogPage {
  books: CatalogBook[]
  /** desde dónde sigue la página siguiente, si hay */
  next: number | null
}

/** Dirección de la búsqueda: sin texto, los más descargados (en el idioma elegido). */
export function searchUrl(text: string, lang: CatalogLang, start = 1) {
  const query = [lang === 'todos' ? '' : `l.${lang}`, text.trim()].filter(Boolean).join(' ')
  const params = new URLSearchParams(query ? { query } : { sort_order: 'downloads' })
  if (start > 1) params.set('start_index', String(start))
  return `${SITE}/ebooks/search.opds/?${params}`
}

/** «Don Quijote (Spanish)» → «Don Quijote»: Gutenberg agrega el idioma al título. */
export const cleanTitle = (title: string) => title.replace(/(\s*\([A-Z][a-z]+\))+$/, '').trim()

/** «https://www.gutenberg.org/ebooks/2000.opds» → 2000; null si es otra cosa (autores, avisos). */
export function bookIdOf(entryId: string) {
  const m = /\/ebooks\/(\d+)\.opds$/.exec(entryId.trim())
  return m ? Number(m[1]) : null
}

export const coverUrl = (id: number) => `${SITE}/cache/epub/${id}/pg${id}.cover.medium.jpg`

export async function searchCatalog(text: string, lang: CatalogLang, start = 1): Promise<CatalogPage> {
  const res = await fetch(searchUrl(text, lang, start))
  if (!res.ok) throw new Error(`Project Gutenberg respondió ${res.status}`)
  const doc = new DOMParser().parseFromString(await res.text(), 'application/xml')
  const books: CatalogBook[] = []
  for (const entry of doc.getElementsByTagName('entry')) {
    const id = bookIdOf(entry.getElementsByTagName('id')[0]?.textContent ?? '')
    if (!id) continue
    books.push({
      id,
      title: cleanTitle(entry.getElementsByTagName('title')[0]?.textContent ?? ''),
      author: entry.getElementsByTagName('content')[0]?.textContent?.trim() ?? '',
    })
  }
  const nextHref = [...doc.getElementsByTagName('link')].find(l => l.getAttribute('rel') === 'next')?.getAttribute('href') ?? ''
  const next = Number(new URLSearchParams(nextHref.split('?')[1] ?? '').get('start_index')) || null
  return { books, next }
}
