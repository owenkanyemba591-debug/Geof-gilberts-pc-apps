'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, Lightbulb, Image, HelpCircle, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../lib/api';

function SearchResultsPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery);
    }
  }, [initialQuery]);

  const performSearch = async (searchQuery) => {
    setLoading(true);
    try {
      const response = await api.post('/search', { query: searchQuery });
      setResults(response.data);
    } catch (error) {
      console.error('Search error:', error);
      // Show mock results
      setResults({
        query: searchQuery,
        ai_summary: `Based on your query "${searchQuery}", here's what we found. Configure the backend API for live results.`,
        results: [
          { id: '1', title: 'Maize Leaf Yellowing', content: 'Yellowing can be caused by nitrogen deficiency, diseases, or water stress.', category: 'diseases' },
          { id: '2', title: 'Fertilizer Recommendations', content: 'Apply balanced NPK fertilizer for optimal growth.', category: 'fertilizers' },
        ],
        recommended_actions: ['Check soil pH', 'Apply recommended fertilizer', 'Monitor crop health'],
        similar_questions: ['What causes yellow leaves?', 'Best fertilizer for crops?', 'How to prevent diseases?'],
        related_images: [],
        total_results: 2,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      performSearch(query);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="mb-8">
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about crops, diseases, pests..."
            className="search-input pl-14 pr-14"
          />
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={22} />
          <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 btn-primary px-6">
            Search
          </button>
        </div>
      </form>

      {loading && (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Searching AgriMind AI...</p>
        </div>
      )}

      {results && !loading && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          {/* AI Summary */}
          <div className="card mb-6 border-l-4 border-l-primary-500">
            <div className="flex items-start space-x-3">
              <Lightbulb className="text-primary-600 mt-1 flex-shrink-0" size={24} />
              <div>
                <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  AI Summary
                </h2>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                  {results.ai_summary}
                </p>
              </div>
            </div>
          </div>

          {/* Search Results */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-4">
              Knowledge Base Results ({results.total_results})
            </h3>
            <div className="space-y-4">
              {results.results.map((result) => (
                <div key={result.id} className="card">
                  <h4 className="text-lg font-semibold text-primary-700 dark:text-primary-300 mb-2">
                    {result.title}
                  </h4>
                  <span className="inline-block px-2 py-1 bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300 text-xs rounded-full mb-2">
                    {result.category}
                  </span>
                  <p className="text-gray-700 dark:text-gray-300 text-sm">
                    {result.content}
                  </p>
                  {result.source_name && (
                    <div className="mt-2 flex items-center text-sm text-gray-500 dark:text-gray-400">
                      <ExternalLink size={14} className="mr-1" />
                      {result.source_name}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Recommended Actions */}
          {results.recommended_actions.length > 0 && (
            <div className="card mb-6">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
                Recommended Actions
              </h3>
              <ul className="space-y-2">
                {results.recommended_actions.map((action, i) => (
                  <li key={i} className="flex items-start space-x-2">
                    <span className="text-primary-600 mt-1">✓</span>
                    <span className="text-gray-700 dark:text-gray-300">{action}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Similar Questions */}
          {results.similar_questions.length > 0 && (
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-200 mb-3">
                Similar Questions
              </h3>
              <div className="flex flex-wrap gap-2">
                {results.similar_questions.map((question, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setQuery(question);
                      performSearch(question);
                    }}
                    className="px-4 py-2 bg-primary-50 dark:bg-primary-900 text-primary-700 dark:text-primary-300 rounded-full text-sm hover:bg-primary-100 dark:hover:bg-primary-800 transition-colors"
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="text-center py-12">Loading search...</div>}>
      <SearchResultsPage />
    </Suspense>
  );
}
