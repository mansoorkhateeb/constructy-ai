"""Marketplace routes - OLX mode listings."""
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from models.waste import (
    MarketplaceCreateRequest,
    MarketplaceListing,
    MarketplaceListResponse,
    MarketplaceInquiryRequest,
    MarketplaceInquiryResponse,
    MarketplaceInquiryListResponse,
    MarketplaceInquiry,
    ListingStatusResponse,
    ListingBoostRequest,
    ListingBoostResponse,
)
from services.marketplace import create_listing, list_listings, get_listing, add_inquiry, mark_sold, list_inquiries, boost_listing
from services.batch_registry import get_batch_record


router = APIRouter(prefix="/marketplace", tags=["Marketplace"])


@router.post("/listings", response_model=MarketplaceListing, summary="Create marketplace listing")
async def create_marketplace_listing(payload: MarketplaceCreateRequest) -> MarketplaceListing:
    # Updated for final realistic MVP - Caveat fixes applied
    if payload.verification_status is None:
        batch = get_batch_record(payload.batch_id)
        if batch and batch.get("verification_status"):
            payload = payload.model_copy(update={"verification_status": batch.get("verification_status")})
    return create_listing(payload)


@router.get("/listings", response_model=MarketplaceListResponse, summary="Get marketplace listings")
async def get_marketplace_listings(
    category: Optional[str] = Query(None),
    location: Optional[str] = Query(None),
    include_inactive: bool = Query(False),
    seller_phone: Optional[str] = Query(None),
) -> MarketplaceListResponse:
    rows = list_listings(
        category=category,
        location=location,
        include_inactive=include_inactive,
        seller_phone=seller_phone,
    )
    return MarketplaceListResponse(count=len(rows), listings=rows)


@router.get("/listings/{listing_id}", response_model=MarketplaceListing, summary="Get listing detail")
async def get_marketplace_listing(listing_id: str) -> MarketplaceListing:
    listing = get_listing(listing_id)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    return listing


@router.post("/listings/{listing_id}/inquiry", response_model=MarketplaceInquiryResponse, summary="Create inquiry")
async def create_inquiry(listing_id: str, payload: MarketplaceInquiryRequest) -> MarketplaceInquiryResponse:
    listing = get_listing(listing_id)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    inquiry = add_inquiry(
        listing_id=listing_id,
        buyer_name=payload.buyer_name,
        buyer_phone=payload.buyer_phone,
        message=payload.message,
    )
    return MarketplaceInquiryResponse(
        listing_id=listing_id,
        status="received",
        contact_phone=listing.seller_phone,
        inquiry_id=str(inquiry.get("inquiry_id")),
        created_at=str(inquiry.get("created_at")),
        response_message=f"Seller response: Received your inquiry. Contact {listing.seller_phone} to proceed.",
    )


@router.get("/inquiries", response_model=MarketplaceInquiryListResponse, summary="Get inquiries")
async def get_inquiries(
    listing_id: Optional[str] = Query(None),
    seller_phone: Optional[str] = Query(None),
    buyer_phone: Optional[str] = Query(None),
) -> MarketplaceInquiryListResponse:
    rows = [MarketplaceInquiry(**x) for x in list_inquiries(listing_id=listing_id, seller_phone=seller_phone, buyer_phone=buyer_phone)]
    return MarketplaceInquiryListResponse(count=len(rows), inquiries=rows)


@router.post("/listings/{listing_id}/mark-sold", response_model=ListingStatusResponse, summary="Mark listing sold")
async def mark_listing_sold(listing_id: str) -> ListingStatusResponse:
    listing = mark_sold(listing_id)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    return ListingStatusResponse(listing_id=listing_id, status=listing.status)


@router.post("/listings/{listing_id}/boost", response_model=ListingBoostResponse, summary="Boost listing (mock ads)")
async def boost_listing_route(listing_id: str, payload: ListingBoostRequest) -> ListingBoostResponse:
    listing = boost_listing(listing_id=listing_id, days=payload.days, fee_inr=payload.fee_inr)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    return ListingBoostResponse(
        listing_id=listing_id,
        status=listing.status,
        is_boosted=listing.is_boosted,
        boost_expires_at=listing.boost_expires_at or "",
        boost_fee_inr=listing.boost_fee_inr or payload.fee_inr,
        plan=payload.plan,
    )

