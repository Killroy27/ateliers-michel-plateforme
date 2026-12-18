'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { euros } from '../releve/format'
import { boutonPrincipal, boutonSecondaire, champ } from '../ui/styles'

export interface DemandeVue {
  id: string; designation: string; devisNumero: string; client: string; demandeLe: string; delaiJours: number; echeance: string
  enRetard: boolean; statut: string; relances: number; prixConfirmeCents: number | null; devisSigne: boolean
}
const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })

export function LigneDemandePrix({ d }: { d: DemandeVue }) {
  const router = useRouter()
  const [saisie, setSaisie] = useState<string | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  async function agir(corps: object) {
    setOccupe(true); setErreur(null)
    const res = await fetch(`/api/demandes-prix/${d.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
    setOccupe(false)
    if (!res.ok) { setErreur((await res.json().catch(() => ({}))).erreur ?? 'Erreur'); return }
    setSaisie(null); router.refresh()
  }
  const confirmer = () => agir({ action: 'confirmer', prixConfirmeCents: Math.round(Number((saisie ?? '').replace(',', '.')) * 100) })

  return (
    <li className="space-y-2 border-b border-ligne py-3 last:border-0">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-semibold">{d.designation}</p>
          <p className="text-sm text-gris">{d.devisNumero} · {d.client} · demandé le {jour(d.demandeLe)} · délai {d.delaiJours} j
            {d.relances > 0 && ` · relancé ${d.relances} fois`}</p>
          {d.statut === 'ATTENTE' && d.devisSigne && <p className="mt-1 text-sm font-semibold text-red-600">Commande bloquée : devis signé, prix fournisseur en attente</p>}
        </div>
        {d.statut === 'CONFIRME'
          ? <span className="rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent">Confirmé · {euros(d.prixConfirmeCents ?? 0)} HT</span>
          : <span className={`text-sm font-semibold ${d.enRetard ? 'text-red-600' : 'text-gris'}`}>{d.enRetard ? `En retard depuis le ${jour(d.echeance)}` : `Attendu le ${jour(d.echeance)}`}</span>}
      </div>
      {d.statut === 'ATTENTE' && (
        <div className="flex flex-wrap items-center gap-2">
          <button className={boutonSecondaire} disabled={occupe} onClick={() => agir({ action: 'relancer' })}>Relancer</button>
          {saisie === null
            ? <button className={boutonPrincipal} disabled={occupe} onClick={() => setSaisie('')}>Confirmer le prix</button>
            : <>
                <input autoFocus className={`${champ} w-40`} inputMode="decimal" placeholder="Prix HT en €" value={saisie} onChange={(e) => setSaisie(e.target.value)} />
                <button className={boutonPrincipal} disabled={occupe || !saisie} onClick={confirmer}>Valider</button>
                <button className="text-sm text-gris" onClick={() => setSaisie(null)}>Annuler</button>
              </>}
          {erreur && <span className="text-sm text-red-600">{erreur}</span>}
        </div>
      )}
    </li>
  )
}
