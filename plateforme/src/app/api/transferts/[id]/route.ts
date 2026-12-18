import { route } from '@/lib/api'
import { annulerTransfert } from '@/lib/equipe'

export async function DELETE(_req: Request, ctx: RouteContext<'/api/transferts/[id]'>) {
  const { id } = await ctx.params
  return route(async (s, db) => ({ transfert: await annulerTransfert(db, s, id) }))
}
