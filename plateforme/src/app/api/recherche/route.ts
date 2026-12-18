import { route } from '@/lib/api'
import { rechercher } from '@/lib/dossiers'

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get('q') ?? ''
  return route(async (s, db) => ({ resultats: await rechercher(db, s, q.slice(0, 80)) }))
}
