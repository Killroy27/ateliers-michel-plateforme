'use client'
import { useState } from 'react'
import type { FicheCalculee } from '@/lib/calcul/types'
import { boutonPrincipal, boutonSecondaire, carte, champ, etiquette } from '../ui/styles'
import { euros, pct } from './format'
import type { Actions } from './Releve'

export function EtapeOptions({ etat, occupe, patch, envoyer, aller }: Actions) {
  const [ouvrages, setOuvrages] = useState(etat.ouvrages.map((o) => ({ ...o, options: o.optionsIds.split(',').filter(Boolean) })))
  const [remise, setRemise] = useState(etat.releve.contexte.remiseCommercialePct)
  const fiche = etat.fiche?.resultat as unknown as FicheCalculee | undefined
  const rang = (fournisseurId: string, famille: string) =>
    etat.preferences.find((p) => p.fournisseurId === fournisseurId && p.famille === famille)?.rang ?? 99

  const corps = () => ({
    ouvrages: ouvrages.map((o) => ({ id: o.id, gammeRef: o.gammeRef, designation: o.designation, quantite: o.quantite, largeurCm: o.largeurCm, hauteurCm: o.hauteurCm, optionsIds: o.options.join(','), confirme: o.confirme })),
    contexte: { remiseCommercialePct: remise },
  })
  async function recalculer() {
    if (!(await patch(corps()))) return false
    return !!(await envoyer(`/api/releves/${etat.releve.id}/fiche`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'calculer' }) }))
  }

  return (
    <div className="space-y-4">
      {ouvrages.map((o, i) => {
        const g = etat.catalogue.find((x) => x.ref === o.gammeRef)
        const variantes = etat.catalogue.filter((x) => g && x.categorie === g.categorie).sort((a, b) => rang(a.fournisseurId, a.famille) - rang(b.fournisseurId, b.famille))
        const compatibles = etat.options.filter((opt) => g && opt.compatible.split(',').includes(g.categorie))
        const ligne = fiche?.lignes.find((l) => l.index === i)
        return (
          <article key={o.id} className={`${carte} grid gap-4 md:grid-cols-[1fr_1fr_200px]`}>
            <div>
              <p className="font-semibold">{o.designation}</p>
              <p className="text-sm text-gris">{o.quantite} × {o.largeurCm} × {o.hauteurCm} cm</p>
              <label className="mt-3 block"><span className={etiquette}>Gamme (fournisseurs par ordre de préférence)</span>
                <select className={champ} value={o.gammeRef ?? ''} onChange={(e) => setOuvrages(ouvrages.map((x, j) => (j === i ? { ...x, gammeRef: e.target.value, options: [] } : x)))}>
                  {!g && <option value="">— À choisir —</option>}
                  {(variantes.length ? variantes : etat.catalogue).map((v) => <option key={v.ref} value={v.ref}>{v.fournisseur} · {v.designation}</option>)}
                </select>
              </label>
            </div>
            <div>
              <span className={etiquette}>Options compatibles</span>
              {compatibles.length === 0 && <p className="text-sm text-gris">Aucune option pour ce produit.</p>}
              <div className="space-y-1">
                {compatibles.map((opt) => (
                  <label key={opt.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex items-center gap-2">
                      <input type="checkbox" checked={o.options.includes(opt.id)}
                        onChange={(e) => setOuvrages(ouvrages.map((x, j) => (j === i ? { ...x, options: e.target.checked ? [...x.options, opt.id] : x.options.filter((y) => y !== opt.id) } : x)))} />
                      {opt.type} · {opt.libelle}
                    </span>
                    <span className="text-gris">+{euros(opt.supplementCents)}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="rounded-xl bg-fond p-3 text-sm">
              {ligne ? (<>
                <p>PU HT <b>{euros(ligne.puHtCents)}</b></p>
                <p>Total <b>{euros(ligne.totalHtCents)}</b></p>
                <p>TVA indicative <b>{pct(ligne.tauxTva)}</b> <span className="text-xs text-gris">({ligne.regleTva})</span></p>
                {ligne.uw !== null && <p className="text-xs text-gris">Uw {ligne.uw} · Sw {ligne.sw ?? '—'}</p>}
              </>) : <p className="text-gris">Cliquez sur « Recalculer les prix ».</p>}
            </div>
          </article>
        )
      })}
      <div className={`${carte} flex flex-wrap items-end justify-between gap-4`}>
        <label className="w-48"><span className={etiquette}>Remise commerciale (%)</span>
          <input type="number" min={0} max={50} className={champ} value={remise} onChange={(e) => setRemise(Number(e.target.value))} /></label>
        {fiche && <p className="text-sm">Total HT <b>{euros(fiche.totalHtCents)}</b> · TTC <b>{euros(fiche.totalTtcCents)}</b></p>}
        <div className="flex gap-2">
          <button type="button" className={boutonSecondaire} onClick={() => aller(3)}>← Logistique</button>
          <button type="button" disabled={occupe} className={boutonSecondaire} onClick={recalculer}>Recalculer les prix</button>
          <button type="button" disabled={occupe} className={boutonPrincipal}
            onClick={async () => { if ((await recalculer()) && (await patch({ etape: 5 }))) aller(5) }}>Voir la fiche</button>
        </div>
      </div>
    </div>
  )
}
