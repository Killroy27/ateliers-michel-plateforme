import type { PrismaClient } from '@/generated/prisma/client'
import { ErreurMetier, responsablesVisibles } from './acces'
import type { Session } from './session-jeton'

export type EtapeDossier = 'NOUVEAU_CONTACT' | 'RDV_PLANIFIE' | 'RELEVE_EFFECTUE' | 'DEVIS_ENVOYE' | 'RELANCE' | 'SIGNE' | 'REFUSE' | 'EXPIRE'
export type FiltreDossiers = 'tous' | 'a_relancer' | 'prix_a_confirmer' | 'signes' | 'en_cours' | 'brouillons'

export const ETAPES: { cle: EtapeDossier; libelle: string }[] = [
  { cle: 'NOUVEAU_CONTACT', libelle: 'Nouveau contact' },
  { cle: 'RDV_PLANIFIE', libelle: 'RDV planifié' },
  { cle: 'RELEVE_EFFECTUE', libelle: 'Relevé effectué' },
  { cle: 'DEVIS_ENVOYE', libelle: 'Devis envoyé' },
  { cle: 'RELANCE', libelle: 'Relance' },
  { cle: 'SIGNE', libelle: 'Signé' },
  { cle: 'REFUSE', libelle: 'Refusé' },
  { cle: 'EXPIRE', libelle: 'Expiré' },
]

export interface DossierLigne {
  contactId: string
  client: string
  ville: string
  telephone: string
  responsableId: string
  responsable: string
  etape: EtapeDossier
  numero?: string
  devisId?: string
  statutDevis?: string
  totalTtcCents?: number
  totalHtCents?: number
  badgePrix?: string
  prochaineAction: string
  urgent: boolean
  releveId?: string
  prochaineVisite?: Date
}

interface Options { responsable?: string; filtre?: FiltreDossiers; aujourdHui?: Date }

const finJour = (d: Date) => { const f = new Date(d); f.setHours(23, 59, 59, 999); return f }
const debutJour = (d: Date) => { const f = new Date(d); f.setHours(0, 0, 0, 0); return f }
const jj = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
const hm = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

/** Responsables à afficher : portefeuille visible, éventuellement restreint par le filtre (admin ou remplaçant). */
async function perimetre(db: PrismaClient, s: Session, responsable: string | undefined, date: Date): Promise<string[] | 'tous'> {
  const visibles = await responsablesVisibles(db, s, date)
  if (!responsable || responsable === 'tous') return visibles
  const cible = responsable === 'moi' ? s.userId : responsable
  if (visibles !== 'tous' && !visibles.includes(cible)) return []
  return [cible]
}

