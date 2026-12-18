import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PlanifierVisite } from '@/components/agenda/PlanifierVisite'
import { responsablesVisibles } from '@/lib/acces'
import { prisma } from '@/lib/db'
import { agendaSemaine } from '@/lib/relances'
import { getSession } from '@/lib/session'
import { nouveauReleve } from '../releve/actions'

function lundiDe(d: Date) {
  const l = new Date(d); l.setHours(0, 0, 0, 0)
  l.setDate(l.getDate() - ((l.getDay() + 6) % 7))
  return l
}
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export default async function Agenda({ searchParams }: PageProps<'/agenda'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const demande = typeof sp.semaine === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.semaine) ? new Date(`${sp.semaine}T12:00:00`) : new Date()
  const lundi = lundiDe(Number.isNaN(demande.getTime()) ? new Date() : demande)
  const decale = (n: number) => { const d = new Date(lundi); d.setDate(d.getDate() + n * 7); return iso(d) }
  const jours = Array.from({ length: 6 }, (_, i) => { const d = new Date(lundi); d.setDate(d.getDate() + i); return d })
  const v = await responsablesVisibles(prisma, s)
  const [evts, contacts] = await Promise.all([
    agendaSemaine(prisma, s, lundi),
    prisma.contact.findMany({ where: { atelierId: s.atelierId, ...(v === 'tous' ? {} : { responsableId: { in: v } }) }, orderBy: { nom: 'asc' } }),
  ])
  const aujourdHui = iso(new Date())
  const heure = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Agenda</h1>
          <p className="text-sm text-gris">Semaine du {lundi.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <Link href={`/agenda?semaine=${decale(-1)}`} className="rounded-lg border border-ligne bg-white px-3 py-2">← Précédente</Link>
          <Link href="/agenda" className="rounded-lg border border-ligne bg-white px-3 py-2">Aujourd’hui</Link>
          <Link href={`/agenda?semaine=${decale(1)}`} className="rounded-lg border border-ligne bg-white px-3 py-2">Suivante →</Link>
          <PlanifierVisite contacts={contacts.map((c) => ({ id: c.id, libelle: `${c.nom} ${c.prenom} · ${c.ville}` }))} />
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        {jours.map((j) => {
          const duJour = evts.filter((e) => iso(e.debut) === iso(j))
          const estAujourdhui = iso(j) === aujourdHui
          return (
            <section key={iso(j)} className={`min-h-48 rounded-2xl border bg-white p-3 ${estAujourdhui ? 'border-accent' : 'border-ligne'}`}>
              <h2 className={`mb-2 text-sm font-semibold first-letter:uppercase ${estAujourdhui ? 'text-accent' : ''}`}>
                {j.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}
              </h2>
              <div className="space-y-2">
                {duJour.map((e) => {
                  const contenu = (
                    <>
                      <p className="text-xs font-semibold text-gris">{heure(e.debut)} · {e.type === 'VISITE' ? 'Visite' : 'Rappel'}</p>
                      <p className="font-semibold">{e.client}</p>
                      <p className="text-xs text-gris">{e.titre.split(' · ').slice(1).filter((t) => t !== e.client).join(' · ') || e.adresse}</p>
                      {e.type === 'VISITE' && <p className="mt-1 text-xs font-semibold text-accent">{e.releveId ? 'Reprendre le relevé' : 'Ouvrir le relevé'}</p>}
                    </>
                  )
                  const style = `block w-full rounded-xl border p-2 text-left text-sm hover:border-accent ${e.type === 'VISITE' ? 'border-accent/30 bg-accent-soft/50' : 'border-ligne bg-fond'}`
                  if (e.type !== 'VISITE') return <Link key={e.id} href={`/dossiers/${e.contactId}`} className={style}>{contenu}</Link>
                  if (e.releveId) return <Link key={e.id} href={`/releve/${e.releveId}`} className={style}>{contenu}</Link>
                  return (
                    <form key={e.id} action={nouveauReleve}>
                      <input type="hidden" name="visiteId" value={e.id} />
                      <button className={style}>{contenu}</button>
                    </form>
                  )
                })}
                {!duJour.length && <p className="text-xs text-gris">—</p>}
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
