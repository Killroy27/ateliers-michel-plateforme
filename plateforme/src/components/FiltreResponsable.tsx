'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/** Filtre « Toute l'équipe / Mes dossiers / <commercial> », réservé à l'administrateur. */
export function FiltreResponsable({ options }: { options: { id: string; prenom: string }[] }) {
  const router = useRouter()
  const chemin = usePathname()
  const params = useSearchParams()
  const valeur = params.get('resp') ?? 'tous'
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="text-gris">Voir</span>
      <select className="rounded-lg border border-ligne bg-white px-3 py-1.5 text-sm" value={valeur}
        onChange={(e) => { const p = new URLSearchParams(params); p.set('resp', e.target.value); router.push(`${chemin}?${p}`) }}>
        <option value="tous">Toute l’équipe</option>
        <option value="moi">Mes dossiers</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.prenom}</option>)}
      </select>
    </label>
  )
}
