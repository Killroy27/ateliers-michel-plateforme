'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

/** Annule un remplacement (titulaire ou administrateur). */
export function AnnulerTransfert({ id }: { id: string }) {
  const router = useRouter()
  const [occupe, setOccupe] = useState(false)
  const [erreur, setErreur] = useState('')
  async function annuler() {
    if (!confirm('Annuler ce remplacement ?')) return
    setOccupe(true)
    const r = await fetch(`/api/transferts/${id}`, { method: 'DELETE' })
    setOccupe(false)
    if (!r.ok) { setErreur(((await r.json().catch(() => ({}))) as { erreur?: string }).erreur ?? 'Annulation impossible'); return }
    router.refresh()
  }
  return (
    <span className="flex items-center gap-2">
      <button type="button" disabled={occupe} onClick={annuler} className="text-xs font-semibold text-gris underline hover:text-encre">Annuler</button>
      {erreur && <span className="text-xs text-red-700">{erreur}</span>}
    </span>
  )
}
