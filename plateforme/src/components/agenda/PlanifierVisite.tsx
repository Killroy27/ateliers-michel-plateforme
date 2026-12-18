'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { boutonPrincipal, boutonSecondaire, champ, etiquette } from '../ui/styles'

export function PlanifierVisite({ contacts }: { contacts: { id: string; libelle: string }[] }) {
  const router = useRouter()
  const [ouvert, setOuvert] = useState(false)
  const [nouveau, setNouveau] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  async function soumettre(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    const corps = {
      debut: f.debut ? new Date(f.debut).toISOString() : '', type: f.type, objet: f.objet,
      ...(nouveau
        ? { nouveauContact: { prenom: f.prenom, nom: f.nom, telephone: f.telephone, email: f.email, adresse: f.adresse, ville: f.ville } }
        : { contactId: f.contactId }),
    }
    setOccupe(true); setErreur(null)
    const res = await fetch('/api/visites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) })
    const j = await res.json().catch(() => ({}))
    setOccupe(false)
    if (!res.ok) { setErreur(j.erreur ?? 'Erreur'); return }
    setOuvert(false)
    router.refresh()
  }

  if (!ouvert) return <button className={boutonPrincipal} onClick={() => setOuvert(true)}>Planifier une visite</button>
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/30" onClick={() => setOuvert(false)}>
      <form role="dialog" aria-label="Planifier une visite" onSubmit={soumettre} onClick={(e) => e.stopPropagation()}
        className="grid w-full max-w-lg grid-cols-2 gap-3 rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="col-span-2 text-lg font-semibold">Planifier une visite</h2>
        <div className="col-span-2 flex gap-2 text-sm">
          <button type="button" className={!nouveau ? 'font-semibold text-accent' : 'text-gris'} onClick={() => setNouveau(false)}>Client existant</button>
          <span className="text-gris">·</span>
          <button type="button" className={nouveau ? 'font-semibold text-accent' : 'text-gris'} onClick={() => setNouveau(true)}>Nouveau client</button>
        </div>
        {nouveau ? (
          <>
            <label><span className={etiquette}>Prénom *</span><input name="prenom" required className={champ} /></label>
            <label><span className={etiquette}>Nom *</span><input name="nom" required className={champ} /></label>
            <label><span className={etiquette}>Téléphone</span><input name="telephone" className={champ} /></label>
            <label><span className={etiquette}>E-mail</span><input name="email" type="email" className={champ} /></label>
            <label className="col-span-2"><span className={etiquette}>Adresse du chantier *</span><input name="adresse" required className={champ} /></label>
            <label className="col-span-2"><span className={etiquette}>Ville</span><input name="ville" className={champ} /></label>
          </>
        ) : (
          <label className="col-span-2"><span className={etiquette}>Client *</span>
            <select name="contactId" required className={champ}>{contacts.map((c) => <option key={c.id} value={c.id}>{c.libelle}</option>)}</select>
          </label>
        )}
        <label><span className={etiquette}>Date et heure *</span><input name="debut" type="datetime-local" required className={champ} /></label>
        <label><span className={etiquette}>Type</span>
          <select name="type" className={champ}><option value="VISITE">Visite chantier</option><option value="RAPPEL">Rappel téléphonique</option></select>
        </label>
        <label className="col-span-2"><span className={etiquette}>Objet</span><input name="objet" className={champ} placeholder="ex. 3 fenêtres PVC" /></label>
        {erreur && <p role="alert" className="col-span-2 text-sm text-red-700">{erreur}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" className={boutonSecondaire} onClick={() => setOuvert(false)}>Annuler</button>
          <button className={boutonPrincipal} disabled={occupe}>Planifier</button>
        </div>
      </form>
    </div>
  )
}
