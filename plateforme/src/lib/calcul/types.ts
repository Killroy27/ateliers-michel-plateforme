export type CategorieProduit = 'FENETRE' | 'PORTE_FENETRE' | 'BAIE' | 'PORTE_ENTREE' | 'VOLET' | 'AGENCEMENT'
export type Intervention = 'DEPOSE_TOTALE' | 'RENOVATION' | 'NEUF' | 'AGENCEMENT'
export type Equipement = 'aucun' | 'nacelle' | 'echafaudage'

export interface ParametresAtelier {
  tauxHoraireCents: number
  heuresParJour: number
  poseursParDefaut: number
  seuilTrajetMin: number
  coutKmCents: number
  forfaitDeplacementPoseurJourCents: number
  repasParHeureCents: number
  energiePct: number
  majAccesPct: number
  majCentrePct: number
  majDeposePct: number
  acomptePct: number
  validiteJours: number
  relanceJours: number[]
  equipementCents: Record<Equipement, number>
}

export interface GammeCalcul {
  ref: string
  designation: string
  categorie: CategorieProduit
  fournisseurId: string
  prixAchatM2Cents: number
  prixAchatMinCents: number
  coefMarge: number
  tempsPoseH: number
  tauxHoraireCents: number | null
  uw: number | null
  sw: number | null
  deltaR: number | null
  largeurStdCm: number
  hauteurStdCm: number
  source: string
}

export interface FournisseurCalcul {
  id: string
  nom: string
  accordActif: boolean
  remisePct: number
  finAccord: Date | null
  interne: boolean
}

export interface ContexteChantier {
  intervention: Intervention | null
  etage: number | null
  sansAscenseur: boolean
  hyperCentre: boolean
  logementPlus2Ans: boolean | null
  equipement: Equipement
  nbPoseurs: number | null
  trajet: { minutes: number; km: number } | null
  remiseCommercialePct: number
  heuresCorrigees?: number | null
  deplacementSaisiCents?: number | null
}

export interface LigneEntree {
  gammeRef: string | null
  designation: string
  quantite: number | null
  largeurCm: number | null
  hauteurCm: number | null
  optionsCents: number
}

export type CodeAlerte =
  | 'REFERENCE_ABSENTE' | 'HORS_ACCORD' | 'COTES_HORS_STANDARD' | 'DEPOSE_NON_PRECISEE' | 'POSEURS_NON_PRECISES'
  | 'TRAJET_NON_CALCULE' | 'AGE_LOGEMENT_NON_PRECISE' | 'COTE_MANQUANTE' | 'TROP_D_OUVRAGES' | 'INCERTITUDE_IA'
  | 'CONSIGNE_RETIREE' | 'OPTION_INCOMPATIBLE' | 'SW_INCONNU'

export interface Alerte { code: CodeAlerte; message: string; ligne?: number }

export interface LigneCalculee {
  index: number
  gammeRef: string
  designation: string
  categorie: CategorieProduit
  quantite: number
  largeurCm: number
  hauteurCm: number
  puHtCents: number
  totalHtCents: number
  tauxTva: number
  regleTva: string
  uw: number | null
  sw: number | null
  remiseFournisseurPct: number
  fournisseur: string
  heures: number
  source: string
}

export interface FicheCalculee {
  lignes: LigneCalculee[]
  heures: { base: number; pose: number; depose: number; total: number }
  nbJours: number
  nbPoseurs: number
  fournituresCents: number
  moCents: number
  deplacementCents: number
  repasCents: number
  equipementCents: number
  energieCents: number
  remiseCents: number
  totalHtCents: number
  tva: { taux: number; baseCents: number; montantCents: number }[]
  totalTvaCents: number
  totalTtcCents: number
  acompteCents: number
  alertes: Alerte[]
  sources: string[]
}

export interface EntreeFiche {
  lignes: LigneEntree[]
  gammes: Map<string, GammeCalcul>
  fournisseurs: Map<string, FournisseurCalcul>
  contexte: ContexteChantier
  params: ParametresAtelier
  date: Date
}
