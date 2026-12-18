import { redirect } from 'next/navigation'
import { CarteRelance } from '@/components/relances/CarteRelance'
import { carte } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { listerRelances } from '@/lib/relances'
import { getSession } from '@/lib/session'

export default async function Relances() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const relances = await listerRelances(prisma, s)
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Relances</h1>
        <p className="text-sm text-gris">Rappels du matin · {relances.length} client(s) à appeler aujourd’hui</p>
      </div>
      {relances.length === 0 && <p className={`${carte} text-sm text-gris`}>Aucune relance échue. Les prochaines apparaîtront ici le jour venu.</p>}
      <div className="grid gap-4 xl:grid-cols-2">
        {relances.map((r) => (
          <CarteRelance key={r.devisId} avecResponsable={s.role === 'ADMIN'} r={{
            ...r, echeance: r.echeance.toISOString(), envoyeLe: r.envoyeLe?.toISOString() ?? null,
            dernierAppel: r.dernierAppel ? { ...r.dernierAppel, date: r.dernierAppel.date.toISOString() } : null,
          }} />
        ))}
      </div>
    </div>
  )
}
