'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface Lien { href: string; label: string; badge?: number; adminSeulement?: boolean }
const SECTIONS: { titre: string; liens: Lien[] }[] = [
  { titre: 'MON ESPACE', liens: [
    { href: '/', label: 'Ma journée' }, { href: '/agenda', label: 'Agenda' },
    { href: '/dossiers', label: 'Dossiers' }, { href: '/relances', label: 'Relances' } ] },
  { titre: 'PILOTAGE', liens: [
    { href: '/prix-fournisseurs', label: 'Prix fournisseurs' }, { href: '/performances', label: 'Performances' } ] },
  { titre: 'ENTREPRISE', liens: [
    { href: '/fournisseurs', label: 'Fournisseurs', adminSeulement: true },
    { href: '/parametres', label: 'Paramètres', adminSeulement: true },
    { href: '/compte', label: 'Compte et absences' },
    { href: '/equipe', label: 'Équipe', adminSeulement: true } ] },
]

export function Sidebar({ prenom, admin, badges, deconnexion }: {
  prenom: string; admin: boolean; badges: Record<string, number>; deconnexion: () => Promise<void>
}) {
  const chemin = usePathname()
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-ligne bg-white">
      <div className="p-5"><img src="/logo-ateliers-michel.svg" alt="Ateliers Michel" className="h-10 w-auto" /></div>
      <nav className="flex-1 space-y-5 px-3">
        {SECTIONS.map((s) => (
          <div key={s.titre}>
            <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-gris">{s.titre}</p>
            {s.liens.filter((l) => admin || !l.adminSeulement).map((l) => {
              const actif = l.href === '/' ? chemin === '/' : chemin.startsWith(l.href)
              const badge = badges[l.href]
              return (
                <Link key={l.href} href={l.href}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-sm ${actif ? 'bg-accent-soft font-semibold text-accent' : 'hover:bg-fond'}`}>
                  {l.label}
                  {badge ? <span className="rounded-full bg-accent px-2 text-xs text-white">{badge}</span> : null}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="flex items-center gap-3 border-t border-ligne p-4">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-accent-soft font-semibold text-accent">{prenom[0]}</span>
        <div className="flex-1 text-sm font-semibold">{prenom}</div>
        <form action={deconnexion}><button className="text-xs text-gris hover:text-accent">Déconnexion</button></form>
      </div>
    </aside>
  )
}
