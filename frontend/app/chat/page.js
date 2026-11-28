'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Plus, MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../../lib/api';

export default function ChatPage() {
  const [sessions, setSessions] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const createSession = async () => {
    try {
      const response = await api.post('/chat/sessions', { user_id: 'demo-user' });
      const session = response.data;
      setSessions([session, ...sessions]);
      setCurrentSession(session);
      setMessages([]);
    } catch {
      const session = { id: 'mock-session', title: 'New Chat', messages: [] };
      setSessions([session, ...sessions]);
      setCurrentSession(session);
      setMessages([]);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || !currentSession) return;

    const userMessage = { role: 'user', content: input };
    setMessages([...messages, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await api.post('/chat/messages', {
        session_id: currentSession.id,
        role: 'user',
        content: userMessage.content,
      });
      setMessages((prev) => [...prev, response.data]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `I understand your question about "${userMessage.content}". To provide AI-powered responses, configure the OpenAI API key. In the meantime, I recommend checking our knowledge base or uploading a crop image for analysis.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto h-[calc(100vh-12rem)]">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 h-full">
        {/* Sidebar */}
        <div className="card md:col-span-1 flex flex-col">
          <button onClick={createSession} className="btn-primary flex items-center justify-center space-x-2 mb-4">
            <Plus size={18} />
            <span>New Chat</span>
          </button>
          <div className="flex-1 overflow-y-auto space-y-2">
            {sessions.map((session) => (
              <button
                key={session.id}
                onClick={() => {
                  setCurrentSession(session);
                  setMessages(session.messages || []);
                }}
                className={`w-full text-left p-3 rounded-lg transition-colors ${
                  currentSession?.id === session.id
                    ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                    : 'hover:bg-gray-100 dark:hover:bg-earth-700 text-gray-700 dark:text-gray-300'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <MessageCircle size={16} />
                  <span className="text-sm truncate">{session.title || 'New Chat'}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="card md:col-span-3 flex flex-col">
          {!currentSession ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="mx-auto text-gray-400 mb-4" size={48} />
                <h2 className="text-xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
                  Farmer Assistant
                </h2>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Start a new conversation to get AI-powered farming advice
                </p>
                <button onClick={createSession} className="btn-primary">
                  Start New Chat
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto space-y-4 p-4">
                {messages.length === 0 && (
                  <div className="text-center text-gray-500 dark:text-gray-400 py-8">
                    <p>Ask me anything about farming, crops, diseases, or pests!</p>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-xl px-4 py-3 ${
                        msg.role === 'user'
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 dark:bg-earth-700 text-gray-800 dark:text-gray-200'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </motion.div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 dark:bg-earth-700 rounded-xl px-4 py-3">
                      <div className="flex space-x-2">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }} />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
                className="border-t border-gray-200 dark:border-earth-600 p-4"
              >
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Type your farming question..."
                    className="input-field flex-1"
                  />
                  <button type="submit" disabled={!input.trim() || loading} className="btn-primary px-6">
                    <Send size={20} />
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
