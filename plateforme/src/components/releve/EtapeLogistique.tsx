'use client'
import { useState } from 'react'
import type { ContexteReleve } from '@/lib/releve-service'
import { boutonPrincipal, boutonSecondaire, carte, champ, etiquette, puce } from '../ui/styles'
import type { Actions } from './Releve'

export function EtapeLogistique({ etat, occupe, patch, envoyer, aller }: Actions) {
  const [ctx, setCtx] = useState<ContexteReleve>(etat.releve.contexte)
  const maj = (p: Partial<ContexteReleve>) => setCtx({ ...ctx, ...p })
  const t = etat.releve.contexte.trajet

  async function calculer() {
    const r = (await envoyer(`/api/releves/${etat.releve.id}/trajet`, { method: 'POST' })) as { releve?: { contexte: ContexteReleve } } | null
    if (r?.releve) setCtx({ ...ctx, trajet: r.releve.contexte.trajet, trajetCalcule: r.releve.contexte.trajetCalcule })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className={`${carte} space-y-4`}>
        <h2 className="text-lg font-semibold">Équipe et chantier</h2>
        <div>
          <span className={etiquette}>Nombre de poseurs</span>
          <div className="flex gap-2">{[1, 2, 3, 4].map((n) => <button key={n} type="button" className={puce(ctx.nbPoseurs === n)} onClick={() => maj({ nbPoseurs: n })}>{n}</button>)}</div>
          {ctx.nbPoseurs === null && <p className="mt-1 text-xs text-accent">Non précisé : 2 poseurs par défaut, signalé dans la fiche.</p>}
        </div>
        <div>
          <span className={etiquette}>Équipement</span>
          <div className="flex gap-2">{([['aucun', 'Aucun'], ['nacelle', 'Nacelle'], ['echafaudage', 'Échafaudage']] as const).map(([v, l]) =>
            <button key={v} type="button" className={puce(ctx.equipement === v)} onClick={() => maj({ equipement: v })}>{l}</button>)}</div>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ctx.hyperCentre} onChange={(e) => maj({ hyperCentre: e.target.checked })} /> Hyper-centre piéton ou zone ABF</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ctx.sansAscenseur} onChange={(e) => maj({ sansAscenseur: e.target.checked })} /> Étage sans ascenseur (étage {ctx.etage ?? '?'})</label>
      </section>

      <section className={`${carte} space-y-4`}>
        <h2 className="text-lg font-semibold">Déplacement</h2>
        <p className="text-sm text-gris">Depuis le siège (Le Lion-d’Angers) jusqu’à : {etat.contact?.adresse ?? '—'}</p>
        <button type="button" disabled={occupe} className={boutonSecondaire} onClick={calculer}>Calculer le trajet</button>
        {t ? (
          <p className="rounded-lg bg-fond px-3 py-2 text-sm">Trajet aller : <b>{Math.round(t.minutes)} min</b> · {t.km.toFixed(1)} km {etat.releve.contexte.trajetCalcule ? '(calculé)' : '(saisi)'}</p>
        ) : (
          <p className="rounded-lg bg-accent-soft px-3 py-2 text-sm">Trajet non calculé : saisissez-le ci-dessous ou il sera signalé dans la fiche.</p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <label><span className={etiquette}>Durée aller (min)</span><input inputMode="decimal" className={champ} value={ctx.trajet?.minutes ?? ''}
            onChange={(e) => maj({ trajet: e.target.value === '' ? null : { minutes: Number(e.target.value), km: ctx.trajet?.km ?? 0 }, trajetCalcule: false })} /></label>
          <label><span className={etiquette}>Distance aller (km)</span><input inputMode="decimal" className={champ} value={ctx.trajet?.km ?? ''}
            onChange={(e) => maj({ trajet: { minutes: ctx.trajet?.minutes ?? 0, km: Number(e.target.value || 0) }, trajetCalcule: false })} /></label>
        </div>
      </section>

      <div className="flex justify-end gap-2 lg:col-span-2">
        <button type="button" className={boutonSecondaire} onClick={() => aller(2)}>← Ouvrages</button>
        <button type="button" disabled={occupe} className={boutonPrincipal}
          onClick={async () => { if (await patch({ contexte: ctx, etape: 4 })) aller(4) }}>Continuer vers les options</button>
      </div>
    </div>
  )
}
