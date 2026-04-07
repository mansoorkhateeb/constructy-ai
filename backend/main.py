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

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.analyze import router as analyze_router
from routes.recommendation import router as recommendation_router
from routes.recyclers import router as recyclers_router


# Initialize FastAPI application
app = FastAPI(
    title="Circular Intelligence Platform",
    description="""
    ## Construction Waste Decision Intelligence Engine
    
    This platform analyzes construction waste materials and provides:
    
    - **Material Fingerprinting**: Assess purity, contamination, and reuse potential
    - **Smart Recommendations**: Get optimal handling actions (reuse/recycle/dispose)
    - **Route Optimization**: Find the best recycling facilities based on location and efficiency
    - **Impact Metrics**: Estimate recovery value and CO2 savings
    
    ### Supported Materials
    - Concrete
    - Steel
    - Wood
    - Brick
    """,
    version="1.0.0",
    contact={
        "name": "Hackathon Team",
        "email": "team@hackathon.dev"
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


# Include routers
app.include_router(analyze_router)
app.include_router(recommendation_router)
app.include_router(recyclers_router)


@app.get("/", tags=["Root"])
async def root():
    """
    Root endpoint - API welcome message.
    """
    return {
        "message": "Welcome to Circular Intelligence Platform",
        "version": "1.0.0",
        "description": "Construction Waste Decision Intelligence Engine",
        "endpoints": {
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
        "service": "Circular Intelligence Platform",
        "version": "1.0.0"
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
    print(f"✓ Loaded {len(recyclers)} recycling facilities")
    print("✓ Circular Intelligence Platform is ready!")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
