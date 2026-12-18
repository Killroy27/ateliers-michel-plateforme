import Link from 'next/link'
import { redirect } from 'next/navigation'
import { FiltreResponsable } from '@/components/FiltreResponsable'
import { euros } from '@/components/releve/format'
import { carte, puce } from '@/components/ui/styles'
import { prisma } from '@/lib/db'
import { statistiques } from '@/lib/equipe'
import { getSession } from '@/lib/session'

const PERIODES = [7, 30, 90] as const

export default async function Performances({ searchParams }: PageProps<'/performances'>) {
  const s = await getSession()
  if (!s) redirect('/connexion')
  const sp = await searchParams
  const periode = PERIODES.find((p) => String(p) === sp.p) ?? 30
  const resp = typeof sp.resp === 'string' ? sp.resp : 'tous'
  const responsableId = s.role === 'ADMIN' && resp !== 'tous' ? (resp === 'moi' ? s.userId : resp) : undefined
  const st = await statistiques(prisma, s, periode, new Date(), responsableId)
  const commerciaux = s.role === 'ADMIN' ? await prisma.utilisateur.findMany({ where: { atelierId: s.atelierId, role: 'COMMERCIAL' }, orderBy: { prenom: 'asc' } }) : []
  const lien = (p: number) => `/performances?p=${p}${resp !== 'tous' ? `&resp=${resp}` : ''}`

  const cartes = [
    { titre: 'Devis envoyés', valeur: String(st.devisEnvoyes) },
    { titre: 'Taux de transformation', valeur: `${st.transformationPct} %`, detail: `${st.signes} signé(s) · ${st.refus} refus` },
    { titre: 'Signé HT', valeur: euros(st.signeHtCents), accent: true },
    { titre: 'En attente HT', valeur: euros(st.enAttenteHtCents) },
    { titre: 'Montant moyen signé HT', valeur: st.signes ? euros(st.montantMoyenHtCents) : '—' },
    { titre: 'Délai moyen de signature', valeur: st.delaiSignatureJours === null ? '—' : `${st.delaiSignatureJours.toLocaleString('fr-FR')} j` },
    { titre: 'Temps moyen de création', valeur: st.creationMoyenneHeures === null ? '—' : `${st.creationMoyenneHeures.toLocaleString('fr-FR')} h`, detail: 'du relevé à la fiche validée' },
  ]
  const p = st.parcours
  const etapes = [
    { libelle: 'Relevés avec devis', n: p.relevesAvecDevis }, { libelle: 'Devis envoyés', n: p.envoyes },
    { libelle: 'Relancés', n: p.relances }, { libelle: 'Signés après relance', n: p.signesApresRelance },
  ]
  const max = Math.max(1, ...etapes.map((e) => e.n))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Performances</h1>
          <p className="text-sm text-gris">Devis envoyés sur les {periode} derniers jours{s.role === 'ADMIN' ? '' : ' · votre portefeuille'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {PERIODES.map((x) => <Link key={x} href={lien(x)} className={puce(x === periode)}>{x} jours</Link>)}
          {s.role === 'ADMIN' && <FiltreResponsable options={commerciaux.map((c) => ({ id: c.id, prenom: c.prenom }))} />}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cartes.map((c) => (
          <div key={c.titre} className={carte}>
            <p className="text-xs font-semibold text-gris">{c.titre}</p>
            <p className={`mt-1 text-2xl font-semibold ${c.accent ? 'text-accent' : ''}`}>{c.valeur}</p>
            {c.detail && <p className="mt-1 text-xs text-gris">{c.detail}</p>}
          </div>
        ))}
      </div>
      <section className={`${carte} space-y-3`}>
        <h2 className="text-lg font-semibold">Parcours commercial</h2>
        {etapes.map((e) => (
          <div key={e.libelle} className="grid grid-cols-[12rem_1fr_3rem] items-center gap-3 text-sm">
            <span>{e.libelle}</span>
            <div className="h-3 rounded-full bg-fond"><div className="h-3 rounded-full bg-accent" style={{ width: `${(e.n / max) * 100}%` }} /></div>
            <span className="text-right font-semibold">{e.n}</span>
          </div>
        ))}
      </section>
    </div>
  )
}
