/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Calculator, Trash2, RefreshCw, Plus, Settings, Paperclip, Sigma, Key, CheckCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { Message } from './types';
import { streamChat } from './gemini';

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [hasUserKey, setHasUserKey] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        try {
          const hasKey = await window.aistudio.hasSelectedApiKey();
          setHasUserKey(hasKey);
        } catch (e) {
          console.error("Error checking API key status", e);
        }
      }
    };
    checkKey();
  }, []);

  const handleConnectKey = async () => {
    if (window.aistudio) {
      try {
        await window.aistudio.openSelectKey();
        setHasUserKey(true);
      } catch (e) {
        console.error("Error opening key selector", e);
      }
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    const assistantId = (Date.now() + 1).toString();
    const assistantMessage: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, assistantMessage]);

    try {
      let fullContent = '';
      const stream = streamChat([...messages, userMessage]);
      
      for await (const chunk of stream) {
        fullContent += chunk;
        setMessages(prev => 
          prev.map(msg => 
            msg.id === assistantId ? { ...msg, content: fullContent } : msg
          )
        );
      }
    } catch (error) {
      setMessages(prev => 
        prev.map(msg => 
          msg.id === assistantId 
            ? { ...msg, content: 'Xin lỗi, đã có lỗi xảy ra khi kết nối với máy chủ tính toán. Vui lòng thử lại.' } 
            : msg
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
  };

  return (
    <div className="grid h-screen grid-cols-[280px_1fr] grid-rows-[64px_1fr_100px] bg-[#f8fafc] font-sans text-slate-800 antialiased overflow-hidden">
      {/* Sidebar */}
      <aside className="row-span-full flex h-screen flex-col border-r border-slate-200 bg-white p-6 shadow-sm z-20">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-lg shadow-indigo-200">
            <Sigma className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">MathGenius AI</h1>
        </div>
        
        <button 
          onClick={clearChat}
          className="mb-8 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-3 text-sm font-semibold text-white transition-all hover:bg-slate-800 hover:shadow-lg active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Bài toán mới
        </button>

        <div className="flex-1 overflow-y-auto px-1">
          <div className="mb-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-slate-500">Hạn mức sử dụng</p>
              <div className={`h-2 w-2 rounded-full ${hasUserKey ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
            </div>
            <div className="p-4">
              {hasUserKey ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <CheckCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Đã kích hoạt khóa</p>
                      <p className="text-[10px] text-emerald-600 font-medium">Sử dụng không giới hạn</p>
                    </div>
                  </div>
                  <button
                    onClick={handleConnectKey}
                    className="w-full rounded-lg border border-slate-200 py-2 text-[11px] font-semibold text-slate-600 transition-all hover:bg-slate-50"
                  >
                    Thay đổi tài khoản
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    Kết nối tài khoản Gemini cá nhân để sử dụng mô hình Pro với độ chính xác cao và <strong>không giới hạn số lượt giải toán</strong>.
                  </p>
                  <button
                    onClick={handleConnectKey}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-100 transition-all hover:bg-indigo-700 hover:shadow-lg active:scale-[0.98]"
                  >
                    <Key className="h-3.5 w-3.5" />
                    Kết nối Google Account
                  </button>
                  <a 
                    href="https://ai.google.dev/gemini-api/docs/billing" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="block text-center text-[9px] font-medium text-slate-400 hover:text-indigo-500 transition-colors"
                  >
                    Tìm hiểu về hạn mức và thanh toán →
                  </a>
                </div>
              )}
            </div>
          </div>

          <p className="mb-4 text-[10px] font-bold uppercase tracking-[0.15em] text-slate-400 pl-2">Lịch sử giải toán</p>
          <div className="space-y-1">
            <div className="flex cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-slate-100 px-4 py-3 text-sm font-medium text-slate-900 transition-colors">
              <span>Bản nháp hiện tại</span>
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
            {['Tính tích phân bội', 'Giải hệ phương trình', 'Tối ưu hóa hàm số'].map((item) => (
              <div key={item} className="cursor-pointer rounded-md border border-transparent px-4 py-3 text-sm text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700 text-ellipsis overflow-hidden whitespace-nowrap">
                {item}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-6 text-[10px] font-medium text-slate-400 uppercase tracking-widest">
          High Precision Mode: Active
        </div>
      </aside>

      {/* Header */}
      <header className="col-start-2 flex items-center justify-between border-b border-slate-200 bg-white px-8 h-16 sticky top-0 z-10 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="font-bold text-slate-900">Math Solver</span>
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-bold text-indigo-600 border border-indigo-100 uppercase tracking-tight">
            Gemini 3.1 Pro Expertise
          </span>
        </div>
        <div className="flex items-center gap-6 text-sm font-medium text-slate-600">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            Vận hành chính xác
          </div>
          <button className="flex items-center gap-2 hover:text-slate-900 transition-colors">
            <Settings className="h-4 w-4" />
            Cài đặt
          </button>
        </div>
      </header>

      {/* Main Chat Area */}
      <main className="col-start-2 overflow-y-auto px-8 py-8 md:px-12 lg:px-20">
        <div className="mx-auto max-w-4xl space-y-8">
          {messages.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex h-full flex-col items-center justify-center text-center py-20"
            >
              <div className="mb-10 p-1 bg-gradient-to-tr from-indigo-500 to-emerald-400 rounded-3xl shrink-0">
                <div className="bg-white rounded-[22px] px-8 py-10 shadow-xl border border-white/50">
                   <Calculator className="mx-auto mb-6 h-16 w-16 text-indigo-600" />
                   <h2 className="mb-3 text-2xl font-black tracking-tight text-slate-900">Chuyên Gia Toán Học AI</h2>
                   <p className="max-w-md text-slate-500 leading-relaxed">
                     Hệ thống được tối ưu hóa cho độ chính xác tính toán cao nhất. Sử dụng mô hình Pro để giải quyết các bài toán phức tạp.
                   </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 w-full max-w-2xl">
                {['Tìm đạo hàm của hàm số $f(x) = \sin(x^2)$', 'Giải hệ phương trình: $x+y=5, 2x-y=1$', 'Tính tích phân $\int_0^\pi \sin(x) dx$', 'Chứng minh định lý Pythagoras'].map((suggest) => (
                  <button
                    key={suggest}
                    onClick={() => {
                      const cleanSuggest = suggest.replace(/\$/g, '');
                      setInput(cleanSuggest);
                    }}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-all hover:border-indigo-400 hover:shadow-md active:scale-[0.98]"
                  >
                    <p className="text-xs font-semibold text-slate-700 text-left line-clamp-2">{suggest.replace(/\$/g, '')}</p>
                    <Plus className="h-4 w-4 text-slate-300 shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <AnimatePresence mode="popLayout" initial={false}>
              {messages.map((message) => (
                <motion.div
                  key={message.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-4 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                    message.role === 'user' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-indigo-600'
                  }`}>
                    {message.role === 'user' ? <User className="h-5 w-5" /> : <Sigma className="h-5 w-5" />}
                  </div>
                  <div className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-6 py-4 transition-all shadow-sm ${
                    message.role === 'user' 
                      ? 'bg-slate-900 text-white rounded-br-none' 
                      : 'bg-white border border-slate-200 rounded-bl-none'
                  }`}>
                    <div className={`prose max-w-none ${message.role === 'user' ? 'prose-invert text-white' : 'text-slate-800'}`}>
                      <ReactMarkdown 
                        remarkPlugins={[remarkMath]} 
                        rehypePlugins={[rehypeKatex]}
                      >
                        {message.content || (isLoading && message.role === 'assistant' ? 'Đang tính toán chính xác...' : '')}
                      </ReactMarkdown>
                    </div>
                    {message.role === 'assistant' && !isLoading && (
                      <div className="mt-4 border-t border-slate-100 pt-2 flex items-center gap-2">
                         <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[9px] font-bold text-indigo-600 uppercase tracking-tighter">
                           Precision: High-Confidence | Engine: Gemini 3.1 Pro
                         </span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Input Area */}
      <section className="col-start-2 bg-[#f8fafc] px-8 pb-8 pt-0 h-[100px] md:px-12 lg:px-20">
        <div className="mx-auto max-w-4xl">
          <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-2 pr-3 shadow-lg shadow-slate-200/50 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-100 transition-all">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Nhập bài toán cần giải chính xác..."
              className="flex-1 bg-transparent px-4 py-3 font-medium text-slate-800 placeholder-slate-400 outline-none"
            />
            <div className="flex items-center gap-2">
              <button className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 transition-colors">
                <Paperclip className="h-5 w-5" />
              </button>
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className={`flex h-10 w-10 items-center justify-center rounded-lg transition-all ${
                  input.trim() && !isLoading 
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 hover:scale-105 active:scale-95' 
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                {isLoading ? <RefreshCw className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </button>
            </div>
          </div>
          <div className="mt-3 flex justify-center">
             <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
               Chuyên gia toán học AI • Hoạt động với độ chính xác tối ưu
             </span>
          </div>
        </div>
      </section>
    </div>
  );
}



