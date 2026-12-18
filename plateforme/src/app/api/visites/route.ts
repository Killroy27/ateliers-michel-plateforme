import { route } from '@/lib/api'
import type { NouveauContact } from '@/lib/dossiers'
import { planifierVisite } from '@/lib/relances'

export async function POST(req: Request) {
  const c = (await req.json().catch(() => ({}))) as { contactId?: string; nouveauContact?: NouveauContact; debut?: string; type?: 'VISITE' | 'RAPPEL'; objet?: string }
  return route(async (s, db) => ({
    visite: await planifierVisite(db, s, { contactId: c.contactId || undefined, nouveauContact: c.nouveauContact, debut: new Date(c.debut ?? ''), type: c.type, objet: c.objet }),
  }))
}