export async function listerDossiers(db: PrismaClient, s: Session, o: Options = {}): Promise<DossierLigne[]> {
  const aujourdHui = o.aujourdHui ?? new Date()
  const p = await perimetre(db, s, o.responsable, aujourdHui)
  const contacts = await db.contact.findMany({
    where: { atelierId: s.atelierId, ...(p === 'tous' ? {} : { responsableId: { in: p } }) },
    orderBy: { creeLe: 'desc' },
  })
  const ids = contacts.map((c) => c.id)
  const [devis, releves, visites, users, demandes, fournisseurs] = await Promise.all([
    db.devis.findMany({ where: { contactId: { in: ids } }, orderBy: { creeLe: 'desc' } }),
    db.releve.findMany({ where: { contactId: { in: ids } }, orderBy: { creeLe: 'desc' } }),
    db.visite.findMany({ where: { contactId: { in: ids }, debut: { gte: debutJour(aujourdHui) } }, orderBy: { debut: 'asc' } }),
    db.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
    db.demandePrix.findMany({ where: { atelierId: s.atelierId, statut: 'ATTENTE' } }),
    db.fournisseur.findMany({ where: { atelierId: s.atelierId } }),
  ])
  const nomUser = new Map(users.map((u) => [u.id, u.prenom]))
  const nomFour = new Map(fournisseurs.map((f) => [f.id, f.nom]))

  const lignes = contacts.map((c): DossierLigne => {
    const d = devis.find((x) => x.contactId === c.id)
    const r = releves.find((x) => x.contactId === c.id)
    const v = visites.find((x) => x.contactId === c.id && x.type === 'VISITE')
    const dp = d ? demandes.filter((x) => x.devisId === d.id) : []
    const badgePrix = dp.length ? `Prix ${[...new Set(dp.map((x) => nomFour.get(x.fournisseurId) ?? 'fournisseur'))].join(', ')} à confirmer` : undefined
    const base = {
      contactId: c.id, client: `${c.prenom} ${c.nom}`, ville: c.ville, telephone: c.telephone, responsableId: c.responsableId,
      responsable: nomUser.get(c.responsableId) ?? c.responsableId, badgePrix, releveId: r?.id, prochaineVisite: v?.debut,
      ...(d ? { numero: d.numero, devisId: d.id, statutDevis: d.statut, totalTtcCents: d.totalTtcCents, totalHtCents: d.totalHtCents } : {}),
    }
    if (d && d.statut !== 'PRET') {
      if (d.statut === 'ENVOYE' || d.statut === 'RELANCE') {
        const echu = !!d.prochaineRelance && d.prochaineRelance <= finJour(aujourdHui)
        return { ...base, etape: d.statut === 'ENVOYE' ? 'DEVIS_ENVOYE' : 'RELANCE', urgent: echu,
          prochaineAction: echu ? "Appeler aujourd'hui" : d.prochaineRelance ? `Relance le ${jj(d.prochaineRelance)}` : 'Attendre la réponse' }
      }
      if (d.statut === 'SIGNE') {
        return { ...base, etape: 'SIGNE', urgent: !!badgePrix,
          prochaineAction: badgePrix ? 'Commande bloquée : prix fournisseur à confirmer' : 'Commander les menuiseries' }
      }
      if (d.statut === 'REFUSE') return { ...base, etape: 'REFUSE', urgent: false, prochaineAction: 'Dossier clos' }
      return { ...base, etape: 'EXPIRE', urgent: false, prochaineAction: 'Relancer ou archiver' }
    }
    if (d) return { ...base, etape: 'RELEVE_EFFECTUE', urgent: true, prochaineAction: 'Envoyer le devis' }
    if (v) return { ...base, etape: 'RDV_PLANIFIE', urgent: false, prochaineAction: `Visite le ${jj(v.debut)} à ${hm(v.debut)}` }
    if (r) return { ...base, etape: 'RELEVE_EFFECTUE', urgent: true, prochaineAction: 'Préparer le devis' }
    return { ...base, etape: 'NOUVEAU_CONTACT', urgent: false, prochaineAction: 'Planifier une visite' }
  })

  const f = o.filtre ?? 'tous'
  return lignes.filter((l) => {
    switch (f) {
      case 'a_relancer': return (l.etape === 'DEVIS_ENVOYE' || l.etape === 'RELANCE') && l.urgent
      case 'prix_a_confirmer': return !!l.badgePrix
      case 'signes': return l.etape === 'SIGNE'
      case 'en_cours': return !['SIGNE', 'REFUSE', 'EXPIRE'].includes(l.etape)
      case 'brouillons': return l.etape === 'RELEVE_EFFECTUE'
      default: return true
    }
  })
}

export interface Indicateurs { envoyes: number; signes: number; signeHtCents: number; attenteHtCents: number }

export async function indicateurs(db: PrismaClient, s: Session, o: Options = {}): Promise<Indicateurs> {
  const p = await perimetre(db, s, o.responsable, o.aujourdHui ?? new Date())
  const devis = await db.devis.findMany({ where: { atelierId: s.atelierId, envoyeLe: { not: null }, ...(p === 'tous' ? {} : { responsableId: { in: p } }) } })
  const somme = (statuts: string[]) => devis.filter((d) => statuts.includes(d.statut)).reduce((t, d) => t + d.totalHtCents, 0)
  return {
    envoyes: devis.length,
    signes: devis.filter((d) => d.statut === 'SIGNE').length,
    signeHtCents: somme(['SIGNE']),
    attenteHtCents: somme(['ENVOYE', 'RELANCE']),
  }
}

