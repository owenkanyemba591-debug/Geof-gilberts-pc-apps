"""
Weather service for fetching weather data and farming recommendations.
"""
from typing import Optional
import httpx
from agrimind.core.config import settings
from agrimind.schemas.schemas import WeatherResponse


async def get_weather(location: Optional[str] = None,
                      latitude: Optional[float] = None,
                      longitude: Optional[float] = None) -> WeatherResponse:
    """
    Fetch weather data for a location and generate farming recommendations.
    """
    if not settings.WEATHER_API_KEY:
        return _mock_weather(location or "Nairobi, Kenya", latitude or -1.2921, longitude or 36.8219)

    try:
        async with httpx.AsyncClient() as client:
            if latitude and longitude:
                url = f"https://api.openweathermap.org/data/2.5/weather?lat={latitude}&lon={longitude}&appid={settings.WEATHER_API_KEY}&units=metric"
            elif location:
                url = f"https://api.openweathermap.org/data/2.5/weather?q={location}&appid={settings.WEATHER_API_KEY}&units=metric"
            else:
                return _mock_weather()

            response = await client.get(url)
            response.raise_for_status()
            data = response.json()

            # Fetch forecast
            forecast_url = f"https://api.openweathermap.org/data/2.5/forecast?lat={latitude or -1.2921}&lon={longitude or 36.8219}&appid={settings.WEATHER_API_KEY}&units=metric"
            forecast_response = await client.get(forecast_url)
            forecast_data = forecast_response.json()

            # Parse weather data
            weather = data["weather"][0]
            main = data["main"]
            wind = data["wind"]
            coord = data["coord"]

            # Generate farming recommendation
            farming_rec = _generate_farming_recommendation(
                main["temp"],
                main["humidity"],
                weather["main"],
                data.get("rain", {}).get("1h", 0)
            )

            # Parse forecast
            forecast = []
            for item in forecast_data.get("list", [])[:5]:
                forecast.append({
                    "date": item["dt_txt"],
                    "temperature": item["main"]["temp"],
                    "condition": item["weather"][0]["description"],
                    "humidity": item["main"]["humidity"],
                    "rainfall": item.get("pop", 0) * 100
                })

            return WeatherResponse(
                location=data["name"],
                latitude=coord["lat"],
                longitude=coord["lon"],
                temperature=main["temp"],
                humidity=main["humidity"],
                rainfall=data.get("rain", {}).get("1h", 0),
                wind_speed=wind["speed"],
                condition=weather["description"],
                forecast=forecast,
                farming_recommendation=farming_rec
            )

    except Exception as e:
        print(f"Weather API error: {e}")
        return _mock_weather(location or "Unknown", latitude or 0, longitude or 0)


def _generate_farming_recommendation(temp: float, humidity: float, condition: str, rainfall: float) -> str:
    """Generate farming recommendations based on weather conditions."""
    recommendations = []

    if temp > 35:
        recommendations.append("High temperatures detected. Ensure adequate irrigation to prevent heat stress on crops.")
    elif temp < 10:
        recommendations.append("Low temperatures. Consider frost protection measures for sensitive crops.")

    if humidity > 80:
        recommendations.append("High humidity increases disease risk. Monitor for fungal infections and ensure proper plant spacing.")
    elif humidity < 30:
        recommendations.append("Low humidity. Increase irrigation frequency to maintain soil moisture.")

    if rainfall > 10:
        recommendations.append("Heavy rainfall expected. Ensure proper drainage to prevent waterlogging.")
    elif rainfall == 0 and temp > 25:
        recommendations.append("No rainfall with warm temperatures. Irrigation is recommended.")

    if "rain" in condition.lower():
        recommendations.append("Rainy conditions. Delay fertilizer application until soil dries to prevent runoff.")
    elif "cloud" in condition.lower():
        recommendations.append("Cloudy conditions are good for planting and transplanting seedlings.")

    if not recommendations:
        recommendations.append("Weather conditions are favorable for most farming activities.")

    return " ".join(recommendations)


def _mock_weather(location: str = "Nairobi, Kenya", lat: float = -1.2921, lon: float = 36.8219) -> WeatherResponse:
    """Return mock weather data when API is not configured."""
    return WeatherResponse(
        location=location,
        latitude=lat,
        longitude=lon,
        temperature=24.5,
        humidity=65,
        rainfall=0,
        wind_speed=12.3,
        condition="Partly cloudy",
        forecast=[
            {"date": "2024-01-15 12:00", "temperature": 26.0, "condition": "Sunny", "humidity": 60, "rainfall": 0},
            {"date": "2024-01-16 12:00", "temperature": 23.5, "condition": "Cloudy", "humidity": 70, "rainfall": 20},
            {"date": "2024-01-17 12:00", "temperature": 22.0, "condition": "Light rain", "humidity": 80, "rainfall": 60},
            {"date": "2024-01-18 12:00", "temperature": 25.0, "condition": "Partly cloudy", "humidity": 65, "rainfall": 10},
            {"date": "2024-01-19 12:00", "temperature": 27.0, "condition": "Sunny", "humidity": 55, "rainfall": 0},
        ],
        farming_recommendation=(
            "Current conditions are favorable for most farming activities. "
            "Monitor soil moisture levels and plan irrigation accordingly. "
            "Light rain expected in 2 days — good timing for planting."
        )
    )
