'use client'
import { useState } from 'react'
import { carte } from '../ui/styles'

export function OrdrePreferences({ famille, initial, noms }: { famille: string; initial: string[]; noms: Record<string, string> }) {
  const [ordre, setOrdre] = useState(initial)
  const [etat, setEtat] = useState<string | null>(null)

  async function deplacer(i: number, sens: -1 | 1) {
    const j = i + sens
    if (j < 0 || j >= ordre.length) return
    const nouveau = [...ordre];
    [nouveau[i], nouveau[j]] = [nouveau[j], nouveau[i]]
    const avant = ordre
    setOrdre(nouveau); setEtat(null)
    const res = await fetch('/api/preferences', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ famille, fournisseurIds: nouveau }) })
    if (!res.ok) { setOrdre(avant); setEtat((await res.json().catch(() => ({}))).erreur ?? 'Erreur') } else setEtat('Enregistré')
  }

  return (
    <section className={`${carte} space-y-3`}>
      <div className="flex items-baseline justify-between">
        <h3 className="font-semibold">{famille}</h3>
        {etat && <span className="text-xs text-gris">{etat}</span>}
      </div>
      <ol className="space-y-2">
        {ordre.map((id, i) => (
          <li key={id} className="flex items-center gap-3 rounded-lg border border-ligne px-3 py-2 text-sm">
            <span className="w-5 font-semibold text-accent">{i + 1}</span>
            <span className="flex-1">{noms[id] ?? id}</span>
            <button aria-label={`Monter ${noms[id]}`} className="px-2 text-gris hover:text-accent disabled:opacity-30" disabled={i === 0} onClick={() => deplacer(i, -1)}>↑</button>
            <button aria-label={`Descendre ${noms[id]}`} className="px-2 text-gris hover:text-accent disabled:opacity-30" disabled={i === ordre.length - 1} onClick={() => deplacer(i, 1)}>↓</button>
          </li>
        ))}
      </ol>
    </section>
  )
}
