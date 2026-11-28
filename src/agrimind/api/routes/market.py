"""
Market price routes for crop price data and trends.
"""
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from agrimind.database.connection import get_db
from agrimind.services.market_service import (
    get_market_prices, get_price_trends, get_popular_crops, seed_market_prices
)
from agrimind.schemas.schemas import MarketPriceResponse, MarketPriceTrend

router = APIRouter(prefix="/market", tags=["Market Prices"])


@router.get("/", response_model=List[MarketPriceResponse])
def list_market_prices(
    crop: Optional[str] = Query(None, description="Filter by crop name"),
    market: Optional[str] = Query(None, description="Filter by market name"),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db)
):
    """Get current market prices with optional filters."""
    return get_market_prices(db, crop=crop, market=market, limit=limit)


@router.get("/trends", response_model=List[MarketPriceTrend])
def get_trends(
    crop: str = Query(..., description="Crop name"),
    market: Optional[str] = Query(None, description="Market name"),
    db: Session = Depends(get_db)
):
    """Get price trends for a specific crop."""
    return get_price_trends(db, crop=crop, market=market)


@router.get("/popular")
def get_popular():
    """Get the most commonly traded crops."""
    from agrimind.database.connection import SessionLocal
    db = SessionLocal()
    try:
        return get_popular_crops(db)
    finally:
        db.close()


@router.post("/seed")
def seed_data(db: Session = Depends(get_db)):
    """Seed the database with sample market prices."""
    seed_market_prices(db)
    return {"message": "Market prices seeded successfully"}


@router.get("/dashboard")
def get_dashboard(db: Session = Depends(get_db)):
    """Get market dashboard data with summary statistics."""
    prices = get_market_prices(db, limit=20)
    popular = get_popular_crops(db)

    return {
        "latest_prices": prices,
        "popular_crops": popular,
        "summary": {
            "total_listings": len(prices),
            "crops_tracked": len(set(p.crop_name for p in prices)),
            "markets_tracked": len(set(p.market_name for p in prices)),
        }
    }
