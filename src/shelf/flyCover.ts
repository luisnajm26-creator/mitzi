/**
 * La portada vuela de la ficha del explorador al centro del carrusel. Es una copia suelta en la
 * página (el explorador se cierra enseguida) y solo cambian transform y opacity.
 */
export function flyCover(from: HTMLElement | null | undefined) {
  if (!from || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const r = from.getBoundingClientRect()
  if (!r.width || !r.height) return
  // la portada se copia a un canvas: el explorador libera su imagen al cerrarse
  const img = from.querySelector('img')
  let ghost: HTMLElement
  if (img?.complete && img.naturalWidth) {
    const canvas = document.createElement('canvas')
    canvas.width = img.naturalWidth
    canvas.height = img.naturalHeight
    canvas.getContext('2d')?.drawImage(img, 0, 0)
    ghost = canvas
  } else ghost = from.cloneNode(true) as HTMLElement
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width}px`,
    height: `${r.height}px`,
    margin: '0',
    zIndex: '60',
    pointerEvents: 'none',
    transformOrigin: '0 0',
    borderRadius: '4px',
    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.45)',
  })
  document.body.appendChild(ghost)
  // shortcut: el destino es donde suele quedar el libro del centro (no se lee de three.js); al llegar se desvanece y no se nota
  const scale = (innerHeight * 0.5) / r.height
  const dx = innerWidth / 2 - (r.width * scale) / 2 - r.left
  const dy = innerHeight * 0.41 - (r.height * scale) / 2 - r.top
  const end = `translate(${dx}px, ${dy}px) scale(${scale})`
  const anim = ghost.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: end, opacity: 1, offset: 0.7 },
      { transform: end, opacity: 0 },
    ],
    { duration: 700, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
  )
  anim.onfinish = () => ghost.remove()
  anim.oncancel = () => ghost.remove()
}
