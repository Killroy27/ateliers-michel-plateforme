import { route } from '@/lib/api'
import { noterAppel, type ResultatAppel } from '@/lib/relances'

export async function POST(req: Request, ctx: RouteContext<'/api/devis/[id]/appel'>) {
  const { id } = await ctx.params
  const corps = (await req.json().catch(() => ({}))) as { resultat?: ResultatAppel; note?: string }
  return route(async (s, db) => ({ devis: await noterAppel(db, s, id, { resultat: corps.resultat as ResultatAppel, note: corps.note }) }))
}
