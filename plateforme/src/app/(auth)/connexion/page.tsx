import { Icone } from '@/components/v9/ui'
import { listerComptesDemo } from '@/lib/comptes'
import { connecter } from './actions'

/** Libellés de la maquette V9 (fonction `login`), par compte de démonstration. */
const ROLES: Record<string, string> = {
  bruno: 'Administrateur · toute l’équipe',
  anais: 'Commerciale · portefeuille personnel',
  nicolas: 'Commercial · portefeuille personnel',
}
const ORDRE = ['bruno', 'anais', 'nicolas']

export default async function Connexion() {
  const comptes = (await listerComptesDemo()).sort((a, b) => ORDRE.indexOf(a.id) - ORDRE.indexOf(b.id))
  return (
    <div className="locked">
      <div id="entry">
        <div className="portal">
          <div className="cover">
            <img src="/logo-v9.svg" width={158} alt="Ateliers Michel" />
            <div><b>ESPACE COMMERCIAL</b><h1>Du relevé<br />au devis.</h1><p>Les Ateliers Michel · Angers</p></div>
          </div>
          <form className="profiles" action={connecter}>
            <h2>Se connecter</h2>
            <p>Choisissez un compte de démonstration.</p>
            {comptes.map((c) => (
              <button key={c.id} type="submit" name="compte" value={c.id} className="visit">
                <span className="avatar">{c.prenom[0]}</span>
                <span className="grow"><b>{c.prenom}</b><small>{ROLES[c.id] ?? c.description}</small></span>
                <Icone i={9} />
              </button>
            ))}
            <small>Démo publique sans mot de passe. Utilisez uniquement des données fictives.</small>
          </form>
        </div>
      </div>
    </div>
  )
}
