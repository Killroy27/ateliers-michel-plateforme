import { getSession } from '@/lib/session'
import { trouverCompte } from '@/lib/comptes'

export default async function MaJournee() {
  const session = await getSession()
  const compte = session ? await trouverCompte(session.userId) : null
  return <h1 className="text-3xl font-semibold">Bonjour {compte?.prenom}</h1>
}
