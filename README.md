# 🏗️ Constructy AI — Construction Waste Intelligence Platform

> Turn construction & demolition (C&D) waste into value: identify it from a photo, decide whether to reuse, recycle or dispose, track every batch, and sell recovered material on a built-in marketplace — with optional blockchain-anchored Digital Product Passports.

Construction and demolition generate huge volumes of waste that mostly end up in landfill. Constructy AI gives contractors and recyclers one place to **classify waste**, get an **action decision with economic value and CO₂ impact**, **track batches end-to-end**, and **connect sellers with buyers** — while producing a verifiable compliance trail.

<p align="left">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-14-black?logo=next.js">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white">
  <img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-CSS-06B6D4?logo=tailwindcss&logoColor=white">
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white">
  <img alt="Ethereum" src="https://img.shields.io/badge/Ethereum-Sepolia-3C3C3D?logo=ethereum">
</p>

---

## ✨ Features

| | Feature | Description |
|---|---|---|
| 📸 | **Image-based classification** | Upload a photo of waste → AI model predicts the category (proxied through the backend, with a safe fallback if the model is offline) |
| 🧠 | **Decision engine** | Rule-based Reuse / Recycle / Dispose recommendation with estimated **economic value** and **CO₂ impact** |
| 📦 | **Batch lifecycle tracking** | Create batches with category, sub-category, quality signals and compliance metadata; full audit trail |
| 🛒 | **Marketplace** | One-click listing from a batch, buyer registration, inquiries inbox, mark-as-sold, listing boosts |
| 🪪 | **Digital Product Passport (DPP)** | Register DPPs for batches, link them to listings, verify via ID or QR code |
| ⛓️ | **Blockchain anchoring** | Optionally anchor DPP records on Ethereum (Sepolia) for tamper-evident verification |
| 📋 | **Compliance** | CPCB-style manifests and contractor verification |
| ♻️ | **Recycler routing** | Find suitable recyclers for a batch |
| 👥 | **Seller & buyer dashboards** | Separate views for listing material and sourcing it |

**Waste categories:** Concrete · Metal · Bricks/Masonry · Wood · Mixed · Other

## 🏗️ Architecture

```mermaid
flowchart LR
    U[User] --> F[Next.js frontend<br/>:3000]
    F -- REST --> B[FastAPI backend<br/>:8000]
    B -- image proxy --> M[Model service<br/>:8001]
    B --> J[(JSON data store<br/>backend/data)]
    B -. optional .-> E[Ethereum Sepolia<br/>DPP contract]
    V[Verify page / QR] --> B
```

- The frontend **only talks to the backend**; the backend owns the model proxy and falls back to a deterministic prediction if the model service is unreachable.
- Persistence is JSON-file based for easy demo setup — no database required.

## 🛠️ Tech Stack

**Frontend** — Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI primitives, MUI (selected pages), Framer Motion, Lucide icons
**Backend** — FastAPI, Pydantic, Uvicorn; services for classification, decisioning, marketplace, DPP, CPCB compliance, audit trail and Ethereum anchoring
**Blockchain** — Ethereum Sepolia (optional)

## 📁 Project Structure

```
constructy-ai/
├── backend/
│   ├── main.py              # FastAPI entry point
│   ├── routes/              # classify, decide, batch, predict, marketplace, buyers, dpp, cpcb, audit, recyclers, web3…
│   ├── services/            # decision_engine, classification, marketplace, dpp, ethereum_dpp, blockchain, routing…
│   ├── models/waste.py      # Pydantic models
│   ├── data/                # JSON stores (batches, listings, DPPs, audit trail…)
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── src/app/
    │   ├── dashboard/       # overview, seller, buyer, new-batch
    │   ├── analysis/        # classification + decision results
    │   ├── batch/           # batch details
    │   ├── marketplace/     # browse, new listing, listing detail
    │   ├── compliance/      # compliance & manifests
    │   ├── verify/          # DPP verification (by ID / QR)
    │   ├── routes/          # recycler routing
    │   └── business-model/
    ├── src/lib/api.ts       # API client
    └── .env.example
```

