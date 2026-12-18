import { route } from '@/lib/api'
import { creerTransfert } from '@/lib/equipe'

export async function POST(req: Request) {
  const corps = (await req.json().catch(() => ({}))) as { deUserId?: string; versUserId?: string; debut?: string; fin?: string }
  return route(async (s, db) => ({ transfert: await creerTransfert(db, s, corps) }))
}
