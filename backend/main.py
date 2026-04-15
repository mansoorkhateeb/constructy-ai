"""
Circular Intelligence Platform for Construction Waste
======================================================

A FastAPI-based Decision Intelligence Engine that:
1. Accepts construction waste data
2. Generates material fingerprints
3. Returns optimized recommendations for reuse, recycling, or disposal
4. Provides optimal routing to recycling facilities

Run with: uvicorn main:app --reload
"""

import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.analyze import router as analyze_router
from routes.recommendation import router as recommendation_router
from routes.recyclers import router as recyclers_router
from routes.web3 import router as web3_router
from routes.classify import router as classify_router
from routes.decide import router as decide_router
from routes.batch import router as batch_router
from routes.marketplace import router as marketplace_router
from routes.dpp import router as dpp_router
from routes.buyers import router as buyers_router
from routes.predict import router as predict_router
from routes.cpcb import router as cpcb_router, otp_router
from routes.audit import router as audit_router

try:
    from dotenv import load_dotenv
except Exception:  # pragma: no cover
    load_dotenv = None

if load_dotenv is not None:
    backend_dir = Path(__file__).resolve().parent
    load_dotenv(backend_dir / ".env")
    load_dotenv(backend_dir.parent / ".env")


# Initialize FastAPI application
app = FastAPI(
    title="Technotsav - Construction Waste Management",
    description="""
    ## Realistic CDW Decision Engine
    
    Updated for final realistic MVP - Caveat fixes applied
    
    This platform helps construction & demolition waste handlers classify
    materials and receive rule-based recommendations with economic values.
    
    ### NEW Endpoints (Final MVP)
    - **POST /classify**: Get AI suggestion for material subcategory (CDW-Seg)
    - **POST /decide**: Get decision (Reuse/Recycle/Dispose) with ₹ value
    - **POST /create-batch**: Create batch record with QR + optional blockchain
    
    ### LEGACY Endpoints (backwards compatibility)
    - **POST /analyze**: Material fingerprinting (deprecated)
    - **POST /recommend**: Full recommendation (deprecated)
    - **GET /recyclers**: Facility list (deprecated)
    - **GET /web3/ledger**: Blockchain ledger (optional)
    """,
    version="2.0.0",
    contact={
        "name": "Technotsav Team",
        "email": "team@technotsav.dev"
    },
    license_info={
        "name": "MIT License"
    }
)

# Configure CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Include NEW routers (Final MVP)
app.include_router(classify_router)
app.include_router(decide_router)
app.include_router(batch_router)
app.include_router(marketplace_router)
app.include_router(dpp_router)
app.include_router(buyers_router)
app.include_router(predict_router)
app.include_router(cpcb_router)
app.include_router(otp_router)
app.include_router(audit_router)

# Include LEGACY routers (backwards compatibility)
app.include_router(analyze_router)
app.include_router(recommendation_router)
app.include_router(recyclers_router)
app.include_router(web3_router)


@app.get("/", tags=["Root"])
async def root():
    """
    Root endpoint - API welcome message.
    """
    return {
        "message": "Welcome to Circular Intelligence Platform",
        "version": "2.0.0",
        "description": "Construction Waste Decision Intelligence Engine",
        "endpoints": {
            "classify": "/classify - AI suggestion only",
            "decide": "/decide - Rule-based decision with value",
            "create_batch": "/create-batch - Create batch with QR and optional blockchain",
            "predict": "/predict - Upload image for OpenCLIP category + tags",
            "cpcb": "/cpcb/generate-manifest - Generate CPCB manifest PDF + JSON",
            "audit_trail": "/audit-trail/{batch_id} - Compliance action history",
            "marketplace": "/marketplace/listings - OLX mode listings",
            "dpp": "/dpp/register - Mock DPP record for compliance mode",
            "analyze": "/analyze - Analyze waste material",
            "recommend": "/recommend - Get handling recommendations",
            "recyclers": "/recyclers - List recycling facilities",
            "health": "/health - Health check",
            "docs": "/docs - Interactive API documentation"
        }
    }


@app.get("/health", tags=["Health"])
async def health_check():
    """
    Health check endpoint.
    Returns service status and basic information.
    """
    return {
        "status": "healthy",
        "service": "Technotsav CDW Platform",
        "version": "2.0.0"
    }


# Application startup event
@app.on_event("startup")
async def startup_event():
    """
    Initialize resources on application startup.
    """
    # Pre-load recyclers data
    from services.routing import load_recyclers
    recyclers = load_recyclers()
    eth_ready = all(
        bool(os.getenv(k))
        for k in ("ETH_RPC_URL", "ETH_PRIVATE_KEY", "DPP_CONTRACT_ADDRESS")
    )
    missing = [
        k for k in ("ETH_RPC_URL", "ETH_PRIVATE_KEY", "DPP_CONTRACT_ADDRESS")
        if not os.getenv(k)
    ]
    print(f"✓ Loaded {len(recyclers)} recycling facilities")
    print(f"✓ Ethereum DPP config ready: {eth_ready}")
    if missing:
        print(f"⚠ Missing Ethereum env vars: {', '.join(missing)}")
    print("✓ Circular Intelligence Platform is ready!")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
