import { redirect } from 'next/navigation'
import { OrdrePreferences } from '@/components/reglages/OrdrePreferences'
import Link from 'next/link'
import { boutonPrincipal, carte } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/session'

export default async function Fournisseurs() {
  const s = await getSession()
  if (!s) redirect('/connexion')
  if (s.role !== 'ADMIN') redirect('/')
  const [fournisseurs, prefs, gammes] = await Promise.all([
    prisma.fournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: { nom: 'asc' } }),
    prisma.preferenceFournisseur.findMany({ where: { atelierId: s.atelierId }, orderBy: [{ famille: 'asc' }, { rang: 'asc' }] }),
    prisma.gamme.groupBy({ by: ['fournisseurId'], where: { atelierId: s.atelierId, actif: true }, _count: true }),
  ])
  const noms = Object.fromEntries(fournisseurs.map((f) => [f.id, f.nom]))
  const nbGammes = new Map(gammes.map((g) => [g.fournisseurId, g._count]))
  const familles = new Map<string, string[]>()
  for (const p of prefs) familles.set(p.famille, [...(familles.get(p.famille) ?? []), p.fournisseurId])

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Fournisseurs</h1>
          <p className="text-sm text-gris">{fournisseurs.length} fournisseurs · accords commerciaux et ordre de préférence utilisés par le calcul</p>
        </div>
        <Link href="/fournisseurs/import" className={boutonPrincipal}>Importer un tarif</Link>
      </div>
      <div className={`${carte} overflow-x-auto p-0`}>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-gris">
            <tr className="border-b border-ligne"><th className="p-3">Fournisseur</th><th className="p-3">Accord</th><th className="p-3">Remise</th><th className="p-3">Fin d’accord</th><th className="p-3">Gammes</th><th className="p-3">Note</th></tr>
          </thead>
          <tbody>
            {fournisseurs.map((f) => (
              <tr key={f.id} className="border-b border-ligne last:border-0">
                <td className="p-3 font-semibold">{f.nom}{f.email && <span className="block text-xs font-normal text-gris">{f.email}</span>}</td>
                <td className="p-3">{f.accordActif ? <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">Actif</span> : <span className="text-gris">—</span>}</td>
                <td className="p-3">{f.remisePct ? `${f.remisePct} %` : '—'}</td>
                <td className="p-3">{f.finAccord?.toLocaleDateString('fr-FR') ?? '—'}</td>
                <td className="p-3">{nbGammes.get(f.id) ?? 0}</td>
                <td className="p-3 text-gris">{f.note ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3">
        <div>
          <h2 className="text-xl font-semibold">Ordre de préférence</h2>
          <p className="text-sm text-gris">Pour chaque famille, le premier fournisseur est proposé en priorité lors du relevé.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[...familles].map(([famille, ids]) => <OrdrePreferences key={famille} famille={famille} initial={ids} noms={noms} />)}
        </div>
      </div>
    </div>
  )
}
