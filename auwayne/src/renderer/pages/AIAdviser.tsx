import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Settings, Sparkles } from 'lucide-react';
import { useStore } from '../store';

export default function AIAdviser() {
  const { aiMessages, loadAIMessages, addAIMessage } = useStore();
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => { loadAIMessages(); }, [loadAIMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiMessages]);

  const handleSend = async () => {
    if (!input.trim()) return;
    const userMessage = input.trim();
    setInput('');
    addAIMessage({ role: 'user', content: userMessage, timestamp: new Date().toISOString() });
    setIsLoading(true);

    try {
      const response = await window.electronAPI.chatAI(userMessage);
      addAIMessage({ role: 'assistant', content: response, timestamp: new Date().toISOString() });
    } catch (err) {
      addAIMessage({
        role: 'assistant',
        content: 'I apologize, but I am currently unable to process your request. Please ensure your AI service is configured in Settings.',
        timestamp: new Date().toISOString()
      });
    }
    setIsLoading(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-140px)]">
      <div className="mb-4">
        <h1 className="text-3xl font-bold text-white">AI Adviser</h1>
        <p className="text-gray-400 mt-1">Your intelligent personal adviser</p>
      </div>

      <div className="flex-1 card overflow-y-auto space-y-4 p-4">
        {aiMessages.length === 0 ? (
          <div className="text-center py-16">
            <Bot size={48} className="text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 mb-2">Welcome to your AI Adviser</p>
            <p className="text-gray-500 text-sm">Ask me anything about your goals, plans, or decisions.</p>
            <div className="mt-6 space-y-2">
              <p className="text-gold text-sm">Suggested questions:</p>
              <button onClick={() => setInput("What are my top priorities today?")}
                className="block w-full text-left p-2 bg-charcoal rounded text-gray-400 text-sm hover:text-gold">
                What are my top priorities today?
              </button>
              <button onClick={() => setInput("How am I progressing towards my goals?")}
                className="block w-full text-left p-2 bg-charcoal rounded text-gray-400 text-sm hover:text-gold">
                How am I progressing towards my goals?
              </button>
              <button onClick={() => setInput("Give me today's wisdom")}
                className="block w-full text-left p-2 bg-charcoal rounded text-gray-400 text-sm hover:text-gold">
                Give me today's wisdom
              </button>
            </div>
          </div>
        ) : (
          aiMessages.map((msg: any, i: number) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center flex-shrink-0">
                  <Bot size={16} className="text-gold" />
                </div>
              )}
              <div className={`max-w-[70%] p-3 rounded-lg ${
                msg.role === 'user' ? 'bg-gold/20 text-white' : 'bg-charcoal text-gray-300'
              }`}>
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <p className="text-xs text-gray-500 mt-1">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </p>
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-charcoal flex items-center justify-center flex-shrink-0">
                  <User size={16} className="text-gray-400" />
                </div>
              )}
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-gold/20 flex items-center justify-center">
              <Bot size={16} className="text-gold" />
            </div>
            <div className="bg-charcoal p-3 rounded-lg">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gold rounded-full animate-bounce" />
                <div className="w-2 h-2 bg-gold rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <div className="w-2 h-2 bg-gold rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="mt-4 flex gap-2">
        <input
          type="text"
          placeholder="Ask your AI adviser..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          className="input-field flex-1"
        />
        <button onClick={handleSend} disabled={isLoading} className="btn-gold px-6">
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
