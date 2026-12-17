# Portail Étudiant — EMSI (frontend)

Interface du portail pédagogique EMSI : espace étudiant (emploi du temps,
notes, absences, annonces, discipline), espace enseignant (étudiants, modules,
notes, assiduité, emploi du temps, annonces) et espace administration
(gestion des comptes).

## Identité visuelle

Vert forêt profond (`#123B2F`) + crème avoine (`#F6F1E4`), accent tomate
(`#E4572E`) utilisé avec parcimonie. Titres en serif éditorial, texte en sans.

## Lancer

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build de production dans dist/
npm run lint
```

## Backend & mode démo

- L’URL du backend se configure avec `VITE_API_URL` (voir `.env.example`).
  Par défaut : `http://localhost:3000`.
- Si le backend est injoignable, l’écran de connexion propose un **mode démo**
  explicite (étudiant / enseignant / admin) avec des données fictives.
  Chaque écran affiche alors une bannière « Mode démo » : rien n’est
  enregistré et aucune donnée réelle n’est affichée.
- Les écrans connectés qui perdent le backend basculent aussi en démo avec
  un bouton « Réessayer la connexion », au lieu d’une page vide.

## Structure

- `src/pages/` — Login, Dashboard (étudiant), ProfessorDashboard, AdminDashboard
  (chargés en lazy-loading : les graphiques enseignant ne pèsent pas sur l’étudiant)
- `src/components/` — sidebars, tableaux, formulaires, cartes, bannière démo
- `src/services/` — client API (`apiClient`), routes par rôle, données de démo
