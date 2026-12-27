import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import CropDirectory from './components/CropDirectory';
import PlantDoctor from './components/PlantDoctor';
import WeatherForecast from './components/WeatherForecast';
import WeatherSoilAdvisory from './components/WeatherSoilAdvisory';
import NPKCalculator from './components/NPKCalculator';
import SeasonalPlanner from './components/SeasonalPlanner';
import CornerMenu from './components/CornerMenu';
import FloatingChatbot from './components/FloatingChatbot';
import { INDIAN_LANGUAGES } from './types';
import { 
  Sprout, 
  ShieldAlert, 
  Scale, 
  Calendar, 
  Globe, 
  Clock, 
  CloudSun, 
  Sparkles, 
  Bot, 
  Mic, 
  HelpCircle,
  Menu,
  X,
  Layers
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'crops' | 'doctor' | 'weather' | 'advisory' | 'npk' | 'planner'>('crops');
  const [currentTime, setCurrentTime] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    try {
      return localStorage.getItem('farming_language') || 'en';
    } catch (e) {
      return 'en';
    }
  });

  // Passed filter to Plant Doctor when navigating from Crop Directory
  const [passedCropFilter, setPassedCropFilter] = useState<string | undefined>(undefined);

  // AI Bot floating window state
  const [isAiBotOpen, setIsAiBotOpen] = useState(false);
  const [aiBotPrompt, setAiBotPrompt] = useState<string | null>(null);
  const [autoStartVoice, setAutoStartVoice] = useState(false);

  // Digital clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleOpenAiBot = (prompt?: string, startVoice?: boolean) => {
    setIsAiBotOpen(true);
    if (prompt) setAiBotPrompt(prompt);
    if (startVoice) setAutoStartVoice(true);
  };

  const handleSelectCropForDiagnosis = (cropName: string) => {
    setPassedCropFilter(cropName);
    setActiveTab('doctor');
  };

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col font-sans selection:bg-emerald-200 selection:text-emerald-950">
      
      {/* Top Bar Header Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Brand zone (One single title element) */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shadow-xs">
              <Sprout className="w-5 h-5 text-emerald-200" />
            </div>
            <div>
              <span style={{ fontFamily: 'system-ui' }} className="text-lg sm:text-xl font-black text-stone-950 tracking-tight flex items-center gap-1.5">
                Farming Information App
              </span>
            </div>
          </div>

          {/* Right Action zone & Corner Menu */}
          <div className="flex items-center gap-2 sm:gap-3 text-xs">
            {/* Language Selector */}
            <div className="hidden sm:flex items-center gap-1.5 bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl text-stone-800 font-semibold shadow-3xs">
              <Globe className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <select
                value={selectedLanguage}
                onChange={(e) => {
                  setSelectedLanguage(e.target.value);
                  try {
                    localStorage.setItem('farming_language', e.target.value);
                  } catch (err) {
                    // ignore
                  }
                }}
                className="bg-transparent border-none text-xs font-bold text-stone-900 focus:outline-none cursor-pointer"
              >
                {INDIAN_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="text-stone-900 bg-white">
                    {lang.nativeName} ({lang.name})
                  </option>
                ))}
              </select>
            </div>

            {/* Live Clock Widget */}
            <div className="hidden md:flex items-center gap-1.5 bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-xl text-stone-700 font-medium">
              <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="font-mono text-[11px] whitespace-nowrap">{currentTime || 'Live'}</span>
            </div>

            {/* Launch AI Bot Button */}
            <button
              onClick={() => handleOpenAiBot()}
              className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs px-3.5 py-1.5 rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            >
              <Bot className="w-4 h-4 text-emerald-200" />
              <span className="hidden sm:inline">Ask AgriBot</span>
            </button>

            {/* Corner Three-Dots Menu */}
            <CornerMenu 
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              selectedLanguage={selectedLanguage}
              onSelectLanguage={(code) => {
                setSelectedLanguage(code);
                localStorage.setItem('farming_language', code);
              }}
              onOpenAiBot={handleOpenAiBot}
            />
          </div>

        </div>
      </header>

      {/* Main App Content Area */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col gap-6">
        
        {/* Navigation Tabs Bar */}
        <div className="flex bg-white p-1.5 rounded-2xl border border-stone-200 shadow-xs shrink-0 self-start overflow-x-auto max-w-full gap-1">
          {[
            { id: 'crops', label: 'Crop Guides', icon: Sprout },
            { id: 'doctor', label: 'AI Plant Doctor', icon: ShieldAlert },
            { id: 'weather', label: 'Weather & Alerts', icon: CloudSun },
            { id: 'advisory', label: 'Weather & Soil', icon: Layers },
            { id: 'npk', label: 'Soil NPK & Trends', icon: Scale },
            { id: 'planner', label: 'Seasonal Planner', icon: Calendar },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold font-display transition-colors whitespace-nowrap cursor-pointer z-0 ${
                  isActive ? 'text-white' : 'text-stone-700 hover:text-stone-950 hover:bg-stone-100/70'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTabPill"
                    className="absolute inset-0 bg-emerald-800 rounded-xl -z-10 shadow-xs"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-stone-600'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Views with smooth fade-in and slide-up transitions */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-full"
          >
            {activeTab === 'crops' && (
              <CropDirectory 
                onSelectCropForDiagnosis={handleSelectCropForDiagnosis}
                onOpenAiBot={handleOpenAiBot}
              />
            )}

            {activeTab === 'doctor' && (
              <PlantDoctor 
                initialCropFilter={passedCropFilter}
                onOpenAiBot={handleOpenAiBot}
              />
            )}

            {activeTab === 'weather' && (
              <WeatherForecast 
                onAskAgriBot={(prompt) => handleOpenAiBot(prompt)}
                onOpenSoilAdvisory={() => setActiveTab('advisory')}
              />
            )}

            {activeTab === 'advisory' && (
              <WeatherSoilAdvisory
                onOpenAiBot={(prompt) => handleOpenAiBot(prompt)}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'npk' && (
              <NPKCalculator />
            )}

            {activeTab === 'planner' && (
              <SeasonalPlanner onOpenAiBot={handleOpenAiBot} />
            )}
          </motion.div>
        </AnimatePresence>

      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-stone-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-500 font-medium">
          <div className="flex items-center gap-2">
            <Sprout className="w-4 h-4 text-emerald-700" />
            <span className="font-bold text-stone-800">CropCure & AgriHub</span>
            <span>• Modern Agricultural Science & AI Advisory</span>
          </div>

          <div className="flex items-center gap-4 text-[11px]">
            <span>Supported across 9 Indian Regional Languages</span>
            <span>• Powered by Gemini AI</span>
          </div>
        </div>
      </footer>

      {/* Floating 24/7 AI AgriBot Assistant */}
      <FloatingChatbot 
        selectedLanguage={selectedLanguage} 
        activeTab={activeTab} 
        isOpenExternal={isAiBotOpen}
        onToggleExternal={setIsAiBotOpen}
        externalPrompt={aiBotPrompt}
        onClearExternalPrompt={() => setAiBotPrompt(null)}
        autoStartVoice={autoStartVoice}
        onClearVoiceTrigger={() => setAutoStartVoice(false)}
      />
    </div>
  );
}
