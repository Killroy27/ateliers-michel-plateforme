'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { boutonPrincipal, carte, champ, etiquette } from '../ui/styles'

export function FormTransfert({ utilisateurs, titulaireFixe, aujourdHui }: {
  utilisateurs: { id: string; nom: string }[]; titulaireFixe?: string; aujourdHui: string
}) {
  const router = useRouter()
  const [de, setDe] = useState(titulaireFixe ?? utilisateurs[0]?.id ?? '')
  const [vers, setVers] = useState('')
  const [debut, setDebut] = useState(aujourdHui)
  const [fin, setFin] = useState(aujourdHui)
  const [etat, setEtat] = useState<{ ok?: string; erreur?: string; occupe?: boolean }>({})

  async function envoyer() {
    setEtat({ occupe: true })
    const res = await fetch('/api/transferts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ deUserId: de, versUserId: vers, debut, fin }) })
    const j = await res.json().catch(() => ({}))
    if (!res.ok) { setEtat({ erreur: j.erreur ?? 'Erreur' }); return }
    setEtat({ ok: 'Transfert enregistré : le remplaçant voit ces contacts pendant la période' })
    router.refresh()
  }

  return (
    <section className={`${carte} space-y-3`}>
      <h2 className="text-lg font-semibold">Transférer des contacts</h2>
      <p className="text-sm text-gris">Pendant une absence, le remplaçant reprend le portefeuille (relances, rendez-vous, devis). Il revient automatiquement au titulaire à la fin de la période.</p>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className="block"><span className={etiquette}>Titulaire</span>
          <select className={champ} value={de} disabled={!!titulaireFixe} onChange={(e) => setDe(e.target.value)}>
            {utilisateurs.map((u) => <option key={u.id} value={u.id}>{u.nom}</option>)}
          </select></label>
        <label className="block"><span className={etiquette}>Remplaçant</span>
          <select className={champ} value={vers} onChange={(e) => setVers(e.target.value)}>
            <option value="">Choisir…</option>
            {utilisateurs.filter((u) => u.id !== de).map((u) => <option key={u.id} value={u.id}>{u.nom}</option>)}
          </select></label>
        <label className="block"><span className={etiquette}>Du</span><input type="date" className={champ} value={debut} onChange={(e) => setDebut(e.target.value)} /></label>
        <label className="block"><span className={etiquette}>Au (inclus)</span><input type="date" className={champ} value={fin} onChange={(e) => setFin(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className={boutonPrincipal} disabled={etat.occupe || !vers} onClick={envoyer}>Transférer</button>
        {etat.ok && <span className="text-sm text-gris">{etat.ok}</span>}
        {etat.erreur && <span className="text-sm text-red-600">{etat.erreur}</span>}
      </div>
    </section>
  )
}
