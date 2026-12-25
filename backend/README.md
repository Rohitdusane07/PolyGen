# PolyGen AI – Production FastAPI Backend

High-performance generative AI 3D asset pipeline powered by FastAPI, SQLAlchemy, SQLite, and Trimesh.

---

## Features

- **Real Text-to-3D Provider Abstraction**:
  - **Tripo3D API**: Live text-to-3D with PBR textures and real geometry.
  - **Meshy AI API**: Full text-to-3D with realistic and stylized modes.
  - **Hugging Face / TRELLIS**: Direct inference support for open-weights models.
  - **Local Inference**: Self-hosted GPU endpoints (Hunyuan3D, TRELLIS).
- **Asynchronous Generation Jobs**:
  - Job system with live status tracking (`queued`, `initializing`, `generating_mesh`, `generating_texture`, `optimizing`, `completed`, `failed`).
  - Real stage reporting with cancellation support.
- **Genuine 3D Mesh Optimization**:
  - Trimesh decimation with platform-tailored presets (Mobile, PC, VR, AR, Web).
  - Exact before/after polygon counts and real execution duration in milliseconds.
- **Real Export Pipeline**:
  - Converts models to **GLB**, **GLTF**, **OBJ**, and **STL**.
  - Secure `FileResponse` file downloads.
  - Real ZIP archives for bulk asset downloads.
- **Persistent SQLite Database**:
  - Live dashboard statistics computed directly from database records.
  - Asset metadata, real vertex counts, polygon counts, and file sizes.

---

## Architecture

```
backend/
  app/
    main.py              # FastAPI app lifecycle, CORS, routes
    config.py            # Environment settings and paths
    database.py          # SQLAlchemy engine, session, and Base
    models/              # AssetModel, GenerationJobModel, ExportRecordModel, AppSettingModel
    schemas/             # Pydantic validation schemas
    routes/              # Endpoints for generation, assets, optimization, exports, stats, settings
    services/
      ai_provider/       # Provider implementations (Tripo, Meshy, HF, Local) and manager
      mesh_service.py    # Mesh simplification and analysis
      export_service.py  # 3D format conversion (GLB/GLTF/OBJ/STL)
      asset_service.py   # Database queries and starter seeding
    workers/             # Background job runner with live cancellation
    utils/               # Trimesh analysis, clustering, safe file paths
  storage/
    generated/           # Stored 3D models (.glb)
    exports/             # Exported files (.glb, .gltf, .obj, .stl)
  tests/                 # Automated test suite
  requirements.txt       # Python dependencies
  .env.example           # Environment template
```

---

## API Endpoints

### 1. Generation
- `POST /api/v1/generation` – Start text-to-3D generation job
- `GET /api/v1/generation/{job_id}` – Get job details
- `GET /api/v1/generation/{job_id}/status` – Poll live generation progress & stage
- `GET /api/v1/generation/history` – List past jobs
- `DELETE /api/v1/generation/{job_id}` – Cancel active job or delete record

### 2. Assets
- `GET /api/v1/assets` – List assets (supports search, category, format, favorite filter)
- `GET /api/v1/assets/{asset_id}` – Asset metadata and statistics
- `PATCH /api/v1/assets/{asset_id}` – Update asset properties (favorite, name, category)
- `DELETE /api/v1/assets/{asset_id}` – Delete asset and associated file from storage
- `GET /api/v1/assets/{asset_id}/download` – Download raw model file
- `GET /api/v1/assets/{asset_id}/preview` – Stream model file for Three.js rendering
- `POST /api/v1/assets/upload` – Multipart upload to import external GLB/OBJ models
- `POST /api/v1/assets/bulk-download` – Generate and stream ZIP bundle of selected 3D files

### 3. Optimization
- `POST /api/v1/assets/{asset_id}/optimize` – Decimate mesh geometry for target platform

### 4. Exports
- `POST /api/v1/assets/{asset_id}/export` – Convert and export to GLB, GLTF, OBJ, or STL
- `GET /api/v1/exports` – List export records
- `GET /api/v1/exports/{export_id}/download` – Download converted file

### 5. Statistics & Settings
- `GET /api/v1/stats` – Real database counts (assets, exports, storage in MB, recent activity)
- `GET /api/v1/settings/providers` – List active provider states and keys
- `POST /api/v1/settings/providers` – Update active provider and API key
- `POST /api/v1/settings/test-connection` – Test connection to provider API
- `DELETE /api/v1/settings/library` – Reset database and clear storage

---

## Setup & Running

### 1. Install Dependencies
```bash
pip install -r backend/requirements.txt
```

### 2. Configure Environment
Copy `.env.example` to `.env` in `backend/` and configure your API keys:
```env
ACTIVE_PROVIDER=tripo
TRIPO_API_KEY=your_tripo_api_key_here
MESHY_API_KEY=
HF_TOKEN=
```

### 3. Start Server
```bash
python backend/run_server.py
```
Or with uvicorn:
```bash
uvicorn app.main:app --app-dir backend --host 0.0.0.0 --port 8000 --reload
```

Interactive Swagger API docs available at: **http://localhost:8000/docs**

### 4. Run Tests
```bash
python -m unittest backend/tests/test_api.py
```
