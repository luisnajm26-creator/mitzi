// Prueba las funciones puras de las novedades (repaso, vocabulario, estantes, resumen del año).
// Uso: node scripts/probar-novedades.mjs   (Node 24 lee el TypeScript directo, sin compilar)
import assert from 'node:assert/strict'
import { cleanWord, pickForDay } from '../src/library/review.ts'

// ---------- Para recordar ----------
const DAY = 24 * 60 * 60_000
const now = 100 * DAY
const note = (id, bookId, ageDays, extra = {}) => ({ id, bookId, text: `frase ${id}`, createdAt: now - ageDays * DAY, ...extra })
const notes = [
  note('a', 'l1', 30),
  note('b', 'l1', 30),
  note('c', 'l2', 30),
  note('d', 'l3', 30),
  note('e', 'l4', 1), // reciente: no se elige si hay viejas de sobra
  note('f', 'l5', 30, { deleted: true }),
  note('g', 'l6', 30, { text: '  ' }),
]
const today = pickForDay(notes, '2026-12-24', 3, now)
assert.equal(today.length, 3)
assert.deepEqual(today, pickForDay(notes, '2026-12-24', 3, now), 'el mismo día da las mismas frases')
assert.equal(new Set(today.map(a => a.bookId)).size, 3, 'de libros distintos')
assert.ok(!today.some(a => ['e', 'f', 'g'].includes(a.id)), 'sin recientes, borradas ni vacías')
// pocos subrayados: se usan aunque sean recientes y del mismo libro
assert.equal(pickForDay([note('x', 'l1', 0), note('y', 'l1', 0)], '2026-12-24', 3, now).length, 2)
const days = new Set(Array.from({ length: 10 }, (_, i) => pickForDay(notes, `2026-12-${10 + i}`, 3, now).map(a => a.id).join()))
assert.ok(days.size > 1, 'cambian con los días')

// ---------- Vocabulario ----------
assert.equal(cleanWord('¡Melancolía,'), 'melancolía')
assert.equal(cleanWord('«Pa\u00adla\u00adbra»'), 'palabra')
assert.equal(cleanWord('  Nueva   York. '), 'nueva york')
assert.equal(cleanWord('...'), '')

console.log('Novedades: todo bien')
