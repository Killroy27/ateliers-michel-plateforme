import type { CategorieProduit, Intervention } from './types'

export interface ResultatTva { taux: 0.055 | 0.1 | 0.2; code: string }

/** Indication de TVA par ligne (cahier §7.4, corrigé E5). La décision finale reste au commercial. */
export function tvaPourLigne(
  g: { categorie: CategorieProduit; uw: number | null; sw: number | null; deltaR: number | null },
  c: { logementPlus2Ans: boolean | null; intervention: Intervention | null },
): ResultatTva {
  if (g.categorie === 'AGENCEMENT' || c.intervention === 'NEUF' || c.intervention === 'AGENCEMENT' || c.logementPlus2Ans === false) {
    return { taux: 0.2, code: 'TVA-NEUF-AGENC-06' }
  }
  const rge = (code: string): ResultatTva => ({ taux: 0.055, code })
  switch (g.categorie) {
    case 'FENETRE':
    case 'PORTE_FENETRE':
      if (g.uw !== null && g.sw !== null && g.uw <= 1.3 && g.sw >= 0.3) return rge('RGE-FEN-01')
      break
    case 'BAIE':
      if (g.uw !== null && g.uw <= 1.4) return rge('RGE-BAIE-02')
      break
    case 'PORTE_ENTREE':
      if (g.uw !== null && g.uw <= 1.4) return rge('RGE-PORTE-03')
      break
    case 'VOLET':
      if (g.deltaR !== null && g.deltaR > 0.22) return rge('RGE-VOLET-04')
      break
  }
  return { taux: 0.1, code: 'TVA-RENO-STD-05' }
}
