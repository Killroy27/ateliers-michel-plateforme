'use client'
import { useRef, useState } from 'react'
import type { ContexteReleve } from '@/lib/releve-service'
import { boutonPrincipal, boutonSecondaire, carte, champ, etiquette, puce } from '../ui/styles'
import type { Actions } from './Releve'
import { versWav } from './wav'

const EXEMPLES = {
  'Deux fenêtres': {
    client: { prenom: 'Marine', nom: 'Exemple', telephone: '01 99 00 00 90', email: 'marine.exemple@exemple.fr', adresse: '12 rue Plantagenêt, 49100 Angers' },
    contexte: { batiment: 'Appartement', intervention: 'DEPOSE_TOTALE', etage: 3, sansAscenseur: true, logementPlus2Ans: true } as Partial<ContexteReleve>,
    notes: "Appart 3e étage, PAS d'ascenseur. Immeuble 1972.\nDépose totale des anciens dormants bois.\n- 2 fenêtres PVC 2 vantaux 1250 x 1200 (cuisine + chambre)\n- 1 porte-fenêtre PVC 2 vtx 120 x 213 (séjour) avec soubassement\nPréf. Deceuninck, blanc. 3 poseurs.",
  },
  'Sur-mesure': {
    client: { prenom: 'Lucas', nom: 'Exemple', telephone: '01 99 00 00 91', email: 'lucas.exemple@exemple.fr', adresse: '4 quai Mayaud, 49400 Saumur' },
    contexte: { batiment: 'Maison', intervention: 'RENOVATION', etage: 0, sansAscenseur: false, logementPlus2Ans: true } as Partial<ContexteReleve>,
    notes: 'Maison ancienne, rdc.\nPose en rénovation sur dormant existant.\n- 1 fenêtre bois mélèze 145 x 110 (bureau)\nClient veut Millet. 2 poseurs.',
  },
}

