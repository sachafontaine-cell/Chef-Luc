// Épicerie → Cozi: add any item (not only recipe ingredients) to one of the Cozi shopping lists.
// Same sheet as the Control Center's: store chips, type an item, Ajouter, then send.
import { useEffect, useRef, useState } from 'preact/hooks'
import { Icon } from '../ui'
import { createStore } from '../lib/store'
import { familyAction } from '../lib/family'

interface Line { t: string; on: boolean }
/** Typed items survive leaving the sheet or the app until they are sent. */
export const coziDraft = createStore<{ store: string; items: Line[] }>({ store: 'Auto', items: [] }, 'coziDraft')

// Opens the Cozi app on Android, the Cozi website elsewhere (or if the app isn't installed).
export const COZI = /Android/i.test(navigator.userAgent)
  ? 'intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.cozi.androidfree;S.browser_fallback_url=https%3A%2F%2Fmy.cozi.com%2F;end'
  : 'https://my.cozi.com/'

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`

export function CoziSheet({ stores, onClose, onSent }: { stores: string[]; onClose: () => void; onSent: (msg: string) => void }) {
  const d = coziDraft.use()
  const [q, setQ] = useState('')
  const [state, setState] = useState<{ busy?: boolean; err?: string }>({})
  const input = useRef<HTMLInputElement>(null)
  const all = ['Auto', ...stores.filter((s) => s !== 'Auto')]
  const store = all.includes(d.store) ? d.store : 'Auto'
  const n = d.items.filter((x) => x.on).length
  const set = (change: Partial<typeof d>) => coziDraft.set({ ...coziDraft.get(), ...change })

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const add = () => {
    const typed = q.split(/[,\n]/).map((x) => x.trim()).filter(Boolean)
    if (!typed.length) return
    set({ items: [...d.items, ...typed.map((t) => ({ t, on: true }))] })
    setQ('')
    input.current?.focus()
  }
  const send = async () => {
    const items = d.items.filter((x) => x.on).map((x) => x.t)
    if (!items.length || state.busy) return
    setState({ busy: true })
    try {
      const j = await familyAction({ a: 'cozi', who: '', store, items, by: 'Chef Luc' })
      const added: { list: string; n: number }[] = j?.added || [{ list: store === 'Auto' ? 'Aldi' : store, n: items.length }]
      coziDraft.set({ store, items: [] })
      onSent(`Ajouté à Cozi : ${added.map((a) => `${a.n} → ${a.list}`).join(' · ')}`)
    } catch (e) {
      setState({ err: `Pas envoyé à Cozi : ${String((e as Error).message || 'pas de connexion').slice(0, 60)}. Réessayez.` })
    }
  }

  return (
    <div class="scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div class="sheet czbox" role="dialog" aria-label="Épicerie">
        <div class="cz-h">
          <div class="grow"><div class="cz-t">Épicerie</div><div class="muted">Va directement dans Cozi</div></div>
          <button class="btn-ghost press cz-close" onClick={onClose}><Icon.x />Fermer</button>
        </div>
        <div class="cz-body">
          <div class="cz-grp">
            <span class="cz-l">Magasin</span>
            <div class="cz-chips">{all.map((st) => (
              <button class={`press${store === st ? ' on' : ''}`} aria-pressed={store === st} onClick={() => set({ store: st })}>
                {st === 'Auto' ? 'Auto (Aldi · spécialités → Balboa/99Ranch/TJ)' : st}</button>))}</div>
          </div>
          <div class="cz-add">
            <input ref={input} class="field" type="text" placeholder="Ex. : lait, pain" autocomplete="off" enterkeyhint="done" value={q}
              onInput={(e) => setQ((e.target as HTMLInputElement).value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
            <button class="btn-ghost press" onClick={add}>Ajouter</button>
          </div>
          <div class="czl">{d.items.length ? d.items.map((x, i) => (
            <div class={`czi${x.on ? '' : ' off'}`}>
              <button class="czt press" role="checkbox" aria-checked={x.on} onClick={() => set({ items: d.items.map((y, j) => (j === i ? { ...y, on: !y.on } : y)) })}>
                <span class="ck">{x.on && <Icon.check />}</span>{x.t}</button>
              <button class="czx press" onClick={() => set({ items: d.items.filter((_, j) => j !== i) })} aria-label={`Retirer ${x.t}`}><Icon.x /></button>
            </div>)) : <div class="muted">Écrivez un article, puis Ajouter.</div>}</div>
          {state.err && <div class="answer err">{state.err}</div>}
        </div>
        <div class="czf">
          <button class="btn czsend press" disabled={!n || state.busy} onClick={send}>{state.busy ? <><span class="spinner" />Envoi…</> : `Envoyer ${plural(n, 'article')} à Cozi`}</button>
          <a class="muted czopen" href={COZI} target="_blank" rel="noopener">Ouvrir Cozi ›</a>
        </div>
      </div>
    </div>
  )
}
