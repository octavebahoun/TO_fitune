# Dataset Studio

Outil de génération, comparaison et curation de datasets pour le fine-tuning de modèles IA spécialisés en design.

---

## Architecture

```
dataset-studio/
├── backend/          # FastAPI — API REST
│   ├── app/
│   │   ├── api/routes/     # Endpoints
│   │   ├── core/           # Config, sécurité
│   │   ├── db/             # Database SQLAlchemy
│   │   ├── models/         # Tables SQLite
│   │   ├── schemas/        # Schémas Pydantic
│   │   └── services/       # Logique métier
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/         # React + Vite
│   ├── src/
│   │   ├── components/     # Layout, UI, Charts, Preview
│   │   ├── pages/          # Dashboard, Sessions, Stats...
│   │   ├── services/       # Appels API
│   │   └── store/          # État global Zustand
│   ├── Dockerfile
│   └── nginx.conf
├── data/             # Volume SQLite (créé automatiquement)
├── docker-compose.yml
└── .env.example
```

---

## Démarrage rapide

### Prérequis
- Docker + Docker Compose
- Clés API : OpenAI, Google Gemini, Groq, OpenRouter

### 1. Cloner et configurer

```bash
git clone <repo>
cd dataset-studio
cp .env.example .env
# Éditez .env et changez SECRET_KEY
```

### 2. Lancer avec Docker

```bash
docker-compose up --build
```

- Frontend : http://localhost
- Backend API : http://localhost:8000
- Swagger docs : http://localhost:8000/docs

### 3. Configurer les clés API

Ouvrez http://localhost → Paramètres → Entrez vos clés API pour chaque provider.

---

## Développement local (sans Docker)

### Backend

```bash
cd backend
pip install -r requirements.txt
mkdir -p data
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
# Accessible sur http://localhost:5173
```

---

## Utilisation

### 1. Configurer les clés API
Paramètres → Entrez les clés pour les providers disponibles (OpenAI, Google, Groq, OpenRouter).

### 2. Créer une session
Sessions → Nouvelle session → Choisissez le domaine et le modèle juge.

**Domaines disponibles :**
- **Motion Design by Code** — animations CSS, GSAP, Framer Motion, Three.js
- **Hand-drawn Sketch** — SVG artisanal, filtres CSS, rendu dessin à la main
- **UX/UI Design** — composants React, interfaces accessibles

### 3. Générer
Rédigez un prompt → Lancez → Les 10 modèles génèrent en parallèle.

### 4. Comparer et évaluer
- **Mini navigateur** : prévisualisation live du code généré (HTML/CSS/JS/React)
- **Juge automatique** : scores sur 4 axes (Visuel, Code, Sécurité, Logique)
- **Évaluation manuelle** : ajustez les scores, notez, acceptez ou rejetez
- **Radar chart** : comparaison visuelle des performances

### 5. Construire le dataset
Les sorties acceptées s'ajoutent automatiquement au dataset. Export en JSON, CSV, Excel ou TXT.

---

## Modèles fixes (10)

| Modèle | Provider |
|--------|----------|
| GPT-4o | OpenAI |
| O3 Mini | OpenAI |
| Gemini 2.5 Pro | Google |
| Gemini 2.0 Flash | Google |
| Llama 3.3 70B | Groq |
| Qwen3 32B | Groq |
| Kimi K2 | Groq |
| Qwen3 Coder | OpenRouter |
| Nemotron 49B | OpenRouter |
| Qwen3 235B | OpenRouter |

La sélection est fixe pour garantir la cohérence des datasets et l'historique de performance inter-sessions.

---

## Format dataset (JSON maître)

```json
{
  "instruction": "Crée une animation de chargement en CSS pur",
  "input_context": "",
  "output": "/* code généré */",
  "domain": "motion_design",
  "model_source": "gpt-4o",
  "scores": {
    "visual": 8.5,
    "code": 9.0,
    "security": 10.0,
    "logic": 8.0,
    "average": 8.875
  },
  "tags": ["css", "animation", "loading", "keyframes"],
  "version": 1,
  "created_at": "2026-03-13T..."
}
```

Compatible **Alpaca**, **ShareGPT**, **HuggingFace datasets**.

---

## Mécanique de pression compétitive

À chaque génération, chaque modèle reçoit dans son system prompt :
- Ses **5 dernières performances** avec scores et commentaires du juge
- Le **classement actuel** de la session (tous modèles comparés)

Cela oriente le comportement du modèle vers l'amélioration via le contexte (prompt engineering comportemental).

---

## Migration vers PostgreSQL

Changez une seule ligne dans `.env` :

```bash
DATABASE_URL=postgresql+asyncpg://user:password@host:5432/dataset_studio
```

Aucune réécriture de code — SQLAlchemy gère la compatibilité.

---

## Sécurité des clés API

- Chiffrées avec **Fernet (AES-128-CBC)** avant stockage
- Stockées uniquement dans la base SQLite locale
- Jamais loggées, jamais transmises à un serveur externe
- Déchiffrées uniquement en mémoire au moment de l'appel API
