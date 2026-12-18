import Link from 'next/link'
import { redirect } from 'next/navigation'
import { FiltreResponsable } from '@/components/FiltreResponsable'
import { TableauDossiers } from '@/components/dossiers/TableauDossiers'
import { euros } from '@/components/releve/format'
import { carte } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { indicateurs, listerDossiers, prochaineVisite, type FiltreDossiers } from '@/lib/dossiers'
import { getSession } from '@/lib/session'
import { nouveauReleve } from './releve/actions'

const FILTRES: { cle: FiltreDossiers; libelle: string }[] = [
  { cle: 'tous', libelle: 'Tous' }, { cle: 'a_relancer', libelle: 'À relancer' }, { cle: 'prix_a_confirmer', libelle: 'Prix à confirmer' },
  { cle: 'en_cours', libelle: 'En cours' }, { cle: 'signes', libelle: 'Signés' }, { cle: 'brouillons', libelle: 'Devis à préparer' },
]

export default async function MaJournee({ searchParams }: PageProps<'/'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const resp = typeof sp.resp === 'string' ? sp.resp : undefined
  const filtre = (FILTRES.find((f) => f.cle === sp.filtre)?.cle ?? 'tous') as FiltreDossiers
  const maintenant = new Date()
  const [moi, equipe, tous, lignes, ind, visite] = await Promise.all([
    prisma.utilisateur.findUniqueOrThrow({ where: { id: s.userId } }),
    prisma.utilisateur.findMany({ where: { atelierId: s.atelierId, role: 'COMMERCIAL' } }),
    listerDossiers(prisma, s, { responsable: resp, aujourdHui: maintenant }),
    listerDossiers(prisma, s, { responsable: resp, filtre, aujourdHui: maintenant }),
    indicateurs(prisma, s, { responsable: resp, aujourdHui: maintenant }),
    prochaineVisite(prisma, s, { responsable: resp, aujourdHui: maintenant }),
  ])
  const bloquees = tous.filter((l) => l.etape === 'SIGNE' && l.badgePrix)
  const appels = tous.filter((l) => (l.etape === 'DEVIS_ENVOYE' || l.etape === 'RELANCE') && l.urgent)
  const prix = tous.filter((l) => l.badgePrix && l.etape !== 'SIGNE')
  const aPreparer = tous.filter((l) => l.etape === 'RELEVE_EFFECTUE')
  const lien = (f: FiltreDossiers) => `/?${new URLSearchParams({ ...(resp ? { resp } : {}), filtre: f })}`
  const transfo = ind.envoyes ? Math.round((ind.signes / ind.envoyes) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Bonjour {moi.prenom}</h1>
          <p className="text-sm text-gris first-letter:uppercase">{maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
        {s.role === 'ADMIN' && <FiltreResponsable options={equipe.map((u) => ({ id: u.id, prenom: u.prenom }))} />}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <section className={`${carte} border-accent/40`}>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">Prochaine visite</p>
          {visite ? (
            <>
              <h2 className="mt-2 text-xl font-semibold">{visite.contact.prenom} {visite.contact.nom}</h2>
              <p className="text-sm text-gris">
                {visite.visite.debut.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à {visite.visite.debut.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="mt-1 text-sm">{visite.contact.adresse}</p>
              <p className="text-sm text-gris">{visite.visite.titre}</p>
              <div className="mt-4 flex gap-2">
                <form action={nouveauReleve}>
                  <input type="hidden" name="visiteId" value={visite.visite.id} />
                  <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">Ouvrir le relevé</button>
                </form>
                <a href={`tel:${visite.contact.telephone.replace(/\s/g, '')}`} className="rounded-lg border border-ligne px-4 py-2 text-sm font-semibold">Appeler</a>
              </div>
            </>
          ) : <p className="mt-2 text-sm text-gris">Aucune visite à venir.</p>}
        </section>

        <section className={carte}>
          <p className="text-xs font-semibold uppercase tracking-wider text-gris">À traiter ce matin</p>
          <ul className="mt-3 divide-y divide-ligne text-sm">
            {bloquees.map((l) => (
              <li key={`b${l.contactId}`} className="flex items-center justify-between gap-3 py-2">
                <span><b className="text-red-700">Commande bloquée</b> · {l.client} ({l.numero}) — {l.badgePrix}</span>
                <Link href="/prix-fournisseurs" className="shrink-0 text-accent">Voir</Link>
              </li>
            ))}
            {appels.map((l) => (
              <li key={`a${l.contactId}`} className="flex items-center justify-between gap-3 py-2">
                <span><b>Appel client</b> · {l.client} — {l.numero}, {euros(l.totalTtcCents ?? 0)}</span>
                <Link href="/relances" className="shrink-0 text-accent">Appeler</Link>
              </li>
            ))}
            {prix.map((l) => (
              <li key={`p${l.contactId}`} className="flex items-center justify-between gap-3 py-2">
                <span><b>Prix à confirmer</b> · {l.client} — {l.badgePrix}</span>
                <Link href="/prix-fournisseurs" className="shrink-0 text-accent">Relancer</Link>
              </li>
            ))}
            {aPreparer.map((l) => (
              <li key={`r${l.contactId}`} className="flex items-center justify-between gap-3 py-2">
                <span><b>Devis à finir</b> · {l.client} — {l.prochaineAction.toLowerCase()}</span>
                {l.releveId && <Link href={`/releve/${l.releveId}`} className="shrink-0 text-accent">Reprendre</Link>}
              </li>
            ))}
            {!bloquees.length && !appels.length && !prix.length && !aPreparer.length && <li className="py-2 text-gris">Rien d’urgent. Bonne journée !</li>}
          </ul>
        </section>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Devis envoyés', String(ind.envoyes)],
          ['Transformation', `${ind.signes} / ${ind.envoyes} · ${transfo} %`],
          ['Signé (HT)', euros(ind.signeHtCents)],
          ['En attente (HT)', euros(ind.attenteHtCents)],
        ].map(([l, v]) => (
          <div key={l} className={carte}>
            <p className="text-xs font-semibold text-gris">{l}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <section className={carte}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Suivi des dossiers</h2>
          <nav className="flex flex-wrap gap-1.5" aria-label="Filtres">
            {FILTRES.map((f) => (
              <Link key={f.cle} href={lien(f.cle)} aria-current={f.cle === filtre ? 'page' : undefined}
                className={`rounded-full border px-3 py-1 text-xs ${f.cle === filtre ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-ligne bg-white'}`}>
                {f.libelle}
              </Link>
            ))}
          </nav>
        </div>
        <TableauDossiers lignes={lignes} avecResponsable={s.role === 'ADMIN'} />
      </section>
    </div>
  )
}
