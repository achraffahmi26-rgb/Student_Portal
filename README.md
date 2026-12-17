# Portail Étudiant — EMSI

Portail académique full-stack pour étudiants, enseignants et administration :
emploi du temps, notes par semestre, absences, annonces et gestion des comptes,
avec un espace séparé par rôle.

## Captures d'écran

![Connexion](docs/screenshots/01-login.png)
![Connexion — mobile](docs/screenshots/05-mobile-login.png)
![Espace étudiant](docs/screenshots/02-student.png)
![Espace enseignant](docs/screenshots/03-professor.png)
![Espace administration](docs/screenshots/04-admin.png)
![Mobile](docs/screenshots/06-mobile-student.png)
![Ma situation et profil](docs/screenshots/11-situation-profil.png)
![Communication](docs/screenshots/12-communication.png)
![Menu mobile](docs/screenshots/13-mobile-menu.png)
![Présence QR](docs/screenshots/07b-presence-qr-demo.png)
![Assistant IA](docs/screenshots/08-assistant-ia.png)
![Attestation & GPA](docs/screenshots/09-attestation-gpa.png)
![Calendrier interactif](docs/screenshots/10-calendrier.png)

## Stack
- Frontend : React + Vite, Tailwind CSS, React Router, Axios, Lucide
- Backend : Node.js + Express, Sequelize, JWT (cookie HttpOnly), bcryptjs
- Base : SQLite en local par défaut, MySQL en production (DB_DIALECT=mysql)

## Démarrage rapide (sans MySQL)
Backend (http://localhost:3000) : cd backend && npm install && DB_DIALECT=sqlite SEED_DEMO=true node index.js
Frontend (http://localhost:5173) : cd frontend && npm install && npm run dev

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
cd backend && npm test (25 tests API)
cd frontend && npm run build && npm run lint

Projet éducatif.
