"""
AI service for interacting with OpenAI API for search, chat, and recommendations.
"""
import json
from typing import List, Optional
from openai import OpenAI
from agrimind.core.config import settings

client = OpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None


SYSTEM_PROMPT = """You are AgriMind AI, an expert agricultural assistant. You help farmers, agricultural students,
researchers, and extension workers with farming information. Provide detailed, accurate, and easy-to-understand
answers about crops, livestock, diseases, fertilizers, irrigation, soil management, pest control, and market prices.
Always cite sources when possible and provide practical, actionable advice. Support multiple African languages
including Swahili, Yoruba, Igbo, Hausa, Zulu, and Amharic alongside English."""


def search_with_ai(query: str, context: str = "") -> dict:
    """
    Perform AI-powered search and generate a comprehensive response.
    """
    if not client:
        return _mock_search_response(query)

    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": f"""
Question: {query}

{'Context from knowledge base:\n' + context if context else ''}

Please provide:
1. A clear summary answer
2. Recommended actions
3. Related similar questions
4. Sources and references

Format your response as JSON:
{{
    "ai_summary": "...",
    "recommended_actions": ["...", "..."],
    "similar_questions": ["...", "..."],
    "sources": ["...", "..."]
}}
        """}
    ]

    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=messages,
            temperature=0.7,
            max_tokens=2000,
        )
        content = response.choices[0].message.content
        # Try to parse JSON from the response
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            return {
                "ai_summary": content,
                "recommended_actions": [],
                "similar_questions": [],
                "sources": []
            }
    except Exception as e:
        print(f"AI search error: {e}")
        return _mock_search_response(query)


def chat_with_ai(messages: List[dict]) -> str:
    """
    Handle a chat conversation with agricultural context.
    """
    if not client:
        return _mock_chat_response(messages)

    system_msg = {"role": "system", "content": SYSTEM_PROMPT}
    all_messages = [system_msg] + messages

    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=all_messages,
            temperature=0.7,
            max_tokens=1500,
        )
        return response.choices[0].message.content
    except Exception as e:
        print(f"AI chat error: {e}")
        return _mock_chat_response(messages)


def generate_recommendations(location: str, crop_type: str, season: str, soil_type: str) -> dict:
    """
    Generate personalized farming recommendations.
    """
    if not client:
        return _mock_recommendations()

    prompt = f"""
Generate farming recommendations for:
- Location: {location}
- Crop: {crop_type}
- Season: {season}
- Soil type: {soil_type}

Provide:
1. Crop recommendations for this season
2. Planting advice
3. Fertilizer recommendations
4. Pest alerts
5. Weather-based advice

Format as JSON:
{{
    "crop_recommendations": [{{"crop": "...", "reason": "..."}}],
    "planting_advice": "...",
    "fertilizer_recommendations": ["...", "..."],
    "pest_alerts": ["...", "..."],
    "weather_based_advice": "..."
}}
    """

    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=1500,
        )
        content = response.choices[0].message.content
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            return _mock_recommendations()
    except Exception as e:
        print(f"AI recommendation error: {e}")
        return _mock_recommendations()


def generate_farming_report(image_analysis: dict, knowledge_context: str = "") -> dict:
    """
    Generate a comprehensive farming report from image analysis.
    """
    if not client:
        return _mock_farming_report(image_analysis)

    prompt = f"""
Based on the following image analysis, generate a complete farming report:

Image Analysis:
{json.dumps(image_analysis, indent=2)}

{'Knowledge base context:\n' + knowledge_context if knowledge_context else ''}

Provide a comprehensive report including:
1. Crop identification and health assessment
2. Disease/pest diagnosis
3. Treatment plan with specific products and dosages
4. Prevention measures
5. Follow-up schedule

Format as JSON:
{{
    "crop_assessment": "...",
    "diagnosis": "...",
    "treatment_plan": ["...", "..."],
    "prevention_measures": ["...", "..."],
    "follow_up_schedule": ["...", "..."],
    "urgency_level": "low/medium/high"
}}
    """

    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=2000,
        )
        content = response.choices[0].message.content
        try:
            return json.loads(content)
        except json.JSONDecodeError:
            return _mock_farming_report(image_analysis)
    except Exception as e:
        print(f"AI report error: {e}")
        return _mock_farming_report(image_analysis)


# ==================== Mock Responses (when OpenAI is not configured) ====================

def _mock_search_response(query: str) -> dict:
    return {
        "ai_summary": f"Based on your query '{query}', here's what we found. For detailed agricultural information, please configure the OpenAI API key in your .env file. In the meantime, you can browse our knowledge base for relevant articles.",
        "recommended_actions": [
            "Check our knowledge base for related articles",
            "Upload a photo for image-based diagnosis",
            "Consult with a local extension worker"
        ],
        "similar_questions": [
            f"What causes symptoms related to {query}?",
            f"Best practices for {query}",
            f"How to prevent {query} issues?"
        ],
        "sources": [
            "FAO Agricultural Knowledge Repository",
            "Local Agricultural Extension Services"
        ]
    }


def _mock_chat_response(messages: List[dict]) -> str:
    last_user_msg = ""
    for msg in reversed(messages):
        if msg.get("role") == "user":
            last_user_msg = msg.get("content", "")
            break
    return (
        f"I understand your question about '{last_user_msg}'. "
        "To provide AI-powered responses, please configure the OpenAI API key in your .env file. "
        "In the meantime, I recommend checking our knowledge base or uploading a crop image for analysis."
    )


def _mock_recommendations() -> dict:
    return {
        "crop_recommendations": [
            {"crop": "Maize", "reason": "Good for current season"},
            {"crop": "Tomatoes", "reason": "High market demand"}
        ],
        "planting_advice": "Ensure proper soil preparation and seed spacing for optimal growth.",
        "fertilizer_recommendations": [
            "Apply NPK 17:17:17 at planting",
            "Top dress with CAN after 4 weeks"
        ],
        "pest_alerts": [
            "Monitor for fall armyworm",
            "Check for aphid infestations"
        ],
        "weather_based_advice": "Check local weather forecast before planting."
    }


def _mock_farming_report(image_analysis: dict) -> dict:
    return {
        "crop_assessment": "Image analysis indicates potential issues. Configure OpenAI for detailed assessment.",
        "diagnosis": "Unable to provide detailed diagnosis without AI configuration.",
        "treatment_plan": [
            "Consult a local agricultural expert",
            "Monitor the affected area closely"
        ],
        "prevention_measures": [
            "Regular crop monitoring",
            "Proper irrigation management",
            "Crop rotation"
        ],
        "follow_up_schedule": [
            "Re-check in 1 week",
            "Monitor for spread"
        ],
        "urgency_level": "medium"
    }
