"""
Image analysis service using OpenAI Vision API for crop, disease, and pest identification.
"""
import base64
from typing import Optional
from openai import OpenAI
from agrimind.core.config import settings
from agrimind.schemas.schemas import ImageAnalysisResult

client = OpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None


def encode_image(image_path: str) -> str:
    """Encode an image file to base64."""
    with open(image_path, "rb") as image_file:
        return base64.b64encode(image_file.read()).decode("utf-8")


def analyze_image(image_path: str) -> ImageAnalysisResult:
    """
    Analyze an uploaded crop image using OpenAI Vision API.
    Identifies crop type, diseases, pests, and nutrient deficiencies.
    """
    if not client:
        return _mock_analysis()

    try:
        base64_image = encode_image(image_path)

        response = client.chat.completions.create(
            model=settings.OPENAI_VISION_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert agricultural image analyst. Analyze the uploaded crop image and identify: "
                        "1. The crop type (maize, tomato, wheat, etc.) "
                        "2. Any visible diseases (with confidence score) "
                        "3. Any visible pests (with confidence score) "
                        "4. Any nutrient deficiencies (with confidence score) "
                        "5. Treatment recommendations "
                        "6. A detailed description of what you observe. "
                        "Respond in JSON format."
                    )
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": (
                                "Analyze this crop image. Identify the crop, any diseases, pests, "
                                "or nutrient deficiencies. Provide treatment recommendations. "
                                "Respond in this JSON format:\n"
                                '{\n'
                                '  "crop_identified": "crop name",\n'
                                '  "crop_confidence": 0.95,\n'
                                '  "disease_identified": "disease name or null",\n'
                                '  "disease_confidence": 0.9,\n'
                                '  "pest_identified": "pest name or null",\n'
                                '  "pest_confidence": 0.85,\n'
                                '  "nutrient_deficiency": "deficiency name or null",\n'
                                '  "deficiency_confidence": 0.8,\n'
                                '  "treatment_recommendations": ["recommendation 1", "recommendation 2"],\n'
                                '  "detailed_description": "detailed description"\n'
                                '}'
                            )
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{base64_image}",
                                "detail": "high"
                            }
                        }
                    ]
                }
            ],
            max_tokens=1000,
        )

        import json
        content = response.choices[0].message.content
        try:
            result = json.loads(content)
            return ImageAnalysisResult(**result)
        except (json.JSONDecodeError, TypeError):
            return ImageAnalysisResult(
                detailed_description=content,
                treatment_recommendations=["Consult a local agricultural expert"]
            )

    except Exception as e:
        print(f"Image analysis error: {e}")
        return _mock_analysis()


def analyze_image_bytes(image_bytes: bytes) -> ImageAnalysisResult:
    """
    Analyze image from raw bytes (for uploaded files).
    """
    if not client:
        return _mock_analysis()

    try:
        base64_image = base64.b64encode(image_bytes).decode("utf-8")

        response = client.chat.completions.create(
            model=settings.OPENAI_VISION_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert agricultural image analyst. Analyze the uploaded crop image and identify: "
                        "1. The crop type 2. Any visible diseases 3. Any visible pests "
                        "4. Any nutrient deficiencies 5. Treatment recommendations. "
                        "Respond in JSON format."
                    )
                },
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text",
                            "text": "Analyze this crop image and provide a detailed diagnosis in JSON format."
                        },
                        {
                            "type": "image_url",
                            "image_url": {
                                "url": f"data:image/jpeg;base64,{base64_image}",
                                "detail": "high"
                            }
                        }
                    ]
                }
            ],
            max_tokens=1000,
        )

        import json
        content = response.choices[0].message.content
        try:
            result = json.loads(content)
            return ImageAnalysisResult(**result)
        except (json.JSONDecodeError, TypeError):
            return ImageAnalysisResult(
                detailed_description=content,
                treatment_recommendations=["Consult a local agricultural expert"]
            )

    except Exception as e:
        print(f"Image analysis error: {e}")
        return _mock_analysis()


def _mock_analysis() -> ImageAnalysisResult:
    """Return a mock analysis when OpenAI is not configured."""
    return ImageAnalysisResult(
        crop_identified="Maize (Zea mays)",
        crop_confidence=0.85,
        disease_identified="Northern Corn Leaf Blight",
        disease_confidence=0.72,
        pest_identified=None,
        pest_confidence=0.0,
        nutrient_deficiency=None,
        deficiency_confidence=0.0,
        treatment_recommendations=[
            "Apply fungicide containing azoxystrobin at recommended dosage",
            "Remove and destroy infected plant debris",
            "Consider resistant hybrid varieties for next season",
            "Ensure proper plant spacing for air circulation"
        ],
        detailed_description=(
            "The image shows maize leaves with characteristic elongated gray-green lesions "
            "consistent with Northern Corn Leaf Blight. The lesions are cigar-shaped and "
            "parallel to the leaf midrib. Configure OpenAI Vision API for more accurate analysis."
        ),
        farming_report={
            "crop_assessment": "Maize crop showing signs of fungal infection",
            "diagnosis": "Northern Corn Leaf Blight (Exserohilum turcicum)",
            "treatment_plan": [
                "Apply fungicide within 48 hours",
                "Monitor adjacent fields for spread"
            ],
            "prevention_measures": [
                "Use resistant varieties",
                "Practice crop rotation with non-host crops"
            ],
            "follow_up_schedule": [
                "Re-inspect in 5-7 days",
                "Check new growth for symptoms"
            ],
            "urgency_level": "medium"
        }
    )
