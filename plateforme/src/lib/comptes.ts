import 'server-only'
import type { Role } from './session-jeton'

export interface CompteDemo { id: string; prenom: string; role: Role; description: string; atelierId: string }

/** Comptes de démonstration (remplacés par la base en tâche 2). */
export async function listerComptesDemo(): Promise<CompteDemo[]> {
  return [
    { id: 'bruno', prenom: 'Bruno', role: 'ADMIN', description: 'Administrateur · toute l’équipe', atelierId: 'atelier-michel' },
    { id: 'anais', prenom: 'Anaïs', role: 'COMMERCIAL', description: 'Commerciale · portefeuille personnel', atelierId: 'atelier-michel' },
    { id: 'nicolas', prenom: 'Nicolas', role: 'COMMERCIAL', description: 'Commercial · portefeuille personnel', atelierId: 'atelier-michel' },
  ]
}

export async function trouverCompte(id: string): Promise<CompteDemo | null> {
  return (await listerComptesDemo()).find((c) => c.id === id) ?? null
}
