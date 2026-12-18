import { readFile } from 'node:fs/promises'
import { route } from '@/lib/api'
import { ErreurMetier } from '@/lib/acces'
import { cheminStockage, lireReleve } from '@/lib/releve-service'

export async function GET(_: Request, ctx: RouteContext<'/api/fichiers/[...chemin]'>) {
  const { chemin } = await ctx.params
  return route(async (s, db) => {
    const [atelierId, releveId] = chemin
    if (atelierId !== s.atelierId || !releveId) throw new ErreurMetier('INTERDIT', 'Accès refusé', 403)
    const { releve } = await lireReleve(db, s, releveId)
    const photo = releve.photos.find((p) => p.chemin === chemin.join('/'))
    const contenu = await readFile(cheminStockage(chemin.join('/')))
    return new Response(new Uint8Array(contenu), { headers: { 'Content-Type': photo?.mime ?? 'application/octet-stream', 'Cache-Control': 'private, max-age=3600' } })
  })
}
