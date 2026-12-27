import React, { useState, useMemo } from 'react';
import { CROPS_DATA } from '../data';
import { GrowthAlert, TaskRecord, UserCropPlan } from '../types';
import {
  generate7DayAlertSchedule,
  convertAlertToTask,
  formatDateISO
} from '../utils/growthAlertEngine';
import {
  BellRing,
  Calendar,
  Droplets,
  Flame,
  ShieldAlert,
  Sprout,
  Plus,
  Trash2,
  Check,
  Share2,
  Copy,
  AlertTriangle,
  Layers,
  ChevronRight,
  Info,
  Clock
} from 'lucide-react';

interface Props {
  onAddTask: (task: TaskRecord) => void;
}

export default function GrowthAlertSchedule({ onAddTask }: Props) {
  // Saved user crop plans in local storage or initial defaults
  const [cropPlans, setCropPlans] = useState<UserCropPlan[]>(() => {
    const saved = localStorage.getItem('seasonal_crop_plans');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        // fallback
      }
    }
    // Realistic default: Cotton sown 50 days ago, Tomato sown 48 days ago
    const today = new Date();
    
    const cottonSowing = new Date(today);
    cottonSowing.setDate(today.getDate() - 50);

    const tomatoSowing = new Date(today);
    tomatoSowing.setDate(today.getDate() - 48);

    return [
      { cropId: 'cotton', sowingDate: formatDateISO(cottonSowing) },
      { cropId: 'tomato', sowingDate: formatDateISO(tomatoSowing) }
    ];
  });

  // Selected filter states
  const [selectedDayOffset, setSelectedDayOffset] = useState<number | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filterCriticalOnly, setFilterCriticalOnly] = useState(false);
  const [selectedCropFilter, setSelectedCropFilter] = useState<string>('all');

  // Adding new crop modal or inline selector
  const [newCropIdToAdd, setNewCropIdToAdd] = useState<string>('chilli');
  const [newSowingDateToAdd, setNewSowingDateToAdd] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return formatDateISO(d);
  });

  // Added alerts tracking state for visual checkmarks
  const [addedAlertIds, setAddedAlertIds] = useState<Set<string>>(new Set());
  const [copiedNotification, setCopiedNotification] = useState(false);

  // Save crop plans to local storage whenever they change
  const savePlans = (updated: UserCropPlan[]) => {
    setCropPlans(updated);
    try {
      localStorage.setItem('seasonal_crop_plans', JSON.stringify(updated));
    } catch (e) {
      // ignore
    }
  };

  const handleAddCropPlan = () => {
    if (cropPlans.some((p) => p.cropId === newCropIdToAdd)) {
      // already exists, update date
      const updated = cropPlans.map((p) =>
        p.cropId === newCropIdToAdd ? { ...p, sowingDate: newSowingDateToAdd } : p
      );
      savePlans(updated);
      return;
    }
    const updated = [...cropPlans, { cropId: newCropIdToAdd, sowingDate: newSowingDateToAdd }];
    savePlans(updated);
  };

  const handleRemoveCropPlan = (cropId: string) => {
    const updated = cropPlans.filter((p) => p.cropId !== cropId);
    savePlans(updated);
  };

  const handleUpdateSowingDate = (cropId: string, newDate: string) => {
    const updated = cropPlans.map((p) => (p.cropId === cropId ? { ...p, sowingDate: newDate } : p));
    savePlans(updated);
  };

  const handleSetQuickPreset = (cropId: string, daysAgo: number) => {
    const target = new Date();
    target.setDate(target.getDate() - daysAgo);
    handleUpdateSowingDate(cropId, formatDateISO(target));
  };

  // Generate 7-day alerts using the agronomic engine
  const { alerts, cropSummaries } = useMemo(() => {
    return generate7DayAlertSchedule(cropPlans, new Date());
  }, [cropPlans]);

  // Filter alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((alert) => {
      if (selectedDayOffset !== 'all' && alert.dayOffset !== selectedDayOffset) return false;
      if (selectedCategory !== 'all' && alert.category !== selectedCategory) return false;
      if (filterCriticalOnly && alert.urgency !== 'Critical') return false;
      if (selectedCropFilter !== 'all' && alert.cropId !== selectedCropFilter) return false;
      return true;
    });
  }, [alerts, selectedDayOffset, selectedCategory, filterCriticalOnly, selectedCropFilter]);

  const handleAddAlertToTasks = (alert: GrowthAlert) => {
    const task = convertAlertToTask(alert);
    onAddTask(task);
    setAddedAlertIds((prev) => new Set(prev).add(alert.id));
    setTimeout(() => {
      // keep mark
    }, 2000);
  };

  // Copy 7-day schedule summary for WhatsApp / field workers
  const handleCopySchedule = () => {
    const title = `🌾 *7-Day Farm Growth & Alert Schedule*\n📅 Period: Next 7 Days (${alerts[0]?.calendarDate || 'Current'} onwards)\n\n`;
    const body = alerts
      .slice(0, 10)
      .map(
        (a) =>
          `• [${a.dayLabel}] *${a.cropName}* (${a.stageName}, Day ${a.cropAgeDays})\n  ⚡ *${a.title}*\n  📝 ${a.description}${a.dosageTip ? `\n  💡 Tip: ${a.dosageTip}` : ''}\n`
      )
      .join('\n');
    const footer = `\n🚜 Generated via Farming Information App Seasonal Intelligence`;

    try {
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(title + body + footer).catch(() => {});
      }
    } catch (e) {
      // ignore
    }
    setCopiedNotification(true);
    setTimeout(() => setCopiedNotification(false), 2500);
  };

  // Day array for tabs
  const daysArray = [
    { offset: 0, label: 'Today', short: 'Day 0' },
    { offset: 1, label: 'Tomorrow', short: 'Day 1' },
    { offset: 2, label: 'Day +2', short: 'Day 2' },
    { offset: 3, label: 'Day +3', short: 'Day 3' },
    { offset: 4, label: 'Day +4', short: 'Day 4' },
    { offset: 5, label: 'Day +5', short: 'Day 5' },
    { offset: 6, label: 'Day +6', short: 'Day 6' }
  ];

  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-xs p-5 sm:p-6 space-y-6">
      
      {/* Top Header & Intro */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-stone-100">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-xl bg-amber-500/10 text-amber-800 border border-amber-500/20">
              <BellRing className="w-4 h-4 text-amber-700 animate-pulse" />
            </span>
            <h3 className="text-base sm:text-lg font-bold font-display text-stone-950">
              7-Day Growth Cycle Alert Schedule
            </h3>
            <span className="bg-emerald-100 text-emerald-900 text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full">
              Automated Agronomy Engine
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-1">
            Calculates exact phenological stages and upcoming critical irrigation, nutrition, and IPM scouting milestones for your active crops over the next 7 days.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleCopySchedule}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-800 transition-colors cursor-pointer border border-stone-200"
            title="Copy 7-Day Alert Brief for WhatsApp or Print"
          >
            {copiedNotification ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-700" />
                <span className="text-emerald-800">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-stone-600" />
                <span>Export / Share Schedule</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Selected Crops Manager & Stage Monitor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
            <Sprout className="w-3.5 h-3.5 text-emerald-700" />
            Your Cultivated Crops & Sowing Baselines ({cropPlans.length})
          </span>
          <span className="text-[11px] text-stone-500">Adjust dates to simulate different growth phases</span>
        </div>

        {/* Crops Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {cropSummaries.map((summary) => (
            <div
              key={summary.crop.id}
              className="bg-stone-50/80 rounded-2xl border border-stone-200/80 p-4 space-y-3 relative hover:border-emerald-500/40 transition-all"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-bold text-stone-900 text-xs flex items-center gap-1.5">
                    {summary.crop.name}
                  </h4>
                  <p className="text-[10px] text-stone-500 font-mono">
                    {summary.crop.scientificName}
                  </p>
                </div>

                <button
                  onClick={() => handleRemoveCropPlan(summary.crop.id)}
                  className="text-stone-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                  title="Remove crop from schedule"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Current Age & Stage Status */}
              <div className="bg-white rounded-xl p-2.5 border border-stone-200/60 shadow-3xs space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-stone-600 font-medium">Growth Phase:</span>
                  <span className="font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/50 text-[10px]">
                    {summary.currentStageName}
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] text-stone-500 font-mono font-semibold">
                    <span>Day {summary.currentAgeDays} of {summary.maturityDays}</span>
                    <span>{summary.progressPercent}% to Harvest</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-emerald-700 h-1.5 rounded-full transition-all duration-500"
                      style={{ width: `${summary.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Sowing Date Config & Quick Preset Chips */}
              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-stone-600 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-stone-400" /> Sown on:
                  </label>
                  <input
                    type="date"
                    value={summary.sowingDate}
                    onChange={(e) => handleUpdateSowingDate(summary.crop.id, e.target.value)}
                    className="bg-white border border-stone-200 rounded-lg px-2 py-1 text-[11px] font-bold text-stone-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer"
                  />
                </div>

                {/* Quick Stage simulation buttons */}
                <div className="flex items-center gap-1 overflow-x-auto pt-1 text-[10px]">
                  <span className="text-[9px] text-stone-400 font-bold uppercase shrink-0">Stage Presets:</span>
                  <button
                    onClick={() => handleSetQuickPreset(summary.crop.id, 10)}
                    className="bg-white hover:bg-stone-200 text-stone-700 px-1.5 py-0.5 rounded border border-stone-200 whitespace-nowrap cursor-pointer"
                  >
                    Seedling (D10)
                  </button>
                  <button
                    onClick={() => handleSetQuickPreset(summary.crop.id, 35)}
                    className="bg-white hover:bg-stone-200 text-stone-700 px-1.5 py-0.5 rounded border border-stone-200 whitespace-nowrap cursor-pointer"
                  >
                    Veg (D35)
                  </button>
                  <button
                    onClick={() => handleSetQuickPreset(summary.crop.id, 65)}
                    className="bg-white hover:bg-stone-200 text-stone-700 px-1.5 py-0.5 rounded border border-stone-200 whitespace-nowrap cursor-pointer"
                  >
                    Bloom (D65)
                  </button>
                </div>
              </div>
            </div>
          ))}

          {/* Add Another Crop Card */}
          <div className="bg-stone-50/50 rounded-2xl border border-dashed border-stone-300 p-4 flex flex-col justify-center space-y-3">
            <span className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-emerald-700" /> Add Crop to Alert Engine
            </span>

            <div className="space-y-2 text-xs">
              <select
                value={newCropIdToAdd}
                onChange={(e) => setNewCropIdToAdd(e.target.value)}
                className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs font-bold text-stone-900"
              >
                {CROPS_DATA.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={newSowingDateToAdd}
                  onChange={(e) => setNewSowingDateToAdd(e.target.value)}
                  className="w-full bg-white border border-stone-200 rounded-xl px-2.5 py-1.5 text-xs font-medium text-stone-800"
                />
              </div>

              <button
                onClick={handleAddCropPlan}
                className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold py-1.5 rounded-xl text-xs transition-colors cursor-pointer shadow-3xs"
              >
                Include in 7-Day Plan
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Timeline Bar & Day Selector */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-amber-700" />
            7-Day Alert Horizon Timeline
          </span>

          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setSelectedDayOffset('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                selectedDayOffset === 'all'
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              View Full 7-Day Horizon ({alerts.length})
            </button>
          </div>
        </div>

        {/* Day Pills Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {daysArray.map((day) => {
            const count = alerts.filter((a) => a.dayOffset === day.offset).length;
            const hasCritical = alerts.some((a) => a.dayOffset === day.offset && a.urgency === 'Critical');
            const isSelected = selectedDayOffset === day.offset;

            return (
              <button
                key={day.offset}
                onClick={() => setSelectedDayOffset(day.offset)}
                className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                  isSelected
                    ? 'bg-emerald-800 text-white border-emerald-800 shadow-xs'
                    : 'bg-stone-50 hover:bg-stone-100/80 border-stone-200/80 text-stone-800'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className={`text-[10px] font-extrabold uppercase ${isSelected ? 'text-emerald-200' : 'text-stone-500'}`}>
                    {day.short}
                  </span>
                  {hasCritical && (
                    <span className="w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" title="Critical alert scheduled" />
                  )}
                </div>

                <div className="font-bold text-xs">
                  {day.label}
                </div>

                <div className="flex items-center justify-between w-full text-[10px]">
                  <span className={isSelected ? 'text-emerald-100' : 'text-stone-500'}>
                    {count} {count === 1 ? 'Alert' : 'Alerts'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter and Category Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-stone-500 mr-1">Filter by:</span>

          {/* Category Chips */}
          {['all', 'Irrigation', 'Fertilization', 'Pest Control', 'Canopy Care'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer capitalize ${
                selectedCategory === cat
                  ? 'bg-emerald-800 text-white shadow-3xs'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}

          {/* High Priority Only Toggle */}
          <button
            onClick={() => setFilterCriticalOnly(!filterCriticalOnly)}
            className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 border ${
              filterCriticalOnly
                ? 'bg-rose-50 text-rose-800 border-rose-300'
                : 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            <span>Critical Only</span>
          </button>
        </div>

        {/* Filter by Crop Dropdown */}
        {cropPlans.length > 1 && (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-stone-500">Crop:</span>
            <select
              value={selectedCropFilter}
              onChange={(e) => setSelectedCropFilter(e.target.value)}
              className="bg-stone-100 border border-stone-200 rounded-xl px-2.5 py-1 text-xs font-bold text-stone-800"
            >
              <option value="all">All Cultivated Crops</option>
              {cropPlans.map((p) => {
                const c = CROPS_DATA.find((item) => item.id === p.cropId);
                return (
                  <option key={p.cropId} value={p.cropId}>
                    {c ? c.name : p.cropId}
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {/* Generated Alert Schedule Feed */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-stone-500">
          <span>Scheduled Farm Actions ({filteredAlerts.length})</span>
          <span className="text-[10px] lowercase text-stone-400 font-normal">
            Click &quot;Add to Farm Tasks&quot; to log into your seasonal task board
          </span>
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="p-8 text-center bg-stone-50 rounded-2xl border border-stone-200 text-stone-500 text-xs font-semibold">
            No specific alerts match the selected criteria for this window. Choose another day tab or adjust filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredAlerts.map((alert) => {
              const isAdded = addedAlertIds.has(alert.id);

              // Category Icon
              let CatIcon = Sprout;
              if (alert.category === 'Irrigation') CatIcon = Droplets;
              if (alert.category === 'Fertilization') CatIcon = Flame;
              if (alert.category === 'Pest Control') CatIcon = ShieldAlert;

              return (
                <div
                  key={alert.id}
                  className={`rounded-2xl border p-4 space-y-3 flex flex-col justify-between transition-all bg-white ${
                    alert.urgency === 'Critical'
                      ? 'border-amber-300/80 bg-amber-50/15 shadow-xs'
                      : 'border-stone-200/80 shadow-3xs'
                  }`}
                >
                  <div className="space-y-2">
                    {/* Header line: Day label, crop badge, category badge */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-bold">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-stone-900 text-white px-2 py-0.5 rounded-md font-mono">
                          {alert.dayLabel}
                        </span>
                        <span className="bg-stone-100 text-stone-800 px-2 py-0.5 rounded-md">
                          {alert.cropName} (Day {alert.cropAgeDays})
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-md border flex items-center gap-1 ${
                            alert.urgency === 'Critical'
                              ? 'bg-rose-50 text-rose-800 border-rose-200 font-extrabold'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          <CatIcon className="w-3 h-3" />
                          {alert.category}
                        </span>
                      </div>
                    </div>

                    {/* Alert Title & Stage Context */}
                    <div>
                      <div className="text-[11px] text-stone-500 font-semibold mb-0.5">
                        Phenology: <span className="text-stone-700">{alert.stageName}</span>
                      </div>
                      <h4 className="text-xs font-bold text-stone-950 leading-snug">
                        {alert.title}
                      </h4>
                    </div>

                    {/* Description */}
                    <p className="text-xs text-stone-600 leading-relaxed">
                      {alert.description}
                    </p>

                    {/* Dosage / Care Tip Banner */}
                    {alert.dosageTip && (
                      <div className="bg-stone-50 rounded-xl p-2 text-[11px] text-stone-700 border border-stone-200/70 flex items-start gap-1.5">
                        <Info className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                        <span><strong className="text-stone-900">Agronomist Note:</strong> {alert.dosageTip}</span>
                      </div>
                    )}
                  </div>

                  {/* Footer Action: Add to Farm Log */}
                  <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-[10px] text-stone-400 font-mono">
                      Target: {alert.calendarDate}
                    </span>

                    <button
                      onClick={() => handleAddAlertToTasks(alert)}
                      disabled={isAdded}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isAdded
                          ? 'bg-emerald-100 text-emerald-900 cursor-default'
                          : 'bg-emerald-800 hover:bg-emerald-900 text-white shadow-3xs active:scale-95'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Logged to Tasks</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Farm Tasks</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
