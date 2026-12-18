'use client'
import { useState } from 'react'
import type { FicheCalculee } from '@/lib/calcul/types'
import { boutonPrincipal, boutonSecondaire, carte, champ, etiquette } from '../ui/styles'
import { euros, h, pct } from './format'
import type { Actions } from './Releve'

export function EtapeFiche({ etat, occupe, envoyer, aller }: Actions) {
  const [correction, setCorrection] = useState(false)
  const [c, setC] = useState({ nbPoseurs: '', heures: '', trajetMinutes: '', deplacement: '', remisePct: '', commentaire: '' })
  const [motifRejet, setMotifRejet] = useState('')
  const fiche = etat.fiche
  const f = fiche?.resultat as unknown as FicheCalculee | undefined
  if (!fiche || !f) return <p className="text-sm text-gris">Aucune fiche calculée. Revenez aux options.</p>

  const action = (corps: object) => envoyer(`/api/releves/${etat.releve.id}/fiche`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
  const n = (v: string) => (v.trim() === '' ? null : Number(v.replace(',', '.')))
  const decidee = fiche.decision !== 'EN_ATTENTE'
  const postes: [string, number, string][] = [
    ['Fournitures', f.fournituresCents, f.lignes.map((l) => l.gammeRef).join(', ')],
    [`Main-d’œuvre (${h(f.heures.total)})`, f.moCents, `pose ${h(f.heures.pose)} + dépose ${h(f.heures.depose)}`],
    ['Déplacement', f.deplacementCents, f.sources.find((x) => x.startsWith('Trajet')) ?? 'Trajet non calculé'],
    ['Restauration', f.repasCents, `${f.nbPoseurs} poseurs · ${f.nbJours.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} j`],
    ['Équipement', f.equipementCents, etat.releve.contexte.equipement],
    ['Surcharge énergie', f.energieCents, 'fournitures + déplacement'],
  ]

  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-4">
        {f.alertes.length > 0 && (
          <section className="rounded-2xl border-2 border-accent bg-accent-soft p-4">
            <h2 className="font-semibold">À vérifier · {f.alertes.length}</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {f.alertes.map((a, i) => <li key={i}>• {a.ligne !== undefined ? `Ligne ${a.ligne + 1} — ` : ''}{a.message}</li>)}
            </ul>
          </section>
        )}
        <section className={carte}>
          <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Fiche prêt-à-saisir</h2><span className="text-xs text-gris">Version {fiche.version} · {fiche.decision === 'EN_ATTENTE' ? 'à valider' : fiche.decision.toLowerCase()}</span></div>
          <table className="mt-3 w-full text-sm">
            <thead className="text-left text-xs text-gris"><tr><th>Ouvrage</th><th>Réf. · Uw</th><th>TVA</th><th>Accord</th><th className="text-right">PU HT</th><th className="text-right">Total HT</th></tr></thead>
            <tbody>
              {f.lignes.map((l) => (
                <tr key={l.index} className="border-t border-ligne">
                  <td className="py-2">{l.quantite} × {l.designation}<br /><span className="text-xs text-gris">{l.largeurCm} × {l.hauteurCm} cm</span></td>
                  <td>{l.gammeRef}<br /><span className="text-xs text-gris">Uw {l.uw ?? '—'}</span></td>
                  <td>{pct(l.tauxTva)}<br /><span className="text-xs text-gris">{l.regleTva}</span></td>
                  <td>{l.remiseFournisseurPct ? `−${l.remiseFournisseurPct} %` : '—'}<br /><span className="text-xs text-gris">{l.fournisseur}</span></td>
                  <td className="text-right">{euros(l.puHtCents)}</td>
                  <td className="text-right font-semibold">{euros(l.totalHtCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className={carte}>
          <h2 className="font-semibold">Détail des calculs</h2>
          <table className="mt-2 w-full text-sm"><tbody>
            {postes.map(([nom, v, src]) => (
              <tr key={nom} className="border-t border-ligne"><td className="py-1.5">{nom}<br /><span className="text-xs text-gris">{src}</span></td><td className="text-right">{euros(v)}</td></tr>
            ))}
            {f.remiseCents > 0 && <tr className="border-t border-ligne"><td className="py-1.5">Remise commerciale</td><td className="text-right">−{euros(f.remiseCents)}</td></tr>}
          </tbody></table>
          <details className="mt-3 text-xs text-gris"><summary className="cursor-pointer">Sources ({f.sources.length})</summary><ul className="mt-1 list-disc pl-5">{f.sources.map((x) => <li key={x}>{x}</li>)}</ul></details>
        </section>
      </div>

      <aside className="space-y-4">
        <section className={carte}>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt>Total HT</dt><dd className="font-semibold">{euros(f.totalHtCents)}</dd></div>
            {f.tva.map((t) => <div key={t.taux} className="flex justify-between text-gris"><dt>TVA {pct(t.taux)} sur {euros(t.baseCents)}</dt><dd>{euros(t.montantCents)}</dd></div>)}
            <div className="flex justify-between border-t border-ligne pt-2 text-lg"><dt>Total TTC</dt><dd className="font-semibold">{euros(f.totalTtcCents)}</dd></div>
            <div className="flex justify-between text-gris"><dt>Acompte</dt><dd>{euros(f.acompteCents)}</dd></div>
          </dl>
        </section>
        {fiche.decision === 'REJETEE' && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Fiche rejetée{fiche.commentaire ? ` : ${fiche.commentaire}` : ''}. Aucun devis n’a été créé.</p>}
        {fiche.decision === 'VALIDEE' && (
          <button type="button" className={`${boutonPrincipal} w-full`} onClick={() => aller(6)}>Fiche validée — aller au devis {etat.devis?.numero}</button>
        )}
        {!decidee && (
          <section className={`${carte} space-y-3`}>
            <h2 className="font-semibold">Votre décision</h2>
            <p className="text-xs text-gris">Vous avez vu le chantier : l’outil ne crée rien sans votre validation.</p>
            <button type="button" disabled={occupe} className={`${boutonPrincipal} w-full`} onClick={async () => { if (await action({ action: 'valider' })) aller(6) }}>Valider la fiche</button>
            <button type="button" className={`${boutonSecondaire} w-full`} onClick={() => setCorrection(!correction)}>Corriger et recalculer</button>
            {correction && (
              <div className="space-y-2 rounded-xl bg-fond p-3">
                <p className="text-xs text-gris">Champ vide ou 0 = garder la valeur calculée.</p>
                <div className="grid grid-cols-2 gap-2">
                  <label><span className={etiquette}>Poseurs ({f.nbPoseurs})</span><input className={champ} value={c.nbPoseurs} onChange={(e) => setC({ ...c, nbPoseurs: e.target.value })} /></label>
                  <label><span className={etiquette}>Heures ({f.heures.total})</span><input className={champ} value={c.heures} onChange={(e) => setC({ ...c, heures: e.target.value })} /></label>
                  <label><span className={etiquette}>Trajet aller (min)</span><input className={champ} value={c.trajetMinutes} onChange={(e) => setC({ ...c, trajetMinutes: e.target.value })} /></label>
                  <label><span className={etiquette}>Déplacement (€)</span><input className={champ} value={c.deplacement} onChange={(e) => setC({ ...c, deplacement: e.target.value })} /></label>
                  <label><span className={etiquette}>Remise (%)</span><input className={champ} value={c.remisePct} onChange={(e) => setC({ ...c, remisePct: e.target.value })} /></label>
                </div>
                <label className="block"><span className={etiquette}>Commentaire</span><input className={champ} value={c.commentaire} onChange={(e) => setC({ ...c, commentaire: e.target.value })} /></label>
                <button type="button" disabled={occupe} className={`${boutonPrincipal} w-full`} onClick={async () => {
                  const d = n(c.deplacement)
                  if (await action({ action: 'corriger', nbPoseurs: n(c.nbPoseurs), heures: n(c.heures), trajetMinutes: n(c.trajetMinutes), deplacementCents: d === null ? null : Math.round(d * 100), remisePct: n(c.remisePct), commentaire: c.commentaire || undefined })) {
                    setCorrection(false); setC({ nbPoseurs: '', heures: '', trajetMinutes: '', deplacement: '', remisePct: '', commentaire: '' })
                  }
                }}>Recalculer (version {fiche.version + 1})</button>
              </div>
            )}
            <div className="flex gap-2">
              <input className={champ} placeholder="Motif du rejet" value={motifRejet} onChange={(e) => setMotifRejet(e.target.value)} />
              <button type="button" disabled={occupe} className="rounded-lg border border-red-300 px-3 text-sm text-red-700" onClick={() => action({ action: 'rejeter', commentaire: motifRejet })}>Rejeter</button>
            </div>
          </section>
        )}
        <button type="button" className={boutonSecondaire} onClick={() => aller(4)}>← Options</button>
      </aside>
    </div>
  )
}
