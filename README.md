# Constructy AI (Technotsav) - Full Project Context

This repository is a full-stack Construction & Demolition (C&D) waste intelligence platform.

It combines:
- AI-assisted waste categorization (image prediction + rule-based decisioning)
- Batch lifecycle tracking
- Marketplace listing and buyer inquiry workflows
- Optional DPP (Digital Product Passport) compliance and blockchain anchoring
- A redesigned, modern frontend UX focused on personal, high-clarity workflows

This README is intentionally written as a high-context handoff document so another AI/system can quickly understand the project without ingesting all source files.

## Current product scope

Primary user flows implemented:
- Create/analyze waste batches with category/subcategory + quality signals
- Get action decisions (Reuse / Recycle / Dispose), economic value, and CO2 impact
- Create batch records (with optional compliance metadata)
- Publish marketplace listings from batches
- Register buyers and capture buyer inquiries
- Optionally create/link DPP records and verify trust/anchor status
- Predict waste category from uploaded image via backend proxy to model service

Recent key updates:
- Full frontend visual overhaul (spacing, typography, visual hierarchy, personalized look)
- Added `Metal` as a first-class category across backend + frontend logic
- Prediction architecture fixed to: **Frontend -> Backend -> Model service (port 8001)**
- Prediction fallback payload enabled when model is unreachable/unavailable
- Marketplace UX improvements:
  - Faster listing creation with prefill
  - One-click batch-to-marketplace listing action from dashboard
  - Better fallback autofill on `/marketplace/new` when no session draft exists

## High-level architecture

### Frontend
- Framework: Next.js 14 (App Router), React 18, TypeScript
- UI: Tailwind + custom UI primitives + MUI usage in selected pages
- Client API layer: `frontend/src/lib/api.ts`
- Local storage/session storage used for lightweight draft and batch state (`batch-store`)

### Backend
- Framework: FastAPI (Python)
- Entry point: `backend/main.py`
- Route modules in `backend/routes`
- Business logic in `backend/services`
- Pydantic models in `backend/models`
- In-memory/JSON-first demo-style persistence patterns (no mandatory DB setup)

### Model integration
- Model service expected externally (default `http://127.0.0.1:8001`)
- Backend `/predict` endpoint proxies uploaded image to model `/predict`
- Backend has host-variant retry (`127.0.0.1` <-> `localhost`)
- If proxy/model fails, backend returns deterministic fallback prediction

## Repository layout

```text
constructy-ai/
|-- backend/
|   |-- main.py
|   |-- routes/
|   |-- services/
|   |-- models/
|   |-- data/
|   |-- requirements.txt
|   |-- .env.example
|-- frontend/
|   |-- src/
|   |   |-- app/
|   |   |-- components/
|   |   |-- lib/
|   |-- package.json
|   |-- .env.example
|-- README.md
```

## Backend API map (current)

Core:
- `POST /classify` - AI/rule suggestion for subcategory + tags
- `POST /decide` - decision output with value + impact
- `POST /create-batch` - create batch record
- `POST /predict` - image prediction proxy (to model service) with fallback
- `GET /predict/health` - backend->model proxy health visibility

Marketplace:
- `POST /marketplace/listings` - create listing
- `GET /marketplace/listings` - list/filter listings
- `GET /marketplace/listings/{listing_id}` - listing detail
- `POST /marketplace/listings/{listing_id}/inquiry` - buyer inquiry
- `GET /marketplace/inquiries` - seller inquiry inbox
- `POST /marketplace/listings/{listing_id}/mark-sold` - mark sold
- `POST /marketplace/listings/{listing_id}/boost` - mock boost/ads

DPP + buyers:
- `POST /buyers/register`, `GET /buyers`
- `POST /dpp/register`
- `GET /dpp/batch/{batch_id}`
- `GET /dpp/verify/{dpp_id}`
- `POST /dpp/verify-qr`
- `POST /dpp/link-listing`

Legacy compatibility:
- `POST /analyze`
- `POST /recommend`
- `GET /recyclers`
- `GET /web3/ledger`, `GET /web3/verify/{tx_hash}`

## Environment variables

### Backend (`backend/.env`)
Use `backend/.env.example` as template.

Required/important keys:
- `ETH_RPC_URL`
- `ETH_PRIVATE_KEY`
- `ETH_CHAIN_ID` (default commonly `11155111` for Sepolia)
- `DPP_CONTRACT_ADDRESS`
- `ETH_EXPLORER_BASE_URL`
- `VERIFY_BASE_URL` (frontend verify page base URL)
- `MODEL_API_BASE_URL` (model service base URL, default `http://127.0.0.1:8001`)

### Frontend (`frontend/.env.local`)
Use `frontend/.env.example` as template.

Required:
- `NEXT_PUBLIC_API_BASE_URL` (usually `http://127.0.0.1:8000`)

## Run locally

### 1) Backend
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 2) Frontend
```bash
cd frontend
npm install
npm run dev
```

### 3) (Optional) Model service
Run your model API separately on port `8001` (or update `MODEL_API_BASE_URL`).

## Current data/logic notes

- Category model now includes:
  - `Concrete`
  - `Metal`
  - `Bricks-Masonry`
  - `Wood`
  - `Mixed`
  - `Other`
- Metal support has been propagated to:
  - Backend classification + decision economics/CO2/action logic
  - Frontend batch form options, filters, analysis typing, marketplace category views, and business model mappings
- Business logic intent:
  - Keep deterministic/rule-based outputs for MVP reliability
  - Use AI where it improves UX, with safe fallback behavior if model is unavailable

## UX state (frontend)

- Redesign done with improved spacing, typography hierarchy, and cleaner information density
- Buyer dashboard and marketplace/listing flows have updated visual and interaction polish
- Listing creation now favors prefilled values from prior batch analysis/drafts
- One-click listing path added from active batches for reduced friction

## AI handoff context (important)

If another AI is continuing work, assume:
- Frontend should call backend only for prediction (not model service directly)
- Backend owns model proxy behavior and fallback strategy
- No major core business-logic rewrite is desired; current direction is UX/flow optimization
- Keep compatibility with existing endpoints/types where possible
- Preserve category + DPP + marketplace linkage behavior when editing flows

## Security and ops notes

- Do not commit real private keys/secrets to version control.
- Rotate any sensitive keys that may have been exposed in local/shared contexts.
- For production, tighten CORS, authN/authZ, input constraints, and persistence strategy.
- Current setup is hackathon/demo-oriented and should be hardened before production.

## Quick troubleshooting

- `503` during prediction from frontend:
  - Confirm frontend points to backend (`NEXT_PUBLIC_API_BASE_URL`)
  - Confirm backend `MODEL_API_BASE_URL` is correct
  - Check `GET /predict/health`
- `Error loading ASGI app`:
  - Ensure backend started from correct directory
  - Verify dependencies installed from `requirements.txt`
- Listing prefill missing:
  - Check session/local storage draft state and active unlisted batches

## License

License not explicitly defined yet in this repository root. Add one before external distribution.
