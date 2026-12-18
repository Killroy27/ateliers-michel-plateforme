import type { EtapeDossier } from '@/lib/dossiers'
import { ETAPES } from '@/lib/dossiers'

const COULEURS: Record<EtapeDossier, string> = {
  NOUVEAU_CONTACT: 'bg-gray-100 text-gray-700',
  RDV_PLANIFIE: 'bg-sky-50 text-sky-700',
  RELEVE_EFFECTUE: 'bg-violet-50 text-violet-700',
  DEVIS_ENVOYE: 'bg-accent-soft text-accent',
  RELANCE: 'bg-amber-50 text-amber-700',
  SIGNE: 'bg-emerald-50 text-emerald-700',
  REFUSE: 'bg-red-50 text-red-700',
  EXPIRE: 'bg-gray-100 text-gray-500',
}

export function Etape({ etape }: { etape: EtapeDossier }) {
  return <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${COULEURS[etape]}`}>{ETAPES.find((e) => e.cle === etape)?.libelle}</span>
}
