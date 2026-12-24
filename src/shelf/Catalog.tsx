import { useEffect, useState } from 'react'
import { useBackHandler } from '../app/back'
import { coverUrl, searchCatalog, type CatalogBook, type CatalogLang } from '../library/gutenberg'
import { syncLibrary } from '../library/scanner'
import { platform } from '../platform'
import { Segment } from '../ui/controls'
import { Icon } from '../ui/Icon'

type Status = 'bajando' | 'listo' | string

/** Libros gratis: buscar en Project Gutenberg (dominio público) y bajarlos a la biblioteca. */
export function Catalog({ onClose }: { onClose(): void }) {
  useBackHandler(true, onClose)
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [lang, setLang] = useState<CatalogLang>('es')
  const [books, setBooks] = useState<CatalogBook[]>([])
  const [next, setNext] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [status, setStatus] = useState<Record<number, Status>>({})

  const load = async (start: number) => {
    setLoading(true)
    setError(null)
    try {
      const page = await searchCatalog(query, lang, start)
      setBooks(list => (start > 1 ? [...list, ...page.books.filter(b => !list.some(x => x.id === b.id))] : page.books))
      setNext(page.next)
    } catch {
      setError('No se pudo conectar con Project Gutenberg. Revisa tu conexión a internet.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setBooks([])
    void load(1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, lang])

  const download = async (book: CatalogBook) => {
    if (!platform.downloadGutenberg) return platform.openExternal(`https://www.gutenberg.org/ebooks/${book.id}`)
    setStatus(s => ({ ...s, [book.id]: 'bajando' }))
    try {
      await platform.downloadGutenberg(book.id, book.title)
      setStatus(s => ({ ...s, [book.id]: 'listo' }))
      void syncLibrary()
    } catch (e) {
      setStatus(s => ({ ...s, [book.id]: e instanceof Error ? e.message : 'No se pudo descargar' }))
    }
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet catalog" onClick={e => e.stopPropagation()} role="dialog" aria-label="Libros gratis">
        <header className="sheet-header settings-header">
          <h2>Libros gratis</h2>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar">
            <Icon name="close" />
          </button>
        </header>
        <div className="catalog-search">
          <form
            className="search-box"
            onSubmit={e => {
              e.preventDefault()
              setQuery(text)
            }}
          >
            <Icon name="search" size={18} />
            <input value={text} onChange={e => setText(e.target.value)} placeholder="Título o autor" aria-label="Buscar en el catálogo" enterKeyHint="search" />
          </form>
          <Segment<CatalogLang>
            value={lang}
            options={[
              { value: 'es', label: 'Español' },
              { value: 'en', label: 'Inglés' },
              { value: 'todos', label: 'Todos' },
            ]}
            onChange={setLang}
          />
        </div>
        <p className="sheet-note">
          {query ? `Resultados para «${query}»` : 'Los más descargados'} · libros de dominio público de Project Gutenberg, gratis y legales.
          {platform.kind === 'electron' && ' Se guardan en tu carpeta principal.'}
          {platform.kind === 'android' && ' Se guardan dentro de Mitzi.'}
        </p>
        {error && <p className="explorer-empty">{error}</p>}
        {!loading && !error && books.length === 0 && <p className="explorer-empty">No se encontraron libros.</p>}
        <ul className="catalog-list">
          {books.map(b => {
            const st = status[b.id]
            return (
              <li key={b.id}>
                <span className="catalog-cover">
                  <img src={coverUrl(b.id)} alt="" loading="lazy" onError={e => (e.currentTarget.style.visibility = 'hidden')} />
                </span>
                <span className="catalog-text">
                  <strong>{b.title}</strong>
                  {b.author && <small>{b.author}</small>}
                  {st && st !== 'bajando' && st !== 'listo' && <small className="catalog-error">{st}</small>}
                </span>
                <button className="ghost-button small" disabled={st === 'bajando' || st === 'listo'} onClick={() => download(b)}>
                  {st === 'bajando' ? 'Bajando…' : st === 'listo' ? 'En tu biblioteca' : platform.downloadGutenberg ? 'Descargar' : 'Ver en Gutenberg'}
                </button>
              </li>
            )
          })}
        </ul>
        {loading && <p className="sheet-note">Buscando…</p>}
        {next && !loading && (
          <button className="ghost-button catalog-more" onClick={() => load(next)}>
            Más resultados
          </button>
        )}
      </div>
    </div>
  )
}
