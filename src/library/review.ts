import type { AnnotationRecord } from './db'

const WEEK = 7 * 24 * 60 * 60_000

/** Número fijo para cada texto (FNV-1a): el mismo día da siempre las mismas frases. */
function hash(text: string) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

/**
 * Para recordar: `count` subrayados del día, de libros distintos si se puede. Prefiere los de
 * hace más de una semana (los recientes todavía los recuerdas) y cambian a medianoche.
 */
export function pickForDay(list: AnnotationRecord[], day: string, count = 3, now = Date.now()) {
  const alive = list.filter(a => !a.deleted && a.text.trim())
  const old = alive.filter(a => now - a.createdAt > WEEK)
  const pool = (old.length >= count ? old : alive).sort((a, b) => hash(day + a.id) - hash(day + b.id))
  const picked: AnnotationRecord[] = []
  for (const a of pool) if (picked.length < count && !picked.some(p => p.bookId === a.bookId)) picked.push(a)
  // si hay menos libros que frases, se completa con otras del mismo libro
  for (const a of pool) if (picked.length < count && !picked.includes(a)) picked.push(a)
  return picked
}

/** «¡Melancolía,» → «melancolía»: sin signos alrededor ni guiones suaves. */
export function cleanWord(text: string) {
  return text
    .replace(/\u00ad/g, '')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
}
