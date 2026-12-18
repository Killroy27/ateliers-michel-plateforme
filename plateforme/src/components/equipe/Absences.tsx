import { carte, boutonSecondaire, champ, etiquette } from '../ui/styles'
import { responsablesVisibles } from '@/lib/acces'
import { prisma } from '@/lib/db'
import type { Role, Session } from '@/lib/session-jeton'
import { AnnulerTransfert } from './AnnulerTransfert'

const jour = (d: Date) => d.toLocaleDateString('fr-FR')
export const isoLocal = (d: Date) => d.toLocaleDateString('sv-SE')

/** Historique des transferts (tous pour l'admin, les siens pour un commercial). */
export async function HistoriqueTransferts({ s }: { s: Session }) {
  const [transferts, users] = await Promise.all([
    prisma.transfert.findMany({ where: { atelierId: s.atelierId, ...(s.role === 'ADMIN' ? {} : { OR: [{ deUserId: s.userId }, { versUserId: s.userId }] }) }, orderBy: { debut: 'desc' } }),
    prisma.utilisateur.findMany({ where: { atelierId: s.atelierId } }),
  ])
  const nom = (id: string) => users.find((u) => u.id === id)?.prenom ?? id
  const maintenant = new Date()
  return (
    <section className={`${carte} space-y-3`}>
      <h2 className="text-lg font-semibold">Historique des transferts</h2>
      {transferts.length === 0 ? <p className="text-sm text-gris">Aucun transfert pour l’instant.</p> : (
        <ul className="divide-y divide-ligne text-sm">
          {transferts.map((t) => {
            const etat = t.fin < maintenant ? 'Terminé' : t.debut > maintenant ? 'Prévu' : 'En cours'
            return (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span><b>{nom(t.deUserId)}</b> → <b>{nom(t.versUserId)}</b> · du {jour(t.debut)} au {jour(t.fin)}</span>
                <span className="flex items-center gap-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${etat === 'En cours' ? 'bg-accent-soft text-accent' : 'bg-fond text-gris'}`}>{etat}</span>
                  {etat !== 'Terminé' && (s.role === 'ADMIN' || s.userId === t.deUserId) && <AnnulerTransfert id={t.id} />}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/** « Tester une absence » : qui voit quel portefeuille à une date donnée. */
export async function SimulationAbsence({ s, date, action }: { s: Session; date: Date; action: string }) {
  const users = await prisma.utilisateur.findMany({ where: { atelierId: s.atelierId }, orderBy: { prenom: 'asc' } })
  const cibles = s.role === 'ADMIN' ? users : users.filter((u) => u.id === s.userId)
  const nom = (id: string) => users.find((u) => u.id === id)?.prenom ?? id
  const lignes = await Promise.all(cibles.map(async (u) => {
    const v = await responsablesVisibles(prisma, { userId: u.id, atelierId: s.atelierId, role: u.role as Role }, date)
    return { u, texte: v === 'tous' ? 'tous les portefeuilles' : v.length ? v.map((id) => (id === u.id ? 'le sien' : `celui de ${nom(id)}`)).join(', ') : 'aucun (absent)' }
  }))
  return (
    <section className={`${carte} space-y-3`}>
      <h2 className="text-lg font-semibold">Tester une absence</h2>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <label className="block"><span className={etiquette}>Date de simulation</span>
          <input type="date" name="simulation" defaultValue={isoLocal(date)} className={champ} /></label>
        <button className={boutonSecondaire}>Simuler</button>
      </form>
      <ul className="space-y-1 text-sm">
        {lignes.map(({ u, texte }) => <li key={u.id}>Le {jour(date)}, <b>{u.prenom}</b> voit {texte}.</li>)}
      </ul>
    </section>
  )
}

export function dateSimulation(v: string | string[] | undefined): Date {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00`) : new Date()
}
