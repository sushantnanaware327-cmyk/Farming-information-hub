import React, { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  ReferenceLine,
  CartesianGrid
} from 'recharts';
import { PlantedHarvestTimer, TaskRecord } from '../types';
import { CROPS_DATA } from '../data';
import {
  BarChart3,
  Timer,
  Calendar,
  Sprout,
  AlertTriangle,
  TrendingUp,
  Sparkles,
  Clock,
  Droplets,
  Layers,
  ArrowUpDown,
  Bot,
  Filter,
  CheckCircle2,
  ChevronRight,
  Info
} from 'lucide-react';

interface CropGrowthProgressChartProps {
  timers?: PlantedHarvestTimer[];
  onAddTask?: (task: TaskRecord) => void;
  onOpenAiBot?: (prompt?: string) => void;
  onSelectTimer?: (timerId: string) => void;
}

export interface CropGrowthChartItem {
  id: string;
  cropId: string;
  cropName: string;
  displayName: string;
  plotName: string;
  variety: string;
  plantedDate: string;
  targetHarvestDate: string;
  maturityDays: number;
  daysElapsed: number;
  daysRemaining: number;
  progressPercent: number;
  status: 'growing' | 'harvest_window' | 'ready' | 'overdue' | 'harvested';
  statusLabel: string;
  fillColor: string;
  targetYield?: string;
  notes?: string;
  isOverdue: boolean;
  isInHarvestWindow: boolean;
  isHarvested: boolean;
}

