import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { euros } from '@/components/releve/format'
import { carte } from '@/components/ui/styles'
import { ErreurMetier } from '@/lib/acces'
import type { FicheCalculee } from '@/lib/calcul/types'
import { prisma } from '@/lib/db'
import { historiqueDossier } from '@/lib/dossiers'
import { getSession } from '@/lib/session'
import { nouveauReleve } from '../../releve/actions'

const STATUTS: Record<string, string> = { PRET: 'Prêt à envoyer', ENVOYE: 'Envoyé', RELANCE: 'Relancé', SIGNE: 'Signé', REFUSE: 'Refusé', EXPIRE: 'Expiré' }
const APPELS: Record<string, string> = { PAS_DE_REPONSE: 'Pas de réponse', RELANCE: 'À rappeler', SIGNE: 'Accord', REFUSE: 'Refus' }

export default async function FicheDossier({ params }: PageProps<'/dossiers/[contactId]'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const { contactId } = await params
  let h
  try { h = await historiqueDossier(prisma, s, contactId) } catch (e) { if (e instanceof ErreurMetier) notFound(); throw e }
  const { contact: c } = h
  const date = (d: Date) => d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const heure = (d: Date) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

  type Evt = { quand: Date; titre: string; detail?: string; lien?: { href: string; libelle: string } }
  const evts: Evt[] = [
    { quand: c.creeLe, titre: 'Dossier créé', detail: `Responsable : ${h.responsable?.prenom ?? c.responsableId}` },
    ...h.visites.map((v) => ({ quand: v.debut, titre: v.type === 'VISITE' ? 'Visite chantier' : 'Rappel', detail: `${v.titre} · ${heure(v.debut)}` })),
    ...h.releves.map((r) => ({ quand: r.creeLe, titre: 'Relevé de chantier', detail: r.statut === 'BROUILLON' ? 'En cours de saisie' : r.statut, lien: { href: `/releve/${r.id}`, libelle: 'Ouvrir' } })),
    ...h.fiches.map((f) => {
      const r = f.resultat as unknown as FicheCalculee
      return { quand: f.creeLe, titre: `Fiche de calcul v${f.version}`, detail: `${euros(r.totalTtcCents)} TTC · ${f.decision === 'VALIDEE' ? 'validée' : f.decision === 'REJETEE' ? 'rejetée' : 'en attente'}${f.commentaire ? ` · « ${f.commentaire} »` : ''}`, lien: { href: `/releve/${f.releveId}`, libelle: 'Voir' } }
    }),
    ...h.devis.flatMap((d) => [
      { quand: d.creeLe, titre: `Devis ${d.numero}`, detail: `${euros(d.totalTtcCents)} TTC · ${STATUTS[d.statut] ?? d.statut}`, lien: d.ficheId ? { href: `/api/devis/${d.id}/pdf`, libelle: 'PDF' } : undefined },
      ...(d.envoyeLe ? [{ quand: d.envoyeLe, titre: `Devis ${d.numero} envoyé`, detail: d.prochaineRelance ? `Relance prévue le ${date(d.prochaineRelance)}` : undefined }] : []),
      ...(d.clotureLe ? [{ quand: d.clotureLe, titre: `Devis ${d.numero} : ${STATUTS[d.statut]?.toLowerCase() ?? d.statut}` }] : []),
    ]),
    ...h.appels.map((a) => ({ quand: a.date, titre: `Appel : ${APPELS[a.resultat] ?? a.resultat}`, detail: a.note ?? undefined })),
  ].sort((a, b) => b.quand.getTime() - a.quand.getTime())

  return (
    <div className="space-y-6">
      <Link href="/dossiers" className="text-sm text-gris hover:text-accent">← Dossiers</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">{c.prenom} {c.nom}</h1>
          <p className="text-sm text-gris">{c.adresse}</p>
        </div>
        <form action={nouveauReleve}>
          <input type="hidden" name="contactId" value={c.id} />
          <button className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white">Nouveau relevé pour ce client</button>
        </form>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
        <section className={`${carte} space-y-2 text-sm`}>
          <h2 className="text-lg font-semibold">Coordonnées</h2>
          <p><a className="hover:text-accent" href={`tel:${c.telephone.replace(/\s/g, '')}`}>{c.telephone}</a></p>
          <p><a className="hover:text-accent" href={`mailto:${c.email}`}>{c.email}</a></p>
          <p>{c.ville}</p>
          <p className="text-gris">Responsable : {h.responsable?.prenom}</p>
        </section>
        <section className={carte}>
          <h2 className="mb-3 text-lg font-semibold">Historique</h2>
          <ol className="relative space-y-4 border-l border-ligne pl-5">
            {evts.map((e, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent" />
                <p className="text-xs text-gris">{date(e.quand)}</p>
                <p className="text-sm font-semibold">{e.titre}
                  {e.lien && (e.lien.href.startsWith('/api/')
                    ? <a href={e.lien.href} target="_blank" rel="noreferrer" className="ml-2 text-xs font-normal text-accent">{e.lien.libelle}</a>
                    : <Link href={e.lien.href} className="ml-2 text-xs font-normal text-accent">{e.lien.libelle}</Link>)}</p>
                {e.detail && <p className="text-sm text-gris">{e.detail}</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
