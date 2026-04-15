"""Buyer registry routes."""
from typing import Optional

from fastapi import APIRouter, Query

from models.waste import BuyerRegisterRequest, BuyerProfile, BuyerListResponse
from services.buyers import register_buyer, list_buyers

router = APIRouter(prefix="/buyers", tags=["Buyers"])


@router.post("/register", response_model=BuyerProfile, summary="Register buyer profile")
async def register(payload: BuyerRegisterRequest) -> BuyerProfile:
    return register_buyer(payload)


@router.get("", response_model=BuyerListResponse, summary="Get registered buyers")
async def list_registered_buyers(location: Optional[str] = Query(None)) -> BuyerListResponse:
    rows = list_buyers(location=location)
    return BuyerListResponse(count=len(rows), buyers=rows)
