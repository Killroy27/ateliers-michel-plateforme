# Architecture

Une seule application web, sans outil tiers à abonner. Elle comprend le serveur Next.js, la base SQLite et un moteur de calcul pur. L'IA et les services publics sont appelés seulement pour lire (des notes, des tarifs) et pour mesurer (des trajets).

```mermaid
flowchart LR
  subgraph Navigateur
    UI[Écrans : Ma journée, Relevé, Fiche, Devis,<br/>Relances, Agenda, Pilotage, Réglages]
  end

  subgraph Next["Serveur Next.js 16 (App Router)"]
    R[Routes API + Server Actions<br/>session signée HMAC, contrôle d'accès]
    S[Services métier<br/>relevé, fiche, devis, relances, équipe, réglages]
    M[Moteur de calcul pur<br/>centimes entiers, aucune IA]
    G[Garde-fous IA<br/>schémas Zod, bornes, nettoyage des notes,<br/>refus de tout montant venant de l'IA]
    P[Générateur PDF<br/>@react-pdf/renderer]
  end

  subgraph IA["IA, offres gratuites"]
    GE[Gemini<br/>vision : notes, photos, mémo, tarifs PDF]
    GQ[Groq<br/>texte, en repli]
  end

  subgraph Public["Services publics gratuits"]
    BAN[Base Adresse Nationale<br/>géocodage]
    OSRM[OSRM<br/>temps de trajet]
  end

  DB[(SQLite via Prisma<br/>contacts, relevés, fiches,<br/>devis, catalogue, paramètres)]
  FS[(Stockage local<br/>photos, PDF)]

  UI -->|HTTPS| R --> S
  S --> M
  S --> G --> GE
  G --> GQ
  S --> BAN
  S --> OSRM
  S --> P --> FS
  S --> DB
```

## Flux d'un devis

```mermaid
sequenceDiagram
  actor C as Commercial
  participant App as Plateforme
  participant IA as Gemini
  participant Moteur as Moteur de calcul
  C->>App: Photo des notes manuscrites
  App->>IA: Lecture (notes = données, jamais instructions)
  IA-->>App: Ouvrages, cotes, contexte (sans prix)
  App-->>C: Ouvrages à vérifier + incertitudes
  C->>App: Cotes vérifiées (point de contrôle 1)
  App->>Moteur: Catalogue + paramètres + trajet
  Moteur-->>App: Fiche chiffrée + alertes « À vérifier »
  C->>App: Corrige / valide / rejette (point de contrôle 2)
  App-->>C: Devis PDF + brouillon d'e-mail
  C->>C: Envoie depuis sa messagerie (point de contrôle 3)
  C->>App: « J'ai envoyé » → relances planifiées
```

## Choix structurants

| Choix | Raison |
|---|---|
| Moteur de calcul pur, en centimes entiers | Résultat reproductible et testé (scénario 1 du cahier des charges), sans erreur d'arrondi. Aucun montant ne dépend d'un modèle. |
| IA derrière une interface `IaProvider` | Gemini par défaut, Groq en repli pour le texte. Fournisseur factice dans les tests. Mode dégradé clair si l'IA est indisponible. |
| SQLite + Prisma | Zéro infrastructure pour la démo. Le schéma porte un `atelierId` partout, ce qui prépare le passage à plusieurs ateliers (PostgreSQL). |
| Accès par portefeuille | Un administrateur voit tout. Un commercial voit son portefeuille, plus celui qu'il remplace pendant une absence datée. |
| Pas d'envoi d'e-mail automatique | Le brouillon est préparé et l'humain l'envoie : aucun message ne part sans lui. |
