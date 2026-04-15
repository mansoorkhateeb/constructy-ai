# Circular Intelligence Platform for Construction Waste

A FastAPI backend for decision intelligence on construction waste: material fingerprinting, recommendations, and routing to recyclers.

## 🚀 Quick Start

```bash
# 1. Clone/download the repo and enter backend folder
cd backend

# 2. Create all files (if missing)
python bootstrap.py

# 3. Install dependencies
pip install -r requirements.txt

# 4. Run the server
uvicorn main:app --reload
```

## 📦 Project Structure
```
backend/
├── main.py              # FastAPI app entry point
├── requirements.txt     # Dependencies
├── bootstrap.py         # Creates all files/folders
├── models/              # Pydantic models
├── routes/              # API endpoints
├── services/            # Business logic
├── data/
│   └── recyclers.json   # Recycler facilities
```

## 🔌 API Endpoints
- `POST /classify` — AI suggestion only (subcategory + tags)
- `POST /decide` — Rule-based decision + value + nearby buyers
- `POST /create-batch` — Batch record + QR pointer + DPP creation
- `POST /buyers/register` — Register or update buyer profile
- `GET /buyers` — List registered buyers
- `POST /dpp/register` — Register/anchor DPP
- `POST /dpp/link-listing` — Link existing DPP to marketplace listing
- `GET /dpp/verify/{dpp_id}` — Verify DPP trust status
- `POST /analyze` — Legacy material fingerprint (deprecated)
- `POST /recommend` — Legacy full recommendation (deprecated)
- `GET /recyclers` — List recyclers
- `GET /health` — Health check
- `GET /docs` — Swagger UI

## 🧬 Features
- Material fingerprinting (purity, contamination, reuse potential)
- Rule-based recommendations (reuse/recycle/dispose)
- Routing to best recycler (cost, efficiency, location)
- Impact metrics (estimated value, CO2 savings)

## 📝 Example Input
```json
{
  "type": "Concrete",
  "quantity": 50,
  "condition": "Good",
  "location": "Mumbai"
}
```

## 🧪 Tech Stack
- Python, FastAPI, Pydantic
- No database (in-memory/JSON data)

## ⚠️ Notes
- Updated for final realistic MVP - Caveat fixes applied
- AI suggestion endpoint is PyTorch-ready with deterministic fallback.
- Compliance blockchain write is optional and only used when compliance mode is enabled.
- For hackathon/demo use — extend as needed.

## 🔐 Ethereum (Sepolia) configuration
Set these environment variables in backend runtime:

- `ETH_RPC_URL`
- `ETH_PRIVATE_KEY`
- `ETH_CHAIN_ID` (default: `11155111`)
- `DPP_CONTRACT_ADDRESS`
- `VERIFY_BASE_URL` (e.g. `http://localhost:3000`)

You can start from `backend\.env.example` by copying it to `backend\.env`.

If Ethereum config is unavailable, DPP records are still created with `pending_config` verification status so batch flow is not blocked.  
`GET /dpp/verify/{dpp_id}` now includes `missing_fields` to show exactly what must be configured.
