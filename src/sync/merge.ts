import type { CollectionRecord, DayPart } from '../library/db'

/**
 * Las reglas para unir los datos de dos equipos, sin base de datos: así se prueban con
 * `node scripts/probar-union.mjs`. Las usa mergeSnapshot (snapshot.ts).
 */

/** Los registros del otro que aquí no existen o que él cambió después (gana el cambio más nuevo). */
export function newerThanMine<T>(theirs: T[], mine: T[], id: (r: T) => string, time: (r: T) => number) {
  const local = new Map(mine.map(r => [id(r), r]))
  return theirs.filter(r => {
    const l = local.get(id(r))
    return !l || time(r) > time(l)
  })
}

/** Une dos versiones de una colección: el nombre del cambio más nuevo y, libro por libro, lo último que se hizo. */
export function mergeCollection(mine: CollectionRecord, theirs: CollectionRecord): CollectionRecord {
  const newer = theirs.updatedAt > mine.updatedAt ? theirs : mine
  const items = { ...mine.items }
  for (const [id, item] of Object.entries(theirs.items)) if (!items[id] || item.at > items[id].at) items[id] = item
  return { ...newer, items, createdAt: Math.min(mine.createdAt, theirs.createdAt) }
}

/**
 * Las partes de cada dispositivo en un día: de cada uno se queda la más completa (solo crece con
 * el día), así nada se cuenta doble. null si no cambió nada.
 */
export function mergeDevices(mine: Record<string, DayPart>, theirs: Record<string, DayPart>) {
  const devices = { ...mine }
  let changed = false
  for (const [id, part] of Object.entries(theirs)) {
    if (part.minutes > (devices[id]?.minutes ?? -1)) {
      devices[id] = part
      changed = true
    }
  }
  return changed ? devices : null
}
