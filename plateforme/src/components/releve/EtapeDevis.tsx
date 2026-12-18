'use client'
import type { Actions } from './Releve'

export function EtapeDevis({ etat }: Actions) {
  return <p className="text-sm text-gris">{etat.devis ? `Devis ${etat.devis.numero} créé.` : 'Validez la fiche pour créer le devis.'}</p>
}
