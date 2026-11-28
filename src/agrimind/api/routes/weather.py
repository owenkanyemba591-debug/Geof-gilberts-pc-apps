"""
Weather routes for fetching weather data and farming recommendations.
"""
from fastapi import APIRouter, Depends, Query
from typing import Optional

from agrimind.services.weather_service import get_weather
from agrimind.schemas.schemas import WeatherRequest, WeatherResponse

router = APIRouter(prefix="/weather", tags=["Weather"])


@router.get("/", response_model=WeatherResponse)
async def get_weather_data(
    location: Optional[str] = Query(None, description="City name or location"),
    latitude: Optional[float] = Query(None, description="Latitude coordinate"),
    longitude: Optional[float] = Query(None, description="Longitude coordinate")
):
    """
    Get current weather and farming recommendations for a location.
    Provide either location name or lat/lon coordinates.
    """
    return await get_weather(location=location, latitude=latitude, longitude=longitude)


@router.post("/", response_model=WeatherResponse)
async def get_weather_data_post(request: WeatherRequest):
    """
    Get weather data using POST request with JSON body.
    """
    return await get_weather(
        location=request.location,
        latitude=request.latitude,
        longitude=request.longitude
    )
