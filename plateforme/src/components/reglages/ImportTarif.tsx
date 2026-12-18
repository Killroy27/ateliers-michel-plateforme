'use client'
import { useState } from 'react'
import { boutonPrincipal, carte, champ, etiquette } from '../ui/styles'

type Categorie = 'FENETRE' | 'PORTE_FENETRE' | 'BAIE' | 'PORTE_ENTREE' | 'VOLET' | 'AGENCEMENT'
interface Ligne {
  ref: string; designation: string; categorie: Categorie | null; prixAchatHtCents: number | null; largeurStdCm: number | null; hauteurStdCm: number | null
  uw: number | null; tempsPoseH: number | null; coefMarge: number | null; fournisseur?: string | null; page?: number; erreurs: string[]; existe: boolean
}
const CATS: Record<Categorie, string> = { FENETRE: 'Fenêtre', PORTE_FENETRE: 'Porte-fenêtre', BAIE: 'Baie', PORTE_ENTREE: 'Porte d’entrée', VOLET: 'Volet', AGENCEMENT: 'Agencement' }

/** Mêmes garde-fous que le serveur, pour colorer la ligne pendant la saisie. */
function erreurs(l: Ligne): string[] {
  const e: string[] = []
  if (!l.ref.trim()) e.push('Référence manquante')
  if (!l.categorie) e.push('Catégorie inconnue')
  if (!l.prixAchatHtCents || l.prixAchatHtCents <= 0) e.push('Prix invalide')
  if (!l.largeurStdCm || l.largeurStdCm < 10 || l.largeurStdCm > 999) e.push('Largeur hors limites (10–999 cm)')
  if (!l.hauteurStdCm || l.hauteurStdCm < 10 || l.hauteurStdCm > 999) e.push('Hauteur hors limites (10–999 cm)')
  if (l.categorie !== 'VOLET' && l.categorie !== 'AGENCEMENT' && l.uw !== null && (l.uw < 0.5 || l.uw > 3)) e.push('Uw hors limites (0,5–3)')
  return e
}
const normaliser = (n: string) => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
const num = (s: string) => { const n = Number(s.replace(',', '.')); return s.trim() === '' || !Number.isFinite(n) ? null : n }

