"""Geof Gilberts PC Apps FastAPI application."""
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from agrimind.core.config import settings
from agrimind.database.connection import engine, init_db
from agrimind.models.software import SoftwareApplication, SoftwareDownload
from agrimind.storage import validate_storage_configuration

# Import routes
from agrimind.api.routes import software


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan events."""
    # Startup
    print("[Geof Gilberts PC Apps] Starting up...")

    validate_storage_configuration()

    # Initialize database tables
    try:
        init_db()
        print("[Geof Gilberts PC Apps] Database tables initialized")
    except Exception as e:
        print(f"[Geof Gilberts PC Apps] Database initialization failed: {e}")
        raise

    yield

    # Shutdown
    print("[Geof Gilberts PC Apps] Shutting down...")


app = FastAPI(
    title="Geof Gilberts PC Apps",
    description="Discover and download software made by Geof Gilberts.",
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Only the marketplace API is exposed by this application.
app.include_router(software.router, prefix=settings.API_V1_PREFIX)


@app.get("/")
def root():
    """Root endpoint."""
    return {
        "name": "Geof Gilberts PC Apps",
        "version": settings.APP_VERSION,
        "status": "running",
        "docs": "/docs",
        "api_prefix": settings.API_V1_PREFIX,
    }


@app.get("/health")
def health_check():
    """Health check endpoint."""
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except Exception:
        raise HTTPException(status_code=503, detail="Database unavailable") from None

    return {
        "status": "healthy",
        "service": "Geof Gilberts PC Apps",
        "version": settings.APP_VERSION,
    }


def seed_knowledge_base():
    """Seed the knowledge base with sample agricultural articles."""
    from agrimind.models.models import KnowledgeArticle
    from agrimind.database.connection import SessionLocal

    db = SessionLocal()
    try:
        # Check if already seeded
        existing = db.query(KnowledgeArticle).first()
        if existing:
            return

        articles = [
            {
                "title": "Maize Leaf Yellowing: Causes and Solutions",
                "slug": "maize-leaf-yellowing-causes-solutions",
                "content": (
                    "Yellowing maize leaves can be caused by several factors:\n\n"
                    "1. Nitrogen Deficiency: The most common cause. Older leaves turn pale yellow "
                    "starting from the tip and moving down the midrib. Solution: Apply nitrogen-rich "
                    "fertilizer like CAN (Calcium Ammonium Nitrate) at 50-100kg per acre.\n\n"
                    "2. Maize Lethal Necrosis (MLN): A viral disease causing yellowing, necrosis, "
                    "and premature death. Solution: Use resistant varieties, control aphids, and "
                    "practice crop rotation.\n\n"
                    "3. Water Stress: Both drought and waterlogging can cause yellowing. "
                    "Solution: Ensure proper irrigation and drainage.\n\n"
                    "4. Maize Streak Virus: Causes yellow streaks parallel to leaf veins. "
                    "Solution: Use resistant hybrids and control leafhopper vectors.\n\n"
                    "5. Iron Deficiency: Young leaves turn yellow while veins remain green. "
                    "Solution: Apply iron chelate foliar spray.\n\n"
                    "Prevention: Regular soil testing, balanced fertilization, and proper crop rotation "
                    "can prevent most nutrient-related yellowing issues."
                ),
                "summary": "Comprehensive guide to diagnosing and treating yellowing maize leaves, covering nutrient deficiencies, diseases, and environmental factors.",
                "category": "diseases",
                "tags": ["maize", "yellowing", "nitrogen", "disease", "MLN"],
                "author": "AgriMind AI",
                "source_name": "FAO Agricultural Knowledge Repository",
            },
            {
                "title": "Best Fertilizers for Tomato Production",
                "slug": "best-fertilizers-tomato-production",
                "content": (
                    "Tomatoes are heavy feeders that require balanced nutrition throughout their growth cycle.\n\n"
                    "Pre-planting:\n- Apply well-decomposed organic manure (10-15 tons/ha)\n- Add NPK 17:17:17 at 500kg/ha\n- Incorporate bone meal for phosphorus\n\n"
                    "At planting:\n- Place a small amount of NPK near each seedling\n- Add mycorrhizal inoculants for better nutrient uptake\n\n"
                    "During growth (4-6 weeks):\n- Top dress with CAN (200kg/ha)\n- Apply foliar potassium sulfate for fruit development\n\n"
                    "During fruiting:\n- Increase potassium (K) for better fruit quality\n- Reduce nitrogen to prevent excessive vegetative growth\n- Apply calcium to prevent blossom end rot\n\n"
                    "Organic alternatives:\n- Compost tea applications\n- Fish emulsion for nitrogen\n- Wood ash for potassium\n- Eggshells for calcium\n\n"
                    "Key tip: Soil testing before fertilization ensures you apply the right nutrients in the right amounts."
                ),
                "summary": "Complete fertilizer guide for tomato production from planting to harvest, including organic alternatives.",
                "category": "fertilizers",
                "tags": ["tomatoes", "fertilizer", "NPK", "organic", "fruiting"],
                "author": "AgriMind AI",
                "source_name": "International Tomato Research Center",
            },
            {
                "title": "Fall Armyworm: Identification and Control",
                "slug": "fall-armyworm-identification-control",
                "content": (
                    "Fall Armyworm (Spodoptera frugiperda) is a major pest of maize and other crops in Africa.\n\n"
                    "Identification:\n- Larvae have inverted Y-shaped marks on their heads\n- Four dark spots in a square pattern on each body segment\n- Cream to dark brown coloration\n- Active at night, hide in plants during the day\n\n"
                    "Damage Signs:\n- Window-paning of young leaves\n- Notching of leaf margins\n- Dead heart in whorl stage\n- Boring into ears and stalks\n\n"
                    "Control Methods:\n\n1. Cultural Control:\n- Early planting to avoid peak pest periods\n- Deep plowing to expose pupae\n- Interplanting with repellent crops (marigold, basil)\n\n2. Biological Control:\n- Apply Bacillus thuringiensis (Bt) products\n- Release Trichogramma wasps\n- Use neem-based products\n\n3. Chemical Control:\n- Chlorantraniliprole (Coragen) - most effective\n- Emamectin benzoate\n- Lambda-cyhalothrin\n- Apply in early evening when larvae are active\n\n"
                    "Prevention:\n- Regular field scouting (twice weekly)\n- Use pheromone traps for monitoring\n- Plant resistant varieties where available"
                ),
                "summary": "Complete guide to identifying and controlling fall armyworm in maize crops using integrated pest management.",
                "category": "pest_control",
                "tags": ["fall armyworm", "maize", "pest", "control", "IPM"],
                "author": "AgriMind AI",
                "source_name": "African Agricultural Technology Foundation",
            },
            {
                "title": "Drip Irrigation: Setup and Management",
                "slug": "drip-irrigation-setup-management",
                "content": (
                    "Drip irrigation delivers water directly to plant roots, saving up to 60% water compared to flood irrigation.\n\n"
                    "System Components:\n1. Water source (borehole, dam, river)\n2. Pump and filtration system\n3. Main and sub-main pipes\n4. Drip lines with emitters\n5. Fertilizer injection system (fertigation)\n\n"
                    "Installation Steps:\n1. Design layout based on field topography\n2. Install main lines along field edges\n3. Lay drip lines along crop rows (spacing: 1-1.5m)\n4. Connect emitters (flow rate: 1-4 liters/hour)\n5. Install filtration (120 mesh screen filter)\n\n"
                    "Management Tips:\n- Flush lines weekly to prevent clogging\n- Acidify water monthly (pH target: 5.5-6.5)\n- Check emitter uniformity regularly\n- Adjust flow based on crop growth stage\n- Use fertigation for precise nutrient delivery\n\n"
                    "Cost-Benefit:\n- Initial cost: $500-2000 per acre\n- Water savings: 40-60%\n- Yield increase: 20-50%\n- Payback period: 2-3 seasons"
                ),
                "summary": "Practical guide to setting up and managing drip irrigation systems for small to medium farms.",
                "category": "irrigation",
                "tags": ["drip irrigation", "water management", "fertigation", "efficiency"],
                "author": "AgriMind AI",
                "source_name": "FAO Irrigation and Drainage Paper",
            },
            {
                "title": "Soil Testing: Why and How",
                "slug": "soil-testing-why-how",
                "content": (
                    "Soil testing is essential for making informed fertilization decisions and maintaining soil health.\n\n"
                    "What Soil Testing Measures:\n- pH (acidity/alkalinity)\n- Macronutrients: N, P, K\n- Micronutrients: Zn, Fe, Mn, Cu, B\n- Organic matter content\n- Cation Exchange Capacity (CEC)\n- Soil texture and structure\n\n"
                    "Sampling Procedure:\n1. Divide field into zones (max 5 hectares each)\n2. Take 15-20 sub-samples per zone\n3. Mix thoroughly and take a composite sample\n4. Sample depth: 0-15cm for most crops\n5. Air-dry and send to laboratory\n\n"
                    "Interpreting Results:\n- pH 5.5-6.5: Ideal for most crops\n- pH < 5.5: Apply lime (1-2 tons/ha)\n- pH > 7.5: Apply gypsum or sulfur\n- Match fertilizer recommendations to test results\n\n"
                    "When to Test:\n- Before planting a new crop\n- Every 2-3 years for established fields\n- When crop performance is poor\n- Before applying expensive inputs"
                ),
                "summary": "Guide to soil testing procedures, interpretation, and using results for better crop management.",
                "category": "soil_management",
                "tags": ["soil testing", "pH", "nutrients", "fertilizer", "diagnostics"],
                "author": "AgriMind AI",
                "source_name": "International Institute of Tropical Agriculture",
            },
        ]

        for article_data in articles:
            article = KnowledgeArticle(**article_data)
            db.add(article)

        db.commit()

        if settings.VECTOR_SEARCH_ENABLED:
            try:
                from agrimind.services.vector.chroma_service import get_vector_store
                docs = [
                    {
                        "id": a.id,
                        "text": f"{a.title}: {a.content}",
                        "category": a.category,
                        "title": a.title,
                        "source": a.source_name or ""
                    }
                    for a in articles
                ]
                vs = get_vector_store()
                vs.add_documents(docs)
                print("[AgriMind] Vector store updated with knowledge base")
            except Exception as e:
                print(f"[AgriMind] Vector store update skipped: {e}")

    finally:
        db.close()


def main():
    """Entry point for running the application."""
    import uvicorn
    uvicorn.run(
        "agrimind.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG,
    )


if __name__ == "__main__":
    main()
