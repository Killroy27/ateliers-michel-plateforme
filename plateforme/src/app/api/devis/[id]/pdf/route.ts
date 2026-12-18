import { route } from '@/lib/api'
import { genererPdfDevis, lirePdfDevis } from '@/lib/devis-service'

/** Génère (ou régénère) le PDF du devis. */
export async function POST(_: Request, ctx: RouteContext<'/api/devis/[id]/pdf'>) {
  const { id } = await ctx.params
  return route(async (s, db) => {
    await genererPdfDevis(db, s, id)
    return { ok: true, url: `/api/devis/${id}/pdf?v=${Date.now()}` }
  })
}

/** Sert le PDF (le génère s'il manque). */
export async function GET(req: Request, ctx: RouteContext<'/api/devis/[id]/pdf'>) {
  const { id } = await ctx.params
  const telecharger = new URL(req.url).searchParams.has('telecharger')
  return route(async (s, db) => {
    const { numero, contenu } = await lirePdfDevis(db, s, id)
    return new Response(new Uint8Array(contenu), { headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${telecharger ? 'attachment' : 'inline'}; filename="${numero}.pdf"`,
      'Cache-Control': 'private, no-store',
    } })
  })
}
