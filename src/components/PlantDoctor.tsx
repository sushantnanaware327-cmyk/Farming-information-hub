import React, { useState } from 'react';
import { DISEASES_DATA, CROPS_DATA } from '../data';
import { DiseaseRecord } from '../types';
import { 
  ShieldAlert, 
  Search, 
  AlertTriangle, 
  Sparkles, 
  Leaf, 
  Check, 
  ExternalLink,
  Flame,
  Activity,
  Bot
} from 'lucide-react';

interface PlantDoctorProps {
  initialCropFilter?: string;
  onOpenAiBot?: (prompt?: string) => void;
}

export default function PlantDoctor({ initialCropFilter, onOpenAiBot }: PlantDoctorProps) {
  const [selectedCrop, setSelectedCrop] = useState<string>(initialCropFilter || 'All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDisease, setSelectedDisease] = useState<DiseaseRecord>(() => DISEASES_DATA[0]);

  const filteredDiseases = DISEASES_DATA.filter((dis) => {
    const matchesCrop = selectedCrop === 'All' || dis.crop.toLowerCase().includes(selectedCrop.toLowerCase());
    const matchesSearch = dis.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          dis.crop.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          dis.symptoms.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCrop && matchesSearch;
  });

  const activeDisease = selectedDisease || filteredDiseases[0] || DISEASES_DATA[0];

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold font-display text-stone-950 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            AI Plant Doctor & Disease Diagnostic Desk
          </h2>
          <p className="text-xs text-stone-600 mt-1">
            Identify pathogens, fungal leaf blights, viral curl, and nutrient chlorosis with instant organic and bio-chemical remedies.
          </p>
        </div>

        <div className="flex gap-2">
          {onOpenAiBot && (
            <button
              onClick={() => onOpenAiBot('I have spotted yellow spots and leaf curling on my crops. Help me diagnose the exact fungal or pest pathogen and give me an organic spray formulation.')}
              className="bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer transition-all active:scale-95"
            >
              <Bot className="w-4 h-4 text-emerald-200" />
              <span>Consult AgriBot AI</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200/80 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search symptoms (e.g. leaf curl, spots)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-stone-50 border border-stone-200 rounded-xl pl-9 pr-3 py-1.5 text-xs font-semibold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1">
          <span className="text-xs font-bold text-stone-600 whitespace-nowrap">Filter Crop:</span>
          {['All', 'Cotton', 'Tomato', 'Chilli', 'Wheat', 'Rice'].map((cropName) => (
            <button
              key={cropName}
              onClick={() => setSelectedCrop(cropName)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedCrop === cropName
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-stone-100 hover:bg-stone-200/70 text-stone-700'
              }`}
            >
              {cropName}
            </button>
          ))}
        </div>
      </div>

      {/* Main Diagnostic Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Side: Pathogen List */}
        <div className="lg:col-span-4 space-y-2.5">
          <div className="text-xs font-extrabold uppercase text-stone-500 tracking-wider px-1">
            Diagnosed Disorders ({filteredDiseases.length})
          </div>

          <div className="space-y-2.5 max-h-[700px] overflow-y-auto pr-1">
            {filteredDiseases.map((dis) => {
              const isSelected = selectedDisease.id === dis.id;
              return (
                <div
                  key={dis.id}
                  onClick={() => setSelectedDisease(dis)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer text-left ${
                    isSelected
                      ? 'bg-white border-rose-600 shadow-md ring-1 ring-rose-500'
                      : 'bg-white hover:bg-stone-50/80 border-stone-200/80 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-stone-950 leading-tight">{dis.name}</h4>
                      <p className="text-[11px] font-medium text-stone-500 mt-0.5">Affects: {dis.crop}</p>
                    </div>
                    <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border shrink-0 ${
                      dis.severity === 'Critical' ? 'bg-rose-100 text-rose-800 border-rose-200' :
                      dis.severity === 'High' ? 'bg-orange-100 text-orange-800 border-orange-200' :
                      'bg-amber-100 text-amber-800 border-amber-200'
                    }`}>
                      {dis.severity}
                    </span>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-stone-100 flex items-center justify-between text-[10px]">
                    <span className="font-bold text-stone-600">{dis.pathogen}</span>
                    <span className="text-rose-700 font-bold">View Remedies →</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Detailed Remedy & Management Deck */}
        <div className="lg:col-span-8">
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-stone-200/80 shadow-sm space-y-6">
            
            {/* Disorder Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b border-stone-100">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg sm:text-xl font-extrabold text-stone-950 font-display">
                    {activeDisease.name}
                  </h3>
                  <span className="text-[10px] bg-rose-50 text-rose-800 font-bold px-2 py-0.5 rounded-full border border-rose-200">
                    {activeDisease.pathogen}
                  </span>
                </div>
                <p className="text-xs font-medium text-stone-500 mt-0.5">
                  Host Crop Susceptibility: <strong>{activeDisease.crop}</strong>
                </p>
              </div>

              {onOpenAiBot && (
                <button
                  onClick={() => onOpenAiBot(`Give me an exact preparation recipe and dosage for treating ${activeDisease.name} on ${activeDisease.crop}.`)}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Generate Spray Recipe</span>
                </button>
              )}
            </div>

            {/* Visual Symptoms Checklist */}
            <div className="p-4 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-2">
              <span className="text-xs font-bold text-stone-950 uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-rose-600" />
                Key Diagnostic Symptoms
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {(activeDisease.symptoms || []).map((sym, idx) => (
                  <div key={idx} className="bg-white p-2.5 rounded-xl border border-stone-200/70 text-xs text-stone-800 font-medium flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>{sym}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Two-Column Remedies: Organic First vs Chemical Backstop */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              {/* Organic & Bio-Dynamic Remedies */}
              <div className="p-5 bg-emerald-50/50 rounded-2xl border border-emerald-200/80 space-y-3">
                <div className="flex items-center gap-2 text-emerald-950 font-bold text-xs uppercase tracking-wider">
                  <Leaf className="w-4 h-4 text-emerald-700" />
                  <span>Organic & Biological Solutions</span>
                </div>

                <div className="space-y-2">
                  {(activeDisease.organicTreatment || []).map((cure, idx) => (
                    <div key={idx} className="bg-white p-3 rounded-xl border border-emerald-100 text-xs text-emerald-950 font-semibold flex items-start gap-2 shadow-3xs">
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[9px] flex items-center justify-center font-bold shrink-0 mt-0.5">
                        ✓
                      </span>
                      <span>{cure}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Chemical Treatment & Prevention */}
              <div className="p-5 bg-stone-50 rounded-2xl border border-stone-200/80 space-y-3">
                <div className="flex items-center gap-2 text-stone-950 font-bold text-xs uppercase tracking-wider">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>Targeted Chemical Options & Prevention</span>
                </div>

                <div className="space-y-2">
                  <div className="text-[10px] font-bold uppercase text-stone-500">Chemical Formulations:</div>
                  {(activeDisease.chemicalTreatment || []).map((chem, idx) => (
                    <div key={idx} className="bg-white p-2.5 rounded-xl border border-stone-200 text-xs text-stone-900 font-semibold">
                      {chem}
                    </div>
                  ))}

                  <div className="text-[10px] font-bold uppercase text-stone-500 pt-2">Cultural Prevention:</div>
                  {(activeDisease.prevention || []).slice(0, 2).map((prev, idx) => (
                    <div key={idx} className="text-xs text-stone-700 flex items-start gap-1.5">
                      <span className="text-emerald-600 font-bold">•</span>
                      <span>{prev}</span>
                    </div>
                  ))}
                </div>
              </div>

            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
