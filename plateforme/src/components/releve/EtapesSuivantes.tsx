'use client'
import type { Actions } from './Releve'

/** Étapes 04 à 06 : complétées par les tâches suivantes. */
export function EtapesSuivantes({ etape }: Actions & { etape: number }) {
  return <p className="text-sm text-gris">Étape {etape} en cours de construction.</p>
}
