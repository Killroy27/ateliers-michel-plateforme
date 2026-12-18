import { redirect } from 'next/navigation'
import { dateSimulation, isoLocal, SimulationAbsence } from '@/components/equipe/Absences'
import { FormTransfert } from '@/components/equipe/FormTransfert'
import { euros } from '@/components/releve/format'
import { carte } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { statistiques } from '@/lib/equipe'
import { getSession } from '@/lib/session'

export default async function Equipe({ searchParams }: PageProps<'/equipe'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const sp = await searchParams
  const maintenant = new Date()
  const users = await prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: [{ role: 'asc' }, { prenom: 'asc' }] })
  const actifs = await prisma.transfert.findMany({ where: { atelierId: s.atelierId, debut: { lte: maintenant }, fin: { gte: maintenant } } })
  const lignes = await Promise.all(users.map(async (u) => {
    const [contacts, enCours, st] = await Promise.all([
      prisma.contact.count({ where: { atelierId: s.atelierId, responsableId: u.id } }),
      prisma.devis.count({ where: { atelierId: s.atelierId, responsableId: u.id, statut: { in: ['PRET', 'ENVOYE', 'RELANCE'] } } }),
      statistiques(prisma, s, 30, maintenant, u.id),
    ])
    const absent = actifs.find((t) => t.deUserId === u.id)
    return { u, contacts, enCours, st, remplacant: absent ? users.find((x) => x.id === absent.versUserId)?.prenom : undefined }
  }))
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Équipe</h1>
        <p className="text-sm text-gris">{users.length} membres · portefeuilles et résultats des 30 derniers jours</p>
      </div>
      <div className={`${carte} overflow-x-auto p-0`}>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-gris">
            <tr className="border-b border-ligne"><th className="p-3">Membre</th><th className="p-3">Contacts</th><th className="p-3">Devis en cours</th><th className="p-3">Envoyés (30 j)</th><th className="p-3">Transformation</th><th className="p-3">Signé HT</th><th className="p-3">Statut</th></tr>
          </thead>
          <tbody>
            {lignes.map(({ u, contacts, enCours, st, remplacant }) => (
              <tr key={u.id} className="border-b border-ligne last:border-0">
                <td className="p-3"><span className="font-semibold">{u.prenom} {u.nom}</span><span className="block text-xs text-gris">{u.description}</span></td>
                <td className="p-3">{contacts}</td><td className="p-3">{enCours}</td><td className="p-3">{st.devisEnvoyes}</td>
                <td className="p-3">{st.transformationPct} %</td><td className="p-3 font-semibold">{euros(st.signeHtCents)}</td>
                <td className="p-3">{remplacant ? <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">Absent · remplacé par {remplacant}</span> : <span className="text-gris">Disponible</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <FormTransfert aujourdHui={isoLocal(maintenant)} utilisateurs={users.map((u) => ({ id: u.id, nom: `${u.prenom} ${u.nom}` }))} />
      <SimulationAbsence s={s} date={dateSimulation(sp.simulation)} action="/equipe" />
    </div>
  )
}
