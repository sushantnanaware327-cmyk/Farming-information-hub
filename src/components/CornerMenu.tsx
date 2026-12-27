import React, { useState, useRef, useEffect } from 'react';
import { 
  MoreVertical, 
  Bot, 
  Sparkles, 
  ShieldAlert, 
  Scale, 
  Calendar, 
  Sprout, 
  Globe, 
  RotateCcw, 
  Check, 
  ChevronRight,
  Mic,
  CloudSun,
  Layers
} from 'lucide-react';
import { INDIAN_LANGUAGES } from '../types';

interface CornerMenuProps {
  activeTab: 'crops' | 'doctor' | 'weather' | 'advisory' | 'npk' | 'planner';
  onSelectTab: (tab: 'crops' | 'doctor' | 'weather' | 'advisory' | 'npk' | 'planner') => void;
  selectedLanguage: string;
  onSelectLanguage: (langCode: string) => void;
  onOpenAiBot: (prompt?: string, startVoice?: boolean) => void;
}

export default function CornerMenu({
  activeTab,
  onSelectTab,
  selectedLanguage,
  onSelectLanguage,
  onOpenAiBot,
}: CornerMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showLanguageSubmenu, setShowLanguageSubmenu] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowLanguageSubmenu(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const currentLangObj = INDIAN_LANGUAGES.find((l) => l.code === selectedLanguage) || INDIAN_LANGUAGES[0];

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {/* Three Dots Trigger Button in Corner */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`p-2 rounded-xl border transition-all flex items-center justify-center cursor-pointer shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
          isOpen
            ? 'bg-emerald-700 text-white border-emerald-800'
            : 'bg-white hover:bg-emerald-50 text-stone-800 border-stone-200'
        }`}
        title="More Options & AI Bot Menu"
        aria-label="Three dots corner menu"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div 
          className="absolute right-0 mt-2 w-72 sm:w-80 bg-white rounded-2xl shadow-2xl border border-stone-200 py-2.5 z-50 animate-in fade-in duration-150 text-stone-900 font-sans"
        >
          {/* Header */}
          <div className="px-4 py-2 border-b border-stone-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-emerald-600 flex items-center justify-center text-white text-[11px] font-black">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-stone-950">Quick Menu & AI Bot</p>
                <p className="text-[9px] text-emerald-700 font-semibold">Agricultural Intelligence Hub</p>
              </div>
            </div>
            <span className="text-[9px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-200">
              Active
            </span>
          </div>

          {/* Primary Action: Launch AI Bot */}
          <div className="p-2 border-b border-stone-100 bg-emerald-50/40">
            <button
              onClick={() => {
                setIsOpen(false);
                onOpenAiBot();
              }}
              className="w-full bg-emerald-700 hover:bg-emerald-800 text-white p-3 rounded-xl shadow-xs flex items-center justify-between group cursor-pointer transition-all active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5 text-left">
                <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center text-white border border-white/20">
                  <Bot className="w-5 h-5 text-emerald-200" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold leading-none">Launch AgriBot</span>
                    <span className="bg-amber-400 text-stone-950 font-black text-[8px] px-1.5 py-0.5 rounded-full uppercase">
                      24/7 AI
                    </span>
                  </div>
                  <p className="text-[10px] text-emerald-100 font-medium mt-0.5">
                    Instant agronomy Q&A & pathology
                  </p>
                </div>
              </div>
              <Sparkles className="w-4 h-4 text-amber-300" />
            </button>
          </div>

          {/* Navigation Links */}
          <div className="py-1 border-b border-stone-100">
            <div className="px-3 py-1 text-[9px] font-extrabold uppercase text-stone-400 tracking-wider">
              Navigation
            </div>

            <button
              onClick={() => {
                onSelectTab('crops');
                setIsOpen(false);
              }}
              className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold flex items-center justify-between hover:bg-stone-50 cursor-pointer ${
                activeTab === 'crops' ? 'text-emerald-700 font-bold bg-emerald-50/50' : 'text-stone-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Sprout className="w-3.5 h-3.5 text-emerald-600" />
                <span>Crop Directory</span>
              </div>
              {activeTab === 'crops' && <Check className="w-3 h-3 text-emerald-600" />}
            </button>

            <button
              onClick={() => {
                onSelectTab('doctor');
                setIsOpen(false);
              }}
              className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold flex items-center justify-between hover:bg-stone-50 cursor-pointer ${
                activeTab === 'doctor' ? 'text-emerald-700 font-bold bg-emerald-50/50' : 'text-stone-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                <span>AI Plant Doctor</span>
              </div>
              {activeTab === 'doctor' && <Check className="w-3 h-3 text-emerald-600" />}
            </button>

            <button
              onClick={() => {
                onSelectTab('weather');
                setIsOpen(false);
              }}
              className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold flex items-center justify-between hover:bg-stone-50 cursor-pointer ${
                activeTab === 'weather' ? 'text-emerald-700 font-bold bg-emerald-50/50' : 'text-stone-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <CloudSun className="w-3.5 h-3.5 text-sky-600" />
                <span>Weather & Alerts</span>
              </div>
              {activeTab === 'weather' && <Check className="w-3 h-3 text-emerald-600" />}
            </button>

            <button
              onClick={() => {
                onSelectTab('advisory');
                setIsOpen(false);
              }}
              className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold flex items-center justify-between hover:bg-stone-50 cursor-pointer ${
                activeTab === 'advisory' ? 'text-emerald-700 font-bold bg-emerald-50/50' : 'text-stone-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers className="w-3.5 h-3.5 text-emerald-700" />
                <span>Weather & Soil Advisory</span>
              </div>
              {activeTab === 'advisory' && <Check className="w-3 h-3 text-emerald-600" />}
            </button>

            <button
              onClick={() => {
                onSelectTab('npk');
                setIsOpen(false);
              }}
              className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold flex items-center justify-between hover:bg-stone-50 cursor-pointer ${
                activeTab === 'npk' ? 'text-emerald-700 font-bold bg-emerald-50/50' : 'text-stone-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Scale className="w-3.5 h-3.5 text-cyan-600" />
                <span>Soil NPK & Trends</span>
              </div>
              {activeTab === 'npk' && <Check className="w-3 h-3 text-emerald-600" />}
            </button>

            <button
              onClick={() => {
                onSelectTab('planner');
                setIsOpen(false);
              }}
              className={`w-full text-left px-3.5 py-1.5 text-xs font-semibold flex items-center justify-between hover:bg-stone-50 cursor-pointer ${
                activeTab === 'planner' ? 'text-emerald-700 font-bold bg-emerald-50/50' : 'text-stone-800'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Calendar className="w-3.5 h-3.5 text-amber-600" />
                <span>Seasonal Planner & Timers</span>
              </div>
              {activeTab === 'planner' && <Check className="w-3 h-3 text-emerald-600" />}
            </button>
          </div>

          {/* Language Switcher Submenu */}
          <div className="py-1 border-b border-stone-100">
            <button
              onClick={() => setShowLanguageSubmenu(!showLanguageSubmenu)}
              className="w-full text-left px-3.5 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-50 flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                <span>Language: <strong>{currentLangObj.nativeName}</strong></span>
              </div>
              <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showLanguageSubmenu ? 'rotate-90' : ''}`} />
            </button>

            {showLanguageSubmenu && (
              <div className="px-3 py-2 bg-stone-50 grid grid-cols-2 gap-1 max-h-36 overflow-y-auto">
                {INDIAN_LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => {
                      onSelectLanguage(lang.code);
                      setShowLanguageSubmenu(false);
                    }}
                    className={`text-left px-2 py-1 rounded text-[11px] font-bold flex items-center justify-between cursor-pointer ${
                      selectedLanguage === lang.code
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white hover:bg-emerald-50 text-stone-800 border border-stone-200'
                    }`}
                  >
                    <span className="truncate">{lang.nativeName}</span>
                    {selectedLanguage === lang.code && <Check className="w-2.5 h-2.5" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cache Reset Footer */}
          <div className="pt-1.5 px-3 flex items-center justify-between text-[10px] text-stone-500">
            <button
              onClick={() => {
                try {
                  localStorage.clear();
                } catch (e) {
                  // ignore
                }
                setCacheCleared(true);
                setTimeout(() => {
                  setCacheCleared(false);
                  setIsOpen(false);
                }, 1200);
              }}
              className="flex items-center gap-1 hover:text-rose-600 cursor-pointer py-1 font-semibold"
            >
              <RotateCcw className={`w-3 h-3 ${cacheCleared ? 'animate-spin text-emerald-600' : ''}`} />
              <span>{cacheCleared ? 'Cache Reset!' : 'Clear Cache'}</span>
            </button>
            <span className="font-mono text-[9px] text-stone-400">Gemini 24/7</span>
          </div>
        </div>
      )}
    </div>
  );
}