export function EtapeReleve({ etat, occupe, patch, envoyer, aller }: Actions) {
  const c = etat.contact
  const [client, setClient] = useState({ prenom: c?.prenom ?? '', nom: c?.nom ?? '', telephone: c?.telephone ?? '', email: c?.email ?? '', adresse: c?.adresse ?? '' })
  const [ctx, setCtx] = useState<ContexteReleve>(etat.releve.contexte)
  const [notes, setNotes] = useState(etat.releve.notes)
  const [photos, setPhotos] = useState<File[]>([])
  const [memo, setMemo] = useState<Blob | null>(null)
  const [enregistre, setEnregistre] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const maj = (p: Partial<ContexteReleve>) => setCtx({ ...ctx, ...p })

  async function enregistrerMemo() {
    if (recorder.current) { recorder.current.stop(); return }
    const flux = await navigator.mediaDevices.getUserMedia({ audio: true })
    const morceaux: Blob[] = []
    const r = new MediaRecorder(flux)
    r.ondataavailable = (e) => morceaux.push(e.data)
    r.onstop = async () => {
      flux.getTracks().forEach((t) => t.stop())
      recorder.current = null; setEnregistre(false)
      setMemo(await versWav(new Blob(morceaux, { type: r.mimeType })))
    }
    r.start(); recorder.current = r; setEnregistre(true)
    setTimeout(() => r.state === 'recording' && r.stop(), 5 * 60 * 1000)
  }

  async function importerAudio(f: File | undefined) {
    if (f) setMemo(await versWav(f).catch(() => f))
  }

  const sauver = () => patch({ client, contexte: ctx, notes })

  async function verifier() {
    if (!(await patch({ client, contexte: ctx, notes, etape: 1 }))) return
    if (!notes.trim() && !photos.length && !memo && !etat.releve.photos.length) { aller(2); return }
    const form = new FormData()
    form.set('notes', notes)
    photos.forEach((p) => form.append('photos', p))
    if (memo) form.set('memo', new File([memo], 'memo.wav', { type: memo.type || 'audio/wav' }))
    const r = (await envoyer(`/api/releves/${etat.releve.id}/analyse`, { method: 'POST', body: form })) as { analyse: { source: string; erreur?: string } } | null
    if (!r) return
    if (r.analyse.source === 'indisponible') {
      setMessage(`Lecture IA indisponible (${r.analyse.erreur ?? 'service'}). Vos notes et photos sont enregistrées : vous pouvez saisir les ouvrages à la main.`)
      setPhotos([]); setMemo(null)
      return
    }
    setPhotos([]); setMemo(null)
    if (await patch({ etape: 2 })) aller(2)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section className={`${carte} space-y-5`}>
        <div>
          <h2 className="text-lg font-semibold">Notes de terrain</h2>
          <p className="text-sm text-gris">Joignez un mémo et jusqu’à dix photos de vos notes manuscrites ou croquis. Utilisez des exemples fictifs.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <span className={etiquette}>Mémo vocal · 5 min max.</span>
            <div className="flex gap-2">
              <button type="button" onClick={enregistrerMemo} className={boutonSecondaire}>{enregistre ? '■ Arrêter' : '● Enregistrer'}</button>
              <label className={`${boutonSecondaire} cursor-pointer`}>Importer l’audio<input type="file" accept="audio/*" hidden onChange={(e) => importerAudio(e.target.files?.[0])} /></label>
            </div>
            {memo && <p className="mt-1 text-xs text-gris">Mémo prêt ({Math.round(memo.size / 1024)} ko)</p>}
          </div>
          <div>
            <span className={etiquette}>Photos et croquis · {photos.length + etat.releve.photos.length} / 10</span>
            <div className="flex gap-2">
              <label className={`${boutonSecondaire} cursor-pointer`}>Photo<input type="file" accept="image/*" capture="environment" hidden onChange={(e) => setPhotos([...photos, ...Array.from(e.target.files ?? [])].slice(0, 10))} /></label>
              <label className={`${boutonSecondaire} cursor-pointer`}>Importer<input type="file" accept="image/*" multiple hidden onChange={(e) => setPhotos([...photos, ...Array.from(e.target.files ?? [])].slice(0, 10))} /></label>
            </div>
          </div>
        </div>
        {(photos.length > 0 || etat.releve.photos.length > 0) && (
          <div className="flex flex-wrap gap-2">
            {etat.releve.photos.map((p) => <img key={p.chemin} src={`/api/fichiers/${p.chemin}`} alt={p.nom} className="h-20 w-20 rounded-lg border border-ligne object-cover" />)}
            {photos.map((p, i) => <img key={i} src={URL.createObjectURL(p)} alt={p.name} className="h-20 w-20 rounded-lg border-2 border-accent object-cover" />)}
          </div>
        )}
        <label className="block">
          <span className={etiquette}>Notes de visite ou transcription manuelle</span>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={8} className={champ} placeholder="Ex. 2 fenêtres PVC 125 x 120, 3e étage sans ascenseur…" />
        </label>
        <div className="rounded-xl bg-fond p-4">
          <p className="text-sm font-semibold">Essayer sans saisir</p>
          <p className="text-xs text-gris">Exemples fictifs. Remplace le client, le texte et les ouvrages.</p>
          <div className="mt-2 flex gap-2">
            {Object.entries(EXEMPLES).map(([nom, ex]) => (
              <button key={nom} type="button" className={boutonSecondaire}
                onClick={() => { setClient(ex.client); setCtx({ ...ctx, ...ex.contexte }); setNotes(ex.notes) }}>{nom}</button>
            ))}
          </div>
        </div>
        {message && (
          <div role="status" className="space-y-2 rounded-lg bg-accent-soft px-3 py-2 text-sm">
            <p>{message}</p>
            <button type="button" className={boutonSecondaire} onClick={async () => { if (await patch({ etape: 2 })) aller(2) }}>Saisir les ouvrages à la main</button>
          </div>
        )}
      </section>

      <section className={`${carte} space-y-4`}>
        <h2 className="text-lg font-semibold">Client et chantier</h2>
        <div className="grid grid-cols-2 gap-3">
          <label><span className={etiquette}>Prénom</span><input className={champ} value={client.prenom} onChange={(e) => setClient({ ...client, prenom: e.target.value })} /></label>
          <label><span className={etiquette}>Nom *</span><input className={champ} value={client.nom} onChange={(e) => setClient({ ...client, nom: e.target.value })} /></label>
          <label><span className={etiquette}>Téléphone</span><input className={champ} value={client.telephone} onChange={(e) => setClient({ ...client, telephone: e.target.value })} /></label>
          <label><span className={etiquette}>E-mail</span><input className={champ} value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} /></label>
        </div>
        <label className="block"><span className={etiquette}>Adresse complète *</span><input className={champ} value={client.adresse} onChange={(e) => setClient({ ...client, adresse: e.target.value })} placeholder="N° rue, code postal, ville" /></label>
        <div>
          <span className={etiquette}>Bâtiment</span>
          <div className="flex flex-wrap gap-2">{(['Maison', 'Appartement', 'Local professionnel', 'Autre'] as const).map((b) =>
            <button key={b} type="button" className={puce(ctx.batiment === b)} onClick={() => maj({ batiment: b })}>{b}</button>)}</div>
        </div>
        <div>
          <span className={etiquette}>Logement de plus de 2 ans</span>
          <div className="flex gap-2">{([['À confirmer', null], ['Oui', true], ['Non', false]] as const).map(([l, v]) =>
            <button key={l} type="button" className={puce(ctx.logementPlus2Ans === v)} onClick={() => maj({ logementPlus2Ans: v })}>{l}</button>)}</div>
        </div>
        <div className="grid grid-cols-2 items-end gap-3">
          <label><span className={etiquette}>Étage</span><input type="number" className={champ} value={ctx.etage ?? ''} onChange={(e) => maj({ etage: e.target.value === '' ? null : Number(e.target.value) })} /></label>
          <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={ctx.sansAscenseur} onChange={(e) => maj({ sansAscenseur: e.target.checked })} /> Sans ascenseur</label>
        </div>
        <div>
          <span className={etiquette}>Intervention</span>
          <div className="flex flex-wrap gap-2">{([['DEPOSE_TOTALE', 'Dépose totale'], ['RENOVATION', 'Rénovation'], ['NEUF', 'Neuf'], ['AGENCEMENT', 'Agencement']] as const).map(([v, l]) =>
            <button key={v} type="button" className={puce(ctx.intervention === v)} onClick={() => maj({ intervention: v })}>{l}</button>)}</div>
        </div>
        <label className="block"><span className={etiquette}>Accès et contraintes</span><input className={champ} value={ctx.acces} onChange={(e) => maj({ acces: e.target.value })} placeholder="Escalier étroit, stationnement…" /></label>
        <ol className="space-y-1 rounded-xl bg-fond p-4 text-sm text-gris">
          <li>1. Notez les mesures ou joignez vos fichiers.</li>
          <li>2. Vérifiez chaque ouvrage et le temps de pose.</li>
          <li>3. Contrôlez la fiche, puis les options et le devis.</li>
        </ol>
        <div className="flex justify-end gap-2">
          <button type="button" disabled={occupe} onClick={sauver} className={boutonSecondaire}>Enregistrer le brouillon</button>
          <button type="button" disabled={occupe} onClick={verifier} className={boutonPrincipal}>{occupe ? 'Lecture en cours…' : 'Vérifier les ouvrages'}</button>
        </div>
      </section>
    </div>
  )
}
