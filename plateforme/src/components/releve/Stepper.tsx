export const ETAPES = ['Relevé', 'Ouvrages', 'Logistique', 'Options', 'Fiche', 'Devis']

export function Stepper({ courante, max, aller }: { courante: number; max: number; aller: (n: number) => void }) {
  return (
    <ol className="flex flex-wrap gap-2">
      {ETAPES.map((e, i) => {
        const n = i + 1
        const accessible = n <= max
        return (
          <li key={e}>
            <button disabled={!accessible} onClick={() => aller(n)}
              className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${n === courante ? 'border-accent bg-accent text-white' : accessible ? 'border-ligne bg-white hover:border-accent' : 'border-ligne bg-fond text-gris'}`}>
              <span className="font-mono text-xs">{String(n).padStart(2, '0')}</span>{e}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