export function ImportTarif({ fournisseurs }: { fournisseurs: { id: string; nom: string }[] }) {
  const [fournisseurId, setFournisseurId] = useState(fournisseurs[0]?.id ?? '')
  const [fichier, setFichier] = useState<File | null>(null)
  const [lignes, setLignes] = useState<Ligne[] | null>(null)
  const [coches, setCoches] = useState<Set<number>>(new Set())
  const [info, setInfo] = useState<{ ok?: string; erreur?: string; occupe?: boolean }>({})

  async function analyser() {
    if (!fichier) return
    setInfo({ occupe: true }); setLignes(null)
    const fd = new FormData(); fd.set('fichier', fichier); fd.set('fournisseurId', fournisseurId)
    const res = await fetch('/api/import-tarif', { method: 'POST', body: fd })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) { setInfo({ erreur: j.erreur ?? 'Erreur' }); return }
    setLignes(j.lignes)
    setCoches(new Set((j.lignes as Ligne[]).map((l, i) => (l.erreurs.length ? -1 : i)).filter((i) => i >= 0)))
    setInfo(j.erreur ? { erreur: j.erreur } : { ok: `${j.lignes.length} ligne(s) lue(s)${j.source === 'ia' ? ' par l’IA : vérifiez chaque prix avant import' : ' directement dans le fichier'}` })
  }
  function modifier(i: number, patch: Partial<Ligne>) {
    setLignes((ls) => ls!.map((l, k) => (k === i ? { ...l, ...patch, erreurs: erreurs({ ...l, ...patch }) } : l)))
  }
  async function importer() {
    const choix = lignes!.filter((l, i) => coches.has(i) && !l.erreurs.length)
    setInfo({ occupe: true })
    const res = await fetch('/api/import-tarif/valider', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fournisseurId, lignes: choix }) })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) { setInfo({ erreur: j.erreur ?? 'Erreur' }); return }
    setInfo({ ok: `Import terminé : ${j.crees} gamme(s) créée(s), ${j.misAJour} mise(s) à jour${j.rejetees ? `, ${j.rejetees} rejetée(s)` : ''}` })
    setLignes(null); setCoches(new Set())
  }
  const valides = lignes ? lignes.filter((l, i) => coches.has(i) && !l.erreurs.length).length : 0

  return (
    <div className="space-y-4">
      <section className={`${carte} grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end`}>
        <label className="block"><span className={etiquette}>Fournisseur</span>
          <select className={champ} value={fournisseurId} onChange={(e) => setFournisseurId(e.target.value)}>
            {fournisseurs.map((f) => <option key={f.id} value={f.id}>{f.nom}</option>)}
          </select></label>
        <label className="block"><span className={etiquette}>Tarif (Excel, CSV ou PDF)</span>
          <input type="file" accept=".xlsx,.xls,.csv,.pdf" className={champ} onChange={(e) => setFichier(e.target.files?.[0] ?? null)} /></label>
        <button className={boutonPrincipal} disabled={!fichier || info.occupe} onClick={analyser}>{info.occupe ? 'Lecture…' : 'Lire le tarif'}</button>
      </section>
      {info.ok && <p className="text-sm text-gris">{info.ok}</p>}
      {info.erreur && <p className="text-sm text-red-600">{info.erreur}</p>}

      {lignes && lignes.length > 0 && (
        <section className={`${carte} space-y-3 overflow-x-auto`}>
          <table className="w-full min-w-[60rem] text-sm">
            <thead className="text-left text-xs text-gris">
              <tr><th className="p-2"><input type="checkbox" aria-label="Tout cocher" checked={coches.size === lignes.length}
                onChange={(e) => setCoches(e.target.checked ? new Set(lignes.map((_, i) => i)) : new Set())} /></th>
                <th className="p-2">Réf.</th><th className="p-2">Fournisseur</th><th className="p-2">Désignation</th><th className="p-2">Catégorie</th><th className="p-2">Prix achat HT (€)</th>
                <th className="p-2">L (cm)</th><th className="p-2">H (cm)</th><th className="p-2">Uw</th><th className="p-2">Pose (h)</th><th className="p-2">État</th></tr>
            </thead>
            <tbody>
              {lignes.map((l, i) => {
                const invalide = l.erreurs.length > 0
                const c = `${champ} px-2 py-1`
                return (
                  <tr key={i} className={`border-t border-ligne align-top ${invalide ? 'bg-red-50' : ''}`}>
                    <td className="p-2"><input type="checkbox" aria-label={`Importer ${l.ref}`} checked={coches.has(i)} onChange={(e) => {
                      const n = new Set(coches); if (e.target.checked) n.add(i); else n.delete(i); setCoches(n) }} /></td>
                    <td className="p-2 font-semibold">{l.ref}{l.page ? <span className="block text-xs font-normal text-gris">p. {l.page}</span> : null}</td>
                    <td className="p-2">{(() => {
                      const nom = l.fournisseur || fournisseurs.find((f) => f.id === fournisseurId)?.nom || '—'
                      const connu = !l.fournisseur || fournisseurs.some((f) => normaliser(f.nom) === normaliser(l.fournisseur!))
                      return connu ? nom : <span className="text-red-700" title="Fournisseur absent de vos fiches : la ligne sera rejetée">{nom} ⚠</span>
                    })()}</td>
                    <td className="p-2"><input className={c} value={l.designation} onChange={(e) => modifier(i, { designation: e.target.value })} /></td>
                    <td className="p-2"><select className={c} value={l.categorie ?? ''} onChange={(e) => modifier(i, { categorie: (e.target.value || null) as Categorie | null })}>
                      <option value="">—</option>{Object.entries(CATS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                    <td className="p-2"><input className={`${c} w-24`} inputMode="decimal" defaultValue={l.prixAchatHtCents === null ? '' : String(l.prixAchatHtCents / 100)}
                      onChange={(e) => { const n = num(e.target.value); modifier(i, { prixAchatHtCents: n === null ? null : Math.round(n * 100) }) }} /></td>
                    <td className="p-2"><input className={`${c} w-16`} inputMode="decimal" defaultValue={l.largeurStdCm ?? ''} onChange={(e) => modifier(i, { largeurStdCm: num(e.target.value) })} /></td>
                    <td className="p-2"><input className={`${c} w-16`} inputMode="decimal" defaultValue={l.hauteurStdCm ?? ''} onChange={(e) => modifier(i, { hauteurStdCm: num(e.target.value) })} /></td>
                    <td className="p-2"><input className={`${c} w-14`} inputMode="decimal" defaultValue={l.uw ?? ''} onChange={(e) => modifier(i, { uw: num(e.target.value) })} /></td>
                    <td className="p-2"><input className={`${c} w-14`} inputMode="decimal" defaultValue={l.tempsPoseH ?? ''} onChange={(e) => modifier(i, { tempsPoseH: num(e.target.value) })} /></td>
                    <td className="p-2 text-xs">{invalide ? <span className="text-red-600">{l.erreurs.join(' · ')}</span> : <span className="text-gris">{l.existe ? 'Mise à jour' : 'Nouvelle'}</span>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center gap-3">
            <button className={boutonPrincipal} disabled={!valides || info.occupe} onClick={importer}>Importer la sélection ({valides})</button>
            <span className="text-xs text-gris">Rien n’est enregistré avant ce clic. Les lignes en rouge sont ignorées.</span>
          </div>
        </section>
      )}
    </div>
  )
}
