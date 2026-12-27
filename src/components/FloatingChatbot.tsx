import React, { useState, useEffect, useRef } from 'react';
import { ChatMessage, INDIAN_LANGUAGES } from '../types';
import { 
  Bot, 
  X, 
  Send, 
  Mic, 
  MicOff, 
  Sparkles, 
  Maximize2, 
  Minimize2, 
  Volume2, 
  VolumeX, 
  Copy, 
  Check,
  Compass,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FloatingChatbotProps {
  selectedLanguage?: string;
  activeTab?: string;
  isOpenExternal?: boolean;
  onToggleExternal?: (open: boolean) => void;
  externalPrompt?: string | null;
  onClearExternalPrompt?: () => void;
  autoStartVoice?: boolean;
  onClearVoiceTrigger?: () => void;
}

const STORAGE_KEY = 'agribot_floating_chat_history';

export default function FloatingChatbot({
  selectedLanguage = 'en',
  activeTab = 'crops',
  isOpenExternal,
  onToggleExternal,
  externalPrompt,
  onClearExternalPrompt,
  autoStartVoice,
  onClearVoiceTrigger
}: FloatingChatbotProps) {
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<string | null>(null);

  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const isOpen = isOpenExternal !== undefined ? isOpenExternal : internalIsOpen;
  const setIsOpen = (val: boolean) => {
    setInternalIsOpen(val);
    if (onToggleExternal) onToggleExternal(val);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setMessages(JSON.parse(saved));
      } else {
        initWelcome();
      }
    } catch (e) {
      initWelcome();
    }
  }, []);

  const initWelcome = () => {
    const welcome: ChatMessage = {
      id: 'welcome-1',
      role: 'assistant',
      content: '🌾 Namaskar! I am AgriBot, your 24/7 AI Agronomy Advisor. Ask me anything about crop protection, bio-pesticides, soil NPK remediation, or seasonal sowing practices!',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages([welcome]);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([welcome]));
    } catch (e) {
      // storage unavailable or full
    }
  };

  useEffect(() => {
    if (externalPrompt && externalPrompt.trim()) {
      setIsOpen(true);
      setIsMinimized(false);
      handleSend(externalPrompt);
      if (onClearExternalPrompt) onClearExternalPrompt();
    }
  }, [externalPrompt]);

  useEffect(() => {
    if (autoStartVoice) {
      setIsOpen(true);
      setIsMinimized(false);
      setTimeout(() => handleToggleVoice(), 200);
      if (onClearVoiceTrigger) onClearVoiceTrigger();
    }
  }, [autoStartVoice]);

  useEffect(() => {
    if (isOpen && !isMinimized) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isMinimized]);

  const handleToggleVoice = () => {
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SpeechRecognition) {
        setVoiceNotice('Voice recognition requires Chrome/Safari browser.');
        setTimeout(() => setVoiceNotice(null), 3000);
        return;
      }

      if (isListening) {
        if (recognitionRef.current) {
          try {
            recognitionRef.current.stop();
          } catch (e) {
            // ignore
          }
        }
        setIsListening(false);
      } else {
        const recognition = new SpeechRecognition();
        const activeLang = INDIAN_LANGUAGES.find(l => l.code === selectedLanguage);
        recognition.lang = activeLang?.locale || 'en-US';
        recognition.onstart = () => {
          setIsListening(true);
          setVoiceNotice('Listening... speak your farming question.');
        };
        recognition.onresult = (e: any) => {
          const text = e.results?.[0]?.[0]?.transcript || '';
          if (text) {
            setInputValue(prev => prev ? prev + ' ' + text : text);
          }
        };
        recognition.onerror = () => {
          setIsListening(false);
          setVoiceNotice(null);
        };
        recognition.onend = () => {
          setIsListening(false);
          setVoiceNotice(null);
        };
        recognitionRef.current = recognition;
        recognition.start();
      }
    } catch (err) {
      setIsListening(false);
      setVoiceNotice(null);
    }
  };

  const handleSpeak = (id: string, text: string) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window) || !window.speechSynthesis) return;
      if (isSpeaking === id) {
        window.speechSynthesis.cancel();
        setIsSpeaking(null);
        return;
      }
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*#_`>]/g, '');
      const utter = new SpeechSynthesisUtterance(clean);
      const activeLang = INDIAN_LANGUAGES.find(l => l.code === selectedLanguage);
      if (activeLang?.locale) utter.lang = activeLang.locale;
      utter.onend = () => setIsSpeaking(null);
      utter.onerror = () => setIsSpeaking(null);
      setIsSpeaking(id);
      window.speechSynthesis.speak(utter);
    } catch (e) {
      setIsSpeaking(null);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
    } catch (e) {
      // ignore
    }
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleSend = async (queryText?: string) => {
    const text = queryText || inputValue;
    if (!text.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const newHistory = [...messages, userMsg];
    setMessages(newHistory);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
    } catch (e) {
      // ignore
    }
    if (!queryText) setInputValue('');
    setIsLoading(true);

    try {
      const activeLangObj = INDIAN_LANGUAGES.find(l => l.code === selectedLanguage);
      const languageName = activeLangObj ? activeLangObj.name : 'English';

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language: languageName,
          cropContext: `Active Tab: ${activeTab.toUpperCase()}`,
          history: newHistory.slice(-6).map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });

      let botReply = '';
      if (response.ok) {
        const data = await response.json();
        botReply = data.reply || '';
      }

      if (!botReply) {
        const lower = text.toLowerCase();
        if (lower.includes('neem') || lower.includes('pesticide') || lower.includes('spray')) {
          botReply = `🌱 **Organic Bio-Pesticide Recipe (Neem & Garlic-Chili):**\n\n1. **Ingredients:** 50ml cold-pressed Neem Oil (10,000 PPM), 20g ground garlic-chili paste, 5ml liquid soap (emulsifier) per 10 Litres of water.\n2. **Application:** Spray during early morning (6-8 AM) or evening (5-7 PM) covering both upper and under leaf surfaces.\n3. **Target Pests:** Effective against aphids, whiteflies, thrips, and caterpillar larvae. Repeat every 7-10 days.`;
        } else if (lower.includes('npk') || lower.includes('nitrogen') || lower.includes('fertilizer') || lower.includes('soil')) {
          botReply = `🧪 **Soil Nutrient & NPK Recommendation:**\n\n- **For Nitrogen Deficiency:** Apply vermicompost (2 tons/acre) or incorporate green manure (Dhaincha/Sunn Hemp) before flowering.\n- **For Phosphorus:** Apply PROM (Phosphate Rich Organic Manure) or steamed bone meal.\n- **For Potassium:** Use Potassium Schoenite or SOP during peak boll/fruit filling stages.`;
        } else if (lower.includes('yellow') || lower.includes('curl') || lower.includes('disease') || lower.includes('blight')) {
          botReply = `🛡️ **Plant Pathology & Chlorosis Diagnosis:**\n\n- **Interveinal Yellowing:** Likely Zinc or Iron deficiency. Spray chelated micronutrient mixture (2g/L) with citric acid.\n- **Leaf Curl / Puckering:** Vector-transmitted viral curl caused by whiteflies. Install yellow sticky traps (15/acre) and spray 2% Neem oil.\n- **Concentric Leaf Spots:** Early blight fungal infection. Drench with *Trichoderma viride* or apply Mancozeb (2.5g/L).`;
        } else {
          botReply = `🌾 **AgriBot Advisory for ${activeTab.toUpperCase()}:**\n\nThank you for your agronomy query. Based on your climate zone and current crop stage, ensure optimal soil moisture using drip irrigation. Incorporate organic bio-fertilizers (*Azotobacter* & *PSB*) to maximize soil microbial health and nutrient uptake efficiency.`;
        }
      }

      const assistantMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: botReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      const finalHistory = [...newHistory, assistantMsg];
      setMessages(finalHistory);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(finalHistory));
      } catch (e) {
        // ignore
      }
    } catch (err) {
      console.warn('Chat request failed, using local fallback', err);
      const fallbackMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: `🌾 **AgriBot Advisory:**\n\nFor optimal crop performance: Maintain balanced N-P-K levels, monitor soil moisture before irrigation cycles, and apply Neem oil (5ml/L) as a prophylactic spray against common sucking pests.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      const finalHistory = [...newHistory, fallbackMsg];
      setMessages(finalHistory);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(finalHistory));
      } catch (e) {
        // ignore
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 font-sans flex flex-col items-end gap-3" id="floating-agribot-root">
      
      {/* Bot Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ 
              opacity: 1, 
              scale: 1, 
              y: 0,
              height: isMinimized ? 'auto' : '520px',
              width: '380px'
            }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white border border-stone-200 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-w-[92vw] shrink-0"
          >
            {/* Header */}
            <div className="bg-emerald-800 px-4 py-3 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center text-emerald-200">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold flex items-center gap-1.5 leading-none">
                    <span>AgriBot AI Q&A</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                  </h3>
                  <p className="text-[9px] text-emerald-200 font-medium mt-1">Smart AI Agronomist & Farming Advisor</p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setIsMinimized(!isMinimized)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-emerald-100 cursor-pointer"
                >
                  {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-emerald-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Minimized Bar */}
            {isMinimized && (
              <div 
                onClick={() => setIsMinimized(false)}
                className="p-3 bg-emerald-50 text-center text-xs font-bold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
              >
                Click to expand AgriBot conversation
              </div>
            )}

            {/* Main Chat Area */}
            {!isMinimized && (
              <>
                <div className="flex-grow overflow-y-auto p-4 space-y-3 bg-stone-50/50 min-h-0">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-2 max-w-[88%] ${
                        msg.role === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                      }`}
                    >
                      <div
                        className={`w-7 h-7 rounded-xl shrink-0 flex items-center justify-center font-bold text-[10px] ${
                          msg.role === 'user'
                            ? 'bg-emerald-800 text-white'
                            : 'bg-white border border-stone-200 text-emerald-800'
                        }`}
                      >
                        {msg.role === 'user' ? 'U' : <Bot className="w-4 h-4 text-emerald-700" />}
                      </div>

                      <div
                        className={`p-3 rounded-2xl border ${
                          msg.role === 'user'
                            ? 'bg-emerald-100/70 border-emerald-200 text-stone-900'
                            : 'bg-white border-stone-200 text-stone-900 shadow-xs'
                        }`}
                      >
                        <p className="text-xs font-medium whitespace-pre-line leading-relaxed">
                          {msg.content}
                        </p>

                        <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-black/5 text-[9px] text-stone-400 font-semibold">
                          <span>{msg.timestamp}</span>

                          {msg.role === 'assistant' && (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleSpeak(msg.id, msg.content)}
                                className="p-1 text-stone-500 hover:text-emerald-700 cursor-pointer"
                                title="Listen audio"
                              >
                                {isSpeaking === msg.id ? <VolumeX className="w-3 h-3 text-rose-500" /> : <Volume2 className="w-3 h-3" />}
                              </button>
                              <button
                                onClick={() => handleCopyText(msg.id, msg.content)}
                                className="p-1 text-stone-500 hover:text-emerald-700 cursor-pointer"
                                title="Copy"
                              >
                                {copiedId === msg.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {voiceNotice && (
                    <div className="p-2 bg-amber-50 border border-amber-200 rounded-xl text-[11px] font-semibold text-amber-900 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>{voiceNotice}</span>
                    </div>
                  )}

                  {isLoading && (
                    <div className="flex items-center gap-2 max-w-[75%] mr-auto">
                      <div className="w-7 h-7 rounded-xl bg-white border border-stone-200 shrink-0 flex items-center justify-center font-bold text-[10px] text-emerald-800">
                        <Bot className="w-4 h-4 text-emerald-700 animate-bounce" />
                      </div>
                      <div className="p-3 bg-white border border-stone-200 rounded-2xl text-xs text-stone-500 font-semibold">
                        AgriBot analyzing agronomic database...
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input form */}
                <div className="p-3 bg-white border-t border-stone-200 shrink-0">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSend();
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      placeholder="Ask crop pests, soil NPK, fertilizers..."
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      disabled={isLoading}
                      className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />

                    <button
                      type="button"
                      onClick={handleToggleVoice}
                      className={`p-2 rounded-xl border transition-all flex items-center justify-center cursor-pointer shrink-0 ${
                        isListening
                          ? 'bg-rose-600 text-white border-rose-600 animate-bounce'
                          : 'bg-stone-50 hover:bg-stone-100 text-stone-700 border-stone-200'
                      }`}
                      title="Speak query"
                    >
                      {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      type="submit"
                      disabled={!inputValue.trim() || isLoading}
                      className="p-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white transition-all cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Launcher Bubble */}
      {!isOpen && (
        <motion.button
          onClick={() => setIsOpen(true)}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="relative group w-14 h-14 bg-emerald-800 hover:bg-emerald-900 text-white rounded-full shadow-2xl border border-white/20 flex items-center justify-center cursor-pointer"
          title="Open AgriBot AI"
        >
          <Bot className="w-6 h-6 text-emerald-200" />
          <span className="absolute -top-1 -right-1 px-2 py-0.5 bg-amber-500 border border-white text-[8px] font-black text-stone-950 uppercase rounded-full shadow-xs flex items-center gap-0.5">
            <Sparkles className="w-2.5 h-2.5" />
            AI Bot
          </span>
        </motion.button>
      )}
    </div>
  );
}
