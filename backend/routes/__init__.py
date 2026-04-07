# Routes package
from .analyze import router as analyze_router
from .recommendation import router as recommendation_router
from .recyclers import router as recyclers_router

__all__ = ["analyze_router", "recommendation_router", "recyclers_router"]
