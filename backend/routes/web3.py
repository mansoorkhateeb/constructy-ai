"""Web3 Routes - inspect and verify blockchain waste records."""
from fastapi import APIRouter

from services.blockchain import get_ledger, verify_transaction

router = APIRouter(prefix="/web3", tags=["Web3"])


@router.get("/ledger", summary="Get blockchain ledger")
async def web3_ledger() -> dict:
    return get_ledger()


@router.get("/verify/{tx_hash}", summary="Verify waste transaction")
async def web3_verify(tx_hash: str) -> dict:
    return verify_transaction(tx_hash)
