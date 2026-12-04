// Prueba las reglas para unir los datos de dos equipos al sincronizar (src/sync/merge.ts).
// Uso: node scripts/probar-union.mjs   (Node 24 lee el TypeScript directo, sin compilar)
import assert from 'node:assert/strict'
import { mergeCollection, mergeDevices, newerThanMine } from '../src/sync/merge.ts'

const id = r => r.id
const time = r => r.updatedAt

// gana el cambio más nuevo; lo igual no se vuelve a mandar (si no, se reenviaría en cada sincronización)
const mine = [
  { id: 'a', updatedAt: 10 },
  { id: 'b', updatedAt: 20 },
  { id: 'c', updatedAt: 30 },
]
const theirs = [
  { id: 'a', updatedAt: 15 }, // más nuevo allá: entra
  { id: 'b', updatedAt: 20 }, // igual: no
  { id: 'c', updatedAt: 25 }, // más viejo allá: no
  { id: 'd', updatedAt: 1 }, // no existe aquí: entra
]
assert.deepEqual(newerThanMine(theirs, mine, id, time).map(id), ['a', 'd'])
assert.deepEqual(newerThanMine([], mine, id, time), [])
// un borrado (deleted) también es un cambio más nuevo: tiene que llegar
assert.deepEqual(newerThanMine([{ id: 'a', updatedAt: 11, deleted: true }], mine, id, time), [{ id: 'a', updatedAt: 11, deleted: true }])

// colecciones: libro por libro, y el nombre del cambio más nuevo
const pc = { id: 'x', name: 'Favoritos', createdAt: 5, updatedAt: 100, items: { libro1: { at: 50 }, libro2: { at: 60, removed: true } } }
const tel = { id: 'x', name: 'Favs', createdAt: 3, updatedAt: 90, items: { libro2: { at: 70 }, libro3: { at: 80 } } }
const joined = mergeCollection(pc, tel)
assert.equal(joined.name, 'Favoritos') // la PC lo renombró después
assert.equal(joined.createdAt, 3)
assert.deepEqual(joined.items, { libro1: { at: 50 }, libro2: { at: 70 }, libro3: { at: 80 } }) // el teléfono lo volvió a agregar después de quitarlo
// unir es simétrico: los dos equipos quedan iguales
assert.deepEqual(mergeCollection(tel, pc).items, joined.items)
assert.equal(mergeCollection(tel, pc).name, 'Favoritos')

// estadísticas: de cada dispositivo, la parte más completa; nada se cuenta doble
const part = minutes => ({ minutes, pages: minutes, books: [] })
assert.deepEqual(mergeDevices({ pc: part(30), tel: part(10) }, { pc: part(20), tel: part(15) }), { pc: part(30), tel: part(15) })
assert.equal(mergeDevices({ pc: part(30) }, { pc: part(30) }), null) // sin cambios
assert.equal(mergeDevices({ pc: part(30) }, {}), null)
assert.deepEqual(mergeDevices({}, { tablet: part(0) }), { tablet: part(0) }) // un dispositivo nuevo aunque tenga 0

console.log('Unión al sincronizar: todas las pruebas pasaron.')
