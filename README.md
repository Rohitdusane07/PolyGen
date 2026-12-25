# PolyGen AI — Full-Stack Generative 3D Asset Studio

PolyGen AI is an end-to-end full-stack 3D asset studio that turns text prompts into 3D models with a studio-lit React Three Fiber viewport, procedural PBR materials, mesh decimation, multi-format export, and cohesive Dark/Light themes.

---

## Features

- **Text-to-3D Generation Pipeline**
  - Supports external AI inference providers (**Tripo3D**, **Meshy AI**, **Hugging Face / TRELLIS**, and **Local Endpoints**) plus a built-in watertight procedural generator (`builtin_provider.py`) that works immediately without API keys.
  - Async job tracking with live stages (`queued`, `initializing`, `generating_mesh`, `generating_texture`, `optimizing`, `completed`, `failed`) and cancellation support.

- **Studio-Quality 3D Viewport (`src/three/`)**
  - React Three Fiber + Three.js rendering with `ACESFilmicToneMapping`, soft percentage shadows (`2048×2048`), `ContactShadows`, and grounded auto-framing.
  - Offline-reliable procedural HDR environment using `<Lightformer>` panels (`Studio`, `City`, `Sunset`, `Dawn`) — instant reflections with zero external CDN dependencies.
  - Cached procedural PBR texture generator (`src/three/textures.ts`): brushed metal, carbon fiber, Damascus steel, aged oak wood, stone masonry, leather, upholstery fabric, and tree bark (albedo, bump, and roughness maps).
  - Detailed sculpted models (`src/three/procedural.ts`) using beveled `ExtrudeGeometry`, `LatheGeometry`, `TubeGeometry` splines, and `MeshPhysicalMaterial` (`clearcoat`, `transmission`, `ior`, `iridescence`).
  - Proper resource disposal and lazy-loaded thumbnails (`IntersectionObserver` + hover-driven `frameloop`).

- **Mesh Optimization Studio**
  - Trimesh simplification with **Mobile**, **PC**, **VR/AR**, **Web**, and **Custom** presets.
  - Side-by-side original vs. optimized 3D comparison with exact triangle/vertex reduction metrics and processing time.

- **Multi-Format Export Center**
  - Converts and exports models to **GLB**, **GLTF**, **OBJ**, and **STL**.
  - Single-asset HTTP `FileResponse` downloads and bulk ZIP archive downloads.

- **Cohesive Dark & Light UI**
  - Glassmorphic sidebar, frosted top navigation bar, search modal (`Ctrl + K`), luminous hero banner, stat cards with sparklines, and compact hero 3D preview.
  - Dark frosted viewport HUD pills stay crisp and legible over the 3D canvas in both themes.

- **Asset Library & Dashboard Analytics**
  - SQLite persistence for assets, generation jobs, export history, and provider settings.
  - Search, filter, favorite, remix prompts, and import local `.glb`/`.gltf`/`.obj`/`.stl` models.

---

## Project Structure

```text
PolyGen/
├── backend/                  # FastAPI (Python 3.10+)
│   ├── app/
│   │   ├── main.py           # FastAPI app, CORS, startup seeding
│   │   ├── config.py         # Settings & storage paths
│   │   ├── database.py       # SQLAlchemy engine & session factory
│   │   ├── models/           # SQLite ORM models
│   │   ├── schemas/          # Pydantic schemas
│   │   ├── routes/           # Generation, assets, optimize, export, stats, settings
│   │   ├── services/         # AI providers (incl. Y-up built-in builder), mesh & export services
│   │   ├── workers/          # Background job runner
│   │   └── utils/            # Geometry analysis, decimation, starter GLB generator
│   ├── storage/              # Generated starter seed models (runtime outputs ignored)
│   ├── tests/                # API test suite
│   ├── .env.example          # Environment variable template
│   ├── requirements.txt      # Python dependencies
│   └── run_server.py         # Backend launcher
│
├── src/                      # React 18 + TypeScript + Vite + Tailwind
│   ├── components/           # Sidebar, TopNav, AssetCard, AssetDetailModal, UI primitives
│   ├── context/              # AppContext (theme, assets, notifications, backend sync)
│   ├── pages/                # Dashboard, Generate, MyAssets, Gallery, Optimize, Export, Settings
│   ├── services/api/         # Centralized REST API client
│   ├── three/                # Viewer3D, Thumbnail3D, procedural PBR models & texture sets
│   └── types/                # Shared TypeScript interfaces
│
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

---

## Quickstart

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** (tested on v22)

### 1. Backend Setup

```powershell
# Install dependencies
pip install -r backend/requirements.txt

# (Optional) Configure external AI provider API keys
copy backend\.env.example backend\.env

# Start the FastAPI server
python backend/run_server.py
```

- API base URL: **http://localhost:8000**
- Interactive Swagger docs: **http://localhost:8000/docs**
- Health check: **http://localhost:8000/health**

### 2. Frontend Setup

Open a second terminal in the project root:

```powershell
npm install
npm run dev
```

- App URL: **http://localhost:5173**

*(In VS Code, open two integrated terminal tabs and run `python backend/run_server.py` in the first and `npm run dev` in the second.)*

---

## Scripts & Verification

```powershell
# Frontend checks
npm run typecheck
npm run lint
npm run build

# Backend tests
python -m unittest backend/tests/test_api.py
```

---

## Built-In Starter & Procedural Assets

The built-in generator (`backend/app/services/ai_provider/builtin_provider.py`) outputs watertight Y-up GLB models for 17 categories including **vehicle/car**, **chair**, **table**, **shoe**, **bike**, **character**, **sword**, **shield**, **chest**, **drone**, **castle**, **tree**, **crystal**, **ball**, **robot**, **dragon**, and smart fallback props.

External AI providers (Tripo3D, Meshy AI, Hugging Face, or a local GPU endpoint) can be configured in **Settings** or `backend/.env`.

---

## License

MIT