export default function CropGrowthProgressChart({
  timers: propTimers,
  onAddTask,
  onOpenAiBot,
  onSelectTimer
}: CropGrowthProgressChartProps) {
  // Stored timers state with local storage fallback and real-time event listener
  const [localTimers, setLocalTimers] = useState<PlantedHarvestTimer[]>(() => {
    if (propTimers && propTimers.length > 0) return propTimers;
    try {
      const saved = localStorage.getItem('planted_crop_harvest_timers');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore
    }
    return [];
  });

  // Keep local timers synced with props or window events
  useEffect(() => {
    if (propTimers) {
      setLocalTimers(propTimers);
    }
  }, [propTimers]);

  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const saved = localStorage.getItem('planted_crop_harvest_timers');
        if (saved) {
          setLocalTimers(JSON.parse(saved));
        }
      } catch (e) {
        // ignore
      }
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('planted_crop_harvest_timers_updated', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('planted_crop_harvest_timers_updated', handleStorageChange);
    };
  }, []);

  // Visualization mode: 'progress' (0-100% completion bar) or 'timeline' (days elapsed vs days remaining)
  const [chartMode, setChartMode] = useState<'progress' | 'timeline'>('progress');
  
  // Sort mode: 'closest' | 'progress' | 'crop' | 'planted'
  const [sortOption, setSortOption] = useState<'closest' | 'progress' | 'crop' | 'planted'>('closest');

  // Filter mode: 'active' (growing / window / ready) | 'all' (including harvested)
  const [filterMode, setFilterMode] = useState<'active' | 'all'>('active');

  // Selected crop ID for quick card focus
  const [highlightedCropId, setHighlightedCropId] = useState<string | null>(null);

  // Compute normalized chart dataset
  const chartData: CropGrowthChartItem[] = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const items: CropGrowthChartItem[] = localTimers.map((timer) => {
      const planted = new Date(timer.plantedDate);
      planted.setHours(0, 0, 0, 0);

      const target = new Date(timer.targetHarvestDate);
      target.setHours(0, 0, 0, 0);

      const totalDurationDays = Math.max(1, Math.round((target.getTime() - planted.getTime()) / (1000 * 60 * 60 * 24)));
      const daysElapsed = Math.max(0, Math.round((today.getTime() - planted.getTime()) / (1000 * 60 * 60 * 24)));
      const rawDaysRemaining = Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      
      const isHarvested = timer.status === 'harvested';
      const isOverdue = !isHarvested && rawDaysRemaining < 0;
      const isInHarvestWindow = !isHarvested && (rawDaysRemaining <= 7 && rawDaysRemaining >= 0);
      const isReady = !isHarvested && rawDaysRemaining === 0;

      // Progress percentage capped between 0 and 100 for standard display
      let progress = (daysElapsed / totalDurationDays) * 100;
      if (progress > 100) progress = 100;
      if (progress < 0) progress = 0;
      const progressPercent = Math.round(progress);

      // Color scheme according to biological readiness
      let fillColor = '#10b981'; // vibrant emerald (active vegetative/growing)
      let statusLabel = 'Growing';

      if (isHarvested) {
        fillColor = '#94a3b8'; // slate grey
        statusLabel = 'Harvest Completed';
      } else if (isOverdue) {
        fillColor = '#ef4444'; // red
        statusLabel = `Overdue (+${Math.abs(rawDaysRemaining)}d)`;
      } else if (isReady) {
        fillColor = '#f59e0b'; // amber gold
        statusLabel = 'Harvest Ready Today (Day 0)';
      } else if (isInHarvestWindow) {
        fillColor = '#f97316'; // orange
        statusLabel = `Harvest Window (${rawDaysRemaining}d left)`;
      } else if (progressPercent >= 75) {
        fillColor = '#059669'; // deep emerald
        statusLabel = `Late Maturation (${rawDaysRemaining}d left)`;
      } else if (progressPercent >= 45) {
        fillColor = '#10b981'; // green
        statusLabel = `Flowering / Podding (${rawDaysRemaining}d left)`;
      } else {
        fillColor = '#14b8a6'; // teal
        statusLabel = `Vegetative Growth (${rawDaysRemaining}d left)`;
      }

      // Short display name for Y-axis
      const displayName = `${timer.cropName} (${timer.plotName})`;

      return {
        id: timer.id,
        cropId: timer.cropId,
        cropName: timer.cropName,
        displayName,
        plotName: timer.plotName,
        variety: timer.variety || 'Hybrid',
        plantedDate: timer.plantedDate,
        targetHarvestDate: timer.targetHarvestDate,
        maturityDays: timer.maturityDays || totalDurationDays,
        daysElapsed,
        daysRemaining: Math.max(0, rawDaysRemaining),
        progressPercent,
        status: timer.status,
        statusLabel,
        fillColor,
        targetYield: timer.targetYield,
        notes: timer.notes,
        isOverdue,
        isInHarvestWindow,
        isHarvested
      };
    });

    // Apply Filter
    let filtered = items;
    if (filterMode === 'active') {
      filtered = items.filter(c => !c.isHarvested);
    }

    // Apply Sorting
    return [...filtered].sort((a, b) => {
      if (sortOption === 'closest') {
        // Fewest days remaining first
        return a.daysRemaining - b.daysRemaining;
      }
      if (sortOption === 'progress') {
        // Highest progress first
        return b.progressPercent - a.progressPercent;
      }
      if (sortOption === 'crop') {
        return a.cropName.localeCompare(b.cropName);
      }
      if (sortOption === 'planted') {
        return new Date(b.plantedDate).getTime() - new Date(a.plantedDate).getTime();
      }
      return 0;
    });
  }, [localTimers, filterMode, sortOption]);

  // Aggregate farm readiness statistics
  const stats = useMemo(() => {
    const active = chartData.filter(c => !c.isHarvested);
    const totalActive = active.length;
    if (totalActive === 0) {
      return {
        totalActive: 0,
        avgProgress: 0,
        harvestWindowCount: 0,
        closestCrop: null
      };
    }
    const avgProgress = Math.round(
      active.reduce((acc, curr) => acc + curr.progressPercent, 0) / totalActive
    );
    const harvestWindowCount = active.filter(c => c.isInHarvestWindow || c.isOverdue).length;
    
    // Sort by fewest days remaining for closest crop
    const sorted = [...active].sort((a, b) => a.daysRemaining - b.daysRemaining);
    const closestCrop = sorted[0] || null;

    return {
      totalActive,
      avgProgress,
      harvestWindowCount,
      closestCrop
    };
  }, [chartData]);

  // Custom Tooltip component for Recharts
  const CustomGrowthTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;
    const item: CropGrowthChartItem = payload[0].payload;

    return (
      <div className="bg-stone-900/95 backdrop-blur-md text-white p-4 rounded-2xl shadow-xl border border-stone-700/60 max-w-xs text-xs space-y-2 z-50">
        <div className="flex items-center justify-between border-b border-stone-800 pb-2">
          <div>
            <div className="font-bold text-sm text-amber-300">{item.cropName}</div>
            <div className="text-[11px] text-stone-400">{item.variety} • {item.plotName}</div>
          </div>
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide"
            style={{ backgroundColor: `${item.fillColor}33`, color: item.fillColor }}
          >
            {item.progressPercent}%
          </span>
        </div>

        <div className="space-y-1.5 pt-1 text-stone-300">
          <div className="flex justify-between items-center">
            <span className="text-stone-400">Harvest Stage:</span>
            <span className="font-semibold text-white">{item.statusLabel}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-stone-400">Days to Harvest:</span>
            <span className="font-bold text-amber-400">{item.daysRemaining} days remaining</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-stone-400">Maturity Progress:</span>
            <span className="font-medium text-stone-200">Day {item.daysElapsed} of {item.maturityDays}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-stone-400">Target Harvest Date:</span>
            <span className="font-medium text-stone-200">{item.targetHarvestDate}</span>
          </div>
          {item.targetYield && (
            <div className="flex justify-between items-center">
              <span className="text-stone-400">Expected Yield:</span>
              <span className="font-medium text-emerald-400">{item.targetYield}</span>
            </div>
          )}
        </div>

        {item.isInHarvestWindow && (
          <div className="bg-amber-950/60 border border-amber-600/40 text-amber-300 p-2 rounded-xl text-[11px] flex items-center gap-1.5 mt-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
            <span>Optimal harvesting window active. Prepare clean crates and labor!</span>
          </div>
        )}
      </div>
    );
  };

  // Dynamic calculated height for Recharts BarChart based on number of crops
  const chartHeight = Math.max(260, chartData.length * 48);

  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-xs overflow-hidden">
      {/* Top Banner / Card Header */}
      <div className="p-5 md:p-6 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-100/90 text-emerald-800 flex items-center justify-center shadow-xs">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-display text-stone-950 flex items-center gap-2">
                Crop Growth & Harvest Proximity Progress
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Real-time data visualization showing biological maturity progress and remaining days to harvest.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls & Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className="bg-stone-100 p-1 rounded-2xl flex items-center text-xs font-semibold">
            <button
              onClick={() => setChartMode('progress')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                chartMode === 'progress'
                  ? 'bg-emerald-800 text-white shadow-xs font-bold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>Progress Bar (%)</span>
            </button>
            <button
              onClick={() => setChartMode('timeline')}
              className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                chartMode === 'timeline'
                  ? 'bg-emerald-800 text-white shadow-xs font-bold'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Days Elapsed vs Remaining</span>
            </button>
          </div>

          {/* Sort Selector */}
          <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-2xl px-2.5 py-1.5 text-xs text-stone-700">
            <ArrowUpDown className="w-3.5 h-3.5 text-stone-500" />
            <select
              value={sortOption}
              onChange={(e) => setSortOption(e.target.value as any)}
              className="bg-transparent font-semibold text-stone-800 focus:outline-none cursor-pointer pr-1"
            >
              <option value="closest">Closest to Harvest</option>
              <option value="progress">Highest Progress %</option>
              <option value="crop">Crop Name (A-Z)</option>
              <option value="planted">Recently Planted</option>
            </select>
          </div>

          {/* Filter Status Selector */}
          <div className="flex items-center gap-1 bg-stone-50 border border-stone-200 rounded-2xl px-2.5 py-1.5 text-xs text-stone-700">
            <Filter className="w-3.5 h-3.5 text-stone-500" />
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as any)}
              className="bg-transparent font-semibold text-stone-800 focus:outline-none cursor-pointer pr-1"
            >
              <option value="active">Active Crops Only</option>
              <option value="all">Include Harvested</option>
            </select>
          </div>
        </div>
      </div>

      {/* Farm Maturity Quick Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-stone-100 bg-stone-50/70 border-b border-stone-100 text-xs">
        <div className="p-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4" />
          </div>
          <div>
            <div className="text-stone-500 text-[11px] font-medium">Active Crops</div>
            <div className="text-base font-extrabold text-stone-900">{stats.totalActive} Plots Planted</div>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </div>
          <div>
            <div className="text-stone-500 text-[11px] font-medium">Avg Harvest Readiness</div>
            <div className="text-base font-extrabold text-stone-900">{stats.avgProgress}% Matured</div>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-800 flex items-center justify-center shrink-0">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <div className="text-stone-500 text-[11px] font-medium">Harvest Window (≤7d)</div>
            <div className="text-base font-extrabold text-orange-700">
              {stats.harvestWindowCount} {stats.harvestWindowCount === 1 ? 'Crop' : 'Crops'} Imminent
            </div>
          </div>
        </div>

        <div className="p-4 flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-800 flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" />
          </div>
          <div className="truncate">
            <div className="text-stone-500 text-[11px] font-medium">Next Harvest Due</div>
            <div className="text-xs font-bold text-stone-900 truncate">
              {stats.closestCrop ? (
                <span>
                  <strong className="text-emerald-700">{stats.closestCrop.cropName}</strong> ({stats.closestCrop.daysRemaining}d left)
                </span>
              ) : (
                'None Planted'
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Data Visualization Chart Area */}
      <div className="p-5 md:p-6">
        {chartData.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto">
              <Sprout className="w-6 h-6" />
            </div>
            <p className="text-stone-600 font-semibold text-sm">No crops match the current filter.</p>
            <p className="text-xs text-stone-400 max-w-sm mx-auto">
              Add new planted crops in the countdown section or switch filter to "Include Harvested".
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Visual Guide / Milestone Legends */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-stone-600 bg-stone-50/90 p-3 rounded-2xl border border-stone-200/60">
              <div className="flex items-center gap-1.5 font-bold text-stone-800">
                <Layers className="w-3.5 h-3.5 text-emerald-700" />
                <span>Harvest Stage Legend:</span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500 inline-block"></span>
                  <span>Early Vegetative (&lt;45%)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span>
                  <span>Flowering / Podding (45-75%)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-700 inline-block"></span>
                  <span>Late Maturation (&gt;75%)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span>
                  <span className="font-semibold text-amber-700">Harvest Window (≤7d)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500 inline-block"></span>
                  <span className="font-semibold text-red-700">Ready / Overdue</span>
                </span>
              </div>
            </div>

            {/* Recharts Bar Chart Container */}
            <div className="w-full overflow-x-auto">
              <div style={{ minWidth: '600px', height: `${chartHeight}px` }}>
                <ResponsiveContainer width="100%" height="100%">
                  {chartMode === 'progress' ? (
                    // 1. Percentage Progress Bar Chart (0 to 100%)
                    <BarChart
                      layout="vertical"
                      data={chartData}
                      margin={{ top: 10, right: 30, left: 20, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                      <XAxis
                        type="number"
                        domain={[0, 100]}
                        tickFormatter={(val) => `${val}%`}
                        tick={{ fill: '#6b7280', fontSize: 11 }}
                        axisLine={{ stroke: '#d1d5db' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="displayName"
                        width={180}
                        tick={{ fill: '#1f2937', fontSize: 11, fontWeight: 600 }}
                        axisLine={{ stroke: '#d1d5db' }}
                      />
                      <Tooltip content={<CustomGrowthTooltip />} />
                      
                      {/* Milestone Reference Lines */}
                      <ReferenceLine x={25} stroke="#cbd5e1" strokeDasharray="2 2" label={{ value: '25% Vegetative', position: 'insideTopLeft', fill: '#94a3b8', fontSize: 9 }} />
                      <ReferenceLine x={50} stroke="#cbd5e1" strokeDasharray="2 2" label={{ value: '50% Flowering', position: 'insideTopLeft', fill: '#94a3b8', fontSize: 9 }} />
                      <ReferenceLine x={75} stroke="#cbd5e1" strokeDasharray="2 2" label={{ value: '75% Grain/Fruit Fill', position: 'insideTopLeft', fill: '#94a3b8', fontSize: 9 }} />
                      <ReferenceLine x={100} stroke="#ef4444" strokeWidth={1.5} label={{ value: '100% Target Harvest', position: 'insideTopRight', fill: '#ef4444', fontSize: 9, fontWeight: 'bold' }} />

                      <Bar
                        dataKey="progressPercent"
                        name="Growth Progress (%)"
                        radius={[0, 8, 8, 0]}
                        barSize={22}
                        onClick={(data) => {
                          if (data && data.id) {
                            setHighlightedCropId(data.id);
                            if (onSelectTimer) onSelectTimer(data.id);
                          }
                        }}
                      >
                        {chartData.map((entry) => (
                          <Cell
                            key={`cell-${entry.id}`}
                            fill={entry.fillColor}
                            cursor="pointer"
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  ) : (
                    // 2. Stacked Days Timeline: Days Elapsed vs Days Remaining
                    <BarChart
                      layout="vertical"
                      data={chartData}
                      margin={{ top: 10, right: 30, left: 20, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                      <XAxis
                        type="number"
                        tickFormatter={(val) => `${val}d`}
                        tick={{ fill: '#6b7280', fontSize: 11 }}
                        axisLine={{ stroke: '#d1d5db' }}
                      />
                      <YAxis
                        type="category"
                        dataKey="displayName"
                        width={180}
                        tick={{ fill: '#1f2937', fontSize: 11, fontWeight: 600 }}
                        axisLine={{ stroke: '#d1d5db' }}
                      />
                      <Tooltip content={<CustomGrowthTooltip />} />

                      {/* Stacked Bars: Days Elapsed + Days Remaining */}
                      <Bar
                        dataKey="daysElapsed"
                        name="Days Elapsed"
                        stackId="a"
                        fill="#059669"
                        barSize={22}
                      />
                      <Bar
                        dataKey="daysRemaining"
                        name="Days Remaining"
                        stackId="a"
                        fill="#fde047"
                        radius={[0, 8, 8, 0]}
                        barSize={22}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* Quick Interactive Crop Cards Grid */}
            <div className="pt-2">
              <div className="text-xs font-bold text-stone-700 mb-2 flex items-center justify-between">
                <span>Planted Crops Harvest Distance Summary</span>
                <span className="text-[11px] text-stone-400 font-normal">Click any card for instant AI agronomy advice</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {chartData.map((crop) => (
                  <div
                    key={crop.id}
                    onClick={() => {
                      setHighlightedCropId(crop.id);
                      if (onSelectTimer) onSelectTimer(crop.id);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all text-xs cursor-pointer ${
                      highlightedCropId === crop.id
                        ? 'border-emerald-600 bg-emerald-50/50 shadow-sm ring-2 ring-emerald-500/20'
                        : 'border-stone-200/80 bg-stone-50/40 hover:bg-stone-50 hover:border-stone-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-stone-900 flex items-center gap-1.5 truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: crop.fillColor }} />
                        <span className="truncate">{crop.cropName}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full font-bold text-[10px] shrink-0" style={{ backgroundColor: `${crop.fillColor}22`, color: crop.fillColor }}>
                        {crop.progressPercent}%
                      </span>
                    </div>

                    <div className="text-[11px] text-stone-500 mt-1 flex items-center justify-between">
                      <span>{crop.plotName}</span>
                      <span className="font-semibold text-stone-700">{crop.daysRemaining} days to go</span>
                    </div>

                    {/* Compact HTML progress bar for quick reference */}
                    <div className="w-full bg-stone-200/80 h-2 rounded-full overflow-hidden mt-2.5">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${crop.progressPercent}%`,
                          backgroundColor: crop.fillColor
                        }}
                      />
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-stone-200/60 flex items-center justify-between text-[11px]">
                      <span className="text-stone-500">
                        {crop.plantedDate} → <strong className="text-stone-800">{crop.targetHarvestDate}</strong>
                      </span>

                      {onOpenAiBot && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenAiBot(
                              `Give me harvest readiness assessment and preparation steps for ${crop.cropName} (${crop.variety}) in ${crop.plotName}. Planted on ${crop.plantedDate}, expected harvest date is ${crop.targetHarvestDate} (${crop.daysRemaining} days remaining, currently ${crop.progressPercent}% matured).`
                            );
                          }}
                          className="text-emerald-700 hover:text-emerald-900 font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>AI Tips</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
