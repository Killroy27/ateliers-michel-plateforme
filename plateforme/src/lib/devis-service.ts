import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createElement, type ReactElement } from 'react'
import { renderToBuffer, type DocumentProps } from '@react-pdf/renderer'
import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, exigerContact } from './acces'
import type { FicheCalculee } from './calcul/types'
import { parametresAtelier } from './fiche-service'
import { redigerEmailDevis } from './ia/assistant'
import type { IaProvider } from './ia/provider'
import { formatEuros } from './money'
import { DevisPdf, type DonneesDevisPdf } from './pdf/devis'
import { cheminStockage } from './releve-service'
import type { Session } from './session-jeton'

export { ErreurMetier }

/** Charge un devis de l'atelier et vérifie que son client est dans le portefeuille visible. */
export async function chargerDevis(db: PrismaClient, s: Session, devisId: string) {
  const devis = await db.devis.findUnique({ where: { id: devisId } })
  if (!devis || devis.atelierId !== s.atelierId) throw new ErreurMetier('INTROUVABLE', 'Devis introuvable', 404)
  await exigerContact(db, s, devis.contactId)
  const contact = await db.contact.findUniqueOrThrow({ where: { id: devis.contactId } })
  return { devis, contact }
}

async function donneesPdf(db: PrismaClient, s: Session, devisId: string): Promise<DonneesDevisPdf> {
  const { devis, contact } = await chargerDevis(db, s, devisId)
  if (!devis.ficheId) throw new ErreurMetier('SANS_FICHE', 'Devis historique : pas de fiche de calcul associée, PDF non disponible')
  const fiche = await db.fiche.findUniqueOrThrow({ where: { id: devis.ficheId } })
  const resultat = fiche.resultat as unknown as FicheCalculee
  const [atelier, commercial, params, regles] = await Promise.all([
    db.atelier.findUniqueOrThrow({ where: { id: s.atelierId } }),
    db.utilisateur.findUniqueOrThrow({ where: { id: devis.responsableId } }),
    parametresAtelier(db, s.atelierId),
    db.regleTva.findMany({ where: { atelierId: s.atelierId, code: { in: [...new Set(resultat.lignes.map((l) => l.regleTva))] } } }),
  ])
  return {
    numero: devis.numero, date: devis.creeLe, validiteJours: params.validiteJours, acomptePct: params.acomptePct, tauxHoraireCents: params.tauxHoraireCents,
    atelier, client: contact, commercial, fiche: resultat, regles,
  }
}

export async function genererPdfDevis(db: PrismaClient, s: Session, devisId: string): Promise<Buffer> {
  const d = await donneesPdf(db, s, devisId)
  const buf = await renderToBuffer(createElement(DevisPdf, { d }) as unknown as ReactElement<DocumentProps>)
  const relatif = `${s.atelierId}/devis/${d.numero}.pdf`
  const absolu = cheminStockage(relatif)
  await mkdir(path.dirname(absolu), { recursive: true })
  await writeFile(absolu, buf)
  await db.devis.update({ where: { id: devisId }, data: { pdfPath: relatif } })
  return buf
}

/** Sert le PDF déjà généré, ou le génère s'il manque. */
export async function lirePdfDevis(db: PrismaClient, s: Session, devisId: string): Promise<{ numero: string; contenu: Buffer }> {
  const { devis } = await chargerDevis(db, s, devisId)
  if (devis.pdfPath) {
    try { return { numero: devis.numero, contenu: await readFile(cheminStockage(devis.pdfPath)) } } catch { /* régénéré ci-dessous */ }
  }
  return { numero: devis.numero, contenu: await genererPdfDevis(db, s, devisId) }
}

export async function preparerEmail(db: PrismaClient, s: Session, devisId: string, deps: { provider?: IaProvider } = {}): Promise<string> {
  const { devis, contact } = await chargerDevis(db, s, devisId)
  const [atelier, commercial, params] = await Promise.all([
    db.atelier.findUniqueOrThrow({ where: { id: s.atelierId } }),
    db.utilisateur.findUniqueOrThrow({ where: { id: devis.responsableId } }),
    parametresAtelier(db, s.atelierId),
  ])
  const { texte } = await redigerEmailDevis({
    prenomClient: contact.prenom, numero: devis.numero, totalTtc: formatEuros(devis.totalTtcCents).replace(/[\u202f\u00a0]/g, ' '),
    validiteJours: params.validiteJours, commercial: `${commercial.prenom} ${commercial.nom}`, atelier: atelier.raisonSociale,
  }, deps)
  await db.devis.update({ where: { id: devisId }, data: { emailBrouillon: texte } })
  return texte
}

/** L'humain a envoyé le devis lui-même : on trace et on planifie la première relance. */
export async function marquerEnvoye(db: PrismaClient, s: Session, devisId: string, date: Date = new Date(), emailBrouillon?: string) {
  const { devis } = await chargerDevis(db, s, devisId)
  if (!['PRET', 'ENVOYE'].includes(devis.statut)) throw new ErreurMetier('STATUT', `Devis au statut ${devis.statut} : envoi impossible`)
  const params = await parametresAtelier(db, s.atelierId)
  const prochaine = new Date(date.getTime() + (params.relanceJours[0] ?? 3) * 86400000)
  return db.devis.update({ where: { id: devisId }, data: {
    statut: 'ENVOYE', envoyeLe: date, prochaineRelance: prochaine, ...(emailBrouillon !== undefined ? { emailBrouillon: emailBrouillon.slice(0, 5000) } : {}),
  } })
}
