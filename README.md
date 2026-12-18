# Ateliers Michel : plateforme de devis menuiserie

Hackathon HETIC « AI Agents for Founders » · équipe SIJM · client : Bruno, Les Ateliers Michel (menuiserie, Angers).

Aujourd'hui, un commercial prend des notes à la main chez le client. Il refait ensuite le devis au bureau dans ProDevis, puis l'envoie par e-mail. La plateforme réunit tout ce parcours dans un seul outil :

**relevé de chantier → lecture IA des notes → fiche de calcul validée par un humain → devis PDF → brouillon d'e-mail → relances → pilotage.**

- L'IA lit les notes manuscrites et les tarifs fournisseurs. **Elle ne produit jamais un montant** : tous les prix viennent du moteur de calcul, qui compte en centimes entiers.
- Rien ne part chez un client sans action humaine : l'e-mail reste un brouillon, et c'est le commercial qui l'envoie.
- Toutes les données sont **fictives**.

## Lancer en local

Prérequis : Node.js 22 ou plus récent.

```bash
cd plateforme
npm install
cp .env.example .env.local      # puis renseigner les valeurs (voir ci-dessous)
npx prisma migrate dev          # crée prisma/dev.db
npx prisma db seed              # données de démo (dates relatives au jour du lancement)
npm run dev                     # http://localhost:3000
```

Variables de `.env.local`. Ce fichier n'est jamais committé.

| Variable | Rôle |
|---|---|
| `SESSION_SECRET` | Chaîne aléatoire longue, qui signe le cookie de session |
| `GEMINI_API_KEY` | Clé Google AI Studio, offre gratuite : lecture des notes, photos et tarifs PDF |
| `GROQ_API_KEY` | Clé Groq, offre gratuite : repli pour les tâches de texte |
| `GEMINI_MODEL`, `GROQ_MODEL` | Modèles utilisés (valeurs par défaut dans `.env.example`) |

Sans clé IA, l'application reste utilisable : les ouvrages se saisissent à la main, et les tarifs Excel/CSV s'importent par correspondance des noms de colonnes.

Tests : `npx vitest run` (17 fichiers, moteur de calcul, IA simulée, accès, services). Build : `npm run build`.

## Comptes de démo

Sur l'écran de connexion, on choisit un compte (pas de mot de passe en mode démo) :

| Compte | Rôle | Voit |
|---|---|---|
| Bruno L. | Administrateur | Toute l'équipe, Fournisseurs, Paramètres, Équipe |
| Anaïs R. | Commerciale | Son portefeuille (et celui qu'elle remplace pendant une absence) |
| Nicolas B. | Commercial | Son portefeuille |

## Rejouer les scénarios

**Scénario 1 : Angers, 3 ouvrages, 3 poseurs** (notes : [`plateforme/docs/exemples/notes-scenario1.txt`](plateforme/docs/exemples/notes-scenario1.txt))
1. Connexion avec le compte Bruno → Ma journée → visite de Luc Pasquier → « Ouvrir le relevé ».
2. Déposer la photo des notes manuscrites. Vérifier les ouvrages lus par l'IA et leurs cotes, puis compléter le contexte (dépose totale, 3ᵉ étage sans ascenseur).
3. La fiche de calcul affiche les alertes « À vérifier ». Corriger au besoin le nombre de poseurs ou les heures, puis **Valider**.
4. Choisir les options, générer le devis PDF, relire le brouillon d'e-mail. Envoyer depuis sa messagerie, puis cliquer « J'ai envoyé ».
5. Le devis apparaît dans Relances à l'échéance, et ses chiffres dans Performances.

Résultat attendu au moteur : **2 110,49 € HT / 2 226,57 € TTC** (TVA 5,5 %). Le cahier des charges annonçait 2 192,16 € HT. L'écart vient des corrections E1 à E7 que le cahier demandait (un seul modèle de prix, remise fournisseur appliquée avant la marge, etc.). Le détail est dans [`docs/superpowers/specs/`](docs/superpowers/specs/).

**Scénario 2 : Saumur, rénovation, fournisseur hors accord** (notes : [`plateforme/docs/exemples/notes-scenario2.txt`](plateforme/docs/exemples/notes-scenario2.txt))
Même parcours : Dossiers → Lucas Bernard → « Nouveau relevé pour ce client ». Le trajet dépasse 45 min, ce qui déclenche le forfait de déplacement. Millet n'est plus sous accord, d'où l'alerte « hors accord ». La pose se fait en rénovation.

Les notes d'exemple sont à recopier à la main puis à photographier. Elles sont fictives.

## Ce qu'il y a dans le dépôt

- [`plateforme/`](plateforme/) : l'application (Next.js 16, React 19, Prisma + SQLite, Tailwind 4).
- [`docs/livrables/`](docs/livrables/) : architecture, AI Disclosure, Time-Saved Report, Human Judgment, Responsible AI, page projet en anglais, script vidéo.
- [`docs/superpowers/`](docs/superpowers/) : conception et plan d'implémentation.

Les documents sources (cahier des charges, fiche élève, présentation CMO) ne sont pas publiés.
