'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { boutonPrincipal, boutonSecondaire, champ, etiquette } from '../ui/styles'

export function NouveauContact({ equipe }: { equipe: { id: string; prenom: string }[] | null }) {
  const router = useRouter()
  const [ouvert, setOuvert] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  async function soumettre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setOccupe(true); setErreur(null)
    const corps = Object.fromEntries(new FormData(e.currentTarget))
    const res = await fetch('/api/contacts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
    const j = await res.json().catch(() => ({}))
    setOccupe(false)
    if (!res.ok) { setErreur(j.erreur ?? 'Erreur'); return }
    setOuvert(false)
    router.push(`/dossiers/${j.contact.id}`)
  }

  if (!ouvert) return <button className={boutonPrincipal} onClick={() => setOuvert(true)}>+ Contact</button>
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30" onClick={() => setOuvert(false)}>
      <form role="dialog" aria-label="Nouveau contact" onSubmit={soumettre} onClick={(e) => e.stopPropagation()}
        className="grid w-full max-w-lg grid-cols-2 gap-3 rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="col-span-2 text-lg font-semibold">Nouveau contact</h2>
        <label><span className={etiquette}>Prénom *</span><input name="prenom" required className={champ} /></label>
        <label><span className={etiquette}>Nom *</span><input name="nom" required className={champ} /></label>
        <label><span className={etiquette}>Téléphone</span><input name="telephone" className={champ} /></label>
        <label><span className={etiquette}>E-mail</span><input name="email" type="email" className={champ} /></label>
        <label className="col-span-2"><span className={etiquette}>Adresse du chantier *</span><input name="adresse" required className={champ} placeholder="12 rue …, 49100 Angers" /></label>
        <label><span className={etiquette}>Ville</span><input name="ville" className={champ} /></label>
        {equipe && (
          <label><span className={etiquette}>Responsable</span>
            <select name="responsableId" className={champ}>{equipe.map((u) => <option key={u.id} value={u.id}>{u.prenom}</option>)}</select>
          </label>
        )}
        {erreur && <p role="alert" className="col-span-2 text-sm text-red-700">{erreur}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" className={boutonSecondaire} onClick={() => setOuvert(false)}>Annuler</button>
          <button className={boutonPrincipal} disabled={occupe}>Créer le dossier</button>
        </div>
      </form>
    </div>
  )
}
