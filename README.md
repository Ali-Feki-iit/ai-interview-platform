# AI Interview Platform

Plateforme d'entretiens assistés par IA avec un frontend React/TypeScript et une API FastAPI. Elle comprend des espaces administrateur, recruteur et candidat, l'analyse de CV et d'offres, des sessions d'entretien et des alertes de surveillance.

## Prérequis

- Python 3.10 ou plus récent
- Node.js et npm
- PostgreSQL
- Une clé API Groq

## Configuration du backend

Depuis `backend`, crée un environnement virtuel et installe les dépendances :

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Renseigne ensuite dans `backend/.env` :

- `GROQ_API_KEY` : ta clé Groq
- `DATABASE_URL` : URL SQLAlchemy de la base PostgreSQL
- `SECRET_KEY` : secret long et aléatoire pour signer les jetons
- `CORS_ORIGINS` : origines du frontend, séparées par des virgules

Ne versionne jamais `.env` ni les clés réelles. Pour créer le premier administrateur, lance `python create_admin.py`; le mot de passe est demandé de façon interactive. `ADMIN_NAME` et `ADMIN_PASSWORD` peuvent aussi être fournis dans l'environnement.

Démarre l'API depuis `backend` :

```powershell
uvicorn app.main:app --reload
```

L'API et sa documentation interactive sont disponibles sur `http://127.0.0.1:8000` et `http://127.0.0.1:8000/docs`.

## Configuration du frontend

Depuis `frontend` :

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

`VITE_API_BASE_URL` doit désigner l'URL de l'API jusqu'à `/api/v1`. Le navigateur ouvre le frontend sur `http://localhost:5173` par défaut.

## Vérifications

Backend, depuis `backend` :

```powershell
python -m pytest
```

Frontend, depuis `frontend` :

```powershell
npm run build
npm run lint
```
