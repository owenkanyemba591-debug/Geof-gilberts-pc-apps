"""
Market price service for fetching and analyzing crop market prices.
"""
from datetime import datetime, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from agrimind.models.models import MarketPrice
from agrimind.schemas.schemas import MarketPriceResponse, MarketPriceTrend


def get_market_prices(db: Session, crop: Optional[str] = None,
                      market: Optional[str] = None,
                      limit: int = 50) -> List[MarketPriceResponse]:
    """Get market prices with optional filters."""
    query = db.query(MarketPrice)

    if crop:
        query = query.filter(MarketPrice.crop_name.ilike(f"%{crop}%"))
    if market:
        query = query.filter(MarketPrice.market_name.ilike(f"%{market}%"))

    query = query.order_by(MarketPrice.price_date.desc()).limit(limit)

    prices = query.all()
    return [
        MarketPriceResponse(
            id=p.id,
            crop_name=p.crop_name,
            market_name=p.market_name,
            location=p.location,
            price_per_unit=p.price_per_unit,
            unit=p.unit,
            currency=p.currency,
            price_date=p.price_date,
            trend=p.trend,
            source=p.source,
            created_at=p.created_at
        )
        for p in prices
    ]


def get_price_trends(db: Session, crop: str, market: Optional[str] = None) -> List[MarketPriceTrend]:
    """Get price trends for a specific crop."""
    prices = db.query(MarketPrice).filter(
        MarketPrice.crop_name.ilike(f"%{crop}%")
    )

    if market:
        prices = prices.filter(MarketPrice.market_name.ilike(f"%{market}%"))

    prices = prices.order_by(MarketPrice.price_date.desc()).limit(30).all()

    trends = []
    for i in range(len(prices) - 1):
        current = prices[i]
        previous = prices[i + 1]

        change = ((current.price_per_unit - previous.price_per_unit) / previous.price_per_unit) * 100 if previous.price_per_unit else 0

        trend = "up" if change > 2 else "down" if change < -2 else "stable"

        recommendation = ""
        if trend == "up":
            recommendation = f"Prices for {crop} are rising. Consider selling now for better returns."
        elif trend == "down":
            recommendation = f"Prices for {crop} are declining. Consider holding if storage is available."
        else:
            recommendation = f"Prices for {crop} are stable. Normal selling conditions."

        trends.append(MarketPriceTrend(
            crop_name=current.crop_name,
            market_name=current.market_name,
            current_price=current.price_per_unit,
            previous_price=previous.price_per_unit,
            change_percent=round(change, 2),
            trend=trend,
            recommendation=recommendation
        ))

    return trends


def add_market_price(db: Session, price: MarketPrice) -> MarketPrice:
    """Add a new market price record."""
    db.add(price)
    db.commit()
    db.refresh(price)
    return price


def get_popular_crops(db: Session) -> List[dict]:
    """Get the most commonly traded crops."""
    results = (
        db.query(
            MarketPrice.crop_name,
            func.count(MarketPrice.id).label("count"),
            func.avg(MarketPrice.price_per_unit).label("avg_price")
        )
        .group_by(MarketPrice.crop_name)
        .order_by(func.count(MarketPrice.id).desc())
        .limit(10)
        .all()
    )

    return [
        {
            "crop_name": r.crop_name,
            "listing_count": r.count,
            "average_price": round(r.avg_price, 2)
        }
        for r in results
    ]


def seed_market_prices(db: Session):
    """Seed the database with sample market prices."""
    # Check if already seeded
    existing = db.query(MarketPrice).first()
    if existing:
        return

    sample_prices = [
        # Maize prices
        {"crop_name": "Maize", "market_name": "Nairobi CBD", "location": "Nairobi, Kenya",
         "price_per_unit": 35.0, "unit": "kg", "currency": "KES", "trend": "stable"},
        {"crop_name": "Maize", "market_name": "Mombasa", "location": "Mombasa, Kenya",
         "price_per_unit": 38.0, "unit": "kg", "currency": "KES", "trend": "up"},
        {"crop_name": "Maize", "market_name": "Kisumu", "location": "Kisumu, Kenya",
         "price_per_unit": 33.0, "unit": "kg", "currency": "KES", "trend": "down"},

        # Tomato prices
        {"crop_name": "Tomatoes", "market_name": "Nairobi CBD", "location": "Nairobi, Kenya",
         "price_per_unit": 45.0, "unit": "kg", "currency": "KES", "trend": "up"},
        {"crop_name": "Tomatoes", "market_name": "Nakuru", "location": "Nakuru, Kenya",
         "price_per_unit": 40.0, "unit": "kg", "currency": "KES", "trend": "stable"},

        # Wheat prices
        {"crop_name": "Wheat", "market_name": "Eldoret", "location": "Eldoret, Kenya",
         "price_per_unit": 30.0, "unit": "kg", "currency": "KES", "trend": "stable"},

        # Rice prices
        {"crop_name": "Rice", "market_name": "Nairobi CBD", "location": "Nairobi, Kenya",
         "price_per_unit": 120.0, "unit": "kg", "currency": "KES", "trend": "up"},

        # Beans prices
        {"crop_name": "Beans", "market_name": "Nairobi CBD", "location": "Nairobi, Kenya",
         "price_per_unit": 250.0, "unit": "kg", "currency": "KES", "trend": "stable"},

        # Potatoes
        {"crop_name": "Potatoes", "market_name": "Nakuru", "location": "Nakuru, Kenya",
         "price_per_unit": 25.0, "unit": "kg", "currency": "KES", "trend": "down"},

        # Onions
        {"crop_name": "Onions", "market_name": "Garissa", "location": "Garissa, Kenya",
         "price_per_unit": 30.0, "unit": "kg", "currency": "KES", "trend": "up"},

        # Cassava
        {"crop_name": "Cassava", "market_name": "Kisumu", "location": "Kisumu, Kenya",
         "price_per_unit": 15.0, "unit": "kg", "currency": "KES", "trend": "stable"},

        # Cowpeas
        {"crop_name": "Cowpeas", "market_name": "Nairobi CBD", "location": "Nairobi, Kenya",
         "price_per_unit": 200.0, "unit": "kg", "currency": "KES", "trend": "up"},
    ]

    now = datetime.now()
    for i, price_data in enumerate(sample_prices):
        price = MarketPrice(
            **price_data,
            price_date=now - timedelta(days=i % 7),
            source="AgriMind Market Data"
        )
        db.add(price)

    db.commit()
