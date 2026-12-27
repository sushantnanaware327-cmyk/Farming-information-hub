import React, { useState, useEffect, useMemo } from 'react';
import { PlantedHarvestTimer, TaskRecord } from '../types';
import { CROPS_DATA } from '../data';
import {
  Timer,
  Calendar,
  Clock,
  Sparkles,
  Sprout,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  Droplets,
  Scale,
  MapPin,
  TrendingUp,
  Award,
  Edit3,
  Share2,
  RotateCcw,
  Bot,
  ExternalLink,
  Sliders,
  Check,
  Bell,
  BellRing,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';

// Web Audio API Synthesizer for high-visibility audible alert chime
function playHarvestAlertChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    if (ctx.state === 'suspended') {
      ctx.resume();
    }
    // Harmonious 4-note ascending harvest arpeggio (C5 -> E5 -> G5 -> C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.12);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + idx * 0.12 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + idx * 0.12 + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.12);
      osc.stop(ctx.currentTime + idx * 0.12 + 0.55);
    });
  } catch (e) {
    // Graceful fallback if Web Audio is restricted
  }
}

export interface ZeroHarvestAlert {
  timerId: string;
  cropName: string;
  plotName: string;
  variety?: string;
  targetHarvestDate: string;
  timestamp: number;
}

interface Props {
  onAddTask: (task: TaskRecord) => void;
  onOpenAiBot?: (prompt?: string) => void;
}

// Pre-harvest specialized agronomic guidance by crop
const PRE_HARVEST_GUIDELINES: Record<string, {
  withholdWaterDays: number;
  maturitySigns: string[];
  postHarvestTip: string;
}> = {
  cotton: {
    withholdWaterDays: 14,
    maturitySigns: [
      '60% or more bolls have burst open showing fluffy white lint',
      'Leaves naturally turning brownish-red and shedding',
      'Lint is completely dry and pops easily from the capsule'
    ],
    postHarvestTip: 'Pick in sunny morning hours after dew has evaporated. Store in dry, clean gunny bags away from moisture.'
  },
  tomato: {
    withholdWaterDays: 5,
    maturitySigns: [
      'Fruit reaches breaker stage (pink blush at blossom end) for distance transport',
      'Deep uniform red color and firm texture for immediate local market',
      'Brix sugar level reaches optimal 4.5 - 5.5%'
    ],
    postHarvestTip: 'Handle gently without dropping into crates. Pre-cool at 12-15°C; do not store below 10°C to prevent chilling injury.'
  },
  wheat: {
    withholdWaterDays: 15,
    maturitySigns: [
      'Grains become hard and cannot be dented with thumbnail',
      'Straw and spikes turn golden yellow and dry',
      'Moisture level drops to 12% - 14%'
    ],
    postHarvestTip: 'Thresh during peak sunny afternoon. Dry on clean concrete threshing floors before sealing in airtight silos.'
  },
  chilli: {
    withholdWaterDays: 7,
    maturitySigns: [
      'Pods turn dark vibrant green and achieve firm, pungent crispness for fresh sale',
      'Fully ripened deep red color for dry chilli and oleoresin production',
      'Calyx remains firmly attached'
    ],
    postHarvestTip: 'Pick with pedicel intact to prolong shelf life. For dry red chilli, sun-dry on clean tarpaulins until moisture is under 10%.'
  },
  onion: {
    withholdWaterDays: 12,
    maturitySigns: [
      'Neck tissue collapses and 50% - 70% of vegetative tops bend down naturally',
      'Outer bulb scales develop characteristic papery pink/red skin',
      'Bulb shoulders are plump and well rounded'
    ],
    postHarvestTip: 'Cure onions in shade for 7-10 days with good ventilation to seal outer skins and prevent bulb rot.'
  },
  rice: {
    withholdWaterDays: 10,
    maturitySigns: [
      '80% - 85% of grains in the panicle turn golden yellow',
      'Lower grains hard and firm',
      'Grain moisture is approximately 20% at harvest'
    ],
    postHarvestTip: 'Dry paddy steadily within 24 hours of harvest down to 13-14% moisture to prevent mold and milling breakage.'
  },
  soybean: {
    withholdWaterDays: 10,
    maturitySigns: [
      'Nearly all foliage has shed and dry pods rattle when shaken',
      'Seed moisture drops to ~13-14%',
      'Pod color turns golden brown'
    ],
    postHarvestTip: 'Harvest promptly at 13% moisture to minimize shatter loss. Set combine cylinder speed low to prevent seed cracking.'
  }
};

const DEFAULT_GUIDELINE = {
  withholdWaterDays: 7,
  maturitySigns: [
    'Fruit or grain reaches standard variety color, size, and firmness',
    'Vegetative growth slows down as sugars translocate to yield',
    'Moisture levels stabilize at harvest baseline'
  ],
  postHarvestTip: 'Harvest during cool early morning hours. Keep harvested produce shaded immediately.'
};

