'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { boutonPrincipal, carte, champ, etiquette } from '../ui/styles'

type Unite = 'euros' | 'pct' | 'nombre' | 'texte'
interface Champ { cle: string; libelle: string; unite: Unite; aide?: string }
const GROUPES: { titre: string; champs: Champ[]; bientot?: string[] }[] = [
  { titre: 'Main-d’œuvre', champs: [
    { cle: 'tauxHoraireCents', libelle: 'Taux horaire poseur (€ HT)', unite: 'euros' },
    { cle: 'heuresParJour', libelle: 'Heures par jour', unite: 'nombre' },
    { cle: 'poseursParDefaut', libelle: 'Poseurs par défaut', unite: 'nombre' },
  ], bientot: ['Habillage intérieur', 'Pose au plafond'] },
  { titre: 'Déplacements', champs: [
    { cle: 'seuilTrajetMin', libelle: 'Seuil de trajet (min, aller)', unite: 'nombre', aide: 'Au-delà, le forfait déplacement s’applique' },
    { cle: 'coutKmCents', libelle: 'Coût au km (€)', unite: 'euros' },
    { cle: 'forfaitDeplacementPoseurJourCents', libelle: 'Forfait poseur / jour (€)', unite: 'euros' },
    { cle: 'repasParHeureCents', libelle: 'Repas par heure (€)', unite: 'euros' },
    { cle: 'equipementNacelleCents', libelle: 'Nacelle (€ / jour)', unite: 'euros' },
    { cle: 'equipementEchafaudageCents', libelle: 'Échafaudage (€ / jour)', unite: 'euros' },
  ], bientot: ['Grue'] },
  { titre: 'Majorations', champs: [
    { cle: 'energiePct', libelle: 'Énergie (%)', unite: 'pct' },
    { cle: 'majAccesPct', libelle: 'Accès difficile (%)', unite: 'pct' },
    { cle: 'majCentrePct', libelle: 'Centre-ville (%)', unite: 'pct' },
    { cle: 'majDeposePct', libelle: 'Dépose totale (%)', unite: 'pct' },
  ], bientot: ['Sur-mesure', 'Révision énergie'] },
  { titre: 'Devis et relances', champs: [
    { cle: 'acomptePct', libelle: 'Acompte (%)', unite: 'pct' },
    { cle: 'validiteJours', libelle: 'Validité du devis (jours)', unite: 'nombre' },
    { cle: 'relanceJours', libelle: 'Relances (jours après envoi)', unite: 'texte', aide: 'Ex. : 3,7,14' },
  ], bientot: ['Seuils de surcoût absorbé (5 % / 150 € HT)'] },
]

export function FormParametres({ valeurs, derniereModif }: { valeurs: Record<string, number | string>; derniereModif: string | null }) {
  const router = useRouter()
  const versSaisie = (c: Champ) => c.unite === 'euros' ? String(Number(valeurs[c.cle]) / 100) : String(valeurs[c.cle])
  const [saisie, setSaisie] = useState<Record<string, string>>(() =>
    Object.fromEntries(GROUPES.flatMap((g) => g.champs).map((c) => [c.cle, versSaisie(c)])))
  const [etat, setEtat] = useState<{ ok?: string; erreur?: string; occupe?: boolean }>({})

  async function enregistrer() {
    const corps: Record<string, number | string> = {}
    for (const c of GROUPES.flatMap((g) => g.champs)) {
      const v = saisie[c.cle].trim().replace(',', c.unite === 'texte' ? ',' : '.')
      const n = c.unite === 'euros' ? Math.round(Number(v) * 100) : c.unite === 'texte' ? v.replace(/\s/g, '') : Number(v)
      if (n !== valeurs[c.cle]) corps[c.cle] = n
    }
    if (!Object.keys(corps).length) { setEtat({ ok: 'Aucun changement' }); return }
    setEtat({ occupe: true })
    const res = await fetch('/api/parametres', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) { setEtat({ erreur: j.erreur ?? 'Erreur' }); return }
    setEtat({ ok: 'Paramètres enregistrés : les prochains calculs les utilisent' })
    router.refresh()
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        {GROUPES.map((g) => (
          <section key={g.titre} className={`${carte} space-y-3`}>
            <h2 className="text-lg font-semibold">{g.titre}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {g.champs.map((c) => (
                <label key={c.cle} className="block">
                  <span className={etiquette}>{c.libelle}</span>
                  <input className={champ} inputMode={c.unite === 'texte' ? 'text' : 'decimal'} value={saisie[c.cle]}
                    onChange={(e) => setSaisie({ ...saisie, [c.cle]: e.target.value })} />
                  {c.aide && <span className="mt-1 block text-xs text-gris">{c.aide}</span>}
                </label>
              ))}
            </div>
            {g.bientot && <p className="text-xs text-gris">Bientôt : {g.bientot.join(' · ')}</p>}
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <button className={boutonPrincipal} disabled={etat.occupe} onClick={enregistrer}>Enregistrer</button>
        {etat.ok && <span className="text-sm text-gris">{etat.ok}</span>}
        {etat.erreur && <span className="text-sm text-red-600">{etat.erreur}</span>}
        {derniereModif && <span className="ml-auto text-xs text-gris">{derniereModif}</span>}
      </div>
    </div>
  )
}
