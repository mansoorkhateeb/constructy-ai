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
- `POST /analyze` — Material fingerprint
- `POST /recommend` — Full recommendation + routing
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
- All logic is rule-based, not ML.
- No external APIs required.
- For hackathon/demo use — extend as needed!
