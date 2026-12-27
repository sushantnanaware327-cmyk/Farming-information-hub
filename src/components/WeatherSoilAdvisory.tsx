import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  ComposedChart,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine
} from 'recharts';
import {
  Droplets,
  FlaskConical,
  Wind,
  Thermometer,
  Sprout,
  MapPin,
  Search,
  Compass,
  RefreshCw,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  CalendarPlus,
  Sparkles,
  Layers,
  CloudRain,
  Sun,
  Cloud,
  CloudSun,
  Zap,
  Snowflake,
  X,
  Check,
  TrendingUp,
  ChevronRight,
  Tractor,
  Activity,
  Scale,
  Info,
  Gauge
} from 'lucide-react';
import {
  AdvisoryFarmProfile,
  AdvisoryStatus,
  IrrigationMethod,
  SoilAdvisoryDataset,
  SoilTestRecord,
  SoilTypeId,
  TaskRecord,
  TaskWindowRecommendation,
  WeatherLocation
} from '../types';
import { CROPS_DATA } from '../data';
import { POPULAR_AGRI_LOCATIONS, decodeWmoCode } from '../utils/weatherUtils';
import {
  SOIL_PROFILES,
  buildOfflineSoilAdvisoryFallback,
  evaluateAdvisorySchedule,
  getSoilProfile,
  parseOpenMeteoSoilAdvisory
} from '../utils/soilAdvisoryEngine';

interface WeatherSoilAdvisoryProps {
  onOpenAiBot?: (prompt?: string) => void;
  onNavigateTab?: (tab: 'npk' | 'planner' | 'weather' | 'crops' | 'doctor') => void;
}

const STORAGE_LOCATION_KEY = 'farming_weather_location';
const STORAGE_PROFILE_KEY = 'farming_advisory_profile';
const STORAGE_CACHE_KEY = 'farming_soil_advisory_cache';
const STORAGE_TASKS_KEY = 'seasonal_farming_tasks';

const DEFAULT_PROFILE: AdvisoryFarmProfile = {
  cropId: 'cotton',
  soilType: 'black_clay',
  irrigationMethod: 'drip',
  growthStage: 'vegetative'
};

