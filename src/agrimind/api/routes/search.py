"""
Search routes for AI-powered agricultural search.
"""
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import or_
from sqlalchemy.orm import Session

from agrimind.core.config import settings
from agrimind.database.connection import get_db
from agrimind.models.models import KnowledgeArticle, ImageLibrary, SearchHistory
from agrimind.schemas.schemas import SearchRequest, SearchResponse, SearchResult
from agrimind.services.ai.openai_service import search_with_ai
from agrimind.services.vector.chroma_service import get_vector_store

router = APIRouter(prefix="/search", tags=["Search"])


@router.post("/", response_model=SearchResponse)
def search(request: SearchRequest, db: Session = Depends(get_db)):
    """
    Perform an AI-powered search across the agricultural knowledge base.
    """
    query = request.query

    # 1. Search the vector store when a local embedding model is configured
    vector_results = []
    if settings.VECTOR_SEARCH_ENABLED:
        vector_results = get_vector_store().search(
            query=query,
            n_results=request.limit,
            category=request.category
        )

    # 2. Search knowledge base articles by useful query terms
    stop_words = {"a", "an", "are", "do", "for", "how", "i", "is", "my", "the", "to", "what", "why"}
    terms = [term.strip(".,?!;:()[]{}\"'") for term in query.lower().split()]
    terms = [term for term in terms if term and term not in stop_words] or [query]
    article_filters = []
    for term in terms:
        pattern = f"%{term}%"
        article_filters.extend([
            KnowledgeArticle.title.ilike(pattern),
            KnowledgeArticle.content.ilike(pattern),
            KnowledgeArticle.summary.ilike(pattern),
        ])

    db_results = db.query(KnowledgeArticle).filter(or_(*article_filters))

    if request.category:
        db_results = db_results.filter(KnowledgeArticle.category == request.category)

    db_articles = db_results.limit(request.limit).all()

    # 3. Build context for AI
    context_parts = []
    for article in db_articles:
        context_parts.append(f"Title: {article.title}\nContent: {article.content[:500]}")

    for vr in vector_results:
        context_parts.append(vr.get("document", "")[:500])

    context = "\n\n---\n\n".join(context_parts)

    # 4. Get AI summary
    ai_response = search_with_ai(query, context)

    # 5. Build search results from DB articles
    results = []
    for article in db_articles:
        results.append(SearchResult(
            id=article.id,
            title=article.title,
            content=article.content[:1000],
            summary=article.summary,
            category=article.category,
            source_name=article.source_name,
            source_url=article.source_url,
            relevance_score=0.9
        ))

    # 6. Get related images
    related_images = db.query(ImageLibrary).filter(
        ImageLibrary.crop_type.ilike(f"%{query}%") |
        ImageLibrary.disease_name.ilike(f"%{query}%") |
        ImageLibrary.title.ilike(f"%{query}%")
    ).limit(5).all()

    images_list = [
        {
            "id": img.id,
            "title": img.title,
            "url": img.url,
            "thumbnail_url": img.thumbnail_url,
            "category": img.category
        }
        for img in related_images
    ]

    # 7. Save search history
    history = SearchHistory(query=query, result_count=len(results))
    db.add(history)
    db.commit()

    # 8. Build response
    return SearchResponse(
        query=query,
        ai_summary=ai_response.get("ai_summary", ""),
        results=results,
        related_images=images_list,
        recommended_actions=ai_response.get("recommended_actions", []),
        similar_questions=ai_response.get("similar_questions", []),
        total_results=len(results)
    )


@router.get("/suggestions")
def get_search_suggestions(q: str = Query(..., min_length=2), db: Session = Depends(get_db)):
    """Get search suggestions based on popular queries."""
    # Get popular search terms from history
    popular = db.query(SearchHistory.query).filter(
        SearchHistory.query.ilike(f"%{q}%")
    ).distinct().limit(10).all()

    suggestions = [row[0] for row in popular]

    # Add category suggestions
    categories = [
        "Maize diseases", "Tomato pests", "Fertilizer types",
        "Irrigation methods", "Soil testing", "Crop rotation",
        "Pest control", "Livestock health", "Market prices"
    ]

    for cat in categories:
        if q.lower() in cat.lower() and cat not in suggestions:
            suggestions.append(cat)

    return {"suggestions": suggestions[:10]}
