import { arrondirCents, pctDe } from '../money'
import { alerte } from './alertes'
import { tvaPourLigne } from './tva'
import type { Alerte, EntreeFiche, FicheCalculee, LigneCalculee } from './types'

const MAX_OUVRAGES = 20
const TOLERANCE_COTE_CM = 1
const r2 = (x: number) => Math.round(x * 100) / 100

/** Calcul déterministe de la fiche (cahier §7, corrections E1 E2 E4 E5 E6 E7). Aucun effet de bord. */
export function calculerFiche(e: EntreeFiche): FicheCalculee {
  const { contexte: c, params: p } = e
  const alertes: Alerte[] = []
  const sources = new Set<string>()

  if (c.intervention === null) alertes.push(alerte('DEPOSE_NON_PRECISEE'))
  if (c.nbPoseurs === null) alertes.push(alerte('POSEURS_NON_PRECISES'))
  if (c.logementPlus2Ans === null) alertes.push(alerte('AGE_LOGEMENT_NON_PRECISE'))
  if (e.lignes.length > MAX_OUVRAGES) alertes.push(alerte('TROP_D_OUVRAGES'))

  const nbPoseurs = c.nbPoseurs ?? p.poseursParDefaut
  const majAcces = c.sansAscenseur && (c.etage ?? 0) >= 2 ? p.majAccesPct / 100 : 0
  const majCentre = c.hyperCentre ? p.majCentrePct / 100 : 0
  const majDepose = c.intervention === 'DEPOSE_TOTALE' ? p.majDeposePct / 100 : 0
  if (majAcces) sources.add(`MAJ-CHNT-ACCES-08 (+${p.majAccesPct} %)`)
  if (majCentre) sources.add(`MAJ-CHNT-CENTRE-09 (+${p.majCentrePct} %)`)
  if (majDepose) sources.add(`MAJ-CHNT-DEPOSE-07 (+${p.majDeposePct} %)`)

  const lignes: LigneCalculee[] = []
  let hBase = 0, hPose = 0, hDepose = 0, moBrut = 0
  e.lignes.slice(0, MAX_OUVRAGES).forEach((l, index) => {
    const g = l.gammeRef ? e.gammes.get(l.gammeRef) : undefined
    if (!g) { alertes.push(alerte('REFERENCE_ABSENTE', index, l.designation)); return }
    if (!l.quantite || !l.largeurCm || !l.hauteurCm) { alertes.push(alerte('COTE_MANQUANTE', index, l.designation)); return }
    const f = e.fournisseurs.get(g.fournisseurId)
    const accordValide = !!f && f.accordActif && (!f.finAccord || f.finAccord >= e.date)
    if (f && !f.interne && !accordValide) alertes.push(alerte('HORS_ACCORD', index, f.nom))
    const remisePct = accordValide ? f!.remisePct : 0

    const [a, b] = [l.largeurCm, l.hauteurCm].sort((x, y) => x - y)
    const [sa, sb] = [g.largeurStdCm, g.hauteurStdCm].sort((x, y) => x - y)
    if (Math.abs(a - sa) > TOLERANCE_COTE_CM || Math.abs(b - sb) > TOLERANCE_COTE_CM) {
      alertes.push(alerte('COTES_HORS_STANDARD', index, `${l.largeurCm} × ${l.hauteurCm} relevé, ${g.largeurStdCm} × ${g.hauteurStdCm} au catalogue.`))
    }

    const surface = (l.largeurCm * l.hauteurCm) / 10000
    const achat = Math.max(g.prixAchatMinCents, g.prixAchatM2Cents * surface)
    const pu = arrondirCents(achat * (1 - remisePct / 100) * g.coefMarge + l.optionsCents)
    const tva = tvaPourLigne(g, c)
    if ((g.categorie === 'FENETRE' || g.categorie === 'PORTE_FENETRE') && g.sw === null && tva.taux !== 0.2) {
      alertes.push(alerte('SW_INCONNU', index))
    }

    const base = g.tempsPoseH * l.quantite
    const pose = base * (1 + majAcces + majCentre)
    const depose = base * majDepose
    hBase += base; hPose += pose; hDepose += depose
    moBrut += (pose + depose) * (g.tauxHoraireCents ?? p.tauxHoraireCents)
    sources.add(`${g.ref} — ${g.source}`)

    lignes.push({
      index, gammeRef: g.ref, designation: l.designation || g.designation, categorie: g.categorie, quantite: l.quantite,
      largeurCm: l.largeurCm, hauteurCm: l.hauteurCm, puHtCents: pu, totalHtCents: pu * l.quantite, tauxTva: tva.taux,
      regleTva: tva.code, uw: g.uw, sw: g.sw, remiseFournisseurPct: remisePct, fournisseur: f?.nom ?? '', heures: r2(pose + depose), source: g.source,
    })
  })

  const hCalcule = hPose + hDepose
  const H = c.heuresCorrigees && c.heuresCorrigees > 0 ? c.heuresCorrigees : hCalcule
  const moCents = arrondirCents(hCalcule > 0 ? (moBrut * H) / hCalcule : 0)
  const nbJours = Math.max(1, H / (p.heuresParJour * nbPoseurs))

  let deplacementCents = 0
  if (c.deplacementSaisiCents && c.deplacementSaisiCents > 0) {
    deplacementCents = c.deplacementSaisiCents
    sources.add('Déplacement saisi au point de contrôle')
  } else if (!c.trajet) {
    alertes.push(alerte('TRAJET_NON_CALCULE'))
  } else if (c.trajet.minutes > p.seuilTrajetMin) {
    deplacementCents = arrondirCents(c.trajet.km * 2 * nbJours * p.coutKmCents + nbPoseurs * p.forfaitDeplacementPoseurJourCents * nbJours)
    sources.add(`Trajet ${c.trajet.minutes.toFixed(0)} min, ${c.trajet.km.toFixed(1)} km aller`)
  } else {
    sources.add(`Trajet ${c.trajet.minutes.toFixed(0)} min ≤ ${p.seuilTrajetMin} min : déplacement absorbé`)
  }
  const minutesTrajet = c.trajet?.minutes ?? 0
  const repasCents = arrondirCents((H + ((minutesTrajet * 2) / 60) * nbJours * nbPoseurs) * p.repasParHeureCents)
  const equipementCents = p.equipementCents[c.equipement] ?? 0
  const fournituresCents = lignes.reduce((s, l) => s + l.totalHtCents, 0)
  const energieCents = pctDe(fournituresCents + deplacementCents, p.energiePct)

  const sousTotal = fournituresCents + moCents + deplacementCents + repasCents + equipementCents + energieCents
  const remiseCents = pctDe(sousTotal, c.remiseCommercialePct)
  const totalHtCents = sousTotal - remiseCents

  // TVA par taux : postes annexes répartis au prorata des fournitures de chaque taux, reste sur le plus gros taux.
  const parTaux = new Map<number, number>()
  for (const l of lignes) parTaux.set(l.tauxTva, (parTaux.get(l.tauxTva) ?? 0) + l.totalHtCents)
  const taux = [...parTaux.keys()].sort((x, y) => x - y)
  const tva: FicheCalculee['tva'] = []
  if (taux.length) {
    let reste = totalHtCents
    taux.forEach((t, i) => {
      const baseCents = i === taux.length - 1 ? reste : arrondirCents((totalHtCents * parTaux.get(t)!) / (fournituresCents || 1))
      reste -= baseCents
      tva.push({ taux: t, baseCents, montantCents: arrondirCents(baseCents * t) })
    })
  }
  const totalTvaCents = tva.reduce((s, t) => s + t.montantCents, 0)
  const totalTtcCents = totalHtCents + totalTvaCents

  return {
    lignes, heures: { base: r2(hBase), pose: r2(hPose), depose: r2(hDepose), total: r2(H) }, nbJours, nbPoseurs,
    fournituresCents, moCents, deplacementCents, repasCents, equipementCents, energieCents, remiseCents, totalHtCents,
    tva, totalTvaCents, totalTtcCents, acompteCents: pctDe(totalTtcCents, p.acomptePct), alertes, sources: [...sources],
  }
}
