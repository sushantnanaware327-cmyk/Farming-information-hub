import React, { useState, useMemo } from 'react';
import { CROPS_DATA, INITIAL_SOIL_RECORDS } from '../data';
import { SoilTestRecord } from '../types';
import { 
  Scale, 
  Sparkles, 
  TrendingUp, 
  PlusCircle, 
  Download, 
  Trash2, 
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Sliders,
  FileSpreadsheet
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Legend, 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  ReferenceLine 
} from 'recharts';

export default function NPKCalculator() {
  const [selectedCropId, setSelectedCropId] = useState<string>('cotton');
  const [currentN, setCurrentN] = useState<number>(54);
  const [currentP, setCurrentP] = useState<number>(45);
  const [currentK, setCurrentK] = useState<number>(140);
  const [currentPh, setCurrentPh] = useState<number>(7.2);
  const [records, setRecords] = useState<SoilTestRecord[]>(() => {
    try {
      const saved = localStorage.getItem('soil_health_test_records');
      return saved ? JSON.parse(saved) : INITIAL_SOIL_RECORDS;
    } catch (e) {
      return INITIAL_SOIL_RECORDS;
    }
  });

  const [newPlotName, setNewPlotName] = useState('North Block (Cotton)');
  const [newCarbonPct, setNewCarbonPct] = useState(0.75);
  const [showLogModal, setShowLogModal] = useState(false);

  const activeCrop = useMemo(() => {
    return CROPS_DATA.find(c => c.id === selectedCropId) || CROPS_DATA[0];
  }, [selectedCropId]);

  // Target values based on crop
  const targetValues = useMemo(() => {
    switch (selectedCropId) {
      case 'cotton': return { n: 60, p: 55, k: 170, ph: 7.2 };
      case 'tomato': return { n: 60, p: 80, k: 180, ph: 6.5 };
      case 'wheat': return { n: 70, p: 45, k: 90, ph: 6.8 };
      case 'chilli': return { n: 65, p: 50, k: 130, ph: 6.8 };
      case 'onion': return { n: 55, p: 50, k: 160, ph: 6.5 };
      case 'rice': return { n: 80, p: 40, k: 80, ph: 6.2 };
      default: return { n: 50, p: 50, k: 120, ph: 6.8 };
    }
  }, [selectedCropId]);

  const diffN = currentN - targetValues.n;
  const diffP = currentP - targetValues.p;
  const diffK = currentK - targetValues.k;

  const handleSaveRecord = () => {
    const newRec: SoilTestRecord = {
      id: `soil-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      plotName: newPlotName,
      cropId: selectedCropId,
      cropName: activeCrop.name,
      nitrogenPpm: currentN,
      phosphorusPpm: currentP,
      potassiumPpm: currentK,
      soilPh: currentPh,
      organicCarbonPct: newCarbonPct,
      notes: `Logged on ${new Date().toLocaleDateString()}`
    };

    const updated = [...records, newRec];
    setRecords(updated);
    try {
      localStorage.setItem('soil_health_test_records', JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
    setShowLogModal(false);
  };

  const handleLoadRecord = (rec: SoilTestRecord) => {
    if (!rec) return;
    setCurrentN(rec.nitrogenPpm || 50);
    setCurrentP(rec.phosphorusPpm || 40);
    setCurrentK(rec.potassiumPpm || 120);
    setCurrentPh(rec.soilPh || 7.0);
    if (rec.cropId) setSelectedCropId(rec.cropId);
  };

  const handleDeleteRecord = (id: string) => {
    const filtered = records.filter(r => r.id !== id);
    setRecords(filtered);
    try {
      localStorage.setItem('soil_health_test_records', JSON.stringify(filtered));
    } catch (e) {
      // ignore
    }
  };

  const handleExportCsv = () => {
    try {
      const headers = 'Date,Plot,Crop,Nitrogen (PPM),Phosphorus (PPM),Potassium (PPM),pH,Organic Carbon (%)\n';
      const rows = records.map(r => `${r.date},"${r.plotName}","${r.cropName || ''}",${r.nitrogenPpm},${r.phosphorusPpm},${r.potassiumPpm},${r.soilPh},${r.organicCarbonPct}`).join('\n');
      const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Soil_Health_Report_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      console.warn('Export error', e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="bg-white p-5 rounded-3xl border border-stone-200/80 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-bold font-display text-stone-950 flex items-center gap-2">
            <Scale className="w-5 h-5 text-emerald-600" />
            Interactive Soil NPK Balance Calculator & Health Trends
          </h2>
          <p className="text-xs text-stone-600 mt-1">
            Input soil lab PPM readings, diagnose nutrient deficits, and visualize multi-season soil health trajectories using Recharts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowLogModal(true)}
            className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Log Soil Test</span>
          </button>
        </div>
      </div>

      {/* Top 2-Column: Sliders & Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Sliders Input Panel */}
        <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-5">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-900 border-b border-stone-100 pb-2">
            1. Configure Soil PPM & Targets
          </h3>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-stone-900">Target Crop</label>
            <select
              value={selectedCropId}
              onChange={(e) => setSelectedCropId(e.target.value)}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              {CROPS_DATA.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {crop.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-4 pt-1">
            {/* Nitrogen */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-rose-900">Nitrogen (N)</span>
                <span className="font-mono bg-rose-50 px-2 py-0.5 rounded border border-rose-200 text-rose-900">{currentN} PPM</span>
              </div>
              <input
                type="range"
                min="10"
                max="150"
                value={currentN}
                onChange={(e) => setCurrentN(Number(e.target.value))}
                className="w-full h-1.5 bg-rose-100 rounded-lg appearance-none cursor-pointer accent-rose-600"
              />
              <p className="text-[10px] text-stone-500 font-semibold">Crop Target: {targetValues.n} PPM</p>
            </div>

            {/* Phosphorus */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-cyan-900">Phosphorus (P)</span>
                <span className="font-mono bg-cyan-50 px-2 py-0.5 rounded border border-cyan-200 text-cyan-900">{currentP} PPM</span>
              </div>
              <input
                type="range"
                min="10"
                max="120"
                value={currentP}
                onChange={(e) => setCurrentP(Number(e.target.value))}
                className="w-full h-1.5 bg-cyan-100 rounded-lg appearance-none cursor-pointer accent-cyan-600"
              />
              <p className="text-[10px] text-stone-500 font-semibold">Crop Target: {targetValues.p} PPM</p>
            </div>

            {/* Potassium */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-amber-900">Potassium (K)</span>
                <span className="font-mono bg-amber-50 px-2 py-0.5 rounded border border-amber-200 text-amber-900">{currentK} PPM</span>
              </div>
              <input
                type="range"
                min="20"
                max="250"
                value={currentK}
                onChange={(e) => setCurrentK(Number(e.target.value))}
                className="w-full h-1.5 bg-amber-100 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
              <p className="text-[10px] text-stone-500 font-semibold">Crop Target: {targetValues.k} PPM</p>
            </div>

            {/* pH */}
            <div className="space-y-1.5 pt-2 border-t border-stone-100">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-emerald-950">Soil Reaction (pH)</span>
                <span className="font-mono bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-emerald-900">{currentPh} pH</span>
              </div>
              <input
                type="range"
                step="0.1"
                min="4.5"
                max="9.0"
                value={currentPh}
                onChange={(e) => setCurrentPh(Number(e.target.value))}
                className="w-full h-1.5 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
              <p className="text-[10px] text-stone-500 font-semibold">Ideal pH: {targetValues.ph} pH</p>
            </div>
          </div>
        </div>

        {/* Diagnostics & Recommendations Panel (2 cols) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>2. Soil Diagnostic & Treatment Recommendations</span>
            </h3>
            <span className="text-xs text-stone-500 font-bold">Target: {activeCrop.name}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* Nitrogen Status */}
            <div className="p-4 bg-rose-50/50 rounded-2xl border border-rose-100 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-rose-950">Nitrogen</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  diffN < -10 ? 'bg-rose-200 text-rose-900' : diffN > 10 ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'
                }`}>
                  {diffN < -10 ? 'Deficient' : diffN > 10 ? 'Surplus' : 'Balanced'}
                </span>
              </div>
              <p className="text-xs font-mono text-rose-900 font-bold">
                {diffN >= 0 ? `+${diffN}` : diffN} PPM delta
              </p>
              <p className="text-[11px] text-rose-950/80 leading-relaxed pt-1 border-t border-rose-100">
                {diffN < 0 
                  ? 'Apply vermicompost, mustard cake slurry, or well-cured FYM. Incorporate green manure like sunn hemp.'
                  : 'Avoid adding nitrogenous rich manures; deep irrigation helps flush root zones.'}
              </p>
            </div>

            {/* Phosphorus Status */}
            <div className="p-4 bg-cyan-50/50 rounded-2xl border border-cyan-100 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-cyan-950">Phosphorus</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  diffP < -10 ? 'bg-cyan-200 text-cyan-900' : diffP > 10 ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'
                }`}>
                  {diffP < -10 ? 'Deficient' : diffP > 10 ? 'Surplus' : 'Balanced'}
                </span>
              </div>
              <p className="text-xs font-mono text-cyan-900 font-bold">
                {diffP >= 0 ? `+${diffP}` : diffP} PPM delta
              </p>
              <p className="text-[11px] text-cyan-950/80 leading-relaxed pt-1 border-t border-cyan-100">
                {diffP < 0 
                  ? 'Apply steamed bone meal or PROM (Phosphate Rich Organic Manure). Inoculate with PSB bacteria.'
                  : 'Phosphorus is sufficient. Ensure soil pH is near neutral to keep P available.'}
              </p>
            </div>

            {/* Potassium Status */}
            <div className="p-4 bg-amber-50/50 rounded-2xl border border-amber-100 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black text-amber-950">Potassium</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  diffK < -15 ? 'bg-amber-200 text-amber-900' : diffK > 15 ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'
                }`}>
                  {diffK < -15 ? 'Deficient' : diffK > 15 ? 'Surplus' : 'Balanced'}
                </span>
              </div>
              <p className="text-xs font-mono text-amber-900 font-bold">
                {diffK >= 0 ? `+${diffK}` : diffK} PPM delta
              </p>
              <p className="text-[11px] text-amber-950/80 leading-relaxed pt-1 border-t border-amber-100">
                {diffK < 0 
                  ? 'Add wood ash in moderation, Potassium Schoenite, or eco-friendly Sulphate of Potash (SOP).'
                  : 'Potassium reservoir is optimal for strong stem vascular transport.'}
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Recharts Multi-Season Soil Health Trends */}
      <div className="bg-white p-6 rounded-3xl border border-stone-200/80 shadow-xs space-y-5" id="soil-health-trends-section">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-stone-100 pb-3">
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-stone-950 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>3. Multi-Season Soil Health Trajectory (Recharts Visualizer)</span>
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">Historical tests tracking NPK balance and soil organic carbon recovery</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCsv}
              className="bg-stone-50 hover:bg-stone-100 text-stone-800 border border-stone-200 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Chart 1: NPK Trends Area Chart */}
          <div className="p-4 bg-stone-50/60 rounded-2xl border border-stone-200/70 space-y-2">
            <span className="text-xs font-bold text-stone-900">Macronutrients (N-P-K in PPM)</span>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={records}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Area type="monotone" dataKey="nitrogenPpm" name="Nitrogen (N)" stroke="#e11d48" fill="#ffe4e6" />
                  <Area type="monotone" dataKey="phosphorusPpm" name="Phosphorus (P)" stroke="#0891b2" fill="#cffafe" />
                  <Area type="monotone" dataKey="potassiumPpm" name="Potassium (K)" stroke="#d97706" fill="#fef3c7" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Soil pH and Organic Carbon */}
          <div className="p-4 bg-stone-50/60 rounded-2xl border border-stone-200/70 space-y-2">
            <span className="text-xs font-bold text-stone-900">Soil Reaction (pH) & Organic Carbon (OC %)</span>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={records}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left" domain={[5.0, 8.5]} tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 1.5]} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <ReferenceLine yAxisId="left" y={6.8} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Target pH 6.8', fill: '#10b981', fontSize: 10 }} />
                  <Line yAxisId="left" type="monotone" dataKey="soilPh" name="Soil pH" stroke="#059669" strokeWidth={2} dot={{ r: 4 }} />
                  <Line yAxisId="right" type="monotone" dataKey="organicCarbonPct" name="Organic Carbon (%)" stroke="#7c3aed" strokeWidth={2} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Historical Logs Table */}
        <div className="space-y-2 pt-2">
          <div className="text-xs font-bold uppercase text-stone-600 tracking-wider">
            Soil Test Records ({records.length})
          </div>

          <div className="overflow-x-auto rounded-2xl border border-stone-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100 text-stone-800 font-bold border-b border-stone-200">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Plot Name</th>
                  <th className="p-3">Crop</th>
                  <th className="p-3">N (PPM)</th>
                  <th className="p-3">P (PPM)</th>
                  <th className="p-3">K (PPM)</th>
                  <th className="p-3">pH</th>
                  <th className="p-3">OC %</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 bg-white">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-stone-50 transition-colors">
                    <td className="p-3 font-mono font-semibold">{rec.date}</td>
                    <td className="p-3 font-semibold text-stone-900">{rec.plotName}</td>
                    <td className="p-3">{rec.cropName || 'General'}</td>
                    <td className="p-3 font-mono text-rose-700 font-bold">{rec.nitrogenPpm}</td>
                    <td className="p-3 font-mono text-cyan-700 font-bold">{rec.phosphorusPpm}</td>
                    <td className="p-3 font-mono text-amber-700 font-bold">{rec.potassiumPpm}</td>
                    <td className="p-3 font-mono text-emerald-700 font-bold">{rec.soilPh}</td>
                    <td className="p-3 font-mono text-purple-700 font-bold">{rec.organicCarbonPct}%</td>
                    <td className="p-3 text-right space-x-2">
                      <button
                        onClick={() => handleLoadRecord(rec)}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                        title="Load into sliders"
                      >
                        Load
                      </button>
                      <button
                        onClick={() => handleDeleteRecord(rec.id)}
                        className="text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                        title="Delete record"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Log Record Modal */}
      {showLogModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-stone-200">
            <h3 className="text-base font-bold text-stone-950 font-display">Log New Soil Test Record</h3>
            
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-stone-700">Plot Name</label>
                <input
                  type="text"
                  value={newPlotName}
                  onChange={(e) => setNewPlotName(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 mt-1 text-stone-900 font-semibold"
                />
              </div>

              <div>
                <label className="font-bold text-stone-700">Organic Carbon Fraction (%)</label>
                <input
                  type="number"
                  step="0.05"
                  value={newCarbonPct}
                  onChange={(e) => setNewCarbonPct(Number(e.target.value))}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 mt-1 text-stone-900 font-semibold"
                />
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-100 space-y-1 font-mono text-[11px]">
                <p>Nitrogen: <strong>{currentN} PPM</strong></p>
                <p>Phosphorus: <strong>{currentP} PPM</strong></p>
                <p>Potassium: <strong>{currentK} PPM</strong></p>
                <p>pH: <strong>{currentPh}</strong></p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowLogModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveRecord}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer shadow-xs"
              >
                Save Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