## 🚀 Getting Started

**Prerequisites:** Node.js 18+, Python 3.10+

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows
# source .venv/bin/activate       # macOS / Linux
pip install -r requirements.txt
cp .env.example .env              # fill in values (blockchain keys optional)
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API docs: **http://localhost:8000/docs**

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3000**.

### 3. Model service (optional)

Run your image-classification API on port **8001** (exposing `POST /predict`), or point `MODEL_API_BASE_URL` elsewhere. Without it, the backend returns fallback predictions so the app still works end-to-end.

## 🔑 Environment Variables

**`backend/.env`**

| Variable | Required | Description |
|---|---|---|
| `MODEL_API_BASE_URL` | – | Model service URL (default `http://127.0.0.1:8001`) |
| `VERIFY_BASE_URL` | – | Base URL of the frontend verify page (used in QR codes) |
| `ETH_RPC_URL` | for anchoring | Sepolia RPC endpoint |
| `ETH_PRIVATE_KEY` | for anchoring | Wallet private key used to anchor DPPs — **never commit this** |
| `ETH_CHAIN_ID` | for anchoring | `11155111` for Sepolia |
| `DPP_CONTRACT_ADDRESS` | for anchoring | Deployed DPP contract address |
| `ETH_EXPLORER_BASE_URL` | – | Block-explorer base URL for transaction links |

**`frontend/.env.local`**

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Backend URL, e.g. `http://127.0.0.1:8000` |
| `NEXT_PUBLIC_EXPLORER_TX_BASE` | *(optional)* Explorer URL prefix for transaction links |

## 📡 API Reference

<details>
<summary><b>Core</b></summary>

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/classify` | Suggest sub-category and tags |
| `POST` | `/decide` | Reuse / Recycle / Dispose decision with value and CO₂ impact |
| `POST` | `/create-batch` | Create a batch record |
| `POST` | `/predict` | Image prediction (proxied to model service, with fallback) |
| `GET` | `/predict/health` | Backend → model connectivity |

</details>

<details>
<summary><b>Marketplace</b></summary>

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/marketplace/listings` | Create listing |
| `GET` | `/marketplace/listings` | List / filter listings |
| `GET` | `/marketplace/listings/{listing_id}` | Listing detail |
| `POST` | `/marketplace/listings/{listing_id}/inquiry` | Buyer inquiry |
| `GET` | `/marketplace/inquiries` | Seller inquiry inbox |
| `POST` | `/marketplace/listings/{listing_id}/mark-sold` | Mark as sold |
| `POST` | `/marketplace/listings/{listing_id}/boost` | Boost listing (mock) |

</details>

<details>
<summary><b>Buyers & Digital Product Passports</b></summary>

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/buyers/register` | Register a buyer |
| `GET` | `/buyers` | List buyers |
| `POST` | `/dpp/register` | Create a DPP for a batch |
| `GET` | `/dpp/batch/{batch_id}` | DPP for a batch |
| `GET` | `/dpp/verify/{dpp_id}` | Verify a DPP (incl. on-chain anchor) |
| `POST` | `/dpp/verify-qr` | Verify from QR payload |
| `POST` | `/dpp/link-listing` | Link a DPP to a marketplace listing |

</details>

<details>
<summary><b>Legacy / misc</b></summary>

`POST /analyze` · `POST /recommend` · `GET /recyclers` · `GET /web3/ledger` · `GET /web3/verify/{tx_hash}`

</details>

## 🩺 Troubleshooting

| Symptom | Fix |
|---|---|
| `503` when predicting | Check `NEXT_PUBLIC_API_BASE_URL` points to the backend, `MODEL_API_BASE_URL` is correct, and `GET /predict/health` |
| `Error loading ASGI app` | Start uvicorn from inside `backend/` and install `requirements.txt` |
| Listing form not prefilled | Prefill comes from session/local-storage drafts — create or analyse a batch first |

## ⚠️ Status

This is a hackathon MVP. Before production use: add authentication/authorisation, tighten CORS and input validation, and replace JSON-file storage with a database.

## 👥 Credits

Built at **Technotsav 2026**.
