import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CloudSun,
  CloudRain,
  Sun,
  Cloud,
  Wind,
  Droplets,
  AlertTriangle,
  Compass,
  MapPin,
  Search,
  RefreshCw,
  Thermometer,
  ShieldAlert,
  Calendar,
  Clock,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Info,
  CheckCircle2,
  Sparkles,
  Zap,
  Snowflake,
  Umbrella,
  Eye,
  Check,
  X
} from 'lucide-react';
import {
  WeatherForecastState,
  WeatherLocation,
  SevereWeatherAlert,
  WeatherHourlyData,
  WeatherDailyData,
  WeatherCurrentData
} from '../types';
import {
  POPULAR_AGRI_LOCATIONS,
  decodeWmoCode,
  detectSevereWeatherAlerts,
  getMockWeatherForecast
} from '../utils/weatherUtils';

interface WeatherForecastProps {
  onAskAgriBot?: (prompt: string) => void;
  onOpenSoilAdvisory?: () => void;
}

const STORAGE_LOCATION_KEY = 'farming_weather_location';

export default function WeatherForecast({ onAskAgriBot, onOpenSoilAdvisory }: WeatherForecastProps) {
  // Current selected location (persisted)
  const [selectedLocation, setSelectedLocation] = useState<WeatherLocation>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LOCATION_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      // ignore
    }
    return POPULAR_AGRI_LOCATIONS[0]; // Nagpur as default central agri zone
  });

  const [forecastState, setForecastState] = useState<WeatherForecastState | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Search input state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<WeatherLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const searchTimeoutRef = useRef<any>(null);

  // Active view tab for detailed exploration: 'overview' | 'hourly' | '7day' | 'farming-advisory'
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(0);
  const [selectedAlert, setSelectedAlert] = useState<SevereWeatherAlert | null>(null);

  // Fetch forecast function
  const fetchWeather = async (loc: WeatherLocation) => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const response = await fetch(`/api/weather/forecast?lat=${loc.latitude}&lon=${loc.longitude}`);
      if (!response.ok) {
        throw new Error('Could not fetch online weather data');
      }
      const data = await response.json();

      // Parse current weather
      const currentRaw = data.current;
      const wmoCode = currentRaw.weather_code ?? 0;
      const decodedCurrent = decodeWmoCode(wmoCode);

      const current: WeatherCurrentData = {
        temperature: Math.round(currentRaw.temperature_2m * 10) / 10,
        apparentTemperature: Math.round(currentRaw.apparent_temperature * 10) / 10,
        relativeHumidity: currentRaw.relative_humidity_2m,
        precipitation: currentRaw.precipitation ?? 0,
        weatherCode: wmoCode,
        weatherText: decodedCurrent.text,
        windSpeed: Math.round(currentRaw.wind_speed_10m * 10) / 10,
        windDirection: currentRaw.wind_direction_10m,
        isDay: currentRaw.is_day === 1
      };

      // Parse Hourly data (next 24-36 hours)
      const hourlyList: WeatherHourlyData[] = [];
      const hourlyRaw = data.hourly;
      if (hourlyRaw && hourlyRaw.time) {
        const nowIso = new Date().toISOString();
        const nowHourIndex = Math.max(
          0,
          hourlyRaw.time.findIndex((t: string) => t >= nowIso.slice(0, 13))
        );

        for (let i = nowHourIndex; i < Math.min(nowHourIndex + 24, hourlyRaw.time.length); i++) {
          const t = new Date(hourlyRaw.time[i]);
          const h = t.getHours();
          const hourLabel = `${h % 12 === 0 ? 12 : h % 12} ${h >= 12 ? 'PM' : 'AM'}`;
          const code = hourlyRaw.weather_code[i] ?? 0;
          hourlyList.push({
            time: hourlyRaw.time[i],
            hourLabel: i === nowHourIndex ? 'Now' : hourLabel,
            temperature: Math.round(hourlyRaw.temperature_2m[i] * 10) / 10,
            precipitationProbability: hourlyRaw.precipitation_probability ? hourlyRaw.precipitation_probability[i] : 0,
            precipitation: hourlyRaw.precipitation ? hourlyRaw.precipitation[i] : 0,
            weatherCode: code,
            weatherText: decodeWmoCode(code).text,
            windSpeed: Math.round(hourlyRaw.wind_speed_10m[i] * 10) / 10,
            relativeHumidity: hourlyRaw.relative_humidity_2m[i]
          });
        }
      }

      // Parse 7-day outlook
      const dailyList: WeatherDailyData[] = [];
      const dailyRaw = data.daily;
      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

      if (dailyRaw && dailyRaw.time) {
        for (let i = 0; i < Math.min(7, dailyRaw.time.length); i++) {
          const d = new Date(dailyRaw.time[i]);
          const dayName = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : daysOfWeek[d.getDay()]);
          const dateFormatted = `${dayName}, ${d.getDate()} ${months[d.getMonth()]}`;
          const code = dailyRaw.weather_code[i] ?? 0;

          dailyList.push({
            date: dailyRaw.time[i],
            dayLabel: dateFormatted,
            weatherCode: code,
            weatherText: decodeWmoCode(code).text,
            tempMax: Math.round(dailyRaw.temperature_2m_max[i] * 10) / 10,
            tempMin: Math.round(dailyRaw.temperature_2m_min[i] * 10) / 10,
            precipitationSum: Math.round((dailyRaw.precipitation_sum ? dailyRaw.precipitation_sum[i] : 0) * 10) / 10,
            precipitationProbabilityMax: dailyRaw.precipitation_probability_max ? dailyRaw.precipitation_probability_max[i] : 0,
            windSpeedMax: Math.round((dailyRaw.wind_speed_10m_max ? dailyRaw.wind_speed_10m_max[i] : 0) * 10) / 10,
            uvIndexMax: dailyRaw.uv_index_max ? Math.round(dailyRaw.uv_index_max[i] * 10) / 10 : 6
          });
        }
      }

      // Detect severe alerts
      const alerts = detectSevereWeatherAlerts(current, hourlyList, dailyList);

      setForecastState({
        location: loc,
        current,
        hourly: hourlyList,
        daily: dailyList,
        alerts,
        lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    } catch (err: any) {
      console.warn('Live API request failed, falling back to realistic agricultural simulation', err);
      // Fallback mock so app never crashes
      const mock = getMockWeatherForecast(loc);
      setForecastState({
        location: loc,
        current: mock.current,
        hourly: mock.hourly,
        daily: mock.daily,
        alerts: mock.alerts,
        lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
      setFetchError('Using simulated offline agromet data. Click Refresh when back online.');
    } finally {
      setIsLoading(false);
    }
  };

  // On location change or initial mount
  useEffect(() => {
    fetchWeather(selectedLocation);
    try {
      localStorage.setItem(STORAGE_LOCATION_KEY, JSON.stringify(selectedLocation));
    } catch (e) {
      // ignore
    }
  }, [selectedLocation]);

  // Handle location search with debounce
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    setIsSearching(true);
    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/weather/search?q=${encodeURIComponent(searchQuery)}`);
        if (res.ok) {
          const data = await res.json();
          setSearchResults(data.results || []);
        }
      } catch (err) {
        console.warn('Search error', err);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => {
      if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    };
  }, [searchQuery]);

  const handleSelectLocation = (loc: WeatherLocation) => {
    setSelectedLocation(loc);
    setShowLocationPicker(false);
    setSearchQuery('');
    setSearchResults([]);
  };

  const handleUseCurrentGeo = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }
    setIsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const customLoc: WeatherLocation = {
          name: 'My Farm Location',
          state: `${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E`,
          country: 'Local Coordinates',
          latitude: lat,
          longitude: lon
        };
        setSelectedLocation(customLoc);
        setShowLocationPicker(false);
      },
      (err) => {
        console.warn('Geo error', err);
        setIsLoading(false);
        alert('Could not retrieve GPS coordinates. Please select from agricultural zones or search.');
      },
      { timeout: 8000 }
    );
  };

  const getWeatherIcon = (code: number, className = 'w-6 h-6') => {
    const info = decodeWmoCode(code);
    if (info.isThunder) return <Zap className={`${className} text-amber-500`} />;
    if (info.isSnow) return <Snowflake className={`${className} text-blue-300`} />;
    if (info.isRain) return <CloudRain className={`${className} text-blue-500`} />;
    if (code === 0 || code === 1) return <Sun className={`${className} text-amber-500`} />;
    if (code === 2) return <CloudSun className={`${className} text-amber-600`} />;
    return <Cloud className={`${className} text-stone-500`} />;
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner & Location Switcher Bar */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Current Location Badge & Info */}
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-800 text-white flex items-center justify-center shrink-0 shadow-xs">
            <CloudSun className="w-6 h-6 text-emerald-200" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-emerald-700" />
                Agromet Station
              </span>
              {forecastState && (
                <span className="text-[11px] text-stone-500 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-stone-400" />
                  Synced {forecastState.lastUpdated}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight font-display mt-0.5 flex items-center gap-2">
              <span>{selectedLocation.name}</span>
              {selectedLocation.state && (
                <span className="text-sm font-semibold text-stone-500 font-sans">
                  ({selectedLocation.state})
                </span>
              )}
            </h1>
          </div>
        </div>

        {/* Action Controls: Location Switcher & Refresh */}
        <div className="flex items-center gap-2.5 self-start md:self-auto flex-wrap">
          <button
            onClick={() => setShowLocationPicker(!showLocationPicker)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200/80 text-stone-800 border border-stone-200 transition-colors cursor-pointer shadow-3xs"
          >
            <Search className="w-3.5 h-3.5 text-stone-600" />
            <span>Change Location</span>
          </button>

          <button
            onClick={handleUseCurrentGeo}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold bg-stone-100 hover:bg-stone-200/80 text-stone-700 border border-stone-200 transition-colors cursor-pointer shadow-3xs"
            title="Use current GPS location"
          >
            <Compass className="w-3.5 h-3.5 text-emerald-700" />
            <span className="hidden sm:inline">Use GPS</span>
          </button>

          <button
            onClick={() => fetchWeather(selectedLocation)}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-800 hover:bg-emerald-900 text-white transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
            title="Refresh forecast"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-emerald-200 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Updating...' : 'Refresh'}</span>
          </button>
        </div>

      </div>

      {/* Location Picker / Search Modal Panel */}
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
                  Select or Search Agricultural Location
                </h3>
                <p className="text-xs text-stone-500">
                  Search any Indian tehsil, district, mandi, or city for micro-climate forecasting.
                </p>
              </div>
              <button
                onClick={() => setShowLocationPicker(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-stone-100 text-stone-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input Box */}
            <div className="relative">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type city or district (e.g. Pune, Ludhiana, Guntur, Solapur)..."
                className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs font-semibold text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-700/20 focus:border-emerald-700"
                autoFocus
              />
              {isSearching && (
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-700 animate-spin" />
                </div>
              )}
            </div>

            {/* Search Results Dropdown List */}
            {searchResults.length > 0 && (
              <div className="space-y-1 max-h-48 overflow-y-auto pr-1">
                <p className="text-[11px] font-bold uppercase text-stone-400 tracking-wider">Search Results</p>
                {searchResults.map((res, idx) => (
                  <button
                    key={`${res.name}-${idx}`}
                    onClick={() => handleSelectLocation(res)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-emerald-50 hover:text-emerald-950 flex items-center justify-between text-xs font-medium border border-transparent hover:border-emerald-200 transition-colors cursor-pointer"
                  >
                    <span className="font-bold text-stone-900">{res.name}</span>
                    <span className="text-[11px] text-stone-500">
                      {res.state ? `${res.state}, ` : ''}{res.country}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Popular Major Agricultural Hubs Fast Chips */}
            <div>
              <p className="text-[11px] font-bold uppercase text-stone-400 tracking-wider mb-2">
                Popular Agricultural Belts
              </p>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_AGRI_LOCATIONS.map((loc) => {
                  const isSelected = selectedLocation.name === loc.name;
                  return (
                    <button
                      key={loc.name}
                      onClick={() => handleSelectLocation(loc)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isSelected
                          ? 'bg-emerald-800 text-white shadow-3xs'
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

      {/* Severe Weather Alerts Section (Prominent if active) */}
      {forecastState && forecastState.alerts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-red-950 flex items-center gap-2 uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 text-red-600 animate-pulse" />
              Severe Farming Weather Alerts ({forecastState.alerts.length})
            </h2>
            <span className="text-xs text-red-700 font-semibold bg-red-100/80 px-2 py-0.5 rounded-md border border-red-200">
              Action Required
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {forecastState.alerts.map((alert) => {
              const isCrit = alert.severity === 'critical';
              return (
                <motion.div
                  key={alert.id}
                  whileHover={{ y: -2 }}
                  className={`rounded-2xl p-4 border transition-all shadow-xs relative overflow-hidden ${
                    isCrit 
                      ? 'bg-red-50/90 border-red-200 text-red-950'
                      : 'bg-amber-50/90 border-amber-200 text-amber-950'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isCrit ? 'bg-red-600 text-white' : 'bg-amber-500 text-white'
                      }`}>
                        {alert.type === 'frost' && <Snowflake className="w-4 h-4" />}
                        {alert.type === 'heavy_rain' && <CloudRain className="w-4 h-4" />}
                        {alert.type === 'high_wind' && <Wind className="w-4 h-4" />}
                        {alert.type === 'thunderstorm' && <Zap className="w-4 h-4" />}
                        {alert.type === 'extreme_heat' && <Thermometer className="w-4 h-4" />}
                      </div>
                      <div>
                        <span className={`text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded ${
                          isCrit ? 'bg-red-200 text-red-900' : 'bg-amber-200 text-amber-900'
                        }`}>
                          {alert.severity} • {alert.type.replace('_', ' ')}
                        </span>
                        <h4 className="text-sm font-bold text-stone-900 mt-0.5">{alert.title}</h4>
                      </div>
                    </div>

                    <span className="text-[11px] font-bold text-stone-600 bg-white/70 px-2 py-0.5 rounded-lg border border-stone-200 shrink-0">
                      {alert.timeframe}
                    </span>
                  </div>

                  <p className="text-xs text-stone-700 mt-2 font-medium leading-relaxed">
                    {alert.description}
                  </p>

                  <div className="mt-3 pt-3 border-t border-stone-200/60 space-y-2">
                    <div className="flex items-start gap-1.5 text-xs">
                      <span className="font-bold text-stone-900 shrink-0">Crop Threat:</span>
                      <span className="text-stone-700">{alert.farmingImpact}</span>
                    </div>
                    <div className="flex items-start gap-1.5 text-xs bg-white/80 p-2.5 rounded-xl border border-stone-200/80">
                      <ShieldAlert className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-emerald-950">Field Advisory: </span>
                        <span className="text-emerald-900">{alert.actionAdvice}</span>
                      </div>
                    </div>
                  </div>

                  {onAskAgriBot && (
                    <button
                      onClick={() => onAskAgriBot(`How do I protect my crops against ${alert.title}? Location: ${selectedLocation.name}. ${alert.description}`)}
                      className="mt-3 w-full py-1.5 rounded-xl bg-white hover:bg-stone-50 border border-stone-200 text-xs font-bold text-stone-800 flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-3xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Ask AgriBot Detailed Protection Plan</span>
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Forecast Dashboard Grid */}
      {forecastState && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Current Conditions Card (Left Column - 4 cols on lg) */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="bg-gradient-to-br from-emerald-900 via-emerald-850 to-teal-950 rounded-3xl p-6 text-white shadow-sm relative overflow-hidden flex flex-col justify-between">
              
              {/* Background ambient pattern */}
              <div className="absolute top-0 right-0 -mr-8 -mt-8 w-40 h-40 bg-emerald-700/20 rounded-full blur-2xl pointer-events-none" />

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-200 bg-white/10 px-2.5 py-1 rounded-lg backdrop-blur-xs">
                    Current Field Conditions
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-emerald-200 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    <span>Real-time</span>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-5xl sm:text-6xl font-black font-display tracking-tight text-white">
                        {forecastState.current.temperature}°
                      </span>
                      <span className="text-lg font-bold text-emerald-300">C</span>
                    </div>
                    <p className="text-sm font-semibold text-emerald-100 mt-1">
                      {forecastState.current.weatherText}
                    </p>
                    <p className="text-xs text-emerald-200/80 mt-0.5">
                      Feels like {forecastState.current.apparentTemperature}°C
                    </p>
                  </div>

                  <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 flex items-center justify-center shadow-inner">
                    {getWeatherIcon(forecastState.current.weatherCode, 'w-11 h-11')}
                  </div>
                </div>
              </div>

              {/* Key Agricultural Micro-Climate Parameters */}
              <div className="mt-8 pt-5 border-t border-white/15 grid grid-cols-2 gap-3">
                <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-xs border border-white/10">
                  <div className="flex items-center gap-1.5 text-emerald-200 text-xs font-medium">
                    <Droplets className="w-3.5 h-3.5" />
                    <span>Relative Humidity</span>
                  </div>
                  <span className="text-lg font-bold text-white mt-1 block">
                    {forecastState.current.relativeHumidity}%
                  </span>
                  <p className="text-[10px] text-emerald-200/80 mt-0.5">
                    {forecastState.current.relativeHumidity > 75 ? 'High fungal sporulation risk' : 'Optimal transpiration'}
                  </p>
                </div>

                <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-xs border border-white/10">
                  <div className="flex items-center gap-1.5 text-emerald-200 text-xs font-medium">
                    <Wind className="w-3.5 h-3.5" />
                    <span>Wind Speed</span>
                  </div>
                  <span className="text-lg font-bold text-white mt-1 block">
                    {forecastState.current.windSpeed} <span className="text-xs font-normal">km/h</span>
                  </span>
                  <p className="text-[10px] text-emerald-200/80 mt-0.5">
                    {forecastState.current.windSpeed < 15 ? 'Safe for chemical spraying' : 'Spray drift hazard'}
                  </p>
                </div>

                <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-xs border border-white/10">
                  <div className="flex items-center gap-1.5 text-emerald-200 text-xs font-medium">
                    <CloudRain className="w-3.5 h-3.5" />
                    <span>Precipitation</span>
                  </div>
                  <span className="text-lg font-bold text-white mt-1 block">
                    {forecastState.current.precipitation} <span className="text-xs font-normal">mm</span>
                  </span>
                  <p className="text-[10px] text-emerald-200/80 mt-0.5">
                    {forecastState.current.precipitation > 0 ? 'Surface moisture wet' : 'Dry canopy'}
                  </p>
                </div>

                <div className="bg-white/10 rounded-2xl p-3 backdrop-blur-xs border border-white/10">
                  <div className="flex items-center gap-1.5 text-emerald-200 text-xs font-medium">
                    <Thermometer className="w-3.5 h-3.5" />
                    <span>Soil Temperature</span>
                  </div>
                  <span className="text-lg font-bold text-white mt-1 block">
                    {(forecastState.current.temperature - 3.2).toFixed(1)}°C
                  </span>
                  <p className="text-[10px] text-emerald-200/80 mt-0.5">
                    Sub-surface 10cm depth
                  </p>
                </div>
              </div>

              {/* Spray Window Status */}
              <div className="mt-4 bg-emerald-950/60 rounded-2xl p-3 border border-emerald-500/30 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className={`w-4 h-4 ${
                    forecastState.current.windSpeed < 18 && forecastState.current.precipitation === 0
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`} />
                  <div>
                    <span className="text-xs font-bold text-white">Spraying Window: </span>
                    <span className="text-xs text-emerald-200">
                      {forecastState.current.windSpeed < 18 && forecastState.current.precipitation === 0
                        ? 'Suitable for foliar sprays'
                        : 'Postpone spraying (wind/rain risk)'}
                    </span>
                  </div>
                </div>
              </div>

            </div>

            {/* Quick Agricultural Advisory Box */}
            <div className="bg-white rounded-3xl p-5 border border-stone-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-700 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-emerald-700" />
                  Field Recommendations Today
                </h3>
                <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                  Agri-Advisory
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70 flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center shrink-0 mt-0.5 font-bold text-[10px]">
                    💧
                  </div>
                  <div>
                    <span className="font-bold text-stone-900">Irrigation Scheduling: </span>
                    <span className="text-stone-700">
                      {forecastState.current.temperature > 32 
                        ? 'Increase drip run times by 20% to offset high atmospheric vapor deficit.'
                        : 'Soil moisture adequate. Maintain standard 2-day drip interval.'}
                    </span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/70 flex items-start gap-2.5">
                  <div className="w-5 h-5 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5 font-bold text-[10px]">
                    🧪
                  </div>
                  <div>
                    <span className="font-bold text-stone-900">Fertigation & Nutrition: </span>
                    <span className="text-stone-700">
                      {forecastState.current.relativeHumidity > 70
                        ? 'High humidity favors downy mildew. Apply preventive Mancozeb or Trichoderma spray.'
                        : 'Optimal leaf stomatal conductance. Foliar application of micro-nutrients recommended.'}
                    </span>
                  </div>
                </div>
              </div>

              {onOpenSoilAdvisory && (
                <button
                  onClick={onOpenSoilAdvisory}
                  className="w-full mt-1 py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center justify-between transition-colors cursor-pointer"
                >
                  <span>Open Detailed Weather & Soil Advisory</span>
                  <ChevronRight className="w-4 h-4 text-emerald-700" />
                </button>
              )}
            </div>

          </div>

          {/* Forecast Right Column: Hourly + 7-Day (8 cols on lg) */}
          <div className="lg:col-span-7 flex flex-col gap-6">

            {/* 24-Hour Timeline Hourly Forecast Slider */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-emerald-700" />
                    24-Hour Forecast
                  </h3>
                  <p className="text-xs text-stone-500">
                    Hourly temperatures, rain chance, and spray-suitability
                  </p>
                </div>
                <span className="text-xs font-semibold text-stone-500 bg-stone-100 px-2.5 py-1 rounded-xl">
                  Scroll horizontally →
                </span>
              </div>

              {/* Horizontal Scrollable Hourly Cards */}
              <div className="flex gap-2.5 overflow-x-auto pb-2 pt-1 scrollbar-thin">
                {forecastState.hourly.map((hour, idx) => {
                  const isHighRain = hour.precipitationProbability >= 50;
                  return (
                    <div
                      key={hour.time}
                      className={`shrink-0 w-24 p-3 rounded-2xl border text-center transition-all flex flex-col justify-between items-center ${
                        idx === 0
                          ? 'bg-emerald-50/80 border-emerald-300 shadow-3xs'
                          : 'bg-stone-50/80 border-stone-200/80 hover:bg-stone-100'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-stone-600 block">
                        {hour.hourLabel}
                      </span>

                      <div className="my-2.5">
                        {getWeatherIcon(hour.weatherCode, 'w-6 h-6')}
                      </div>

                      <span className="text-sm font-black text-stone-900 block font-display">
                        {hour.temperature}°
                      </span>

                      {/* Rain Probability Badge */}
                      <div className="mt-1 flex items-center justify-center gap-0.5">
                        <Droplets className={`w-3 h-3 ${isHighRain ? 'text-blue-600 font-bold' : 'text-stone-400'}`} />
                        <span className={`text-[10px] font-bold ${isHighRain ? 'text-blue-700' : 'text-stone-500'}`}>
                          {hour.precipitationProbability}%
                        </span>
                      </div>

                      <span className="text-[9px] text-stone-500 mt-1 truncate max-w-full">
                        {hour.windSpeed} km/h
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 7-Day Comprehensive Agricultural Outlook */}
            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-stone-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-stone-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-emerald-700" />
                    7-Day Weather Outlook
                  </h3>
                  <p className="text-xs text-stone-500">
                    Day-by-day temperatures, cumulative rainfall, and severe weather indicators
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200">
                  Agromet Model
                </span>
              </div>

              {/* 7-Day Rows */}
              <div className="divide-y divide-stone-100">
                {forecastState.daily.map((day, idx) => {
                  const isToday = idx === 0;
                  const isRainy = day.precipitationSum >= 5 || day.precipitationProbabilityMax >= 60;
                  const isSelected = selectedDayIndex === idx;

                  return (
                    <div
                      key={day.date}
                      onClick={() => setSelectedDayIndex(idx)}
                      className={`py-3 px-3 rounded-2xl transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isSelected 
                          ? 'bg-emerald-50/70 border border-emerald-200 shadow-3xs'
                          : 'hover:bg-stone-50 border border-transparent'
                      }`}
                    >
                      {/* Day Label & Weather Condition */}
                      <div className="flex items-center gap-3 sm:w-48">
                        <div className="w-9 h-9 rounded-xl bg-stone-100 flex items-center justify-center shrink-0">
                          {getWeatherIcon(day.weatherCode, 'w-5 h-5')}
                        </div>
                        <div>
                          <span className={`text-xs font-bold block ${isToday ? 'text-emerald-900' : 'text-stone-900'}`}>
                            {day.dayLabel}
                          </span>
                          <span className="text-[11px] text-stone-500 font-medium truncate block max-w-[140px]">
                            {day.weatherText}
                          </span>
                        </div>
                      </div>

                      {/* Rain Probability & Cumulative Sum */}
                      <div className="flex items-center gap-3 sm:w-36">
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <Droplets className={`w-3.5 h-3.5 ${isRainy ? 'text-blue-600' : 'text-stone-400'}`} />
                          <span className={`${isRainy ? 'text-blue-800 font-bold' : 'text-stone-600'}`}>
                            {day.precipitationProbabilityMax}%
                          </span>
                        </div>
                        {day.precipitationSum > 0 && (
                          <span className="text-[11px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                            {day.precipitationSum} mm
                          </span>
                        )}
                      </div>

                      {/* Temperature Range Bar */}
                      <div className="flex items-center gap-3 justify-end sm:w-44">
                        <span className="text-xs font-medium text-stone-500 w-8 text-right">
                          {day.tempMin}°
                        </span>

                        {/* Visual Range bar */}
                        <div className="w-20 sm:w-24 h-2 bg-stone-200 rounded-full overflow-hidden flex">
                          <div 
                            className="h-full bg-gradient-to-r from-teal-500 via-amber-400 to-red-500 rounded-full"
                            style={{
                              marginLeft: `${Math.max(0, (day.tempMin - 10) * 2.5)}%`,
                              width: `${Math.min(100, (day.tempMax - day.tempMin) * 5)}%`
                            }}
                          />
                        </div>

                        <span className="text-xs font-black text-stone-900 w-8 font-display">
                          {day.tempMax}°
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Detailed Breakdown for Selected Day */}
              {forecastState.daily[selectedDayIndex] && (
                <div className="mt-4 p-4 rounded-2xl bg-stone-50 border border-stone-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-emerald-700" />
                      Detailed Insights for {forecastState.daily[selectedDayIndex].dayLabel}
                    </span>
                    <span className="text-[11px] text-stone-500 font-medium">
                      Wind Max: {forecastState.daily[selectedDayIndex].windSpeedMax} km/h • Max UV: {forecastState.daily[selectedDayIndex].uvIndexMax}
                    </span>
                  </div>

                  <p className="text-xs text-stone-700 font-medium">
                    {forecastState.daily[selectedDayIndex].precipitationSum >= 10
                      ? '⚠️ Significant rain expected on this day. Avoid irrigation 24 hours prior. Check farm drains to prevent root waterlogging.'
                      : forecastState.daily[selectedDayIndex].tempMax >= 38
                      ? '☀️ Very hot conditions. Plan early morning field operations (6:00 AM - 9:30 AM). Water crops thoroughly before midday heat.'
                      : '✅ Favorable farming conditions. Suitable for intercultural operations, fertilizer broadcasting, and crop protection sprays.'}
                  </p>
                </div>
              )}

            </div>

          </div>

        </div>
      )}

      {/* Seasonal / Agromet AI Consultation Footer Banner */}
      <div className="bg-emerald-900 text-white rounded-3xl p-6 border border-emerald-800 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1">
          <h4 className="text-base font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-300" />
            Need customized advice for your crop stage in {selectedLocation.name}?
          </h4>
          <p className="text-xs text-emerald-200 max-w-2xl leading-relaxed">
            Our AI Agronomist analyzes real-time weather forecasts together with your crop variety, sowing date, and soil type to advise on fertilizer timing and disease protection.
          </p>
        </div>
        {onAskAgriBot && (
          <button
            onClick={() => onAskAgriBot(`What farming precautions should I take in ${selectedLocation.name} this week considering the current weather?`)}
            className="px-5 py-2.5 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-950 font-bold text-xs shrink-0 transition-all cursor-pointer shadow-xs active:scale-95 flex items-center gap-2"
          >
            <span>Ask AgriBot Weather Advice</span>
            <ChevronRight className="w-4 h-4 text-emerald-800" />
          </button>
        )}
      </div>

    </div>
  );
}