/** Prochaine visite (à partir de maintenant) dans le périmètre. */
export async function prochaineVisite(db: PrismaClient, s: Session, o: Options = {}) {
  const maintenant = o.aujourdHui ?? new Date()
  const p = await perimetre(db, s, o.responsable, maintenant)
  const contacts = await db.contact.findMany({ where: { atelierId: s.atelierId, ...(p === 'tous' ? {} : { responsableId: { in: p } }) } })
  const v = await db.visite.findFirst({
    where: { atelierId: s.atelierId, type: 'VISITE', debut: { gte: maintenant }, contactId: { in: contacts.map((c) => c.id) } },
    orderBy: { debut: 'asc' },
  })
  if (!v) return null
  return { visite: v, contact: contacts.find((c) => c.id === v.contactId)! }
}

export interface ResultatRecherche { type: 'client' | 'devis'; libelle: string; detail: string; href: string }

export async function rechercher(db: PrismaClient, s: Session, q: string): Promise<ResultatRecherche[]> {
  const t = q.trim().toLowerCase()
  if (t.length < 2) return []
  const sansAccent = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  const lignes = await listerDossiers(db, s, {})
  const res: ResultatRecherche[] = []
  for (const l of lignes) {
    if (l.numero && l.numero.toLowerCase().includes(t)) {
      res.push({ type: 'devis', libelle: `${l.numero} · ${l.client}`, detail: ETAPES.find((e) => e.cle === l.etape)?.libelle ?? '', href: `/dossiers/${l.contactId}` })
    }
    if (sansAccent(`${l.client} ${l.ville} ${l.telephone}`).includes(sansAccent(t))) {
      res.push({ type: 'client', libelle: l.client, detail: `${l.ville} · ${l.responsable}`, href: `/dossiers/${l.contactId}` })
    }
  }
  return res.slice(0, 12)
}

/** Historique complet d'un dossier (contrôle d'accès inclus). */
export async function historiqueDossier(db: PrismaClient, s: Session, contactId: string) {
  const contact = await db.contact.findUnique({ where: { id: contactId } })
  const visibles = await responsablesVisibles(db, s)
  if (!contact || contact.atelierId !== s.atelierId || (visibles !== 'tous' && !visibles.includes(contact.responsableId))) {
    throw new ErreurMetier('INTROUVABLE', 'Dossier introuvable', 404)
  }
  const [visites, releves, devis, responsable] = await Promise.all([
    db.visite.findMany({ where: { contactId }, orderBy: { debut: 'desc' } }),
    db.releve.findMany({ where: { contactId }, orderBy: { creeLe: 'desc' } }),
    db.devis.findMany({ where: { contactId }, orderBy: { creeLe: 'desc' } }),
    db.utilisateur.findUnique({ where: { id: contact.responsableId } }),
  ])
  const [fiches, appels] = await Promise.all([
    db.fiche.findMany({ where: { releveId: { in: releves.map((r) => r.id) } }, orderBy: { creeLe: 'desc' } }),
    db.appel.findMany({ where: { devisId: { in: devis.map((d) => d.id) } }, orderBy: { date: 'desc' } }),
  ])
  return { contact, responsable, visites, releves, fiches, devis, appels }
}

export interface NouveauContact { prenom: string; nom: string; telephone: string; email: string; adresse: string; ville: string; responsableId?: string }

export async function creerContact(db: PrismaClient, s: Session, c: NouveauContact) {
  const propre = (x: unknown, max = 200) => (typeof x === 'string' ? x.trim().slice(0, max) : '')
  const data = { prenom: propre(c.prenom, 80), nom: propre(c.nom, 80), telephone: propre(c.telephone, 30), email: propre(c.email, 120), adresse: propre(c.adresse), ville: propre(c.ville, 80) }
  if (!data.prenom || !data.nom || !data.adresse) throw new ErreurMetier('CHAMPS', 'Prénom, nom et adresse sont obligatoires')
  const responsableId = s.role === 'ADMIN' && c.responsableId ? c.responsableId : s.userId
  if (!(await db.utilisateur.findFirst({ where: { id: responsableId, atelierId: s.atelierId } }))) throw new ErreurMetier('RESPONSABLE', 'Responsable inconnu')
  return db.contact.create({ data: { ...data, atelierId: s.atelierId, responsableId } })
}
