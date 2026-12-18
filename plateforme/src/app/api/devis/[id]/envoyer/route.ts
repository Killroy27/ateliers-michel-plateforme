import { route } from '@/lib/api'
import { marquerEnvoye } from '@/lib/devis-service'

/** Le commercial a envoyé le devis depuis sa messagerie : on trace et on planifie la relance. */
export async function POST(req: Request, ctx: RouteContext<'/api/devis/[id]/envoyer'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { email?: unknown }
  return route(async (s, db) => ({ devis: await marquerEnvoye(db, s, id, new Date(), typeof corps.email === 'string' ? corps.email : undefined) }))
}
