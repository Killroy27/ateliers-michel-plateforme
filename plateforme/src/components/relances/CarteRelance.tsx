'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { euros } from '../releve/format'
import { boutonPrincipal, boutonSecondaire, carte, champ } from '../ui/styles'

export interface RelanceVue {
  devisId: string; numero: string; contactId: string; client: string; telephone: string; responsable: string
  totalTtcCents: number; echeance: string; nbRelances: number; envoyeLe: string | null
  dernierAppel: { date: string; resultat: string; note: string | null } | null
}
const LIBELLES: Record<string, string> = { PAS_DE_REPONSE: 'Pas de réponse', RELANCE: 'À rappeler', SIGNE: 'Accord', REFUSE: 'Refus' }
const jour = (d: string) => new Date(d).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })

export function CarteRelance({ r, avecResponsable }: { r: RelanceVue; avecResponsable: boolean }) {
  const router = useRouter()
  const [noter, setNoter] = useState(false)
  const [note, setNote] = useState('')
  const [script, setScript] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function appeler(url: string, corps?: object) {
    setOccupe(true); setErreur(null)
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps ?? {}) })
      const j = await res.json()
      if (!res.ok) { setErreur(j.erreur ?? 'Erreur'); return null }
      return j
    } catch { setErreur('Connexion impossible'); return null } finally { setOccupe(false) }
  }
  async function resultat(res: string) {
    if (await appeler(`/api/devis/${r.devisId}/appel`, { resultat: res, note })) router.refresh()
  }
  async function proposer() {
    const j = await appeler(`/api/devis/${r.devisId}/script`)
    if (j) setScript(j.texte)
  }

  return (
    <article className={`${carte} space-y-3`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{r.client}</h2>
          <p className="text-sm text-gris">{r.numero} · {euros(r.totalTtcCents)} TTC{avecResponsable ? ` · ${r.responsable}` : ''}</p>
        </div>
        <a href={`tel:${r.telephone.replace(/\s/g, '')}`} className={boutonPrincipal}>Appeler {r.telephone}</a>
      </div>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div><dt className="text-xs text-gris">Échéance</dt><dd className="font-semibold text-accent">{jour(r.echeance)}</dd></div>
        <div><dt className="text-xs text-gris">Relances</dt><dd className="font-semibold">{r.nbRelances}</dd></div>
        <div><dt className="text-xs text-gris">Dernier appel</dt>
          <dd>{r.dernierAppel ? `${jour(r.dernierAppel.date)} · ${LIBELLES[r.dernierAppel.resultat] ?? r.dernierAppel.resultat}` : '—'}</dd></div>
      </dl>
      {r.dernierAppel?.note && <p className="text-sm text-gris">« {r.dernierAppel.note} »</p>}

      {script
        ? <div className="rounded-lg bg-fond p-3 text-sm whitespace-pre-line"><p className="mb-1 text-xs font-semibold text-gris">Script proposé (à adapter)</p>{script}</div>
        : <button className="text-sm font-semibold text-accent" disabled={occupe} onClick={proposer}>Proposer un script d’appel</button>}

      {noter ? (
        <div className="space-y-2 border-t border-ligne pt-3">
          <textarea className={`${champ} h-20`} placeholder="Note (facultatif) : ce que le client a dit…" value={note} onChange={(e) => setNote(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <button className={boutonSecondaire} disabled={occupe} onClick={() => resultat('PAS_DE_REPONSE')}>Pas de réponse</button>
            <button className={boutonSecondaire} disabled={occupe} onClick={() => resultat('RELANCE')}>À rappeler</button>
            <button className={`${boutonSecondaire} text-emerald-700`} disabled={occupe} onClick={() => resultat('SIGNE')}>Accord : signé</button>
            <button className={`${boutonSecondaire} text-red-700`} disabled={occupe} onClick={() => resultat('REFUSE')}>Refus</button>
          </div>
        </div>
      ) : <button className={boutonSecondaire} onClick={() => setNoter(true)}>Noter un appel</button>}
      {erreur && <p role="alert" className="text-sm text-red-700">{erreur}</p>}
    </article>
  )
}
