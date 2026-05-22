'use client';

import { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, Type, FunctionDeclaration, GenerateContentResponse } from '@google/genai';
import { Bot, User, X, Send, MessageSquareText, Loader2, ChevronUp } from 'lucide-react';
import { useStore } from '@/lib/store';

const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });

type Message = {
  role: 'user' | 'model';
  content: string;
};

// Define available functions for the LLM
const navigatePageDeclaration: FunctionDeclaration = {
  name: 'navigatePage',
  description: 'Navigate to a different tab or page in the application.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      page: {
        type: Type.STRING,
        description: 'The page to navigate to (e.g. "warehouse", "production", "logistics", "sales", "procurement", "audit").',
      },
    },
    required: ['page'],
  },
};

const createProductionTicketDeclaration: FunctionDeclaration = {
  name: 'createProductionTicket',
  description: 'Create a new production ticket/task.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      productName: { type: Type.STRING, description: 'Product name or SKU to produce' },
      quantityRequired: { type: Type.NUMBER, description: 'Quantity required' },
    },
    required: ['productName', 'quantityRequired'],
  },
};

const createProcurementRequestDeclaration: FunctionDeclaration = {
  name: 'createProcurementRequest',
  description: 'Create a new procurement request for raw goods.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      sku: { type: Type.STRING, description: 'SKU or product name to procure' },
      quantityRequired: { type: Type.NUMBER, description: 'Quantity required' },
    },
    required: ['sku', 'quantityRequired'],
  },
};

export default function AiChat({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (tab: any) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { addProductionTask, addProcurementTask } = useStore();

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsTyping(true);

    try {
      const currentContents = messages.map(m => ({ role: m.role, parts: [{ text: m.content }] }));
      currentContents.push({ role: 'user', parts: [{ text: userMessage }] });

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-preview",
        contents: currentContents,
        config: {
          systemInstruction: "You are Nautilus AI, a helpful supply chain assistant. You can help the user navigate the app or perform actions like creating production tickets or procurement requests.",
          tools: [{ functionDeclarations: [navigatePageDeclaration, createProductionTicketDeclaration, createProcurementRequestDeclaration] }],
        },
      });
      
      let finalContent = response.text || '';
      let functionResponseText = '';
      let systemContentMessage = '';

      const functionCalls = response.functionCalls;
      if (functionCalls && functionCalls.length > 0) {
        for (const call of functionCalls) {
          if (call.name === 'navigatePage') {
            const page = call.args?.page as string;
            if (['warehouse', 'production', 'logistics', 'sales', 'procurement', 'audit'].includes(page.toLowerCase())) {
              setActiveTab(page.toLowerCase());
              functionResponseText += `Navigated to ${page.toLowerCase()} page. `;
            }
          } else if (call.name === 'createProductionTicket') {
            const { productName, quantityRequired } = call.args as any;
            addProductionTask({ productName, quantityRequired }, 'Nautilus AI');
            functionResponseText += `Created structural production ticket for ${quantityRequired} of ${productName}. `;
          } else if (call.name === 'createProcurementRequest') {
            const { sku, quantityRequired } = call.args as any;
            addProcurementTask({ productName: sku, quantityRequired }, 'Nautilus AI');
            functionResponseText += `Created manual procurement request for ${quantityRequired} of ${sku}. `;
          }
        }
        
        systemContentMessage = `[System: Action performed successfully. Results: ${functionResponseText}]`;
      }

      if (!finalContent && functionResponseText) {
          finalContent = functionResponseText + "Is there anything else I can assist with?";
      }

      if (finalContent) {
        setMessages(prev => [
          ...prev, 
          // Store system's invisible actions if any, but render as part of model's response
          { role: 'model', content: finalContent }
        ]);
      } else {
        setMessages(prev => [
          ...prev, 
          { role: 'model', content: systemContentMessage || "Done." }
        ]);
      }
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { role: 'model', content: "Sorry, I encountered an error. Please try again." }]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="mx-3 mt-2 mb-2 p-3 bg-indigo-50 border border-indigo-100 hover:bg-indigo-100 hover:border-indigo-200 text-indigo-700 flex items-center justify-between rounded-lg transition-colors group shadow-sm shrink-0"
      >
        <div className="flex items-center gap-3 font-medium text-sm">
          <Bot className="h-5 w-5 text-indigo-600" />
          Ask Nautilus AI
        </div>
        <ChevronUp className="h-4 w-4 text-indigo-400 group-hover:text-indigo-600" />
      </button>
    );
  }

  return (
    <div className="mx-3 mt-2 mb-2 bg-white border border-slate-200 shadow-xl rounded-xl flex flex-col shrink-0" style={{ height: '380px' }}>
      <div className="p-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 rounded-t-xl shrink-0">
        <div className="flex items-center gap-2 font-semibold text-slate-800 text-sm">
          <Bot className="h-4 w-4 text-indigo-600" />
          Nautilus AI
        </div>
        <button 
          onClick={() => setIsOpen(false)}
          className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/30 text-sm">
        {messages.length === 0 && (
          <div className="text-center text-slate-500 mt-10 text-xs px-4 leading-relaxed">
            I can help you navigate Nautilus, create tickets, or manage procurement requests. How can I assist you today?
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex max-w-[90%] gap-2 ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}>
            <div className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center border ${
                msg.role === 'user' 
                  ? 'bg-slate-100 border-slate-200 text-slate-600' 
                  : 'bg-indigo-100 border-indigo-200 text-indigo-600'
              }`}>
              {msg.role === 'user' ? <User className="h-3 w-3" /> : <Bot className="h-3 w-3" />}
            </div>
            <div className={`rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
              msg.role === 'user' 
                ? 'bg-slate-900 text-white' 
                : 'bg-white border border-slate-200 text-slate-700 shadow-sm'
            }`}>
              {msg.content}
            </div>
          </div>
        ))}
        {isTyping && (
           <div className="flex max-w-[85%] gap-2 mr-auto">
              <div className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center border bg-indigo-100 border-indigo-200 text-indigo-600">
                <Bot className="h-3 w-3" />
              </div>
              <div className="rounded-xl px-3 py-2 text-xs bg-white border border-slate-200 text-slate-700 shadow-sm flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin text-slate-400" /> Thinking...
              </div>
           </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-slate-100 bg-white rounded-b-xl shrink-0">
        <div className="relative flex items-center">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask AI to do something..."
            className="w-full pl-3 pr-10 py-2 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-slate-50 transition-all placeholder:text-slate-400"
          />
          <button 
            onClick={handleSend}
            disabled={!input.trim() || isTyping}
            className="absolute right-1.5 p-1.5 text-slate-400 hover:text-indigo-600 disabled:opacity-50 disabled:hover:text-slate-400 transition-colors"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
