'use client'
import { useEffect, useState } from 'react'
import { boutonPrincipal, boutonSecondaire, carte, champ, etiquette } from '../ui/styles'
import { euros } from './format'
import type { Actions } from './Releve'

export function EtapeDevis({ etat, occupe, envoyer, aller }: Actions) {
  const initial = etat.devis
  const [devis, setDevis] = useState(initial)
  const [urlPdf, setUrlPdf] = useState<string | null>(initial?.pdfPath ? `/api/devis/${initial.id}/pdf` : null)
  const [email, setEmail] = useState(initial?.emailBrouillon ?? '')
  const [copie, setCopie] = useState(false)

  useEffect(() => {
    if (!initial || initial.pdfPath) return
    envoyer(`/api/devis/${initial.id}/pdf`, { method: 'POST' }).then((r) => { if (r) setUrlPdf((r as { url: string }).url) })
    if (!initial.emailBrouillon) envoyer(`/api/devis/${initial.id}/email`, { method: 'POST' }).then((r) => { if (r) setEmail((r as { texte: string }).texte) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!devis) {
    return (
      <div className={carte}>
        <p className="text-sm text-gris">Validez la fiche pour créer le devis.</p>
        <button className={`${boutonSecondaire} mt-3`} onClick={() => aller(5)}>Retour à la fiche</button>
      </div>
    )
  }

  const c = etat.contact
  const objet = `Votre devis ${devis.numero} — Les Ateliers Michel`
  const mailto = `mailto:${encodeURIComponent(c?.email ?? '')}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(email)}`
  const envoye = devis.statut !== 'PRET'

  async function rediger() {
    const r = await envoyer(`/api/devis/${devis!.id}/email`, { method: 'POST' })
    if (r) setEmail((r as { texte: string }).texte)
  }
  async function regenerer() {
    const r = await envoyer(`/api/devis/${devis!.id}/pdf`, { method: 'POST' })
    if (r) setUrlPdf((r as { url: string }).url)
  }
  async function marquer() {
    const r = await envoyer(`/api/devis/${devis!.id}/envoyer`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) })
    if (r) setDevis((r as { devis: NonNullable<typeof devis> }).devis)
  }
  async function copier() {
    await navigator.clipboard.writeText(`Objet : ${objet}\n\n${email}`)
    setCopie(true); setTimeout(() => setCopie(false), 2000)
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
      <section className={carte}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold">Devis {devis.numero}</h2>
            <p className="text-sm text-gris">{euros(devis.totalHtCents)} HT · <b className="text-encre">{euros(devis.totalTtcCents)} TTC</b></p>
          </div>
          <div className="flex gap-2">
            <button className={boutonSecondaire} disabled={occupe} onClick={regenerer}>Régénérer</button>
            {urlPdf && <a className={boutonSecondaire} href={`/api/devis/${devis.id}/pdf?telecharger`}>Télécharger le PDF</a>}
          </div>
        </div>
        {urlPdf
          ? <iframe title={`Aperçu du devis ${devis.numero}`} src={urlPdf} className="h-[70vh] w-full rounded-lg border border-ligne" />
          : <p className="py-20 text-center text-sm text-gris">Génération du PDF…</p>}
      </section>

      <section className={`${carte} space-y-4`}>
        <div>
          <h2 className="text-lg font-semibold">E-mail au client</h2>
          <p className="text-sm text-gris">Brouillon à relire. L’application n’envoie rien : vous l’envoyez depuis votre messagerie, avec le PDF en pièce jointe.</p>
        </div>
        <div>
          <span className={etiquette}>Destinataire</span>
          <p className="text-sm">{c ? `${c.prenom} ${c.nom} <${c.email}>` : '—'}</p>
        </div>
        <div>
          <span className={etiquette}>Objet</span>
          <p className="text-sm">{objet}</p>
        </div>
        <label className="block">
          <span className={etiquette}>Message</span>
          <textarea className={`${champ} h-64`} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Rédaction du brouillon…" />
        </label>
        <div className="flex flex-wrap gap-2">
          <button className={boutonSecondaire} disabled={occupe} onClick={rediger}>Proposer un texte</button>
          <button className={boutonSecondaire} disabled={!email} onClick={copier}>{copie ? 'Copié ✓' : 'Copier'}</button>
          <a className={boutonSecondaire} href={mailto}>Ouvrir dans ma messagerie</a>
        </div>
        <div className="border-t border-ligne pt-4">
          {envoye ? (
            <p role="status" className="rounded-lg bg-accent-soft px-4 py-3 text-sm">
              Envoyé le {new Date(devis.envoyeLe!).toLocaleDateString('fr-FR')}.
              {devis.prochaineRelance && <> Relance prévue le <b>{new Date(devis.prochaineRelance).toLocaleDateString('fr-FR')}</b>.</>}
            </p>
          ) : (
            <button className={`${boutonPrincipal} w-full`} disabled={occupe} onClick={marquer}>J’ai envoyé le devis</button>
          )}
        </div>
      </section>
    </div>
  )
}