export default function WeatherSoilAdvisory({
  onOpenAiBot,
  onNavigateTab
}: WeatherSoilAdvisoryProps) {
  const [selectedLocation, setSelectedLocation] = useState<WeatherLocation>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LOCATION_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return POPULAR_AGRI_LOCATIONS[0];
  });

  const [profile, setProfile] = useState<AdvisoryFarmProfile>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (saved) return { ...DEFAULT_PROFILE, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_PROFILE;
  });

  const [dataset, setDataset] = useState<SoilAdvisoryDataset | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeChart, setActiveChart] = useState<'scores' | 'moisture' | 'balance'>('scores');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [scheduledKeys, setScheduledKeys] = useState<Record<string, boolean>>({});

  // Location picker state
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WeatherLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read latest soil test record from Soil NPK tab if present
  const latestSoilTest = useMemo<SoilTestRecord | null>(() => {
    try {
      const saved = localStorage.getItem('soil_health_test_records');
      if (!saved) return null;
      const list: SoilTestRecord[] = JSON.parse(saved);
      if (!Array.isArray(list) || list.length === 0) return null;
      const sorted = [...list].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const matching = sorted.find((r) => r.cropId === profile.cropId);
      return matching || sorted[0];
    } catch {
      return null;
    }
  }, [profile.cropId]);

  const activeCrop = useMemo(
    () => CROPS_DATA.find((c) => c.id === profile.cropId) || CROPS_DATA[0],
    [profile.cropId]
  );

  // Persist farm profile
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
  }, [profile]);

  // Fetch real meteorological + soil telemetry from backend proxy (Open-Meteo)
  const fetchSoilAdvisory = async (loc: WeatherLocation, soilType: SoilTypeId) => {
    setIsLoading(true);
    setStatusMessage(null);
    const soilCfg = getSoilProfile(soilType);

    try {
      const res = await fetch(
        `/api/weather/soil-advisory?lat=${encodeURIComponent(loc.latitude)}&lon=${encodeURIComponent(loc.longitude)}`
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const raw = await res.json();
      const parsed = parseOpenMeteoSoilAdvisory(raw, loc, soilCfg);
      setDataset(parsed);
      try {
        localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(parsed));
      } catch {
        // ignore quota errors
      }
    } catch (err) {
      console.warn('Live soil advisory fetch failed, checking cache/fallback', err);
      // Try matching cached data first
      let usedCache = false;
      try {
        const cachedRaw = localStorage.getItem(STORAGE_CACHE_KEY);
        if (cachedRaw) {
          const cached: SoilAdvisoryDataset = JSON.parse(cachedRaw);
          if (cached?.location?.name === loc.name && Array.isArray(cached.hourly) && cached.hourly.length > 0) {
            setDataset({ ...cached, source: 'offline-fallback' });
            setStatusMessage('Showing last cached agromet reading while offline.');
            usedCache = true;
          }
        }
      } catch {
        // ignore
      }
      if (!usedCache) {
        setDataset(buildOfflineSoilAdvisoryFallback(loc, soilCfg));
        setStatusMessage('Live meteorological service unreachable — showing estimated regional profile.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSoilAdvisory(selectedLocation, profile.soilType);
    try {
      localStorage.setItem(STORAGE_LOCATION_KEY, JSON.stringify(selectedLocation));
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedLocation]);

  // Debounced location search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/weather/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch {
        // ignore
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery]);

  // Compute full agronomy schedule whenever telemetry or profile changes
  const advisory = useMemo(() => {
    if (!dataset) return null;
    return evaluateAdvisorySchedule(dataset, profile, activeCrop, latestSoilTest);
  }, [dataset, profile, activeCrop, latestSoilTest]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const handleUseCurrentGeo = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.');
      return;
    }
    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setSelectedLocation({
          name: 'My Farm Location',
          state: `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`,
          country: 'GPS Coordinates',
          latitude: lat,
          longitude: lon
        });
        setShowLocationPicker(false);
      },
      () => {
        setIsLoading(false);
        showToast('Unable to read GPS coordinates. Please search or pick a region.');
      },
      { timeout: 8000 }
    );
  };

  const handleAddRecommendationToPlanner = (rec: TaskWindowRecommendation) => {
    const newTask: TaskRecord = {
      id: `task-adv-${Date.now()}`,
      title: rec.suggestedTaskTitle,
      date: rec.suggestedDate,
      cropId: activeCrop.id,
      cropName: activeCrop.name,
      category: rec.taskCategory,
      completed: false,
      notes: `${rec.bestWindowLabel} • ${rec.actionNote}`
    };

    try {
      const existingRaw = localStorage.getItem(STORAGE_TASKS_KEY);
      const existing: TaskRecord[] = existingRaw ? JSON.parse(existingRaw) : [];
      const updated = [newTask, ...existing];
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(updated));
      setScheduledKeys((prev) => ({ ...prev, [rec.key]: true }));
      showToast(`Scheduled "${rec.title}" in Seasonal Planner for ${rec.suggestedDate}.`);
    } catch {
      showToast('Could not save task to local planner.');
    }
  };

  const handleAskBotWithContext = (topic?: string) => {
    if (!onOpenAiBot || !dataset || !advisory) return;
    const focus = topic ? `Focus specifically on: ${topic}. ` : '';
    const prompt =
      `${focus}Based on live weather and soil data for ${selectedLocation.name} (${selectedLocation.state || selectedLocation.country}): ` +
      `Air ${dataset.current.temperature}°C, RH ${dataset.current.relativeHumidity}%, Wind ${dataset.current.windSpeed} km/h, VPD ${dataset.current.vpd} kPa. ` +
      `Soil (${advisory.soilProfile.name}): Root moisture ${dataset.current.soilMoistureRootZone}% (${advisory.availableWaterPct}% available water), Surface moisture ${dataset.current.soilMoistureSurface}%, Soil temp 6cm/18cm ${dataset.current.soilTempSeedbed}°C / ${dataset.current.soilTempRootZone}°C. ` +
      `Today's crop ETc for ${activeCrop.name} (${profile.growthStage} stage, ${profile.irrigationMethod} irrigation): ${advisory.todayEtc} mm/day. ` +
      `Please give a concise watering, fertilizing, and protective action plan for the next 3 days.`;
    onOpenAiBot(prompt);
  };

  const renderWeatherIcon = (code: number, className = 'w-5 h-5') => {
    const info = decodeWmoCode(code);
    if (info.isThunder) return <Zap className={`${className} text-amber-500`} />;
    if (info.isSnow) return <Snowflake className={`${className} text-sky-400`} />;
    if (info.isRain) return <CloudRain className={`${className} text-blue-500`} />;
    if (code === 0 || code === 1) return <Sun className={`${className} text-amber-500`} />;
    if (code === 2) return <CloudSun className={`${className} text-amber-600`} />;
    return <Cloud className={`${className} text-stone-500`} />;
  };

  const getStatusBadge = (status: AdvisoryStatus) => {
    if (status === 'optimal') {
      return {
        label: 'Optimal Window',
        short: 'Go',
        badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
        barClass: 'bg-emerald-600',
        icon: CheckCircle2,
        iconClass: 'text-emerald-600'
      };
    }
    if (status === 'caution') {
      return {
        label: 'Use Caution',
        short: 'Caution',
        badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
        barClass: 'bg-amber-500',
        icon: AlertTriangle,
        iconClass: 'text-amber-600'
      };
    }
    return {
      label: 'Hold / Avoid',
      short: 'Hold',
      badgeClass: 'bg-rose-100 text-rose-900 border-rose-200',
      barClass: 'bg-rose-500',
      icon: XCircle,
      iconClass: 'text-rose-600'
    };
  };

  const getRecIcon = (key: TaskWindowRecommendation['key']) => {
    switch (key) {
      case 'watering':
        return { Icon: Droplets, wrap: 'bg-sky-100 text-sky-700 border-sky-200' };
      case 'fertilizing':
        return { Icon: FlaskConical, wrap: 'bg-amber-100 text-amber-700 border-amber-200' };
      case 'spraying':
        return { Icon: Wind, wrap: 'bg-teal-100 text-teal-700 border-teal-200' };
      case 'tillage':
        return { Icon: Tractor, wrap: 'bg-stone-100 text-stone-700 border-stone-200' };
    }
  };

  // Prepare chart data (sample every 2 hours for readable 48h timeline)
  const actionChartData = useMemo(() => {
    if (!advisory) return [];
    return advisory.hourlyScores.filter((_, i) => i % 2 === 0).map((slot, idx) => ({
      ...slot,
      axisLabel: idx === 0 ? 'Now' : slot.shortTime === '12 AM' ? slot.dateLabel.slice(0, 3) : slot.shortTime
    }));
  }, [advisory]);

  const moistureChartData = useMemo(() => {
    if (!dataset) return [];
    return dataset.hourly
      .slice(0, 48)
      .filter((_, i) => i % 2 === 0)
      .map((h, idx) => ({
        label: idx === 0 ? 'Now' : h.shortTime === '12 AM' ? h.dateLabel.slice(0, 3) : h.shortTime,
        dateLabel: h.dateLabel,
        shortTime: h.shortTime,
        surface: h.soilMoistureSurface,
        shallow: h.soilMoistureShallow,
        root: h.soilMoistureRootZone,
        rain: h.precipitation
      }));
  }, [dataset]);

  const waterBalanceData = useMemo(() => {
    if (!advisory) return [];
    return advisory.dailyOutlook.map((d) => ({
      day: d.shortDay,
      dayLabel: d.dayLabel,
      cropEtc: d.cropEtcDaily,
      rain: d.precipitationSum,
      balance: d.waterBalanceMm
    }));
  }, [advisory]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-emerald-950 text-white px-4 py-2.5 rounded-2xl shadow-xl border border-emerald-700 flex items-center gap-2 text-xs font-bold"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Header Banner & Location Controls */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-xs">
              <Layers className="w-6 h-6 text-emerald-200" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-emerald-700" />
                  Weather & Soil Advisory
                </span>
                {dataset && (
                  <span className="text-[11px] font-semibold text-stone-500 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-stone-400" />
                    {dataset.source === 'open-meteo' ? 'Live Open-Meteo' : 'Estimated Fallback'} • {dataset.lastUpdated}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-stone-950 tracking-tight font-display mt-0.5 flex items-baseline gap-2 flex-wrap">
                <span>{selectedLocation.name}</span>
                {selectedLocation.state && (
                  <span className="text-sm font-semibold text-stone-500 font-sans">
                    {selectedLocation.state}
                  </span>
                )}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setShowLocationPicker(!showLocationPicker)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200/80 text-stone-800 border border-stone-200 transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-stone-600" />
              <span>Change Location</span>
            </button>

            <button
              onClick={handleUseCurrentGeo}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200/80 text-stone-700 border border-stone-200 transition-colors cursor-pointer"
              title="Detect current farm GPS coordinates"
            >
              <Compass className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">Use GPS</span>
            </button>

            <button
              onClick={() => fetchSoilAdvisory(selectedLocation, profile.soilType)}
              disabled={isLoading}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-800 hover:bg-emerald-900 text-white transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-emerald-200 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'Syncing...' : 'Refresh'}</span>
            </button>
          </div>
        </div>

        {/* Optional offline / fallback notice */}
        {statusMessage && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Farm Field Profile Controls (Crop, Soil Type, Growth Stage, Irrigation Method) */}
        <div className="pt-4 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
              <Sprout className="w-3 h-3 text-emerald-700" />
              Target Crop
            </span>
            <select
              value={profile.cropId}
              onChange={(e) => setProfile((p) => ({ ...p, cropId: e.target.value }))}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 cursor-pointer"
            >
              {CROPS_DATA.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
              <Layers className="w-3 h-3 text-amber-700" />
              Soil Type
            </span>
            <select
              value={profile.soilType}
              onChange={(e) => setProfile((p) => ({ ...p, soilType: e.target.value as SoilTypeId }))}
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 cursor-pointer"
            >
              {SOIL_PROFILES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
              <Activity className="w-3 h-3 text-teal-700" />
              Growth Stage
            </span>
            <select
              value={profile.growthStage}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  growthStage: e.target.value as AdvisoryFarmProfile['growthStage']
                }))
              }
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 cursor-pointer"
            >
              <option value="seedling">Seedling / Emergence</option>
              <option value="vegetative">Vegetative Growth</option>
              <option value="flowering">Flowering & Grain/Fruit Fill</option>
              <option value="maturity">Maturity & Pre-Harvest</option>
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1">
              <Droplets className="w-3 h-3 text-sky-700" />
              Irrigation Method
            </span>
            <select
              value={profile.irrigationMethod}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  irrigationMethod: e.target.value as IrrigationMethod
                }))
              }
              className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs font-bold text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 cursor-pointer"
            >
              <option value="drip">Drip Irrigation</option>
              <option value="sprinkler">Overhead Sprinkler</option>
              <option value="flood">Furrow / Flood</option>
              <option value="rainfed">Rainfed Plot</option>
            </select>
          </label>
        </div>

        {/* Linked Soil NPK Test Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-stone-50 rounded-2xl px-3.5 py-2.5 border border-stone-200/70 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <Scale className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            {latestSoilTest ? (
              <span className="text-stone-700">
                Linked Soil Test (<span className="font-bold text-stone-900">{latestSoilTest.plotName}</span>, {latestSoilTest.date}):{' '}
                <span className="font-mono font-bold text-stone-900">
                  pH {latestSoilTest.soilPh} • N {latestSoilTest.nitrogenPpm} • P {latestSoilTest.phosphorusPpm} • K {latestSoilTest.potassiumPpm} ppm
                </span>
              </span>
            ) : (
              <span className="text-stone-600">
                No soil lab record linked yet. Recommendations use <strong className="text-stone-900">{activeCrop.name}</strong> baseline NPK ({activeCrop.npkRatio}).
              </span>
            )}
          </div>
          {onNavigateTab && (
            <button
              onClick={() => onNavigateTab('npk')}
              className="text-emerald-800 hover:text-emerald-950 font-bold text-[11px] flex items-center gap-1 whitespace-nowrap cursor-pointer self-start sm:self-auto"
            >
              <span>{latestSoilTest ? 'Update Soil Test' : 'Log Soil Test'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Expandable Location Picker */}
      <AnimatePresence>
        {showLocationPicker && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden bg-white rounded-3xl p-5 border border-stone-200 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                  <Search className="w-4 h-4 text-emerald-700" />
                  Choose Agricultural Location
                </h3>
                <p className="text-xs text-stone-500">
                  Search any district, town, or farm city worldwide for local meteorological and soil moisture data.
                </p>
              </div>
              <button
                onClick={() => setShowLocationPicker(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type city or district (e.g. Nashik, Ludhiana, Fresno, Indore)..."
                className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                autoFocus
              />
              {isSearching && (
                <RefreshCw className="w-3.5 h-3.5 text-emerald-700 animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
              )}
            </div>

            {searchResults.length > 0 && (
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                {searchResults.map((res, idx) => (
                  <button
                    key={`${res.name}-${idx}`}
                    onClick={() => {
                      setSelectedLocation(res);
                      setShowLocationPicker(false);
                      setSearchQuery('');
                      setSearchResults([]);
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 flex items-center justify-between text-xs border border-transparent hover:border-emerald-200 transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-stone-900">{res.name}</span>
                    <span className="text-[11px] text-stone-500">
                      {res.state ? `${res.state}, ` : ''}
                      {res.country}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div>
              <p className="text-[11px] font-bold uppercase text-stone-400 tracking-wider mb-2">
                Popular Farming Regions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_AGRI_LOCATIONS.map((loc) => {
                  const isSelected = selectedLocation.name === loc.name;
                  return (
                    <button
                      key={loc.name}
                      onClick={() => {
                        setSelectedLocation(loc);
                        setShowLocationPicker(false);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-emerald-800 text-white shadow-xs'
                          : 'bg-stone-100 hover:bg-stone-200/80 text-stone-700'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3 text-emerald-300" />}
                      <span>{loc.name}</span>
                      <span className="text-[10px] opacity-70">({loc.state})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Loading Skeleton */}
      {isLoading && !dataset && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-36 bg-white rounded-3xl border border-stone-200 p-5 animate-pulse space-y-3">
              <div className="h-3 w-24 bg-stone-200 rounded" />
              <div className="h-8 w-20 bg-stone-200 rounded" />
              <div className="h-3 w-full bg-stone-100 rounded" />
            </div>
          ))}
        </div>
      )}

      {dataset && advisory && (
        <>
          {/* Live Telemetry Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Air & VPD */}
            <div className="bg-gradient-to-br from-emerald-900 to-teal-950 text-white rounded-3xl p-5 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-200">
                  Micro-Climate
                </span>
                {renderWeatherIcon(dataset.current.weatherCode, 'w-5 h-5')}
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black font-display">{dataset.current.temperature}°C</span>
                  <span className="text-xs font-semibold text-emerald-200">
                    RH {dataset.current.relativeHumidity}%
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200/90 mt-1">
                  {dataset.current.weatherText} • Dew Pt {dataset.current.dewPoint}°C
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-white/15 flex items-center justify-between text-[11px]">
                <span className="text-emerald-200">VPD Demand</span>
                <span className="font-mono font-bold text-white">
                  {dataset.current.vpd} kPa ({dataset.current.vpd >= 2.0 ? 'High' : dataset.current.vpd >= 0.8 ? 'Ideal' : 'Low'})
                </span>
              </div>
            </div>

            {/* Root-Zone Soil Moisture */}
            <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Root Moisture (9–27 cm)
                </span>
                <Droplets className="w-4 h-4 text-sky-600" />
              </div>
              <div className="mt-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-black font-display text-stone-950">
                    {dataset.current.soilMoistureRootZone}%
                  </span>
                  <span className="text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-200">
                    {advisory.availableWaterPct}% Avail.
                  </span>
                </div>
                <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden mt-2">
                  <div
                    className={`h-full rounded-full transition-all ${
                      advisory.availableWaterPct >= 75
                        ? 'bg-emerald-600'
                        : advisory.availableWaterPct >= 40
                        ? 'bg-sky-500'
                        : 'bg-amber-500'
                    }`}
                    style={{ width: `${advisory.availableWaterPct}%` }}
                  />
                </div>
                <p className="text-[11px] font-semibold text-stone-700 mt-1.5">
                  {advisory.moistureCondition}
                </p>
              </div>
              <div className="mt-2 pt-2 border-t border-stone-100 flex justify-between text-[11px] text-stone-500 font-mono">
                <span>0–1cm: {dataset.current.soilMoistureSurface}%</span>
                <span>FC: {advisory.soilProfile.fieldCapacity}%</span>
              </div>
            </div>

            {/* Soil Temperature Profile */}
            <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Soil Temperature
                </span>
                <Thermometer className="w-4 h-4 text-amber-600" />
              </div>
              <div className="mt-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-stone-600">Surface (0 cm)</span>
                  <span className="text-sm font-black font-mono text-stone-950">{dataset.current.soilTempSurface}°C</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-stone-600">Seedbed (6 cm)</span>
                  <span className="text-sm font-black font-mono text-amber-700">{dataset.current.soilTempSeedbed}°C</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-stone-600">Root Zone (18 cm)</span>
                  <span className="text-sm font-black font-mono text-emerald-800">{dataset.current.soilTempRootZone}°C</span>
                </div>
              </div>
              <div className="mt-2 pt-2 border-t border-stone-100 text-[11px] text-stone-600 font-medium">
                {dataset.current.soilTempRootZone >= 16 && dataset.current.soilTempRootZone <= 30
                  ? 'Active root nutrient absorption zone'
                  : dataset.current.soilTempRootZone < 16
                  ? 'Cool root zone — slower P uptake'
                  : 'Warm soil — mulch to protect roots'}
              </div>
            </div>

            {/* Water Demand (ETc) vs 7-Day Balance */}
            <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  Crop Water Demand
                </span>
                <Gauge className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="mt-2">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-3xl font-black font-display text-stone-950">
                    {advisory.todayEtc}
                  </span>
                  <span className="text-xs font-bold text-stone-500">mm/day ETc</span>
                </div>
                <p className="text-[11px] text-stone-600 mt-1">
                  ET₀ {dataset.dailyRaw[0]?.et0Daily ?? '--'} mm × Kc {advisory.cropKc.toFixed(2)} ({profile.growthStage})
                </p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-stone-100 flex items-center justify-between text-[11px]">
                <span className="text-stone-500">7-Day Balance</span>
                <span
                  className={`font-mono font-bold px-2 py-0.5 rounded-md ${
                    advisory.sevenDayWaterBalance >= 0
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}
                >
                  {advisory.sevenDayWaterBalance >= 0 ? '+' : ''}
                  {advisory.sevenDayWaterBalance} mm
                </span>
              </div>
            </div>
          </div>

          {/* Soil & Micro-Climate Risk Alerts */}
          {advisory.microAlerts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {advisory.microAlerts.map((alert) => {
                const style =
                  alert.severity === 'critical'
                    ? 'bg-rose-50/90 border-rose-200 text-rose-950'
                    : alert.severity === 'warning'
                    ? 'bg-amber-50/90 border-amber-200 text-amber-950'
                    : 'bg-sky-50/90 border-sky-200 text-sky-950';
                return (
                  <div key={alert.id} className={`rounded-2xl p-4 border shadow-xs flex items-start gap-3 ${style}`}>
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="space-y-1 text-xs">
                      <p className="font-bold">{alert.title}</p>
                      <p className="opacity-90 leading-relaxed">{alert.detail}</p>
                      <p className="font-semibold pt-0.5">Action: {alert.action}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Core Section: 4 Tailored Action Window Recommendations */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-stone-950 font-display">
                  Tailored Farming Windows for {activeCrop.name}
                </h2>
                <p className="text-xs text-stone-500">
                  Calibrated for {advisory.soilProfile.name} • {advisory.soilProfile.waterRetentionNote}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {advisory.recommendations.map((rec) => {
                const badge = getStatusBadge(rec.status);
                const StatusIcon = badge.icon;
                const { Icon: CardIcon, wrap } = getRecIcon(rec.key);
                const isScheduled = !!scheduledKeys[rec.key];

                return (
                  <motion.div
                    key={rec.key}
                    whileHover={{ y: -2 }}
                    className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3.5">
                      {/* Card Top Row */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-2xl border flex items-center justify-center shrink-0 ${wrap}`}>
                            <CardIcon className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-base font-bold text-stone-950 font-display">{rec.title}</h3>
                            <p className="text-xs font-semibold text-stone-600">{rec.headline}</p>
                          </div>
                        </div>

                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold shrink-0 ${badge.badgeClass}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {badge.label}
                        </span>
                      </div>

                      {/* Best Time Window Highlight */}
                      <div className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200/70 space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-stone-500 block">
                              Recommended Timing Window
                            </span>
                            <span className="text-sm font-black text-emerald-900 font-display">
                              {rec.bestWindowLabel}
                            </span>
                          </div>
                          <div className="sm:text-right">
                            <span className="text-[10px] font-bold uppercase text-stone-400 block">Suitability</span>
                            <span className="text-sm font-mono font-black text-stone-900">{rec.score}/100</span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-stone-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${badge.barClass}`}
                            style={{ width: `${rec.score}%` }}
                          />
                        </div>
                        {rec.secondaryWindowLabel && (
                          <p className="text-[11px] text-stone-500 font-medium">
                            Next best window: <span className="font-bold text-stone-700">{rec.secondaryWindowLabel}</span>
                          </p>
                        )}
                      </div>

                      {/* Agronomic Reasoning */}
                      <p className="text-xs text-stone-700 leading-relaxed">{rec.reasoning}</p>

                      {/* Actionable Tips */}
                      <ul className="space-y-1.5">
                        {rec.tips.map((tip, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-stone-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Footer Note & Actions */}
                    <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-stone-500 font-medium">
                        {rec.actionNote}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleAddRecommendationToPlanner(rec)}
                          disabled={isScheduled}
                          className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                            isScheduled
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-stone-100 hover:bg-stone-200/80 text-stone-800 border border-stone-200'
                          }`}
                        >
                          {isScheduled ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-700" />
                              <span>Scheduled</span>
                            </>
                          ) : (
                            <>
                              <CalendarPlus className="w-3.5 h-3.5 text-emerald-700" />
                              <span>Add to Planner</span>
                            </>
                          )}
                        </button>
                        {onOpenAiBot && (
                          <button
                            onClick={() => handleAskBotWithContext(rec.title)}
                            className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-800 hover:bg-emerald-900 text-white flex items-center gap-1.5 transition-all cursor-pointer"
                          >
                            <Sparkles className="w-3 h-3 text-emerald-200" />
                            <span>Refine</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Interactive Recharts Analytics Card */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-stone-950 font-display flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-emerald-700" />
                  Meteorological & Soil Intelligence Charts
                </h2>
                <p className="text-xs text-stone-500">
                  {activeChart === 'scores' && 'Hour-by-hour suitability scores (0–100) across the next 48 hours.'}
                  {activeChart === 'moisture' && 'Volumetric soil moisture at 0–1 cm, 3–9 cm, and 9–27 cm depths alongside rainfall.'}
                  {activeChart === 'balance' && '7-day daily crop water demand (ETc) compared with forecasted rainfall.'}
                </p>
              </div>

              <div className="flex bg-stone-100 p-1 rounded-2xl gap-1 self-start md:self-auto">
                {[
                  { id: 'scores', label: '48h Timing Scores' },
                  { id: 'moisture', label: 'Soil Moisture' },
                  { id: 'balance', label: '7-Day Water Balance' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveChart(tab.id as any)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      activeChart === tab.id
                        ? 'bg-emerald-800 text-white shadow-xs'
                        : 'text-stone-700 hover:bg-stone-200/70'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[300px] w-full">
              {activeChart === 'scores' && (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={actionChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="waterScoreFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0284c7" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#0284c7" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="fertScoreFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#d97706" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#d97706" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="axisLabel" tick={{ fontSize: 11, fill: '#57534e' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#57534e' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="bg-stone-950 text-white p-3 rounded-2xl shadow-xl border border-stone-800 text-xs space-y-1.5">
                            <p className="font-bold text-emerald-300">
                              {row.dateLabel} • {row.shortTime}
                            </p>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono text-[11px]">
                              <span className="text-sky-300">Watering:</span>
                              <span className="text-right font-bold">{row.wateringScore}/100</span>
                              <span className="text-amber-300">Fertilizing:</span>
                              <span className="text-right font-bold">{row.fertilizingScore}/100</span>
                              <span className="text-teal-300">Spraying:</span>
                              <span className="text-right font-bold">{row.sprayingScore}/100</span>
                            </div>
                            <div className="pt-1 border-t border-stone-800 text-[10px] text-stone-300">
                              {row.temperature}°C • Rain {row.rainProbability}% • Wind {row.windSpeed} km/h • Root {row.soilMoistureRootZone}%
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine y={72} stroke="#059669" strokeDasharray="4 4" label={{ value: 'Optimal (72+)', position: 'insideTopRight', fontSize: 10, fill: '#047857' }} />
                    <Area type="monotone" dataKey="wateringScore" name="Watering" stroke="#0284c7" strokeWidth={2.2} fill="url(#waterScoreFill)" />
                    <Area type="monotone" dataKey="fertilizingScore" name="Fertilizing" stroke="#d97706" strokeWidth={2.2} fill="url(#fertScoreFill)" />
                    <Line type="monotone" dataKey="sprayingScore" name="Foliar Spray" stroke="#0f766e" strokeWidth={2} dot={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}

              {activeChart === 'moisture' && (
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={moistureChartData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#57534e' }} />
                    <YAxis yAxisId="pct" unit="%" domain={[0, Math.max(45, advisory.soilProfile.fieldCapacity + 8)]} tick={{ fontSize: 11, fill: '#57534e' }} />
                    <YAxis yAxisId="mm" orientation="right" unit="mm" tick={{ fontSize: 11, fill: '#2563eb' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="bg-stone-950 text-white p-3 rounded-2xl shadow-xl border border-stone-800 text-xs space-y-1">
                            <p className="font-bold text-emerald-300">
                              {row.dateLabel} • {row.shortTime}
                            </p>
                            <p className="font-mono text-[11px]">Surface (0–1cm): {row.surface}%</p>
                            <p className="font-mono text-[11px]">Shallow (3–9cm): {row.shallow}%</p>
                            <p className="font-mono text-[11px]">Root Zone (9–27cm): {row.root}%</p>
                            <p className="font-mono text-[11px] text-sky-300">Rain: {row.rain} mm</p>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine
                      yAxisId="pct"
                      y={advisory.soilProfile.fieldCapacity}
                      stroke="#059669"
                      strokeDasharray="4 4"
                      label={{ value: `Field Cap (${advisory.soilProfile.fieldCapacity}%)`, position: 'insideTopRight', fontSize: 10, fill: '#047857' }}
                    />
                    <ReferenceLine
                      yAxisId="pct"
                      y={advisory.soilProfile.wiltingPoint}
                      stroke="#e11d48"
                      strokeDasharray="4 4"
                      label={{ value: `Wilting Pt (${advisory.soilProfile.wiltingPoint}%)`, position: 'insideBottomRight', fontSize: 10, fill: '#be123c' }}
                    />
                    <Bar yAxisId="mm" dataKey="rain" name="Rainfall (mm)" fill="#60a5fa" radius={[4, 4, 0, 0]} maxBarSize={14} />
                    <Line yAxisId="pct" type="monotone" dataKey="root" name="Root Zone (9–27cm)" stroke="#065f46" strokeWidth={2.5} dot={false} />
                    <Line yAxisId="pct" type="monotone" dataKey="shallow" name="Shallow (3–9cm)" stroke="#0284c7" strokeWidth={2} dot={false} />
                    <Line yAxisId="pct" type="monotone" dataKey="surface" name="Surface (0–1cm)" stroke="#d97706" strokeWidth={1.8} strokeDasharray="3 3" dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              )}

              {activeChart === 'balance' && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={waterBalanceData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#57534e' }} />
                    <YAxis unit="mm" tick={{ fontSize: 11, fill: '#57534e' }} />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const row = payload[0].payload;
                        return (
                          <div className="bg-stone-950 text-white p-3 rounded-2xl shadow-xl border border-stone-800 text-xs space-y-1">
                            <p className="font-bold text-emerald-300">{row.dayLabel}</p>
                            <p className="font-mono text-[11px] text-amber-300">Crop ETc Demand: {row.cropEtc} mm</p>
                            <p className="font-mono text-[11px] text-sky-300">Forecast Rain: {row.rain} mm</p>
                            <p className="font-mono text-[11px] border-t border-stone-800 pt-1">
                              Net Balance: {row.balance >= 0 ? '+' : ''}
                              {row.balance} mm
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="cropEtc" name="Crop Water Demand (ETc mm)" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={32} />
                    <Bar dataKey="rain" name="Forecast Rainfall (mm)" fill="#0284c7" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* 7-Day Field Action Matrix */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-black text-stone-950 font-display flex items-center gap-2">
                  <Info className="w-4 h-4 text-emerald-700" />
                  7-Day Watering & Fertilizing Action Matrix
                </h2>
                <p className="text-xs text-stone-500">
                  Daily schedule comparing ETc crop demand, rainfall, root-zone moisture, and field suitability.
                </p>
              </div>
              {onNavigateTab && (
                <button
                  onClick={() => onNavigateTab('planner')}
                  className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                >
                  <span>Open Seasonal Planner</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-extrabold uppercase tracking-wider text-stone-500">
                    <th className="py-2.5 pr-3">Day</th>
                    <th className="py-2.5 px-3">Temp</th>
                    <th className="py-2.5 px-3">Rain</th>
                    <th className="py-2.5 px-3">ETc Demand</th>
                    <th className="py-2.5 px-3">Root Moisture</th>
                    <th className="py-2.5 px-3">Watering</th>
                    <th className="py-2.5 px-3">Fertilizing</th>
                    <th className="py-2.5 pl-3">Foliar Spray</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-xs">
                  {advisory.dailyOutlook.map((day) => {
                    const wB = getStatusBadge(day.wateringStatus);
                    const fB = getStatusBadge(day.fertilizingStatus);
                    const sB = getStatusBadge(day.sprayingStatus);
                    return (
                      <tr key={day.date} className="hover:bg-stone-50/80 transition-colors">
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-2.5">
                            {renderWeatherIcon(day.weatherCode, 'w-5 h-5 shrink-0')}
                            <div>
                              <span className="font-bold text-stone-950 block">{day.dayLabel}</span>
                              <span className="text-[11px] text-stone-500">{day.weatherText}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-stone-800 whitespace-nowrap">
                          {day.tempMin}° / {day.tempMax}°C
                        </td>
                        <td className="py-3 px-3 font-mono whitespace-nowrap">
                          <span className={day.precipitationSum >= 5 ? 'font-bold text-sky-700' : 'text-stone-600'}>
                            {day.precipitationSum} mm
                          </span>
                          <span className="text-[10px] text-stone-400 block">{day.precipitationProbabilityMax}% chance</span>
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-amber-800 whitespace-nowrap">
                          {day.cropEtcDaily} mm
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold text-emerald-900 whitespace-nowrap">
                          {day.avgRootMoisture}%
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${wB.badgeClass}`}>
                            {wB.short}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${fB.badgeClass}`}>
                            {fB.short}
                          </span>
                        </td>
                        <td className="py-3 pl-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${sB.badgeClass}`}>
                            {sB.short}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bottom AgriBot Consultation Banner */}
          {onOpenAiBot && (
            <div className="bg-emerald-900 text-white rounded-3xl p-6 border border-emerald-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-base font-bold font-display flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-300" />
                  Get a custom 3-day irrigation & fertilizer plan for {activeCrop.name}
                </h4>
                <p className="text-xs text-emerald-200 max-w-2xl leading-relaxed">
                  Share your live {selectedLocation.name} soil moisture ({dataset.current.soilMoistureRootZone}%), soil type ({advisory.soilProfile.name}), and forecast directly with AgriBot for dosage and scheduling guidance.
                </p>
              </div>
              <button
                onClick={() => handleAskBotWithContext()}
                className="px-5 py-2.5 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-950 font-bold text-xs shrink-0 transition-all cursor-pointer shadow-xs active:scale-95 flex items-center gap-2"
              >
                <span>Ask AgriBot Advisory</span>
                <ChevronRight className="w-4 h-4 text-emerald-800" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
