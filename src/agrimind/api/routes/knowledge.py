"""
Knowledge base routes for managing agricultural articles.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional

from agrimind.database.connection import get_db
from agrimind.core.config import settings
from agrimind.models.models import KnowledgeArticle, KnowledgeCategory
from agrimind.schemas.schemas import (
    KnowledgeArticleCreate, KnowledgeArticleUpdate, KnowledgeArticleResponse
)
from agrimind.services.vector.chroma_service import get_vector_store

router = APIRouter(prefix="/knowledge", tags=["Knowledge Base"])


@router.get("/", response_model=List[KnowledgeArticleResponse])
def list_articles(
    category: Optional[str] = None,
    search: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """List knowledge base articles with optional filtering."""
    query = db.query(KnowledgeArticle)

    if category:
        query = query.filter(KnowledgeArticle.category == category)
    if search:
        query = query.filter(
            KnowledgeArticle.title.ilike(f"%{search}%") |
            KnowledgeArticle.content.ilike(f"%{search}%")
        )

    total = query.count()
    articles = query.order_by(
        KnowledgeArticle.created_at.desc()
    ).offset((page - 1) * limit).limit(limit).all()

    return articles


@router.get("/categories")
def get_categories():
    """Get all knowledge base categories."""
    return {
        "categories": [
            {"id": "crops", "name": "Crops", "description": "Information about various crops"},
            {"id": "livestock", "name": "Livestock", "description": "Livestock management and health"},
            {"id": "diseases", "name": "Diseases", "description": "Plant and animal diseases"},
            {"id": "fertilizers", "name": "Fertilizers", "description": "Fertilizer types and application"},
            {"id": "irrigation", "name": "Irrigation", "description": "Irrigation methods and systems"},
            {"id": "soil_management", "name": "Soil Management", "description": "Soil health and testing"},
            {"id": "pest_control", "name": "Pest Control", "description": "Pest identification and management"},
            {"id": "market_prices", "name": "Market Prices", "description": "Agricultural market information"},
        ]
    }


@router.get("/{article_id}", response_model=KnowledgeArticleResponse)
def get_article(article_id: str, db: Session = Depends(get_db)):
    """Get a specific article by ID."""
    article = db.query(KnowledgeArticle).filter(KnowledgeArticle.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    # Increment view count
    article.views += 1
    db.commit()

    return article


@router.get("/slug/{slug}", response_model=KnowledgeArticleResponse)
def get_article_by_slug(slug: str, db: Session = Depends(get_db)):
    """Get a specific article by slug."""
    article = db.query(KnowledgeArticle).filter(KnowledgeArticle.slug == slug).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    article.views += 1
    db.commit()
    return article


@router.post("/", response_model=KnowledgeArticleResponse)
def create_article(
    article_data: KnowledgeArticleCreate,
    db: Session = Depends(get_db)
):
    """Create a new knowledge base article."""
    # Generate slug
    slug = article_data.title.lower().replace(" ", "-")
    slug = "".join(c for c in slug if c.isalnum() or c == "-")

    article = KnowledgeArticle(
        title=article_data.title,
        slug=slug,
        content=article_data.content,
        summary=article_data.summary,
        category=article_data.category,
        tags=article_data.tags,
        author=article_data.author,
        source_url=article_data.source_url,
        source_name=article_data.source_name,
    )

    db.add(article)
    db.commit()
    db.refresh(article)

    if settings.VECTOR_SEARCH_ENABLED:
        get_vector_store().add_documents([{
            "id": article.id,
            "text": f"{article.title}: {article.content}",
            "category": article.category,
            "title": article.title,
            "source": article.source_name or ""
        }])

    return article


@router.put("/{article_id}", response_model=KnowledgeArticleResponse)
def update_article(
    article_id: str,
    update_data: KnowledgeArticleUpdate,
    db: Session = Depends(get_db)
):
    """Update an existing article."""
    article = db.query(KnowledgeArticle).filter(KnowledgeArticle.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    for key, value in update_data.model_dump(exclude_unset=True).items():
        setattr(article, key, value)

    db.commit()
    db.refresh(article)
    return article


@router.delete("/{article_id}")
def delete_article(article_id: str, db: Session = Depends(get_db)):
    """Delete an article."""
    article = db.query(KnowledgeArticle).filter(KnowledgeArticle.id == article_id).first()
    if not article:
        raise HTTPException(status_code=404, detail="Article not found")

    if settings.VECTOR_SEARCH_ENABLED:
        get_vector_store().delete_document(article_id)

    db.delete(article)
    db.commit()
    return {"message": "Article deleted"}
