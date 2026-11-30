# JobBoard – plateforme de recrutement avec score IA

Projet de fin d'année – Institut Supérieur d'Informatique et du Multimédia de Gabès (ISIMG). Réalisé par **Mohamed Iyed Moussa**.

Application React + Express + PostgreSQL (Prisma). Le recruteur publie des offres, le candidat envoie son CV après avoir vu son score de correspondance (Groq / Llama).

<p align="center">
  <img src="docs/captures/01-connexion.png" alt="Page de connexion JobBoard" width="800">
</p>

## Aperçu

| Analyse du CV par l'IA (candidat) | Candidats classés par score (recruteur) |
|---|---|
| ![Analyse du CV](docs/captures/06-candidat-analyse-cv.png) | ![Candidats classés](docs/captures/03-recruteur-candidats.png) |

![Rapports du recruteur](docs/captures/04-recruteur-rapports.png)

## Prérequis

- Node.js 18 ou plus récent
- PostgreSQL 14+ (installé localement, **ou** Docker : `docker compose up -d` à la racine lance une base prête à l'emploi)
- Une clé Groq gratuite pour le score IA : https://console.groq.com

## Démarrage

### 1. Base de données
Avec Docker (le plus simple) :
```bash
docker compose up -d        # PostgreSQL sur localhost:5432 (postgres / postgres, base "recrutement")
```
Sans Docker : créez une base `recrutement` dans votre PostgreSQL local et adaptez `DATABASE_URL`.

### 2. Backend
```bash
cd backend
cp .env.example .env        # Windows : copy .env.example .env
                            # puis remplissez GROQ_API_KEY (et DATABASE_URL / JWT_SECRET si besoin)
npm install
npm run setup               # migrations + client Prisma + comptes et offres de démo
npm run dev                 # http://localhost:5000  (ou : npm start)
```

### 3. Frontend (dans un autre terminal)
```bash
cd frontend
npm install
npm start                   # http://localhost:3000
```
Pour un autre backend, créez `frontend/.env` avec `REACT_APP_API_URL=https://votre-api` (voir `frontend/.env.example`).

Comptes de démo (mot de passe `password123`) : `recruteur@demo.tn` et `candidat@demo.tn`.

## Fonctionnalités

**Recruteur** : créer une offre (publiée ou en brouillon), modifier, clôturer / rouvrir / publier, supprimer ; badge **New** pendant 24 h après la mise en ligne ; page **Candidats** (classement par score, statut, ouverture du CV) ; page **Rapports** (candidatures sur 14 jours, qualité des profils, suivi, offres les plus suivies).

**Candidat** : liste des offres avec filtres, offres sauvegardées, analyse du CV avant envoi (score minimum pour postuler : `MIN_SCORE` dans `frontend/src/utils.js`), page **Mes candidatures** avec le statut donné par le recruteur.

## Score IA

Le score est calculé par `backend/scoring.js` (API Groq). Le modèle note trois critères (compétences, expérience, formation et langues) et le score final est la moyenne pondérée 55 % / 35 % / 10 %. Le candidat voit le détail avant de postuler, le recruteur le retrouve en cliquant sur le score dans la page Candidats.

- Vérifier la clé : `cd backend && npm run test:score` (deux CV d'exemple, un adapté et un sans rapport).
- Les modèles sont essayés dans l'ordre ; pour les changer : `SCORE_MODELS="modele1,modele2"` dans `.env`.

## Emails

Facultatif. Renseignez `EMAIL_USER` et `EMAIL_PASS` (adresse Gmail + mot de passe d'application) pour que le recruteur reçoive un mail à chaque candidature. Laissés vides, les emails sont simplement désactivés.

## Notes techniques
- Les CV sont lus côté serveur (PDF avec `unpdf`, Word `.docx` avec `mammoth`) avant d'être envoyés au modèle.
- Toutes les routes recruteur et candidat exigent le token JWT ; un recruteur ne voit et ne modifie que ses propres offres.
- `node_modules` et `.env` ne doivent pas être versionnés (voir les `.gitignore`).