export default function HarvestCountdownManager({ onAddTask, onOpenAiBot }: Props) {
  // Current time state that ticks every second for live countdown
  const [currentTime, setCurrentTime] = useState<number>(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Stored timers
  const [timers, setTimers] = useState<PlantedHarvestTimer[]>(() => {
    try {
      const saved = localStorage.getItem('planted_crop_harvest_timers');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      // ignore
    }

    // Default realistic planted crop timers
    const today = new Date();
    
    // 1. Tomato planted 58 days ago (Maturity 75 days -> ~17 days remaining)
    const tomatoPlantDate = new Date(today);
    tomatoPlantDate.setDate(today.getDate() - 58);
    const tomatoHarvestDate = new Date(tomatoPlantDate);
    tomatoHarvestDate.setDate(tomatoPlantDate.getDate() + 75);

    // 2. Chilli planted 83 days ago (Maturity 90 days -> ~7 days remaining - Harvest Window!)
    const chilliPlantDate = new Date(today);
    chilliPlantDate.setDate(today.getDate() - 83);
    const chilliHarvestDate = new Date(chilliPlantDate);
    chilliHarvestDate.setDate(chilliPlantDate.getDate() + 90);

    // 3. Cotton planted 105 days ago (Maturity 160 days -> ~55 days remaining)
    const cottonPlantDate = new Date(today);
    cottonPlantDate.setDate(today.getDate() - 105);
    const cottonHarvestDate = new Date(cottonPlantDate);
    cottonHarvestDate.setDate(cottonPlantDate.getDate() + 160);

    const initialTimers: PlantedHarvestTimer[] = [
      {
        id: 'timer-chilli-1',
        cropId: 'chilli',
        cropName: 'Chilli Pepper (Mirchi)',
        variety: 'Guntur Teja Hybrid',
        plotName: 'East Ridge Plot A',
        plantedDate: chilliPlantDate.toISOString().split('T')[0],
        maturityDays: 90,
        targetHarvestDate: chilliHarvestDate.toISOString().split('T')[0],
        status: 'harvest_window',
        notes: 'Raised beds with silver-black mulch and drip fertigation.',
        targetYield: '14 Quintals / Acre',
        createdAt: chilliPlantDate.toISOString()
      },
      {
        id: 'timer-tomato-1',
        cropId: 'tomato',
        cropName: 'Tomato (Tamātar)',
        variety: 'Arka Rakshak F1',
        plotName: 'Polyhouse Bay 2',
        plantedDate: tomatoPlantDate.toISOString().split('T')[0],
        maturityDays: 75,
        targetHarvestDate: tomatoHarvestDate.toISOString().split('T')[0],
        status: 'growing',
        notes: 'Trellised with bamboo staking, high flower cluster load.',
        targetYield: '280 Quintals / Acre',
        createdAt: tomatoPlantDate.toISOString()
      },
      {
        id: 'timer-cotton-1',
        cropId: 'cotton',
        cropName: 'Cotton (Kapās)',
        variety: 'RCH-659 BGII',
        plotName: 'Main Black Soil Acre',
        plantedDate: cottonPlantDate.toISOString().split('T')[0],
        maturityDays: 160,
        targetHarvestDate: cottonHarvestDate.toISOString().split('T')[0],
        status: 'growing',
        notes: 'Good vegetative branching, peak flowering and boll formation.',
        targetYield: '15 Quintals / Acre',
        createdAt: cottonPlantDate.toISOString()
      }
    ];

    try {
      localStorage.setItem('planted_crop_harvest_timers', JSON.stringify(initialTimers));
    } catch (e) {
      // ignore
    }
    return initialTimers;
  });

  const saveTimers = (newTimers: PlantedHarvestTimer[]) => {
    setTimers(newTimers);
    try {
      localStorage.setItem('planted_crop_harvest_timers', JSON.stringify(newTimers));
      window.dispatchEvent(new Event('planted_crop_harvest_timers_updated'));
    } catch (e) {
      // ignore
    }
  };

  // View state: 'all' | 'imminent' | 'harvested'
  const [filterView, setFilterView] = useState<'all' | 'imminent' | 'harvested'>('all');

  // Modal State for adding new countdown timer
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCropId, setSelectedCropId] = useState<string>('tomato');
  const [customPlotName, setCustomPlotName] = useState<string>('');
  const [varietyName, setVarietyName] = useState<string>('');
  const [plantedDateInput, setPlantedDateInput] = useState<string>(new Date().toISOString().split('T')[0]);
  const [maturityDaysInput, setMaturityDaysInput] = useState<number>(75);
  const [targetYieldInput, setTargetYieldInput] = useState<string>('');
  const [timerNotesInput, setTimerNotesInput] = useState<string>('');

  // Harvest Completion Modal State
  const [harvestingTimer, setHarvestingTimer] = useState<PlantedHarvestTimer | null>(null);
  const [actualYieldInput, setActualYieldInput] = useState<string>('');
  const [harvestNotesInput, setHarvestNotesInput] = useState<string>('');

  // Toast feedback state
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Browser Notification & In-App Zero-Countdown Alert State
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const [activeZeroAlerts, setActiveZeroAlerts] = useState<ZeroHarvestAlert[]>([]);

  // Persistent tracking of notified zero-alert timers to prevent repeated alert loops
  const [notifiedZeroIds, setNotifiedZeroIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('harvest_zero_notified_ids');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch (e) {
      return new Set();
    }
  });

  // Request browser notification permission
  const handleRequestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      showToast('Browser notifications are not supported in this browser.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      setNotificationPermission(perm);
      if (perm === 'granted') {
        showToast('🔔 Browser notifications enabled! You will be alerted when harvest countdown reaches zero.');
        try {
          new Notification('🌾 AgriHub Notifications Active', {
            body: 'You will receive instant alerts when crop countdowns reach 0 days to harvest.',
            icon: '/favicon.ico',
            tag: 'welcome-harvest-alert'
          });
        } catch (e) {
          // ignore
        }
      } else if (perm === 'denied') {
        showToast('⚠️ Notifications are blocked in your browser settings.');
      }
    } catch (err) {
      showToast('Browser notification prompt could not be triggered.');
    }
  };

  // Dispatch both browser notification and in-app toast alert when a crop hits zero
  const triggerZeroAlert = (timer: PlantedHarvestTimer, isManualTest = false) => {
    // 1. Play audible chime if unmuted
    if (!isSoundMuted) {
      playHarvestAlertChime();
    }

    // 2. Dispatch browser notification if granted
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const notif = new Notification(`🌾 Harvest Alert: ${timer.cropName} Ready!`, {
          body: `Countdown reached ZERO! ${timer.cropName} in ${timer.plotName} is at peak maturity today (${timer.targetHarvestDate}). Time to harvest!`,
          icon: '/favicon.ico',
          tag: `harvest-zero-${timer.id}-${Date.now()}`
        });
        notif.onclick = () => {
          window.focus();
        };
      } catch (err) {
        console.warn('Browser notification error:', err);
      }
    }

    // 3. Add to In-App Toast Alert list
    const newAlert: ZeroHarvestAlert = {
      timerId: timer.id,
      cropName: timer.cropName,
      plotName: timer.plotName,
      variety: timer.variety,
      targetHarvestDate: timer.targetHarvestDate,
      timestamp: Date.now()
    };

    setActiveZeroAlerts(prev => {
      const filtered = prev.filter(a => a.timerId !== timer.id);
      return [newAlert, ...filtered];
    });

    // 4. Mark as notified so we don't spam on every second tick
    if (!isManualTest) {
      setNotifiedZeroIds(prev => {
        const next = new Set(prev).add(timer.id);
        try {
          localStorage.setItem('harvest_zero_notified_ids', JSON.stringify(Array.from(next)));
        } catch (e) {
          // ignore
        }
        return next;
      });
    }

    showToast(`🌾 Alert: ${timer.cropName} countdown reached zero!`);
  };

  // Dismiss an in-app zero alert
  const dismissZeroAlert = (timerId: string) => {
    setActiveZeroAlerts(prev => prev.filter(a => a.timerId !== timerId));
  };

  // Real-time detector: Check if any unharvested crop countdown has reached zero
  useEffect(() => {
    timers.forEach(t => {
      if (t.status === 'harvested') return;
      const targetMs = new Date(`${t.targetHarvestDate}T23:59:59`).getTime();
      const remainingMs = targetMs - currentTime;
      // Countdown reached zero or target harvest date reached
      if (remainingMs <= 0 && !notifiedZeroIds.has(t.id)) {
        triggerZeroAlert(t);
      }
    });
  }, [currentTime, timers, notifiedZeroIds]);

  // When crop selection changes in Add modal, auto-fill default maturity days
  const handleCropSelectionChange = (cropId: string) => {
    setSelectedCropId(cropId);
    const crop = CROPS_DATA.find(c => c.id === cropId);
    if (crop) {
      setMaturityDaysInput(crop.maturityDays || 80);
    }
  };

  // Calculate target harvest date preview in modal
  const previewHarvestDate = useMemo(() => {
    if (!plantedDateInput) return '';
    const d = new Date(plantedDateInput);
    d.setDate(d.getDate() + Number(maturityDaysInput || 0));
    return d.toISOString().split('T')[0];
  }, [plantedDateInput, maturityDaysInput]);

  // Submit new timer
  const handleCreateTimer = (e: React.FormEvent) => {
    e.preventDefault();
    const crop = CROPS_DATA.find(c => c.id === selectedCropId);
    const cropName = crop ? crop.name : selectedCropId;

    const targetDate = previewHarvestDate;

    // Determine initial status based on days remaining
    const targetMs = new Date(`${targetDate}T23:59:59`).getTime();
    const diffMs = targetMs - Date.now();
    const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    let status: PlantedHarvestTimer['status'] = 'growing';
    if (daysLeft <= 0) {
      status = 'ready';
    } else if (daysLeft <= 14) {
      status = 'harvest_window';
    }

    const newTimer: PlantedHarvestTimer = {
      id: `timer-${Date.now()}`,
      cropId: selectedCropId,
      cropName,
      variety: varietyName.trim() || undefined,
      plotName: customPlotName.trim() || 'Main Plot',
      plantedDate: plantedDateInput,
      maturityDays: Number(maturityDaysInput) || 80,
      targetHarvestDate: targetDate,
      status,
      notes: timerNotesInput.trim() || undefined,
      targetYield: targetYieldInput.trim() || undefined,
      createdAt: new Date().toISOString()
    };

    saveTimers([newTimer, ...timers]);
    setIsAddModalOpen(false);

    // Reset form
    setCustomPlotName('');
    setVarietyName('');
    setTargetYieldInput('');
    setTimerNotesInput('');

    showToast(`Countdown timer started for ${cropName}! Target harvest: ${targetDate}`);
  };

  // Delete timer
  const handleDeleteTimer = (id: string) => {
    saveTimers(timers.filter(t => t.id !== id));
    showToast('Harvest countdown removed.');
  };

  // Adjust maturity days (extend or expedite)
  const handleAdjustDays = (timerId: string, daysDelta: number) => {
    const updated = timers.map(t => {
      if (t.id === timerId) {
        const newMaturityDays = Math.max(1, t.maturityDays + daysDelta);
        const pDate = new Date(t.plantedDate);
        pDate.setDate(pDate.getDate() + newMaturityDays);
        const newTargetDate = pDate.toISOString().split('T')[0];
        return {
          ...t,
          maturityDays: newMaturityDays,
          targetHarvestDate: newTargetDate
        };
      }
      return t;
    });
    saveTimers(updated);
    showToast(`Harvest date adjusted by ${daysDelta > 0 ? '+' : ''}${daysDelta} days.`);
  };

  // Open harvest completion modal
  const handleOpenMarkHarvested = (timer: PlantedHarvestTimer) => {
    setHarvestingTimer(timer);
    setActualYieldInput(timer.targetYield || '');
    setHarvestNotesInput('');
  };

  // Complete harvest
  const handleConfirmHarvest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!harvestingTimer) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const updated = timers.map(t => {
      if (t.id === harvestingTimer.id) {
        return {
          ...t,
          status: 'harvested' as const,
          actualHarvestDate: todayStr,
          harvestYield: actualYieldInput.trim() || 'Harvested',
          notes: harvestNotesInput.trim() 
            ? `${t.notes ? t.notes + ' • ' : ''}${harvestNotesInput.trim()}`
            : t.notes
        };
      }
      return t;
    });

    saveTimers(updated);
    setHarvestingTimer(null);
    showToast(`🎉 Congratulations! Harvest recorded for ${harvestingTimer.cropName}.`);
  };

  // Reactivate / Restore to active
  const handleReactivateTimer = (timerId: string) => {
    const updated = timers.map(t => {
      if (t.id === timerId) {
        return {
          ...t,
          status: 'growing' as const,
          actualHarvestDate: undefined
        };
      }
      return t;
    });
    saveTimers(updated);
    showToast('Crop timer restored to active countdown.');
  };

  // One-click add pre-harvest schedule tasks into Seasonal Planner
  const handleAddPreHarvestTasks = (timer: PlantedHarvestTimer) => {
    const guidelines = PRE_HARVEST_GUIDELINES[timer.cropId] || DEFAULT_GUIDELINE;
    const targetDate = new Date(timer.targetHarvestDate);

    // 1. Water withholding date
    const waterCutoffDate = new Date(targetDate);
    waterCutoffDate.setDate(targetDate.getDate() - guidelines.withholdWaterDays);

    // 2. Labor & crate preparation date (3 days before harvest)
    const prepDate = new Date(targetDate);
    prepDate.setDate(targetDate.getDate() - 3);

    // Task 1: Water Cutoff
    const task1: TaskRecord = {
      id: `task-cutoff-${Date.now()}-1`,
      title: `Withhold irrigation for ${timer.cropName} (${timer.plotName}) ahead of harvest`,
      date: waterCutoffDate.toISOString().split('T')[0],
      cropId: timer.cropId,
      cropName: timer.cropName,
      category: 'Irrigation',
      completed: false,
      notes: `Stop irrigation ${guidelines.withholdWaterDays} days before harvest to concentrate sugars and prevent fruit/boll cracking.`
    };

    // Task 2: Logistics & Labor
    const task2: TaskRecord = {
      id: `task-prep-${Date.now()}-2`,
      title: `Book harvest pickers & disinfect storage crates for ${timer.cropName} (${timer.plotName})`,
      date: prepDate.toISOString().split('T')[0],
      cropId: timer.cropId,
      cropName: timer.cropName,
      category: 'Harvesting',
      completed: false,
      notes: `Target harvest on ${timer.targetHarvestDate}. Estimated yield: ${timer.targetYield || 'Standard acreage'}.`
    };

    // Task 3: Actual harvest day
    const task3: TaskRecord = {
      id: `task-harvest-${Date.now()}-3`,
      title: `Pick & harvest peak mature ${timer.cropName} (${timer.plotName})`,
      date: timer.targetHarvestDate,
      cropId: timer.cropId,
      cropName: timer.cropName,
      category: 'Harvesting',
      completed: false,
      notes: guidelines.postHarvestTip
    };

    onAddTask(task1);
    onAddTask(task2);
    onAddTask(task3);

    showToast(`Added 3 harvest preparation milestones to your Farm Task Log!`);
  };

  // Filter timers based on view
  const filteredTimers = useMemo(() => {
    if (filterView === 'harvested') {
      return timers.filter(t => t.status === 'harvested');
    }

    const active = timers.filter(t => t.status !== 'harvested');
    if (filterView === 'imminent') {
      return active.filter(t => {
        const targetMs = new Date(`${t.targetHarvestDate}T23:59:59`).getTime();
        const diffDays = Math.ceil((targetMs - currentTime) / (1000 * 60 * 60 * 24));
        return diffDays <= 14;
      });
    }

    return active;
  }, [timers, filterView, currentTime]);

  // Statistics
  const stats = useMemo(() => {
    const active = timers.filter(t => t.status !== 'harvested');
    const harvested = timers.filter(t => t.status === 'harvested');

    let imminentCount = 0;
    let closestDays = Infinity;
    let closestCrop = '';

    active.forEach(t => {
      const targetMs = new Date(`${t.targetHarvestDate}T23:59:59`).getTime();
      const diffDays = Math.ceil((targetMs - currentTime) / (1000 * 60 * 60 * 24));
      if (diffDays <= 14) imminentCount++;
      if (diffDays > 0 && diffDays < closestDays) {
        closestDays = diffDays;
        closestCrop = t.cropName;
      }
    });

    return {
      activeCount: active.length,
      imminentCount,
      harvestedCount: harvested.length,
      closestDays: closestDays === Infinity ? null : closestDays,
      closestCrop
    };
  }, [timers, currentTime]);

  return (
    <div className="bg-white rounded-3xl border border-stone-200/90 shadow-xs p-5 sm:p-6 space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 bg-stone-900 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 border border-stone-700">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* IN-APP ZERO-COUNTDOWN URGENT ALERT BANNER */}
      {activeZeroAlerts.length > 0 && (
        <div className="space-y-3">
          {activeZeroAlerts.map(alert => {
            const correspondingTimer = timers.find(t => t.id === alert.timerId);
            return (
              <div
                key={alert.timerId}
                className="bg-gradient-to-r from-amber-500/15 via-emerald-500/15 to-amber-500/15 border-2 border-amber-400 p-4 sm:p-5 rounded-3xl shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in slide-in-from-top-3 duration-200 relative overflow-hidden"
              >
                <div className="flex items-start gap-3.5">
                  <div className="p-3 bg-amber-500 text-white rounded-2xl shadow-xs shrink-0 animate-bounce">
                    <BellRing className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="bg-amber-600 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full tracking-wider">
                        🌾 Countdown Reached Zero (0 Days)
                      </span>
                      <span className="text-xs font-semibold text-stone-500">
                        {new Date(alert.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <h4 className="text-base sm:text-lg font-black text-stone-950 mt-1">
                      {alert.cropName} is Ready for Immediate Harvest!
                    </h4>

                    <p className="text-xs text-stone-700 mt-0.5 max-w-2xl">
                      Planted in <strong>{alert.plotName}</strong> {alert.variety ? `(${alert.variety})` : ''} has reached <strong>0 days remaining</strong> (Maturity date: {alert.targetHarvestDate}). Fruits, pods, and bolls have achieved peak picking maturity.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end md:self-center flex-wrap">
                  {correspondingTimer && (
                    <>
                      <button
                        onClick={() => handleOpenMarkHarvested(correspondingTimer)}
                        className="bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Mark Harvested</span>
                      </button>

                      <button
                        onClick={() => handleAddPreHarvestTasks(correspondingTimer)}
                        className="bg-white hover:bg-stone-50 border border-stone-200 text-stone-800 text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                        <span>Add Tasks</span>
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => dismissZeroAlert(alert.timerId)}
                    className="p-2 text-stone-400 hover:text-stone-700 rounded-xl hover:bg-stone-100 transition-colors cursor-pointer"
                    title="Dismiss alert"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Header & Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-stone-100 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 text-amber-800 rounded-xl">
              <Timer className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h3 className="text-lg font-bold font-display text-stone-950 flex items-center gap-2">
                Days-to-Harvest Countdown Tracker
                <span className="text-[11px] font-semibold bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full">
                  Real-Time Precision
                </span>
              </h3>
              <p className="text-xs text-stone-600 mt-0.5">
                Track exact days, hours, and minutes until harvest maturity with automated stage care guidance and zero-day picking alerts.
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls Bar */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {/* Browser Notification Status & Permission Request Button */}
          {notificationPermission === 'granted' ? (
            <div
              className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 shadow-2xs"
              title="Browser notifications are enabled. You will receive desktop notifications when a crop reaches 0 days to harvest."
            >
              <BellRing className="w-3.5 h-3.5 text-emerald-600" />
              <span>Browser Alerts Active</span>
            </div>
          ) : (
            <button
              onClick={handleRequestNotificationPermission}
              className="bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs active:scale-95"
              title="Click to enable browser notifications when a crop reaches zero days"
            >
              <Bell className="w-3.5 h-3.5 text-amber-700" />
              <span>Enable Browser Alerts</span>
            </button>
          )}

          {/* Sound Chime Mute/Unmute */}
          <button
            onClick={() => {
              setIsSoundMuted(!isSoundMuted);
              showToast(!isSoundMuted ? '🔇 Alert sound chime muted' : '🔊 Alert sound chime unmuted');
            }}
            className="p-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl transition-colors cursor-pointer"
            title={isSoundMuted ? 'Unmute alert audio chime' : 'Mute alert audio chime'}
          >
            {isSoundMuted ? <VolumeX className="w-4 h-4 text-stone-500" /> : <Volume2 className="w-4 h-4 text-emerald-700" />}
          </button>

          {/* Test Zero Alert Button */}
          <button
            onClick={() => {
              const targetTimer = timers.find(t => t.status !== 'harvested') || timers[0];
              if (targetTimer) {
                triggerZeroAlert(targetTimer, true);
              }
            }}
            className="bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold px-3 py-2 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
            title="Simulate and test zero-countdown alert (browser notification + in-app toast + audio chime)"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Test Zero Alert</span>
          </button>

          {/* Set New Harvest Countdown */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Set Harvest Countdown</span>
          </button>
        </div>
      </div>

      {/* Quick Metrics & View Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-stone-50/80 border border-stone-200/70 p-3.5 rounded-2xl">
          <div className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider">Active Crops</div>
          <div className="text-xl font-black text-stone-900 mt-1 flex items-baseline gap-1.5">
            {stats.activeCount}
            <span className="text-[11px] font-medium text-stone-500">planted</span>
          </div>
        </div>

        <div className="bg-amber-50/60 border border-amber-200/80 p-3.5 rounded-2xl">
          <div className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Harvest Window
          </div>
          <div className="text-xl font-black text-amber-950 mt-1 flex items-baseline gap-1.5">
            {stats.imminentCount}
            <span className="text-[11px] font-medium text-amber-700">within 14 days</span>
          </div>
        </div>

        <div className="bg-emerald-50/60 border border-emerald-200/80 p-3.5 rounded-2xl">
          <div className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            Next Picking
          </div>
          <div className="text-xl font-black text-emerald-950 mt-1 flex items-baseline gap-1.5">
            {stats.closestDays !== null ? `${stats.closestDays}d` : 'None'}
            {stats.closestCrop && (
              <span className="text-[11px] font-medium text-emerald-800 truncate max-w-[90px]">
                ({stats.closestCrop.split(' ')[0]})
              </span>
            )}
          </div>
        </div>

        <div className="bg-stone-50/80 border border-stone-200/70 p-3.5 rounded-2xl">
          <div className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-stone-600" />
            Harvested History
          </div>
          <div className="text-xl font-black text-stone-900 mt-1 flex items-baseline gap-1.5">
            {stats.harvestedCount}
            <span className="text-[11px] font-medium text-stone-500">completed</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between gap-2 border-b border-stone-200/70 pb-2">
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setFilterView('all')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              filterView === 'all'
                ? 'bg-stone-900 text-white shadow-xs'
                : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
            }`}
          >
            Active Countdowns ({timers.filter(t => t.status !== 'harvested').length})
          </button>
          <button
            onClick={() => setFilterView('imminent')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
              filterView === 'imminent'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-stone-600 hover:text-amber-800 hover:bg-amber-50'
            }`}
          >
            <span>Harvest Window (≤ 14 Days)</span>
            {stats.imminentCount > 0 && (
              <span className="bg-amber-100 text-amber-900 text-[10px] px-1.5 py-0.2 rounded-full font-bold">
                {stats.imminentCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setFilterView('harvested')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              filterView === 'harvested'
                ? 'bg-emerald-800 text-white shadow-xs'
                : 'text-stone-600 hover:text-emerald-900 hover:bg-emerald-50'
            }`}
          >
            Harvest Records ({stats.harvestedCount})
          </button>
        </div>
      </div>

      {/* Countdown Cards Grid */}
      {filteredTimers.length === 0 ? (
        <div className="text-center py-12 px-4 bg-stone-50/60 rounded-3xl border border-dashed border-stone-200">
          <Sprout className="w-10 h-10 text-stone-400 mx-auto mb-3" />
          <h4 className="text-sm font-bold text-stone-800">
            {filterView === 'harvested' 
              ? 'No completed harvest records yet' 
              : filterView === 'imminent' 
                ? 'No crops currently within the 14-day harvest window' 
                : 'No planted crop countdowns set'}
          </h4>
          <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
            {filterView === 'harvested'
              ? 'Once a crop reaches maturity and you pick the produce, click "Mark as Harvested" to log yields here.'
              : 'Add your currently seeded or transplanted field crops to monitor their countdown timer to harvest.'}
          </p>
          {filterView !== 'harvested' && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold px-4 py-2 rounded-xl cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Set First Crop Countdown</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTimers.map((timer) => (
            <CountdownCard
              key={timer.id}
              timer={timer}
              currentTime={currentTime}
              onAdjustDays={handleAdjustDays}
              onDelete={handleDeleteTimer}
              onMarkHarvested={handleOpenMarkHarvested}
              onReactivate={handleReactivateTimer}
              onAddPreHarvestTasks={handleAddPreHarvestTasks}
              onOpenAiBot={onOpenAiBot}
              onTestZeroAlert={(t) => triggerZeroAlert(t, true)}
            />
          ))}
        </div>
      )}

      {/* MODAL: Set Harvest Countdown */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 space-y-5 animate-in zoom-in-95 duration-150 my-8">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                  <Sprout className="w-5 h-5 text-emerald-700" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900">Set Days-to-Harvest Countdown</h3>
                  <p className="text-xs text-stone-500">Register planted crop with target maturity timeline</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 text-lg font-bold p-1 rounded-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTimer} className="space-y-4 text-xs">
              {/* Select Crop */}
              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  Crop Species <span className="text-rose-500">*</span>
                </label>
                <select
                  value={selectedCropId}
                  onChange={(e) => handleCropSelectionChange(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2.5 font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {CROPS_DATA.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (Typical maturity: {c.maturityDays} days)
                    </option>
                  ))}
                </select>
              </div>

              {/* Plot / Field Identifier & Variety */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Plot / Field Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. North Acre #2, Polyhouse B"
                    value={customPlotName}
                    onChange={(e) => setCustomPlotName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  {/* Quick Suggestions */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {['Main Acre', 'Plot 1 (North)', 'Drip Bed A', 'Polyhouse #1'].map((preset) => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => setCustomPlotName(preset)}
                        className="text-[10px] bg-stone-100 hover:bg-stone-200 text-stone-700 px-1.5 py-0.5 rounded cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Crop Variety / Hybrid (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Arka Rakshak, RCH-659, US-7067"
                    value={varietyName}
                    onChange={(e) => setVarietyName(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Sowing / Planting Date & Maturity Duration */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Planting / Sowing Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={plantedDateInput}
                    onChange={(e) => setPlantedDateInput(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-semibold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-stone-800">
                      Maturity Cycle (Days) <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-[10px] text-stone-500">Days from planting</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMaturityDaysInput(prev => Math.max(15, prev - 5))}
                      className="px-2.5 py-2 bg-stone-100 hover:bg-stone-200 font-bold rounded-lg cursor-pointer"
                    >
                      -5
                    </button>
                    <input
                      type="number"
                      required
                      min={15}
                      max={365}
                      value={maturityDaysInput}
                      onChange={(e) => setMaturityDaysInput(Number(e.target.value))}
                      className="w-full text-center bg-stone-50 border border-stone-200 rounded-xl px-2 py-2 font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    <button
                      type="button"
                      onClick={() => setMaturityDaysInput(prev => Math.min(365, prev + 5))}
                      className="px-2.5 py-2 bg-stone-100 hover:bg-stone-200 font-bold rounded-lg cursor-pointer"
                    >
                      +5
                    </button>
                  </div>
                </div>
              </div>

              {/* Live Calculated Target Harvest Date Preview */}
              <div className="bg-emerald-50/70 border border-emerald-200/90 rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider">
                    Calculated Target Harvest Date
                  </div>
                  <div className="text-sm font-black text-emerald-950 mt-0.5">
                    {previewHarvestDate ? new Date(previewHarvestDate).toLocaleDateString('en-US', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    }) : '—'}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-bold bg-emerald-200/80 text-emerald-900 px-2 py-0.5 rounded-lg">
                    {maturityDaysInput} Days Cycle
                  </span>
                </div>
              </div>

              {/* Target Yield & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Target Expected Yield (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 25 Quintals/Acre, 12 Tons"
                    value={targetYieldInput}
                    onChange={(e) => setTargetYieldInput(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <div>
                  <label className="block font-bold text-stone-800 mb-1">
                    Field Conditions / Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Drip irrigated, mulched bed"
                    value={timerNotesInput}
                    onChange={(e) => setTimerNotesInput(e.target.value)}
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 text-stone-600 hover:text-stone-900 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-white font-bold px-5 py-2.5 rounded-xl transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Timer className="w-4 h-4" />
                  <span>Start Countdown Timer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Record Harvest Completion */}
      {harvestingTimer && (
        <div className="fixed inset-0 z-50 bg-stone-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-stone-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-2.5 border-b border-stone-100 pb-3">
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
                <Award className="w-5 h-5 text-emerald-700" />
              </div>
              <div>
                <h3 className="text-base font-bold text-stone-900">Record Completed Harvest</h3>
                <p className="text-xs text-stone-500">{harvestingTimer.cropName} • {harvestingTimer.plotName}</p>
              </div>
            </div>

            <form onSubmit={handleConfirmHarvest} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  Actual Realized Yield
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 26.5 Quintals / Acre, 1,400 kg"
                  value={actualYieldInput}
                  onChange={(e) => setActualYieldInput(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div>
                <label className="block font-bold text-stone-800 mb-1">
                  Harvest Quality & Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Grade-A produce, excellent uniform fruit size, sold at local Mandi..."
                  value={harvestNotesInput}
                  onChange={(e) => setHarvestNotesInput(e.target.value)}
                  className="w-full bg-stone-50 border border-stone-200 rounded-xl p-2.5 font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="bg-stone-50 p-3 rounded-2xl border border-stone-200/80 text-[11px] text-stone-600 space-y-1">
                <div className="flex justify-between">
                  <span>Planted Date:</span>
                  <span className="font-semibold text-stone-800">{harvestingTimer.plantedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span>Planned Target Date:</span>
                  <span className="font-semibold text-stone-800">{harvestingTimer.targetHarvestDate}</span>
                </div>
                <div className="flex justify-between">
                  <span>Actual Harvest Date:</span>
                  <span className="font-bold text-emerald-800">{new Date().toISOString().split('T')[0]}</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <button
                  type="button"
                  onClick={() => setHarvestingTimer(null)}
                  className="px-4 py-2 text-stone-600 font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-800 hover:bg-emerald-900 text-white font-bold px-5 py-2 rounded-xl cursor-pointer shadow-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Archive to Harvest Records</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// INDIVIDUAL COUNTDOWN CARD
interface CardProps {
  timer: PlantedHarvestTimer;
  currentTime: number;
  onAdjustDays: (id: string, delta: number) => void;
  onDelete: (id: string) => void;
  onMarkHarvested: (timer: PlantedHarvestTimer) => void;
  onReactivate: (id: string) => void;
  onAddPreHarvestTasks: (timer: PlantedHarvestTimer) => void;
  onOpenAiBot?: (prompt?: string) => void;
  onTestZeroAlert?: (timer: PlantedHarvestTimer) => void;
}

function CountdownCard({
  timer,
  currentTime,
  onAdjustDays,
  onDelete,
  onMarkHarvested,
  onReactivate,
  onAddPreHarvestTasks,
  onOpenAiBot,
  onTestZeroAlert
}: CardProps) {
  const [showDetails, setShowDetails] = useState(false);

  // Time calculations
  const plantedTime = new Date(`${timer.plantedDate}T00:00:00`).getTime();
  const targetHarvestTime = new Date(`${timer.targetHarvestDate}T23:59:59`).getTime();

  const totalCycleMs = targetHarvestTime - plantedTime;
  const elapsedMs = Math.max(0, currentTime - plantedTime);
  const remainingMs = targetHarvestTime - currentTime;

  // Days, Hours, Minutes, Seconds
  const isOverdue = remainingMs < 0;
  const absRemainingMs = Math.abs(remainingMs);

  const days = Math.floor(absRemainingMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((absRemainingMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((absRemainingMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((absRemainingMs % (1000 * 60)) / 1000);

  const elapsedDays = Math.floor(elapsedMs / (1000 * 60 * 60 * 24));
  const progressPercent = Math.min(100, Math.max(0, Math.round((elapsedMs / totalCycleMs) * 100)));

  // Identify crop and current growth stage
  const crop = CROPS_DATA.find(c => c.id === timer.cropId);
  const guidelines = PRE_HARVEST_GUIDELINES[timer.cropId] || DEFAULT_GUIDELINE;

  // Determine current growth stage name from crop.stages
  const currentStage = useMemo(() => {
    if (!crop || !crop.stages || crop.stages.length === 0) return null;
    // Estimate by percentage
    const stageIndex = Math.min(
      crop.stages.length - 1,
      Math.floor((progressPercent / 100) * crop.stages.length)
    );
    return crop.stages[stageIndex];
  }, [crop, progressPercent]);

  // Status Badge
  const isHarvested = timer.status === 'harvested';
  const isImminent = !isHarvested && !isOverdue && days <= 14;
  const isReady = !isHarvested && (isOverdue || days === 0);

  return (
    <div
      className={`rounded-3xl border transition-all flex flex-col justify-between overflow-hidden relative ${
        isHarvested
          ? 'bg-stone-50 border-stone-200 opacity-90'
          : isReady
            ? 'bg-gradient-to-b from-amber-500/10 via-white to-white border-amber-300 shadow-md ring-2 ring-amber-400/20'
            : isImminent
              ? 'bg-gradient-to-b from-emerald-500/10 via-white to-white border-emerald-300 shadow-sm'
              : 'bg-white border-stone-200/90 shadow-xs hover:shadow-md'
      }`}
    >
      {/* Top Banner Tag */}
      <div className="p-5 pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-stone-100 text-stone-700 px-2 py-0.5 rounded-md flex items-center gap-1">
                <MapPin className="w-3 h-3 text-stone-500" />
                {timer.plotName}
              </span>
              {timer.variety && (
                <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200">
                  {timer.variety}
                </span>
              )}
            </div>

            <h4 className="text-base font-extrabold text-stone-900 mt-1 truncate">
              {timer.cropName}
            </h4>
          </div>

          {/* Status Badge */}
          <div>
            {isHarvested ? (
              <span className="text-[11px] font-black uppercase px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-900 flex items-center gap-1">
                <Check className="w-3 h-3 text-emerald-700" />
                Harvested
              </span>
            ) : isReady ? (
              <span className="text-[11px] font-black uppercase px-2.5 py-1 rounded-xl bg-amber-500 text-white flex items-center gap-1 animate-pulse">
                <AlertTriangle className="w-3 h-3" />
                Ready to Harvest
              </span>
            ) : isImminent ? (
              <span className="text-[11px] font-black uppercase px-2.5 py-1 rounded-xl bg-emerald-700 text-white flex items-center gap-1">
                <Clock className="w-3 h-3 text-emerald-200" />
                Harvest Window
              </span>
            ) : (
              <span className="text-[11px] font-bold uppercase px-2.5 py-1 rounded-xl bg-stone-100 text-stone-700 flex items-center gap-1">
                <Sprout className="w-3 h-3 text-emerald-600" />
                Active Growth
              </span>
            )}
          </div>
        </div>

        {/* Live Countdown Display */}
        {!isHarvested ? (
          <div className="mt-4 p-3 bg-stone-950 text-white rounded-2xl shadow-inner">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-stone-400 mb-1.5 px-1">
              <span>{isOverdue ? 'Overdue for Picking' : 'Days to Harvest Countdown'}</span>
              <span className="font-mono text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping inline-block" />
                LIVE
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center">
              <div className="bg-stone-900/90 rounded-xl p-2 border border-stone-800">
                <div className="text-lg font-black text-white font-mono leading-none">
                  {days}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-stone-400 font-bold mt-1">
                  Days
                </div>
              </div>

              <div className="bg-stone-900/90 rounded-xl p-2 border border-stone-800">
                <div className="text-lg font-black text-amber-300 font-mono leading-none">
                  {String(hours).padStart(2, '0')}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-stone-400 font-bold mt-1">
                  Hours
                </div>
              </div>

              <div className="bg-stone-900/90 rounded-xl p-2 border border-stone-800">
                <div className="text-lg font-black text-amber-300 font-mono leading-none">
                  {String(minutes).padStart(2, '0')}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-stone-400 font-bold mt-1">
                  Mins
                </div>
              </div>

              <div className="bg-stone-900/90 rounded-xl p-2 border border-stone-800">
                <div className="text-lg font-black text-emerald-400 font-mono leading-none">
                  {String(seconds).padStart(2, '0')}
                </div>
                <div className="text-[9px] uppercase tracking-wider text-stone-400 font-bold mt-1">
                  Secs
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 p-3.5 bg-emerald-50 rounded-2xl border border-emerald-200">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-xs">
              <Award className="w-4 h-4 text-emerald-700" />
              <span>Harvest Completed on {timer.actualHarvestDate || 'Recent'}</span>
            </div>
            {timer.harvestYield && (
              <div className="mt-1 text-xs font-black text-stone-900">
                Yield Recorded: <span className="text-emerald-800">{timer.harvestYield}</span>
              </div>
            )}
          </div>
        )}

        {/* Growth Progress Bar */}
        <div className="mt-4 space-y-1.5">
          <div className="flex justify-between items-center text-[11px] font-semibold text-stone-600">
            <span>
              Day <strong className="text-stone-900">{elapsedDays}</strong> of {timer.maturityDays}
            </span>
            <span className="font-bold text-emerald-800">
              {progressPercent}% Matured
            </span>
          </div>

          <div className="w-full bg-stone-100 h-2.5 rounded-full overflow-hidden p-0.5 border border-stone-200/60">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isHarvested
                  ? 'bg-stone-400'
                  : progressPercent >= 90
                    ? 'bg-amber-500'
                    : 'bg-emerald-600'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Current Growth Stage Pill */}
        {currentStage && (
          <div className="mt-3 p-2.5 bg-stone-50 rounded-xl border border-stone-200/70 text-xs">
            <div className="text-[10px] uppercase font-bold text-stone-500 flex items-center justify-between">
              <span>Growth Phase</span>
              <span className="text-emerald-700 font-semibold">{currentStage.dayRange}</span>
            </div>
            <div className="font-bold text-stone-900 text-xs mt-0.5">
              {currentStage.name}
            </div>
            <div className="text-[11px] text-stone-600 line-clamp-1 mt-0.5">
              {currentStage.description}
            </div>
          </div>
        )}

        {/* Target Harvest Date and Yield Summary */}
        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-stone-100">
          <div>
            <div className="text-stone-400 font-semibold">Target Picking</div>
            <div className="font-bold text-stone-900">{timer.targetHarvestDate}</div>
          </div>
          <div>
            <div className="text-stone-400 font-semibold">Est. Target Yield</div>
            <div className="font-bold text-stone-900">{timer.targetYield || 'Standard'}</div>
          </div>
        </div>

        {/* Expandable Agronomic Guidelines Accordion */}
        {showDetails && (
          <div className="mt-3 p-3 bg-amber-50/60 rounded-2xl border border-amber-200/70 text-xs space-y-2 animate-in fade-in duration-200">
            <div className="flex items-center gap-1 font-bold text-amber-900 text-[11px] uppercase tracking-wider">
              <Droplets className="w-3.5 h-3.5 text-amber-700" />
              Pre-Harvest Protocol ({guidelines.withholdWaterDays} Days Cutoff)
            </div>

            <div className="text-[11px] text-stone-700 space-y-1">
              <p className="font-semibold text-stone-900">Maturity Indicators:</p>
              <ul className="list-disc list-inside space-y-0.5 text-stone-600 pl-1">
                {guidelines.maturitySigns.map((sign, idx) => (
                  <li key={idx} className="leading-tight">{sign}</li>
                ))}
              </ul>
            </div>

            <div className="text-[11px] text-amber-950 font-medium bg-amber-100/70 p-2 rounded-xl">
              💡 <strong>Post-Harvest Handling:</strong> {guidelines.postHarvestTip}
            </div>

            {timer.notes && (
              <div className="text-[11px] text-stone-600 border-t border-amber-200/50 pt-1.5">
                <span className="font-semibold text-stone-800">Field Note:</span> {timer.notes}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer Action Buttons */}
      <div className="p-3 bg-stone-50/90 border-t border-stone-100 space-y-2">
        <div className="flex items-center justify-between gap-1.5 text-xs">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="text-[11px] font-semibold text-stone-600 hover:text-stone-900 flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-stone-200/60 cursor-pointer"
          >
            <span>{showDetails ? 'Hide Tips' : 'Harvest Guide'}</span>
            <ChevronRight className={`w-3 h-3 transition-transform ${showDetails ? 'rotate-90' : ''}`} />
          </button>

          {/* Quick Maturity Adjustment (-3d / +3d) */}
          {!isHarvested && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-stone-400 font-semibold mr-0.5">Adjust:</span>
              <button
                onClick={() => onAdjustDays(timer.id, -3)}
                title="Subtract 3 days (accelerate harvest)"
                className="text-[10px] font-bold px-1.5 py-0.5 bg-white border border-stone-200 rounded hover:bg-stone-100 cursor-pointer"
              >
                -3d
              </button>
              <button
                onClick={() => onAdjustDays(timer.id, 3)}
                title="Add 3 days (delayed harvest)"
                className="text-[10px] font-bold px-1.5 py-0.5 bg-white border border-stone-200 rounded hover:bg-stone-100 cursor-pointer"
              >
                +3d
              </button>
            </div>
          )}
        </div>

        {/* Primary Row of Actions */}
        <div className="grid grid-cols-2 gap-1.5">
          {!isHarvested ? (
            <>
              <button
                onClick={() => onAddPreHarvestTasks(timer)}
                className="bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                title="Add pre-harvest irrigation cutoff and labor booking to farm log"
              >
                <Calendar className="w-3.5 h-3.5 text-emerald-700" />
                <span>Add Tasks</span>
              </button>

              <button
                onClick={() => onMarkHarvested(timer)}
                className="bg-emerald-800 hover:bg-emerald-900 text-white text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer shadow-xs active:scale-95"
              >
                <Award className="w-3.5 h-3.5" />
                <span>Mark Harvested</span>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onReactivate(timer.id)}
                className="col-span-1 bg-stone-200 hover:bg-stone-300 text-stone-800 text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reopen Timer</span>
              </button>

              <button
                onClick={() => onDelete(timer.id)}
                className="col-span-1 bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-bold py-2 rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Record</span>
              </button>
            </>
          )}
        </div>

        {/* Bottom AI Advisor Trigger & Delete */}
        {!isHarvested && (
          <div className="flex items-center justify-between pt-1 border-t border-stone-200/50">
            {onOpenAiBot && (
              <button
                onClick={() =>
                  onOpenAiBot(
                    `Give me a complete pre-harvest readiness checklist, irrigation cutoff protocol, and optimal picking maturity criteria for ${timer.cropName} (${timer.variety || 'Standard variety'}) planted in ${timer.plotName}. How should I handle post-harvest grading and storage?`
                  )
                }
                className="text-[10px] text-emerald-800 hover:text-emerald-950 font-bold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <Bot className="w-3 h-3 text-emerald-700" />
                <span>Ask AgriBot for Harvest Guide</span>
              </button>
            )}

            <div className="flex items-center gap-1.5 ml-auto">
              {onTestZeroAlert && (
                <button
                  onClick={() => onTestZeroAlert(timer)}
                  className="text-[10px] text-amber-900 hover:text-amber-950 font-bold flex items-center gap-1 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-0.5 rounded-lg cursor-pointer transition-colors active:scale-95"
                  title="Simulate 0-day alert for this crop"
                >
                  <BellRing className="w-3 h-3 text-amber-700" />
                  <span>Test Alert</span>
                </button>
              )}

              <button
                onClick={() => onDelete(timer.id)}
                className="text-[10px] text-stone-400 hover:text-rose-600 font-semibold p-1 rounded hover:bg-rose-50 transition-colors cursor-pointer"
                title="Delete timer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
