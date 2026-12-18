import { route } from '@/lib/api'
import { creerContact, type NouveauContact } from '@/lib/dossiers'

export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as NouveauContact
  return route(async (s, db) => ({ contact: await creerContact(db, s, corps) }))
}
