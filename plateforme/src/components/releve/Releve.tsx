'use client'
import { useState } from 'react'
import type { EtatReleve } from '@/lib/releve-etat'
import { Stepper } from './Stepper'
import { EtapeReleve } from './EtapeReleve'
import { EtapeOuvrages } from './EtapeOuvrages'
import { EtapeLogistique } from './EtapeLogistique'
import { EtapesSuivantes } from './EtapesSuivantes'

export type Etat = EtatReleve
export interface Actions {
  etat: Etat
  occupe: boolean
  erreur: string | null
  patch: (corps: object) => Promise<boolean>
  envoyer: (url: string, init: RequestInit) => Promise<unknown | null>
  aller: (n: number) => void
}

export function Releve({ initial }: { initial: Etat }) {
  const [etat, setEtat] = useState<Etat>(initial)
  const [etape, setEtape] = useState(Math.min(initial.releve.contexte.etape, 6))
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function envoyer(url: string, init: RequestInit) {
    setOccupe(true); setErreur(null)
    try {
      const res = await fetch(url, init)
      const json = await res.json()
      if (!res.ok) { setErreur(json.erreur ?? 'Erreur'); return null }
      if (json.releve) setEtat(json)
      else if (json.etat) setEtat(json.etat)
      return json
    } catch {
      setErreur('Connexion impossible. Vos saisies sont conservées dans la page.')
      return null
    } finally { setOccupe(false) }
  }
  const patch = async (corps: object) => !!(await envoyer(`/api/releves/${etat.releve.id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps),
  }))
  const actions: Actions = { etat, occupe, erreur, patch, envoyer, aller: (n) => { setErreur(null); setEtape(n) } }
  const max = Math.max(etat.releve.contexte.etape, etape)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Relevé de chantier</h1>
          <p className="text-sm text-gris">{etat.contact ? `${etat.contact.prenom} ${etat.contact.nom} · ${etat.contact.adresse}` : 'Les champs marqués * sont obligatoires.'}</p>
        </div>
        <Stepper courante={etape} max={max} aller={actions.aller} />
      </div>
      {erreur && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{erreur}</p>}
      {etape === 1 && <EtapeReleve {...actions} />}
      {etape === 2 && <EtapeOuvrages {...actions} />}
      {etape === 3 && <EtapeLogistique {...actions} />}
      {etape >= 4 && <EtapesSuivantes {...actions} etape={etape} />}
    </div>
  )
}
