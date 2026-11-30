# Backend – Plateforme de recrutement IA

API Express + Prisma (PostgreSQL). Voir aussi le `README.md` à la racine du projet.

## Structure

```
backend/
├── server.js            ← point d'entrée (routes de l'API)
├── scoring.js           ← score IA (Groq)
├── cvText.js            ← lecture du texte des CV (PDF, DOCX)
├── scripts/testScore.js ← test rapide du score IA
├── .env.example         ← modèle du fichier .env
└── prisma/
    ├── schema.prisma    ← modèle de la base
    ├── migrations/      ← historique des tables (à appliquer avec migrate deploy)
    └── seed.js          ← comptes et offres de démo
```

## Installation (une seule fois)

```bash
cp .env.example .env     # Windows : copy .env.example .env  — puis remplis les valeurs
npm install
npm run setup            # = prisma migrate deploy + prisma generate + seed
```

⚠️ N'utilise pas `npx prisma migrate dev --name init` : les migrations existent déjà dans `prisma/migrations`, `migrate deploy` les applique telles quelles.

## Lancer le serveur

```bash
npm run dev     # redémarre automatiquement à chaque modification
npm start       # lancement simple
```

Tu dois voir : `🚀 Serveur démarré sur http://localhost:5000`

Test rapide : ouvre http://localhost:5000/api/health → `{"ok":true}`, puis http://localhost:5000/api/jobs → liste des offres en ligne.

## Problèmes courants

| Erreur | Cause probable | Solution |
|--------|---------------|----------|
| `Cannot find module 'express'` | `npm install` pas fait | Lancer `npm install` |
| `Connexion à PostgreSQL impossible` / `ECONNREFUSED` | PostgreSQL éteint ou mauvaise URL | Démarrer PostgreSQL (`docker compose up -d` à la racine) et vérifier `DATABASE_URL` |
| `@prisma/client did not initialize yet` | client Prisma non généré | `npx prisma generate` |
| `The table "public.Job" does not exist` | migrations non appliquées | `npm run db:migrate` |
| `P3005 The database schema is not empty` | base créée autrement (ancien `migrate dev`) | Utiliser une base vide, ou `npx prisma migrate reset` (efface les données) |
| `Le port 5000 est déjà utilisé` | un autre serveur tourne | Arrêter l'autre serveur ou changer `PORT` dans `.env` |
| `GROQ_API_KEY est vide` | clé IA manquante | Créer une clé sur console.groq.com et la mettre dans `.env` |

## Commandes utiles

```bash
npm run setup        # installation complète de la base
npm run db:migrate   # appliquer les nouvelles migrations
npm run seed         # (re)créer les données de démo
npm run test:score   # vérifier la clé Groq
npx prisma studio    # interface visuelle de la base
```
