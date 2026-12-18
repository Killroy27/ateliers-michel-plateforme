'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { ResultatRecherche } from '@/lib/dossiers'

/** Barre de recherche de l'en-tête ; Ctrl K (ou ⌘ K) ouvre la palette. */
export function Recherche() {
  const router = useRouter()
  const [ouvert, setOuvert] = useState(false)
  const [q, setQ] = useState('')
  const [res, setRes] = useState<ResultatRecherche[]>([])
  const [sel, setSel] = useState(0)
  const champ = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const clavier = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOuvert(true) }
      if (e.key === 'Escape') setOuvert(false)
    }
    window.addEventListener('keydown', clavier)
    return () => window.removeEventListener('keydown', clavier)
  }, [])
  useEffect(() => { if (ouvert) setTimeout(() => champ.current?.focus(), 0) }, [ouvert])
  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return }
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      fetch(`/api/recherche?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => r.json()).then((j) => { setRes(j.resultats ?? []); setSel(0) }).catch(() => {})
    }, 150)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [q])

  function aller(r: ResultatRecherche) { setOuvert(false); setQ(''); router.push(r.href) }

  return (
    <>
      <button type="button" onClick={() => setOuvert(true)}
        className="flex flex-1 items-center justify-between rounded-lg border border-ligne px-3 py-2 text-left text-sm text-gris hover:border-accent">
        Rechercher un client, un devis… <kbd className="text-xs">Ctrl K</kbd>
      </button>
      {ouvert && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-24" onClick={() => setOuvert(false)}>
          <div role="dialog" aria-label="Recherche" className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
            <input ref={champ} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom du client, ville, numéro de devis…"
              aria-label="Rechercher"
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setSel((x) => Math.min(x + 1, res.length - 1)) }
                if (e.key === 'ArrowUp') { e.preventDefault(); setSel((x) => Math.max(x - 1, 0)) }
                if (e.key === 'Enter' && res[sel]) aller(res[sel])
              }}
              className="w-full border-b border-ligne px-5 py-4 text-base outline-none" />
            <ul className="max-h-80 overflow-y-auto py-2">
              {res.map((r, i) => (
                <li key={`${r.type}-${r.libelle}`}>
                  <button onClick={() => aller(r)} onMouseEnter={() => setSel(i)}
                    className={`flex w-full items-center justify-between px-5 py-2 text-left text-sm ${i === sel ? 'bg-accent-soft' : ''}`}>
                    <span><span className="mr-2 text-xs text-gris">{r.type === 'devis' ? 'Devis' : 'Client'}</span>{r.libelle}</span>
                    <span className="text-xs text-gris">{r.detail}</span>
                  </button>
                </li>
              ))}
              {q.trim().length >= 2 && !res.length && <li className="px-5 py-3 text-sm text-gris">Aucun résultat.</li>}
              {q.trim().length < 2 && <li className="px-5 py-3 text-sm text-gris">Tapez au moins 2 caractères.</li>}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}
