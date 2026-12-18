import { redirect } from 'next/navigation'
import { dateSimulation, HistoriqueTransferts, isoLocal, SimulationAbsence } from '@/components/equipe/Absences'
import { FormTransfert } from '@/components/equipe/FormTransfert'
import { carte } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

export default async function Compte({ searchParams }: PageProps<'/compte'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const [moi, users, nbContacts] = await Promise.all([
    prisma.utilisateur.findUniqueOrThrow({ where: { id: s.userId } }),
    prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: { prenom: 'asc' } }),
    prisma.contact.count({ where: { atelierId: s.atelierId, responsableId: s.userId } }),
  ])
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Compte et absences</h1>
        <p className="text-sm text-gris">Votre profil, vos absences et la reprise de votre portefeuille</p>
      </div>
      <section className={`${carte} grid gap-3 text-sm sm:grid-cols-4`}>
        <div><p className="text-xs text-gris">Nom</p><p className="font-semibold">{moi.prenom} {moi.nom}</p></div>
        <div><p className="text-xs text-gris">Rôle</p><p className="font-semibold">{moi.description}</p></div>
        <div><p className="text-xs text-gris">E-mail</p><p className="font-semibold">{moi.email}</p></div>
        <div><p className="text-xs text-gris">Portefeuille</p><p className="font-semibold">{nbContacts} contact(s)</p></div>
      </section>
      <FormTransfert aujourdHui={isoLocal(new Date())} titulaireFixe={s.role === 'ADMIN' ? undefined : s.userId}
        utilisateurs={users.map((u) => ({ id: u.id, nom: `${u.prenom} ${u.nom}` }))} />
      <div className="grid gap-4 xl:grid-cols-2">
        <HistoriqueTransferts s={s} />
        <SimulationAbsence s={s} date={dateSimulation(sp.simulation)} action="/compte" />
      </div>
    </div>
  )
}
