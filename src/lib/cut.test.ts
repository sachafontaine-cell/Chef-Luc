import { beforeEach, describe, expect, it } from 'vitest'

const saved = new Map<string, string>()
;(globalThis as any).localStorage = { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => { saved.set(k, v) }, removeItem: (k: string) => { saved.delete(k) } }
const { applyPatch, changed, renumber, versions, saveVersion } = await import('./versions')
const { parseReply } = await import('./luc')
const { addTonight, clearTonight, cooking, endCooking, recipeSaved, session, startCooking, toggleStep } = await import('./session')
const { recipe } = await import('./recipes')

const quiche = recipe(101)!, labels = (r: { steps: { label: string }[] }) => r.steps.map((s) => s.label)

describe('removing lines from a recipe', () => {
  beforeEach(() => { versions.set({}); endCooking() })

  // What was saved on Dec 24: 7 steps rewritten as 5, "Fill — " repeated in the text, and the old Rest and Balance left behind.
  const dec24 = { answer: 'ok', options: [{ title: 'Bake 45 min', why: '', mise: [], rule: '', steps: [
    { i: 0, label: 'Oven', text: 'Convection bake 500°F.' }, { i: 1, label: 'Fill', text: 'Fill — Spinach and cheese into the raw crust; pour custard over.' },
    { i: 2, label: 'Bake', text: 'Bake — On the hot stone 45 min.' }, { i: 3, label: 'Rest', text: 'Rest — 12 min before slicing.' }, { i: 4, label: 'Balance', text: 'Balance — Add a green salad and a fruit.' },
  ] }] }
  it('leaves no repeated step and no doubled label', () => {
    const out = applyPatch(quiche, parseReply(dec24, quiche).options[0].patch)
    expect(labels(out)).toEqual(['Oven', 'Fill', 'Bake', 'Rest', 'Balance'])
    expect(out.steps[1].text).toBe('Spinach and cheese into the raw crust; pour custard over.')
    expect(out.steps[3].text).toBe('12 min before slicing.')
  })
  it('reads removals, only of lines that exist, and never of every step', () => {
    const ask = (steps: unknown, mise: unknown = []) => parseReply({ options: [{ title: 'x', why: '', rule: '', mise, steps }] }, quiche).options[0]?.patch
    expect(ask([{ i: 1, text: '', cut: true }, { i: 7, text: '', cut: true }], [{ i: 0, cut: true }])).toEqual({ mise: [{ i: 0, text: '', cut: true }], steps: [{ i: 1, text: '', cut: true }] })
    expect(ask(quiche.steps.map((_, i) => ({ i, text: '', cut: true })))).toBeUndefined()
  })
  it('keeps a text that only starts like its label', () => {
    const p = parseReply({ options: [{ title: 'x', steps: [{ i: 4, label: 'Bake', text: 'Bake 45 min.' }, { i: 5, label: 'Rest', text: 'Rest-free: slice now.' }] }] }, quiche).options[0].patch
    expect(p.steps!.map((e) => e.text)).toEqual(['Bake 45 min.', 'Rest-free: slice now.'])
  })
  it('counts what changed', () => {
    expect(changed(quiche, { steps: [{ i: 1, text: '', cut: true }, { i: 4, text: 'New.' }, { i: 7, label: 'Eat', text: 'Now.' }] })).toEqual({ mise: [], steps: [3, 6], removed: 1 })
  })

  const cut = (...n: number[]) => ({ steps: n.map((i) => ({ i, text: '', cut: true })) })
  it('checked steps follow their line tonight, and come back after "Annuler"', () => {
    startCooking(quiche)
    toggleStep(0); toggleStep(3)
    addTonight(cut(1, 2))
    const r = cooking(session.get())!
    expect(labels(r)).toEqual(['Oven', 'Fill', 'Bake', 'Rest', 'Balance'])
    expect(session.get()!.steps).toEqual([0, 1])
    // A second change is numbered as shown now: line 2 is Bake.
    addTonight({ steps: [{ i: 2, text: '30 min.' }, { i: 5, label: 'Eat', text: 'Now.' }] })
    expect(cooking(session.get())!.steps[2]).toEqual({ label: 'Bake', text: '30 min.' })
    addTonight(cut(5))
    expect(labels(cooking(session.get())!)).toEqual(['Oven', 'Fill', 'Bake', 'Rest', 'Balance'])
    clearTonight()
    expect(labels(cooking(session.get())!)).toEqual(labels(quiche))
    expect(session.get()!.steps).toEqual([0, 3])
  })
  it('saving a removal while cooking keeps the checks and tonight\'s changes on their lines', () => {
    startCooking(quiche)
    toggleStep(0); toggleStep(3)
    addTonight({ steps: [{ i: 4, text: '30 min.' }, { i: 7, label: 'Eat', text: 'Now.' }] })
    const p = renumber(quiche, session.get()!.patch, cut(1, 2))
    saveVersion(quiche, p, 'x') // stands in for the saved card
    recipeSaved(quiche, p)
    const r = cooking(session.get())!
    expect(labels(r)).toEqual(['Oven', 'Fill', 'Bake', 'Rest', 'Balance', 'Eat'])
    expect(r.steps[2].text).toBe('30 min.')
    expect(session.get()!.steps).toEqual([0, 1])
  })
  it('a save after a removal for tonight lands on the right line', () => {
    startCooking(quiche)
    addTonight(cut(1, 2))
    const p = renumber(quiche, session.get()!.patch, { steps: [{ i: 2, text: '45 min.' }] })
    expect(applyPatch(quiche, p).steps[4]).toEqual({ label: 'Bake', text: '45 min.' })
    expect(applyPatch(quiche, p).steps.length).toBe(7)
  })
})
