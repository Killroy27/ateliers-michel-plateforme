'use client'
import { useState } from 'react'
import type { OuvrageSaisi } from '@/lib/releve-service'
import { boutonPrincipal, boutonSecondaire, carte, champ, etiquette } from '../ui/styles'
import type { Actions } from './Releve'

type Lecture = { extrait?: string; largeurCm?: number | null; hauteurCm?: number | null; quantite?: number | null } | null

export function EtapeOuvrages({ etat, occupe, patch, aller }: Actions) {
  const [ouvrages, setOuvrages] = useState<(OuvrageSaisi & { lecture: Lecture })[]>(etat.ouvrages.map((o) => ({
    id: o.id, gammeRef: o.gammeRef, designation: o.designation, quantite: o.quantite, largeurCm: o.largeurCm, hauteurCm: o.hauteurCm,
    optionsIds: o.optionsIds, confirme: o.confirme, lecture: o.lectureIa as Lecture,
  })))
  const [agrandie, setAgrandie] = useState<string | null>(null)
  const ctx = etat.releve.contexte
  const familles = [...new Set(etat.catalogue.map((g) => g.famille))]
  const maj = (i: number, p: Partial<OuvrageSaisi>) => setOuvrages(ouvrages.map((o, j) => (j === i ? { ...o, ...p, confirme: 'confirme' in p ? !!p.confirme : false } : o)))
  const nombre = (v: string) => (v === '' ? null : Number(v.replace(',', '.')))
  const corps = () => ({ ouvrages: ouvrages.map(({ lecture: _l, ...o }) => o) })
  const pret = ouvrages.length > 0 && ouvrages.every((o) => o.confirme && o.largeurCm && o.hauteurCm && o.quantite)

  return (
    <div className="space-y-4">
      {(ctx.incertitudes.length > 0 || ctx.consignesRetirees.length > 0) && (
        <div className="rounded-2xl border border-accent bg-accent-soft p-4 text-sm">
          <p className="font-semibold">À vérifier après la lecture IA</p>
          <ul className="mt-1 list-disc pl-5">
            {ctx.incertitudes.map((x, i) => <li key={i}>{x}</li>)}
            {ctx.consignesRetirees.map((x, i) => <li key={`c${i}`}>Texte ressemblant à une consigne retiré : « {x} »</li>)}
          </ul>
        </div>
      )}
      {etat.releve.analyse && (etat.releve.analyse as { transcription?: string }).transcription ? (
        <details className={carte}><summary className="cursor-pointer text-sm font-semibold">Transcription lue par l’IA</summary>
          <p className="mt-2 whitespace-pre-wrap text-sm text-gris">{(etat.releve.analyse as { transcription: string }).transcription}</p></details>
      ) : null}

      {ouvrages.map((o, i) => (
        <article key={o.id ?? `n${i}`} className={`${carte} grid gap-4 md:grid-cols-[220px_1fr] ${o.confirme ? 'border-green-300' : ''}`}>
          <div className="space-y-2">
            <p className={etiquette}>Source</p>
            <div className="flex flex-wrap gap-1">
              {etat.releve.photos.length === 0 && <p className="text-xs text-gris">Aucune photo jointe.</p>}
              {etat.releve.photos.map((p) => (
                <button key={p.chemin} type="button" onClick={() => setAgrandie(p.chemin)}>
                  <img src={`/api/fichiers/${p.chemin}`} alt="Notes d’origine" className="h-24 w-24 rounded-lg border border-ligne object-cover" />
                </button>
              ))}
            </div>
            {o.lecture?.extrait && <blockquote className="rounded-lg bg-fond p-2 text-xs italic">« {o.lecture.extrait} »</blockquote>}
            {o.lecture && <p className="text-xs text-gris">Lu par l’IA : {o.lecture.quantite ?? '?'} × {o.lecture.largeurCm ?? '?'} × {o.lecture.hauteurCm ?? '?'} cm</p>}
          </div>
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <input className={`${champ} font-semibold`} value={o.designation} onChange={(e) => maj(i, { designation: e.target.value })} />
              <button type="button" className="text-sm text-gris hover:text-red-600" onClick={() => setOuvrages(ouvrages.filter((_, j) => j !== i))}>Supprimer</button>
            </div>
            <label className="block"><span className={etiquette}>Référence catalogue</span>
              <select className={champ} value={o.gammeRef ?? ''} onChange={(e) => maj(i, { gammeRef: e.target.value || null })}>
                <option value="">— À choisir —</option>
                {familles.map((f) => (
                  <optgroup key={f} label={f}>
                    {etat.catalogue.filter((g) => g.famille === f).map((g) => <option key={g.ref} value={g.ref}>{g.ref} · {g.fournisseur} · {g.largeurStdCm}×{g.hauteurStdCm}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label><span className={etiquette}>Quantité</span><input inputMode="numeric" className={`${champ} ${!o.quantite ? 'border-red-400' : ''}`} value={o.quantite ?? ''} onChange={(e) => maj(i, { quantite: nombre(e.target.value) })} /></label>
              <label><span className={etiquette}>Largeur (cm)</span><input inputMode="decimal" className={`${champ} ${!o.largeurCm ? 'border-red-400' : ''}`} value={o.largeurCm ?? ''} onChange={(e) => maj(i, { largeurCm: nombre(e.target.value) })} /></label>
              <label><span className={etiquette}>Hauteur (cm)</span><input inputMode="decimal" className={`${champ} ${!o.hauteurCm ? 'border-red-400' : ''}`} value={o.hauteurCm ?? ''} onChange={(e) => maj(i, { hauteurCm: nombre(e.target.value) })} /></label>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={o.confirme} disabled={!o.largeurCm || !o.hauteurCm || !o.quantite} onChange={(e) => maj(i, { confirme: e.target.checked })} />
              Cote vérifiée sur les notes d’origine
            </label>
          </div>
        </article>
      ))}

      <div className="flex flex-wrap justify-between gap-2">
        <button type="button" className={boutonSecondaire} onClick={() => setOuvrages([...ouvrages, { gammeRef: null, designation: 'Nouvel ouvrage', quantite: 1, largeurCm: null, hauteurCm: null, confirme: false, lecture: null }])}>+ Ajouter un ouvrage</button>
        <div className="flex gap-2">
          <button type="button" className={boutonSecondaire} onClick={() => aller(1)}>← Relevé</button>
          <button type="button" disabled={occupe} className={boutonSecondaire} onClick={() => patch(corps())}>Enregistrer</button>
          <button type="button" disabled={occupe || !pret} className={boutonPrincipal}
            onClick={async () => { if ((await patch(corps())) && (await patch({ etape: 3 }))) aller(3) }}>
            {pret ? 'Continuer vers la logistique' : 'Vérifiez chaque cote pour continuer'}
          </button>
        </div>
      </div>

      {agrandie && (
        <button type="button" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-6" onClick={() => setAgrandie(null)}>
          <img src={`/api/fichiers/${agrandie}`} alt="Notes d’origine" className="max-h-full max-w-full rounded-lg" />
        </button>
      )}
    </div>
  )
}
