import { redirect } from 'next/navigation'
import { Recherche } from '@/components/Recherche'
import { Sidebar } from '@/components/Sidebar'
import { trouverCompte } from '@/lib/comptes'
import { prisma } from '@/lib/db'
import { listerRelances } from '@/lib/relances'
import { getSession } from '@/lib/session'
import { seDeconnecter } from '../(auth)/connexion/actions'
import { nouveauReleve } from './releve/actions'

export default async function AppLayout({ children }: LayoutProps<'/'>) {
  const session = await getSession()
  if (!session) redirect('/connexion')
  const compte = await trouverCompte(session.userId)
  if (!compte) redirect('/connexion')
  const relances = await listerRelances(prisma, session)
  return (
    <div className="flex min-h-screen">
      <Sidebar prenom={compte.prenom} admin={session.role === 'ADMIN'} badges={{ '/relances': relances.length }} deconnexion={seDeconnecter} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-ligne bg-white px-8 py-3">
          <Recherche />
          <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">Mode démo</span>
          <form action={nouveauReleve}><button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">Nouveau relevé</button></form>
        </header>
        <main className="flex-1 px-8 py-6">{children}</main>
        <footer className="border-t border-ligne px-8 py-2 text-xs text-gris">
          Mode démo · Données fictives · Aucune transmission externe vers les clients.
        </footer>
      </div>
    </div>
  )
}
