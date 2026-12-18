import type { PrismaClient } from '@/generated/prisma/client'
import { lireReleve } from './releve-service'
import type { Session } from './session-jeton'

/** État complet envoyé à l'écran de relevé. */
export async function etatReleve(db: PrismaClient, s: Session, id: string) {
  const base = await lireReleve(db, s, id)
  const [gammes, fournisseurs, options, preferences, fiches, devis] = await Promise.all([
    db.gamme.findMany({ where: { atelierId: s.atelierId, actif: true }, orderBy: { ref: 'asc' } }),
    db.fournisseur.findMany({ where: { atelierId: s.atelierId } }),
    db.option.findMany({ where: { atelierId: s.atelierId } }),
    db.preferenceFournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: { rang: 'asc' } }),
    db.fiche.findMany({ where: { releveId: id }, orderBy: { version: 'desc' } }),
    db.devis.findMany({ where: { atelierId: s.atelierId } }),
  ])
  const noms = new Map(fournisseurs.map((f) => [f.id, f.nom]))
  const fiche = fiches[0] ?? null
  return {
    ...base,
    catalogue: gammes.map((g) => ({ ref: g.ref, designation: g.designation, categorie: g.categorie, famille: g.famille, fournisseur: noms.get(g.fournisseurId) ?? '', fournisseurId: g.fournisseurId, uw: g.uw, largeurStdCm: g.largeurStdCm, hauteurStdCm: g.hauteurStdCm })),
    fournisseurs: fournisseurs.map((f) => ({ id: f.id, nom: f.nom })),
    options,
    preferences,
    fiche,
    versions: fiches.length,
    devis: fiche ? devis.find((d) => d.ficheId === fiche.id) ?? null : null,
  }
}
export type EtatReleve = Awaited<ReturnType<typeof etatReleve>>
