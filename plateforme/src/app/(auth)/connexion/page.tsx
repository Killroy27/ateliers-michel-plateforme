import { listerComptesDemo } from '@/lib/comptes'
import { connecter } from './actions'

export default async function Connexion() {
  const comptes = await listerComptesDemo()
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <section className="flex flex-col justify-between bg-encre p-10 text-white">
        <img src="/logo-ateliers-michel.svg" alt="Ateliers Michel" className="h-14 w-auto self-start rounded bg-white p-2" />
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-accent">ESPACE COMMERCIAL</p>
          <h1 className="mt-3 text-5xl font-semibold leading-tight">Du relevé au devis.</h1>
          <p className="mt-4 text-white/70">Les Ateliers Michel · Angers</p>
        </div>
        <p className="text-xs text-white/50">Mode démo · Données fictives</p>
      </section>
      <section className="flex items-center justify-center p-10">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold">Se connecter</h2>
          <p className="mt-1 text-sm text-gris">Choisissez un compte de démonstration.</p>
          <form action={connecter} className="mt-6 space-y-3">
            {comptes.map((c) => (
              <button key={c.id} name="compte" value={c.id}
                className="flex w-full items-center gap-3 rounded-xl border border-ligne bg-white p-4 text-left transition hover:border-accent">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-accent-soft font-semibold text-accent">{c.prenom[0]}</span>
                <span><span className="block font-semibold">{c.prenom}</span><span className="block text-sm text-gris">{c.description}</span></span>
              </button>
            ))}
          </form>
          <p className="mt-6 text-xs text-gris">Démo publique sans mot de passe. Utilisez uniquement des données fictives.</p>
        </div>
      </section>
    </main>
  )
}
