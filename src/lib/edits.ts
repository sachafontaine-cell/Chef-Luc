// "Garder dans la recette": the change is written into the recipe's card (its Google Doc in Drive, the one
// place the recipe lives). The new text replaces the old one; the Doc's version history keeps the old one.
import { familyAction, familyKey, refreshLibrary } from './family'
import type { Recipe, Step } from './recipes'
import { recipeSaved, session } from './session'
import { applyPatch, renumber, versions, type Patch } from './versions'

export async function saveEdit(number: number, mise: string[], steps: Step[], summary: string): Promise<void> {
  if (!familyKey()) throw new Error('lien famille absent : ouvrez une fois le lien du Control Center dans Chrome')
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new Error('pas de connexion internet')
  const r = await familyAction({ a: 'updateRecipe', number, mise, steps, summary })
  if (!r?.ok) throw new Error(r?.error === 'action' ? 'le script Google n’est pas encore à jour (v1.9.0) ; réessayez dans 5 minutes' : String(r?.error || 'refusé'))
  await refreshLibrary(true)
}

/** option: numbered as the recipe being cooked, which may carry changes for tonight. */
export async function saveToRecipe(r: Recipe, option: Patch, summary: string) {
  const s = session.get(), patch = renumber(r, s?.recipe === r.number ? s.patch : undefined, option)
  const next = applyPatch(r, patch)
  await saveEdit(r.number, next.mise, next.steps, summary)
  recipeSaved(r, patch)
}

/**
 * One time: changes that earlier versions of the app kept only on this phone go to Drive, then
 * the phone copy is cleared. Anything that cannot be sent yet stays for the next try.
 */
export async function migrateLocalVersions() {
  const all = versions.get()
  for (const [n, h] of Object.entries(all)) {
    if (h.active >= 0) {
      const v = h.list[h.active]
      try { await saveEdit(+n, v.mise, v.steps, v.summary) } catch { continue }
    }
    const { [n]: _done, ...rest } = versions.get()
    versions.set(rest)
  }
}
