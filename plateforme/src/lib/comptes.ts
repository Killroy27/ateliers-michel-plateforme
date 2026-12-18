import 'server-only'
import { prisma } from './db'
import type { Role } from './session-jeton'

export interface CompteDemo { id: string; prenom: string; role: Role; description: string; atelierId: string }

export async function listerComptesDemo(): Promise<CompteDemo[]> {
  const us = await prisma.utilisateur.findMany({ orderBy: { role: 'asc' } })
  return us.map((u) => ({ id: u.id, prenom: u.prenom, role: u.role as Role, description: u.description, atelierId: u.atelierId }))
}

export async function trouverCompte(id: string): Promise<CompteDemo | null> {
  const u = await prisma.utilisateur.findUnique({ where: { id } })
  return u ? { id: u.id, prenom: u.prenom, role: u.role as Role, description: u.description, atelierId: u.atelierId } : null
}
