import Link from 'next/link'
import type { DossierLigne } from '@/lib/dossiers'
import { euros } from '../releve/format'
import { Etape } from './Etape'

export function TableauDossiers({ lignes, avecResponsable }: { lignes: DossierLigne[]; avecResponsable: boolean }) {
  if (!lignes.length) return <p className="py-8 text-center text-sm text-gris">Aucun dossier pour ce filtre.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-ligne text-left text-xs text-gris">
            <th className="py-2 pr-3 font-semibold">Client</th>
            <th className="py-2 pr-3 font-semibold">Devis</th>
            {avecResponsable && <th className="py-2 pr-3 font-semibold">Responsable</th>}
            <th className="py-2 pr-3 font-semibold">Étape</th>
            <th className="py-2 pr-3 text-right font-semibold">Montant TTC</th>
            <th className="py-2 font-semibold">Prochaine action</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={l.contactId} className="border-b border-ligne last:border-0 hover:bg-fond">
              <td className="py-2.5 pr-3">
                <Link href={`/dossiers/${l.contactId}`} className="font-semibold hover:text-accent">{l.client}</Link>
                <div className="text-xs text-gris">{l.ville}</div>
              </td>
              <td className="py-2.5 pr-3 font-mono text-xs">{l.numero ?? '—'}</td>
              {avecResponsable && <td className="py-2.5 pr-3">{l.responsable}</td>}
              <td className="py-2.5 pr-3">
                <div className="flex flex-wrap items-center gap-1"><Etape etape={l.etape} />
                  {l.badgePrix && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{l.badgePrix}</span>}</div>
              </td>
              <td className="py-2.5 pr-3 text-right tabular-nums">{l.totalTtcCents !== undefined ? euros(l.totalTtcCents) : '—'}</td>
              <td className={`py-2.5 ${l.urgent ? 'font-semibold text-accent' : ''}`}>{l.prochaineAction}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
