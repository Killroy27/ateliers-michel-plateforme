import Link from 'next/link'
import { redirect } from 'next/navigation'
import { FiltreResponsable } from '@/components/FiltreResponsable'
import { Etape } from '@/components/dossiers/Etape'
import { NouveauContact } from '@/components/dossiers/NouveauContact'
import { TableauDossiers } from '@/components/dossiers/TableauDossiers'
import { euros } from '@/components/releve/format'
import { carte } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { ETAPES, listerDossiers } from '@/lib/dossiers'
import { getSession } from '@/lib/session'

export default async function Dossiers({ searchParams }: PageProps<'/dossiers'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const resp = typeof sp.resp === 'string' ? sp.resp : undefined
  const kanban = sp.vue === 'kanban'
  const [lignes, equipe] = await Promise.all([
    listerDossiers(prisma, s, { responsable: resp }),
    prisma.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
  ])
  const admin = s.role === 'ADMIN'
  const vue = (v: string) => `/dossiers?${new URLSearchParams({ ...(resp ? { resp } : {}), vue: v })}`

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Dossiers</h1>
          <p className="text-sm text-gris">{lignes.length} dossier(s) · du premier contact à la signature</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {admin && <FiltreResponsable options={equipe.filter((u) => u.role === 'COMMERCIAL').map((u) => ({ id: u.id, prenom: u.prenom }))} />}
          <div className="flex rounded-lg border border-ligne bg-white p-0.5 text-sm">
            <Link href={vue('liste')} className={`rounded-md px-3 py-1 ${!kanban ? 'bg-accent-soft font-semibold text-accent' : ''}`}>Liste</Link>
            <Link href={vue('kanban')} className={`rounded-md px-3 py-1 ${kanban ? 'bg-accent-soft font-semibold text-accent' : ''}`}>Kanban</Link>
          </div>
          <NouveauContact equipe={admin ? equipe.map((u) => ({ id: u.id, prenom: u.prenom })) : null} />
        </div>
      </div>
      {kanban ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {ETAPES.map((e) => {
            const col = lignes.filter((l) => l.etape === e.cle)
            return (
              <section key={e.cle} className="w-60 shrink-0 rounded-2xl bg-white/60 p-2">
                <h2 className="flex items-center justify-between px-2 py-1 text-xs font-semibold"><Etape etape={e.cle} /><span className="text-gris">{col.length}</span></h2>
                <div className="mt-2 space-y-2">
                  {col.map((l) => (
                    <Link key={l.contactId} href={`/dossiers/${l.contactId}`} className="block rounded-xl border border-ligne bg-white p-3 text-sm hover:border-accent">
                      <p className="font-semibold">{l.client}</p>
                      <p className="text-xs text-gris">{l.ville}{admin ? ` · ${l.responsable}` : ''}</p>
                      {l.numero && <p className="mt-1 text-xs">{l.numero} · {euros(l.totalTtcCents ?? 0)}</p>}
                      {l.badgePrix && <p className="mt-1 text-xs text-amber-700">{l.badgePrix}</p>}
                      <p className={`mt-1 text-xs ${l.urgent ? 'font-semibold text-accent' : 'text-gris'}`}>{l.prochaineAction}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
        <section className={carte}><TableauDossiers lignes={lignes} avecResponsable={admin} /></section>
      )}
    </div>
  )
}
