# Portail Étudiant — EMSI

Portail académique full-stack pour étudiants, enseignants et administration :
emploi du temps, notes par semestre, absences, annonces et gestion des comptes,
avec un espace séparé par rôle.

## Captures d'écran

| **Connexion** | **Connexion — mobile** |
| --- | --- |
| <img src="docs/screenshots/01-login.png" alt="Connexion" width="430"> | <img src="docs/screenshots/05-mobile-login.png" alt="Connexion — mobile" width="240"> |

| **Espace étudiant** | **Espace enseignant** |
| --- | --- |
| <img src="docs/screenshots/02-student.png" alt="Espace étudiant" width="430"> | <img src="docs/screenshots/03-professor.png" alt="Espace enseignant" width="430"> |

| **Espace administration** | **Mobile** |
| --- | --- |
| <img src="docs/screenshots/04-admin.png" alt="Espace administration" width="430"> | <img src="docs/screenshots/06-mobile-student.png" alt="Mobile" width="240"> |

| **Ma situation et profil** | **Communication** |
| --- | --- |
| <img src="docs/screenshots/11-situation-profil.png" alt="Ma situation et profil" width="430"> | <img src="docs/screenshots/12-communication.png" alt="Communication" width="430"> |

| **Menu mobile** | **Présence QR** |
| --- | --- |
| <img src="docs/screenshots/13-mobile-menu.png" alt="Menu mobile" width="240"> | <img src="docs/screenshots/07b-presence-qr-demo.png" alt="Présence QR" width="430"> |

| **Assistant IA** | **Attestation & GPA** |
| --- | --- |
| <img src="docs/screenshots/08-assistant-ia.png" alt="Assistant IA" width="430"> | <img src="docs/screenshots/09-attestation-gpa.png" alt="Attestation & GPA" width="430"> |

| **Calendrier interactif** | |
| --- | --- |
| <img src="docs/screenshots/10-calendrier.png" alt="Calendrier interactif" width="430"> | |


## Identité visuelle

Reproduction de l'interface du portail étudiant EMSI : en-tête vert
(`#22A86E`, dérivé du `#148a55` institutionnel), logo blanc direct sans
cadre, barre latérale blanche par sections, cartes blanches arrondies sur
fond gris très clair. Connexion : carte blanche centrée, logo, choix du
type d'utilisateur, bouton pleine largeur.

## Structure

```text
Student_Portal/
├── frontend/          # React + Vite (espaces étudiant / enseignant / admin)
├── backend/           # Node.js + Express, Sequelize, JWT, tests API
├── docs/screenshots/  # captures réelles de l'application
└── README.md
```

> 🔐 Sécurité : aucun `.env` n'est versionné (voir `.env.example`). Tout
> secret ayant pu être commité dans l'historique doit être **rotaté** —
> le retirer de la version actuelle ne l'efface pas de l'historique Git.

## Stack
- Frontend : React + Vite, Tailwind CSS, React Router, Axios, Lucide
- Backend : Node.js + Express, Sequelize, JWT (cookie HttpOnly), bcryptjs
- Base : SQLite en local par défaut, MySQL en production (DB_DIALECT=mysql)

## Démarrage rapide (sans MySQL)
```bash
# Backend — http://localhost:3000
cd backend && npm install && DB_DIALECT=sqlite SEED_DEMO=true node index.js
# Frontend — http://localhost:5173 (autre terminal)
cd frontend && npm install && npm run dev
```

SEED_DEMO=true crée des données de démonstration dans une base vide (jamais en production).
Voir backend/README.md et .env.example. Sans backend, la connexion propose un mode démo étiqueté.

## Fonctionnalités
- Auth JWT, rôles étudiant / enseignant / admin
- Étudiant : accueil type portail EMSI (en-tête vert fixe, barre latérale blanche par sections Accueil / Mon emploi du temps / Assiduité et discipline / Communication, défilements indépendants, prochain cours calculé, situation et profil), emploi du temps interactif (navigation semaine, vue jour/semaine, cours en cours, impression/PDF), relevés S1/S2, absences, annonces
- Présence QR intelligente : cours en cours (Africa/Casablanca), QR signé valable 2 minutes, validation, historique
- Assistant IA académique contextuel (notes, absences, modules faibles) — OpenAI si OPENAI_API_KEY, sinon réponses locales étiquetées
- Attestation & GPA : demande d'attestation suivie, moyenne pondérée et GPA /4, simulateur
- Enseignant : notes, absences, emploi du temps, statistiques réelles
- Admin : comptes (recherche, filtre), relevés
- Validation serveur, conflits d'emploi du temps, CORS liste blanche

## Tests
```bash
cd backend && npm test            # 25 tests API
cd frontend && npm run build && npm run lint
```

Projet éducatif.
