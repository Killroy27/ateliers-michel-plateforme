import { redirect } from 'next/navigation'
import { LigneDemandePrix } from '@/components/reglages/LigneDemandePrix'
import { carte } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { listerDemandesPrix } from '@/lib/reglages'
import { getSession } from '@/lib/session'

export default async function PrixFournisseurs() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const groupes = await listerDemandesPrix(prisma, s)
  const enAttente = groupes.flatMap((g) => g.demandes).filter((d) => d.statut === 'ATTENTE').length
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Prix fournisseurs</h1>
        <p className="text-sm text-gris">{enAttente} prix en attente de confirmation · créés automatiquement à la validation d’une fiche</p>
      </div>
      {groupes.length === 0 && <p className={`${carte} text-sm text-gris`}>Aucune demande de prix en cours.</p>}
      {groupes.map((g) => (
        <section key={g.fournisseurId} className={carte}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">{g.fournisseur}</h2>
            {g.email && <a className="text-sm text-accent" href={`mailto:${g.email}`}>{g.email}</a>}
          </div>
          <ul>
            {g.demandes.map((d) => (
              <LigneDemandePrix key={d.id} d={{ ...d, demandeLe: d.demandeLe.toISOString(), echeance: d.echeance.toISOString() }} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
