import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, responsablesVisibles } from './acces'
import type { Session } from './session-jeton'

const JOUR = 86_400_000
const jourLocal = (iso: string, fin: boolean) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) throw new ErreurMetier('DATE_INVALIDE', 'Date attendue au format AAAA-MM-JJ')
  return new Date(`${iso}T${fin ? '23:59:59.999' : '00:00:00'}`)
}

/** Remplacement temporaire : pendant la période, le remplaçant voit le portefeuille, le titulaire ne le voit plus. */
export async function creerTransfert(db: PrismaClient, s: Session, e: { deUserId?: string; versUserId?: string; debut?: string; fin?: string }) {
  if (!e.deUserId || !e.versUserId || !e.debut || !e.fin) throw new ErreurMetier('TRANSFERT_INCOMPLET', 'Titulaire, remplaçant et dates requis')
  if (s.role !== 'ADMIN' && s.userId !== e.deUserId) throw new ErreurMetier('INTERDIT', 'Vous ne pouvez transférer que vos propres contacts', 403)
  if (e.deUserId === e.versUserId) throw new ErreurMetier('TRANSFERT_INVALIDE', 'Choisissez un autre remplaçant')
  const debut = jourLocal(e.debut, false)
  const fin = jourLocal(e.fin, true)
  if (fin < debut) throw new ErreurMetier('DATES_INVALIDES', 'La fin doit suivre le début')
  const n = await db.utilisateur.count({ where: { atelierId: s.atelierId, id: { in: [e.deUserId, e.versUserId] } } })
  if (n !== 2) throw new ErreurMetier('UTILISATEUR_INCONNU', 'Utilisateur inconnu')
  return db.transfert.create({ data: { atelierId: s.atelierId, deUserId: e.deUserId, versUserId: e.versUserId, debut, fin } })
}

/** Annule un remplacement (saisi par erreur ou retour anticipé) : réservé à l'admin ou au titulaire. */
export async function annulerTransfert(db: PrismaClient, s: Session, id: string) {
  const t = await db.transfert.findFirst({ where: { id, atelierId: s.atelierId } })
  if (!t) throw new ErreurMetier('INTROUVABLE', 'Remplacement introuvable', 404)
  if (s.role !== 'ADMIN' && s.userId !== t.deUserId) throw new ErreurMetier('INTERDIT', 'Seul le titulaire ou l’administrateur peut annuler ce remplacement', 403)
  return db.transfert.delete({ where: { id } })
}

export interface Statistiques {
  periodeJours: number; devisEnvoyes: number; signes: number; refus: number; transformationPct: number
  signeHtCents: number; enAttenteHtCents: number; montantMoyenHtCents: number; delaiSignatureJours: number | null
  creationMoyenneHeures: number | null
  parcours: { relevesAvecDevis: number; envoyes: number; relances: number; signesApresRelance: number }
}

/** Indicateurs sur la cohorte des devis envoyés dans les `periodeJours` derniers jours, limités aux portefeuilles visibles. */
export async function statistiques(db: PrismaClient, s: Session, periodeJours: 7 | 30 | 90, aujourdHui: Date = new Date(), responsableId?: string): Promise<Statistiques> {
  const visibles = await responsablesVisibles(db, s, aujourdHui)
  let filtre: string[] | undefined = visibles === 'tous' ? undefined : visibles
  if (responsableId) filtre = filtre ? filtre.filter((id) => id === responsableId) : [responsableId]
  const depuis = new Date(aujourdHui.getTime() - periodeJours * JOUR)
  const devis = await db.devis.findMany({ where: {
    atelierId: s.atelierId, envoyeLe: { gte: depuis, lte: aujourdHui }, ...(filtre ? { responsableId: { in: filtre } } : {}),
  } })
  const signes = devis.filter((d) => d.statut === 'SIGNE')
  const signeHtCents = signes.reduce((t, d) => t + d.totalHtCents, 0)
  const delais = signes.filter((d) => d.clotureLe && d.envoyeLe).map((d) => (d.clotureLe!.getTime() - d.envoyeLe!.getTime()) / JOUR)
  const fiches = await db.fiche.findMany({ where: { id: { in: devis.map((d) => d.ficheId).filter((x): x is string => !!x) } } })
  const releves = await db.releve.findMany({ where: { id: { in: fiches.map((f) => f.releveId) } } })
  const debutReleve = new Map(releves.map((r) => [r.id, r.creeLe.getTime()]))
  const creations = fiches.filter((f) => f.decideLe && debutReleve.has(f.releveId)).map((f) => (f.decideLe!.getTime() - debutReleve.get(f.releveId)!) / 3_600_000)
  const moyenne = (xs: number[]) => xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null
  return {
    periodeJours, devisEnvoyes: devis.length, signes: signes.length, refus: devis.filter((d) => d.statut === 'REFUSE').length,
    transformationPct: devis.length ? Math.round((signes.length / devis.length) * 100) : 0,
    signeHtCents, enAttenteHtCents: devis.filter((d) => d.statut === 'ENVOYE' || d.statut === 'RELANCE').reduce((t, d) => t + d.totalHtCents, 0),
    montantMoyenHtCents: signes.length ? Math.round(signeHtCents / signes.length) : 0,
    delaiSignatureJours: moyenne(delais), creationMoyenneHeures: moyenne(creations),
    parcours: {
      relevesAvecDevis: devis.filter((d) => d.ficheId).length, envoyes: devis.length,
      relances: devis.filter((d) => d.nbRelances > 0 || d.statut === 'RELANCE').length,
      signesApresRelance: signes.filter((d) => d.nbRelances > 0).length,
    },
  }
}
