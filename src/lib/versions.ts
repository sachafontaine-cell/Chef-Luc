// Recipe edits. "Save to recipe" makes a new version; the card itself never changes, so any
// version (or the original card) can be brought back. Kept on this phone and in backups.
import { createStore } from './store'
import type { Recipe, Step } from './recipes'

/** Lines to replace, add at the end, or remove (cut), by position. */
export interface LineEdit { i: number; label?: string; text: string; cut?: boolean }
export interface Patch { mise?: LineEdit[]; steps?: LineEdit[] }

export interface Version { at: number; summary: string; mise: string[]; steps: Step[] }
/** active: which version is in use; -1 is the original card. */
export interface History { list: Version[]; active: number }

export const versions = createStore<Record<string, History>>({}, 'versions')

type Card = Pick<Recipe, 'mise' | 'steps'>

/** `from[k]`: the position line k had before the edits. Added lines get positions after the last one. */
function applyEdits<T>(old: T[], edits: LineEdit[] = [], make: (e: LineEdit, text: string, was?: T) => T): { list: T[]; from: number[] } {
  const lines = old.map((line, i) => ({ line, i })), cut = new Set<number>()
  for (const e of [...edits].sort((a, b) => a.i - b.i)) {
    const text = e.text.trim(), known = e.i >= 0 && e.i < old.length
    if (e.cut) { if (known) cut.add(e.i); continue }
    if (!text) continue
    if (known) lines[e.i].line = make(e, text, old[e.i])
    else lines.push({ line: make(e, text), i: Math.max(e.i, (lines.at(-1)?.i ?? -1) + 1) })
  }
  const kept = lines.filter((l) => !cut.has(l.i))
  return { list: kept.map((l) => l.line), from: kept.map((l) => l.i) }
}

/** The recipe with a patch applied, and where each of its lines comes from. */
export function resolve<T extends Card>(r: T, p?: Patch) {
  const mise = applyEdits(r.mise, p?.mise, (_, text) => text)
  const steps = applyEdits<Step>(r.steps, p?.steps, (e, text, was) => ({ label: e.label?.trim() || was?.label || 'Extra', text }))
  return { recipe: { ...r, mise: mise.list, steps: steps.list } as T, from: { mise: mise.from, steps: steps.from } }
}

export function applyPatch<T extends Card>(r: T, p?: Patch): T {
  return !p || (!p.mise?.length && !p.steps?.length) ? r : resolve(r, p).recipe
}

/** An edit written against `r` with `on` already applied, renumbered for `r` itself (removed lines shift the numbers). */
export function renumber(r: Card, on: Patch | undefined, p: Patch): Patch {
  const { from } = resolve(r, on)
  const move = (edits: LineEdit[] = [], at: number[], size: number) => {
    let next = Math.max(size - 1, ...at) + 1
    return [...edits].sort((a, b) => a.i - b.i).map((e) => ({ ...e, i: e.i < at.length ? at[e.i] : next++ }))
  }
  return { mise: move(p.mise, from.mise, r.mise.length), steps: move(p.steps, from.steps, r.steps.length) }
}

/** Patches stack: a later edit to the same line wins. */
export function mergePatch(a: Patch | undefined, b: Patch): Patch {
  const join = (x: LineEdit[] = [], y: LineEdit[] = []) => [...x.filter((e) => !y.some((f) => f.i === e.i)), ...y]
  return { mise: join(a?.mise, b.mise), steps: join(a?.steps, b.steps) }
}

export const historyOf = (n: number, all = versions.get()): History | undefined => all[String(n)]

/** The recipe as currently used: the active version, or the card. */
export function current(r: Recipe, all = versions.get()): Recipe {
  const h = historyOf(r.number, all)
  const v = h && h.active >= 0 ? h.list[h.active] : undefined
  return v ? { ...r, mise: v.mise, steps: v.steps } : r
}
export const versionNumber = (r: Recipe, all = versions.get()) => (historyOf(r.number, all)?.active ?? -1) + 1

/** What a patch changes: positions (in the patched recipe) of new or rewritten lines, and how many lines it removes. */
export function changed(before: Card, p?: Patch) {
  const { recipe: after, from } = resolve(before, p)
  return {
    mise: after.mise.flatMap((m, k) => (m !== before.mise[from.mise[k]] ? [k] : [])),
    steps: after.steps.flatMap((s, k) => { const was = before.steps[from.steps[k]]; return s.text !== was?.text || s.label !== was?.label ? [k] : [] }),
    removed: before.mise.filter((_, i) => !from.mise.includes(i)).length + before.steps.filter((_, i) => !from.steps.includes(i)).length,
  }
}

export function saveVersion(base: Recipe, patch: Patch, summary: string, now = Date.now()) {
  const next = applyPatch(current(base), patch)
  const h = historyOf(base.number) ?? { list: [], active: -1 }
  const list = [...h.list, { at: now, summary: summary.trim() || 'Modifiée', mise: next.mise, steps: next.steps }]
  versions.set({ ...versions.get(), [base.number]: { list, active: list.length - 1 } })
}

/** Use another version; -1 brings back the original card. */
export function useVersion(n: number, index: number) {
  const h = historyOf(n)
  if (!h || index < -1 || index >= h.list.length) return
  versions.set({ ...versions.get(), [n]: { ...h, active: index } })
}
