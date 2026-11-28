"""
Recommendation routes for personalized farming recommendations.
"""
from fastapi import APIRouter, Depends
from agrimind.schemas.schemas import RecommendationRequest, RecommendationResponse
from agrimind.services.ai.openai_service import generate_recommendations

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.post("/", response_model=RecommendationResponse)
def get_recommendations(request: RecommendationRequest):
    """
    Get personalized farming recommendations based on location, crop type, season, and soil.
    """
    result = generate_recommendations(
        location=request.location or "Unknown",
        crop_type=request.crop_type or "Any",
        season=request.season or "Current",
        soil_type=request.soil_type or "Unknown"
    )

    return RecommendationResponse(
        crop_recommendations=result.get("crop_recommendations", []),
        planting_advice=result.get("planting_advice", ""),
        fertilizer_recommendations=result.get("fertilizer_recommendations", []),
        pest_alerts=result.get("pest_alerts", []),
        weather_based_advice=result.get("weather_based_advice", "")
    )
