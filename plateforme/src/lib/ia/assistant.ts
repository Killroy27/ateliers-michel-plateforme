import type { Alerte } from '../calcul/types'
import { getProvider, type IaProvider } from './provider'

export interface EntreeEmail { prenomClient: string; numero: string; totalTtc: string; validiteJours: number; commercial: string; atelier: string }
interface Deps { provider?: IaProvider }

/** Modèle fixe, utilisé quand l'IA est indisponible. */
export function emailParDefaut(e: EntreeEmail): string {
  return `Bonjour ${e.prenomClient},

Suite à notre visite, vous trouverez ci-joint notre devis ${e.numero} d'un montant de ${e.totalTtc} TTC, valable ${e.validiteJours} jours.

Les cotes définitives seront reprises sur place avant la commande. Je reste à votre disposition pour toute question ou pour ajuster une option.

Pour accepter le devis, il suffit de nous retourner la page « Bon pour accord » signée, accompagnée de l'acompte indiqué.

Bien cordialement,
${e.commercial}
${e.atelier}`
}

const SYSTEME_EMAIL = `Tu rédiges un court e-mail d'accompagnement de devis pour un atelier de menuiserie, en français, ton chaleureux et professionnel, vouvoiement.
Règles strictes : reprends EXACTEMENT le numéro de devis et le montant fournis, n'invente aucun autre montant, aucune remise, aucun délai, aucune promesse.
Pas plus de 120 mots. Termine par la signature fournie. Réponds en JSON {"texte": "..."}.`

export async function redigerEmailDevis(e: EntreeEmail, deps: Deps = {}): Promise<{ texte: string; source: 'ia' | 'modele' }> {
  try {
    const provider = deps.provider ?? (await getProvider('texte'))
    const r = (await provider.genererJson({
      systeme: SYSTEME_EMAIL,
      texte: JSON.stringify({ prenom: e.prenomClient, numero: e.numero, montantTTC: e.totalTtc, validiteJours: e.validiteJours, signature: `${e.commercial}\n${e.atelier}` }),
      schema: { type: 'object', properties: { texte: { type: 'string' } }, required: ['texte'] },
    })) as { texte?: unknown }
    const texte = typeof r?.texte === 'string' ? r.texte.trim().slice(0, 2000) : ''
    // Garde-fou : numéro exact, et aucun montant autre que le total fourni.
    const norm = (x: string) => x.replace(/[\s\u00a0\u202f€]/g, '')
    const montants = texte.match(/\d[\d\s\u00a0\u202f.]*,\d{2}/g) ?? []
    if (texte && texte.includes(e.numero) && montants.every((m) => norm(m) === norm(e.totalTtc))) return { texte, source: 'ia' }
  } catch { /* repli */ }
  return { texte: emailParDefaut(e), source: 'modele' }
}

/** Reformule les alertes en une phrase d'action ; repli : messages bruts. */
export async function expliquerAlertes(alertes: Alerte[], deps: Deps = {}): Promise<string[]> {
  if (!alertes.length) return []
  try {
    const provider = deps.provider ?? (await getProvider('texte'))
    const r = (await provider.genererJson({
      systeme: 'Reformule chaque alerte en une phrase courte qui dit au commercial quoi vérifier. Même ordre, même nombre. Aucun montant. JSON {"phrases": [..]}.',
      texte: JSON.stringify(alertes.map((a) => a.message)),
      schema: { type: 'object', properties: { phrases: { type: 'array', items: { type: 'string' } } }, required: ['phrases'] },
    })) as { phrases?: unknown }
    if (Array.isArray(r?.phrases) && r.phrases.length === alertes.length && r.phrases.every((p) => typeof p === 'string')) return r.phrases as string[]
  } catch { /* repli */ }
  return alertes.map((a) => a.message)
}
