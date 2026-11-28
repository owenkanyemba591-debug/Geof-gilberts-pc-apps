import unittest
from unittest.mock import MagicMock, patch

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from agrimind.api.routes import auth as auth_routes
from agrimind.api.routes import search as search_routes
from agrimind.database.connection import Base
from agrimind.models.models import KnowledgeArticle, KnowledgeCategory, UserRole
from agrimind.schemas.schemas import LoginRequest, SearchRequest


class SearchRouteTests(unittest.TestCase):
    def setUp(self):
        self.db = MagicMock()
        self.db.query.return_value.filter.return_value.limit.return_value.all.return_value = []

    def test_search_uses_lazy_vector_store(self):
        vector_store = MagicMock()
        vector_store.search.return_value = []
        ai_response = {
            "ai_summary": "Maize information",
            "recommended_actions": [],
            "similar_questions": [],
            "sources": [],
        }

        with patch.object(search_routes.settings, "VECTOR_SEARCH_ENABLED", True), \
                patch.object(search_routes, "get_vector_store", return_value=vector_store), \
                patch.object(search_routes, "search_with_ai", return_value=ai_response):
            response = search_routes.search(SearchRequest(query="maize"), self.db)

        self.assertEqual(response.ai_summary, "Maize information")
        vector_store.search.assert_called_once_with(query="maize", n_results=10, category=None)

    def test_search_does_not_initialize_vector_store_when_disabled(self):
        with patch.object(search_routes.settings, "VECTOR_SEARCH_ENABLED", False), \
                patch.object(search_routes, "get_vector_store") as get_vector_store, \
                patch.object(search_routes, "search_with_ai", return_value={"ai_summary": "Local result"}):
            response = search_routes.search(SearchRequest(query="maize leaves yellow"), self.db)

        self.assertEqual(response.ai_summary, "Local result")
        get_vector_store.assert_not_called()

    def test_search_matches_keywords_in_local_knowledge_base(self):
        engine = create_engine("sqlite://")
        Base.metadata.create_all(engine)
        session = sessionmaker(bind=engine)()
        session.add(KnowledgeArticle(
            title="Maize Leaf Yellowing: Causes and Solutions",
            slug="maize-leaf-yellowing-test",
            content="Yellowing maize leaves can be caused by nitrogen deficiency.",
            category=KnowledgeCategory.DISEASES,
        ))
        session.commit()

        try:
            with patch.object(search_routes.settings, "VECTOR_SEARCH_ENABLED", False), \
                    patch.object(search_routes, "search_with_ai", return_value={"ai_summary": "Maize advice"}):
                response = search_routes.search(
                    SearchRequest(query="why are my maize leaves turning yellow"), session
                )

            self.assertEqual(response.results[0].title, "Maize Leaf Yellowing: Causes and Solutions")
        finally:
            session.close()
            engine.dispose()

    def test_suggestions_use_injected_database_session(self):
        self.db.query.return_value.filter.return_value.distinct.return_value.limit.return_value.all.return_value = []

        response = search_routes.get_search_suggestions(q="maize", db=self.db)

        self.assertIn("Maize diseases", response["suggestions"])

    def test_login_accepts_json_credentials(self):
        user = MagicMock(
            id="user-1",
            role=UserRole.FARMER,
            hashed_password="hashed-password",
            is_active=True,
        )
        self.db.query.return_value.filter.return_value.first.return_value = user

        with patch.object(auth_routes, "verify_password", return_value=True), \
                patch.object(auth_routes, "create_access_token", return_value="access-token"):
            token = auth_routes.login(LoginRequest(username="farmer", password="password"), self.db)

        self.assertEqual(token.access_token, "access-token")

    def test_authorization_header_is_passed_to_dependency(self):
        self.assertEqual(auth_routes._get_authorization_header("Bearer access-token"), "Bearer access-token")


if __name__ == "__main__":
    unittest.main()