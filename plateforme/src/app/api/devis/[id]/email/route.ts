import { route } from '@/lib/api'
import { preparerEmail } from '@/lib/devis-service'

/** Brouillon d'e-mail d'accompagnement (IA, avec modèle fixe en repli). Rien n'est envoyé. */
export async function POST(_: Request, ctx: RouteContext<'/api/devis/[id]/email'>) {
  const { id } = await ctx.params
  return route(async (s, db) => ({ texte: await preparerEmail(db, s, id) }))
}
