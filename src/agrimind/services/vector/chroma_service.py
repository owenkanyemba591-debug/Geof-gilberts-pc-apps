"""
ChromaDB vector store service for semantic search over agricultural knowledge.
"""
import os
import chromadb
from typing import List, Optional
from agrimind.core.config import settings


class VectorStoreService:
    """Manages ChromaDB vector store for semantic search."""

    def __init__(self):
        self.client = chromadb.PersistentClient(path=settings.CHROMA_DB_PATH)
        self.collection = self.client.get_or_create_collection(
            name=settings.CHROMA_COLLECTION,
            metadata={"hnsw:space": "cosine"}
        )

    def add_documents(self, documents: List[dict]):
        """
        Add documents to the vector store.
        Each document should have: id, text, metadata
        """
        if not documents:
            return

        ids = [doc.get("id", str(i)) for i, doc in enumerate(documents)]
        texts = [doc.get("text", "") for doc in documents]
        metadatas = [
            {k: v for k, v in doc.items() if k not in ("id", "text")}
            for doc in documents
        ]

        self.collection.add(
            ids=ids,
            documents=texts,
            metadatas=metadatas
        )

    def search(self, query: str, n_results: int = 10, category: Optional[str] = None) -> List[dict]:
        """
        Search for similar documents using semantic similarity.
        """
        where_filter = None
        if category:
            where_filter = {"category": category}

        results = self.collection.query(
            query_texts=[query],
            n_results=n_results,
            where=where_filter,
            include=["documents", "metadatas", "distances"]
        )

        search_results = []
        for i in range(len(results.get("ids", [[]])[0])):
            search_results.append({
                "id": results["ids"][0][i],
                "document": results["documents"][0][i],
                "metadata": results["metadatas"][0][i] if results["metadatas"] else {},
                "distance": results["distances"][0][i] if results["distances"] else 0,
                "score": 1 - results["distances"][0][i] if results["distances"] else 0
            })

        return search_results

    def delete_document(self, doc_id: str):
        """Remove a document from the vector store."""
        self.collection.delete(ids=[doc_id])

    def get_count(self) -> int:
        """Return the number of documents in the store."""
        return self.collection.count()

    def reset(self):
        """Clear all documents from the store."""
        self.client.delete_collection(name=settings.CHROMA_COLLECTION)
        self.collection = self.client.get_or_create_collection(
            name=settings.CHROMA_COLLECTION,
            metadata={"hnsw:space": "cosine"}
        )


# Lazy singleton instance - initialized on first use to avoid blocking startup
_vector_store = None


def get_vector_store() -> VectorStoreService:
    """Get the vector store singleton, initializing it lazily."""
    global _vector_store
    if _vector_store is None:
        try:
            _vector_store = VectorStoreService()
        except Exception as e:
            print(f"[AgriMind] Vector store initialization warning: {e}")
            _vector_store = VectorStoreService()
    return _vector_store


# Keep backward compatibility
vector_store = None
