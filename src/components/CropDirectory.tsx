import React, { useState } from 'react';
import { CROPS_DATA } from '../data';
import { Crop } from '../types';
import { 
  Sprout, 
  Search, 
  Droplets, 
  Sun, 
  Calendar, 
  CheckCircle2, 
  AlertOctagon, 
  Bug, 
  Sparkles, 
  ChevronRight,
  Layers,
  Flame,
  ArrowRight
} from 'lucide-react';

interface CropDirectoryProps {
  onSelectCropForDiagnosis?: (cropName: string) => void;
  onOpenAiBot?: (prompt?: string) => void;
}

export default function CropDirectory({ onSelectCropForDiagnosis, onOpenAiBot }: CropDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedCrop, setSelectedCrop] = useState<Crop>(() => CROPS_DATA[0]);

  const categories = ['All', 'Vegetable', 'Grain', 'Cash Crop'];

  const filteredCrops = CROPS_DATA.filter((crop) => {
    const matchesSearch = crop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          crop.scientificName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          crop.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || crop.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const activeCrop = selectedCrop || filteredCrops[0] || CROPS_DATA[0];

  return (
    <div className="space-y-6">
      {/* Search & Category Filter Header */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search crops by name, variety, season..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-stone-50 border border-stone-200 rounded-2xl pl-10 pr-4 py-2 text-xs font-semibold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-stone-100 hover:bg-stone-200/70 text-stone-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Crop List Sidebar + Active Crop Detailed View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Col: Crops List (4 cols) */}
        <div className="lg:col-span-4 space-y-3">
          <div className="text-xs font-extrabold uppercase text-stone-500 tracking-wider px-1">
            Botanical Directory ({filteredCrops.length})
          </div>

          <div className="space-y-2.5 max-h-[750px] overflow-y-auto pr-1">
            {filteredCrops.map((crop) => {
              const isSelected = selectedCrop.id === crop.id;
              return (
                <div
                  key={crop.id}
                  onClick={() => setSelectedCrop(crop)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer text-left ${
                    isSelected
                      ? 'bg-white border-emerald-600 shadow-md ring-1 ring-emerald-500'
                      : 'bg-white hover:bg-stone-50/80 border-stone-200/80 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-stone-950 font-display">{crop.name}</h3>
                        <span className="text-[10px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full border border-emerald-100">
                          {crop.category}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono italic text-stone-500 mt-0.5">{crop.scientificName}</p>
                    </div>
                    <ChevronRight className={`w-4 h-4 transition-transform ${isSelected ? 'text-emerald-700 translate-x-0.5' : 'text-stone-300'}`} />
                  </div>

                  <div className="grid grid-cols-3 gap-2 mt-3 pt-2.5 border-t border-stone-100 text-[10px] text-stone-600 font-semibold">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-amber-600" />
                      <span>{crop.maturityDays}d cycle</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-cyan-600" />
                      <span>{crop.waterNeeds}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Sun className="w-3 h-3 text-orange-500" />
                      <span>{crop.season.split(' ')[0]}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Col: Deep Crop Profile & Growth Stages (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-sm space-y-6">
            
            {/* Header Hero info */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-stone-100">
              <div>
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center font-bold">
                    <Sprout className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-stone-950 font-display">
                      {activeCrop.name}
                    </h2>
                    <p className="text-xs font-mono italic text-stone-500">
                      {activeCrop.scientificName} • {activeCrop.season}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                {onOpenAiBot && (
                  <button
                    onClick={() => onOpenAiBot(`Give me a detailed agronomic schedule and fertilizer management guide for ${activeCrop.name}.`)}
                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Ask AgriBot</span>
                  </button>
                )}
                {onSelectCropForDiagnosis && (
                  <button
                    onClick={() => onSelectCropForDiagnosis(activeCrop.name)}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <span>Diagnose Diseases</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Quick Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-100">
                <span className="text-[10px] font-bold text-stone-500 uppercase">Ideal Soil pH</span>
                <p className="text-sm font-extrabold text-stone-900 mt-0.5">{activeCrop.idealPh}</p>
              </div>
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-100">
                <span className="text-[10px] font-bold text-stone-500 uppercase">Field Spacing</span>
                <p className="text-sm font-extrabold text-stone-900 mt-0.5">{activeCrop.spacing}</p>
              </div>
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-100">
                <span className="text-[10px] font-bold text-stone-500 uppercase">Target N-P-K</span>
                <p className="text-sm font-extrabold text-emerald-900 mt-0.5">{activeCrop.npkRatio}</p>
              </div>
              <div className="p-3.5 bg-stone-50 rounded-2xl border border-stone-100">
                <span className="text-[10px] font-bold text-stone-500 uppercase">Germination</span>
                <p className="text-sm font-extrabold text-stone-900 mt-0.5">{activeCrop.germinationDays} - {activeCrop.germinationDays + 3} Days</p>
              </div>
            </div>

            {/* Agronomy Description */}
            <p className="text-xs sm:text-sm text-stone-700 leading-relaxed bg-emerald-50/30 p-4 rounded-2xl border border-emerald-100/50">
              {activeCrop.description}
            </p>

            {/* Companions & Common Pests */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100 space-y-2">
                <div className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Beneficial Companions</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeCrop.companions || []).map((comp, idx) => (
                    <span key={idx} className="bg-white text-emerald-900 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                      {comp}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-rose-50/50 rounded-2xl border border-rose-100 space-y-2">
                <div className="text-xs font-bold text-rose-950 flex items-center gap-1.5">
                  <AlertOctagon className="w-4 h-4 text-rose-600" />
                  <span>Antagonistic Crops</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeCrop.antagonists || []).map((ant, idx) => (
                    <span key={idx} className="bg-white text-rose-900 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                      {ant}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-amber-50/50 rounded-2xl border border-amber-100 space-y-2">
                <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                  <Bug className="w-4 h-4 text-amber-600" />
                  <span>High-Risk Pests</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(activeCrop.pests || []).map((pest, idx) => (
                    <span key={idx} className="bg-white text-amber-950 border border-amber-200 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                      {pest}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Growth Stages Timeline */}
            <div className="space-y-3 pt-2">
              <div className="text-xs font-extrabold uppercase text-stone-900 tracking-wider flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-700" />
                <span>Crop Phenology & Growth Stage Timeline</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {(activeCrop.stages || []).map((stage, idx) => (
                  <div key={idx} className="p-4 bg-stone-50 rounded-2xl border border-stone-200/70 space-y-2 hover:border-emerald-200 transition-colors">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-950 flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-black">
                          {idx + 1}
                        </span>
                        {stage.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold bg-white text-stone-700 px-2 py-0.5 rounded border border-stone-200">
                        {stage.dayRange}
                      </span>
                    </div>

                    <p className="text-[11px] text-stone-600">{stage.description}</p>

                    <div className="space-y-1 pt-1 border-t border-stone-200/50">
                      {(stage.careTips || []).map((tip, tipIdx) => (
                        <div key={tipIdx} className="text-[10px] text-stone-800 font-semibold flex items-start gap-1.5">
                          <span className="text-emerald-600 font-bold">•</span>
                          <span>{tip}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
