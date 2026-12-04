import { lazy, Suspense, useEffect } from 'react'
import { platform } from '../platform'
import { syncLibrary } from '../library/scanner'
import { flushStats } from '../library/stats'
import { refreshLibrary } from '../library/store'
import { Shelf } from '../shelf/Shelf'
import { handleBack } from './back'
import { splashGone } from './splash'
import { checkForUpdate } from './updates'
import { useApp } from './store'
import { useAppSettings } from './settings'
import { initHost } from '../sync/host'
import { autoSync } from '../sync/auto'

const Reader = lazy(() => import('../reader/Reader'))

export function App() {
  const view = useApp(s => s.view)
  const leaving = useApp(s => s.leaving)

  useEffect(() => {
    // primero se muestra lo que ya se conoce; revisar las carpetas (lo pesado) espera a que
    // termine la pantalla de inicio, y luego se deja listo el lector para abrir libros al instante
    refreshLibrary()
      .then(() => splashGone)
      .then(() => {
        syncLibrary()
        // la PC atiende a sus equipos vinculados; el teléfono se pone al día con su PC
        initHost()
        autoSync('inicio')
        // ¿hay una versión nueva publicada? (a lo sumo una vez al día; sin internet no pasa nada)
        if (useAppSettings.getState().autoUpdates) setTimeout(() => checkForUpdate().catch(() => {}), 4000)
        const idle = window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 1200))
        idle(() => void import('../reader/Reader'))
      })
    const offLibrary = platform.onLibraryChanged(() => syncLibrary())
    // al volver a la app (p. ej. después de copiar libros) se revisan las carpetas
    const onVisible = () => {
      // al irse (inicio, otra app, la bandeja) se guarda lo leído: Android puede cerrar Mitzi después
      if (document.visibilityState !== 'visible') return void flushStats()
      syncLibrary()
      autoSync('volver')
    }
    // al cerrar un libro, lo leído se pasa a la PC enseguida
    const offView = useApp.subscribe((state, prev) => {
      if (prev.view.name === 'reader' && state.view.name === 'shelf') autoSync('libro')
    })
    // en la PC: quedarse en la bandeja al cerrar; en Android: seguir atenta en segundo plano
    // (con un aviso fijo). Las dos, solo si se eligieron
    platform.setTray?.(useAppSettings.getState().keepInTray)
    if (useAppSettings.getState().backgroundSync) void platform.setBackgroundSync?.(true)
    const offTray = useAppSettings.subscribe((s, prev) => {
      if (s.keepInTray !== prev.keepInTray) platform.setTray?.(s.keepInTray)
      if (s.backgroundSync !== prev.backgroundSync) void platform.setBackgroundSync?.(s.backgroundSync)
    })
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      offLibrary()
      offView()
      offTray()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault()
        platform.toggleFullscreen()
      }
      // en la biblioteca, Esc cierra lo último que se abrió (Configuración, una colección…);
      // el lector maneja su propio Esc
      else if (e.key === 'Escape' && useApp.getState().view.name === 'shelf') handleBack()
    }
    // arrastrar libros a la ventana los copia a la carpeta principal
    const onDragOver = (e: DragEvent) => e.preventDefault()
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      const files = [...(e.dataTransfer?.files ?? [])].filter(f => /\.(epub|pdf)$/i.test(f.name))
      if (files.length) platform.importDropped(files)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    // gesto "atrás" de Android: primero cierra lo que esté abierto (un menú, el explorador,
    // un panel); en el lector actúa como Esc; en la biblioteca, sin nada abierto, sale de la app
    const offBack = platform.onBackButton?.(() => {
      if (handleBack()) return
      if (useApp.getState().view.name === 'reader') window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      else platform.exitApp?.()
    })
    return () => {
      offBack?.()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
    }
  }, [])

  return (
    <>
      <Shelf active={view.name === 'shelf' || leaving} />
      {view.name === 'reader' && (
        <Suspense fallback={null}>
          <Reader key={view.bookId} bookId={view.bookId} />
        </Suspense>
      )}
    </>
  )
}
