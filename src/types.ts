export interface Crop {
  id: string;
  name: string;
  scientificName: string;
  category: 'Vegetable' | 'Grain' | 'Herb' | 'Fruit' | 'Cash Crop' | 'Legume';
  idealPh: string;
  waterNeeds: 'Low' | 'Moderate' | 'High';
  sunlight: 'Full Sun' | 'Partial Shade' | 'Shade';
  germinationDays: number;
  maturityDays: number;
  spacing: string;
  description: string;
  companions: string[];
  antagonists: string[];
  pests: string[];
  season: 'Kharif (Monsoon)' | 'Rabi (Winter)' | 'Zaid (Summer)' | 'All Season';
  npkRatio: string;
  stages: {
    name: string;
    dayRange: string;
    description: string;
    careTips: string[];
    waterRequirement: string;
  }[];
}

export interface DiseaseRecord {
  id: string;
  name: string;
  crop: string;
  pathogen: 'Fungal' | 'Bacterial' | 'Viral' | 'Nutrient Deficiency' | 'Pest Infestation';
  symptoms: string[];
  prevention: string[];
  organicTreatment: string[];
  chemicalTreatment: string[];
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
}

export interface TaskRecord {
  id: string;
  title: string;
  date: string;
  cropId: string;
  cropName: string;
  category: 'Sowing' | 'Irrigation' | 'Fertilization' | 'Pest Control' | 'Harvesting' | 'Pruning';
  completed: boolean;
  notes?: string;
}

export interface SoilTestRecord {
  id: string;
  date: string;
  plotName: string;
  cropId?: string;
  cropName?: string;
  nitrogenPpm: number;
  phosphorusPpm: number;
  potassiumPpm: number;
  soilPh: number;
  organicCarbonPct: number;
  electricalConductivity?: number;
  notes?: string;
}

export interface IndianLanguage {
  code: string;
  name: string;
  nativeName: string;
  locale: string;
}

export interface GrowthAlert {
  id: string;
  dayOffset: number; // 0 for today, 1 for tomorrow, ..., 6 for Day 7
  calendarDate: string; // YYYY-MM-DD
  dayLabel: string; // e.g. "Today (Sun, Aug 23)", "Day +3 (Wed, Aug 26)"
  cropId: string;
  cropName: string;
  cropAgeDays: number;
  stageName: string;
  category: 'Irrigation' | 'Fertilization' | 'Pest Control' | 'Canopy Care' | 'Harvesting';
  title: string;
  description: string;
  urgency: 'Critical' | 'Recommended' | 'Routine';
  actionPrompt?: string;
  dosageTip?: string;
}

export interface UserCropPlan {
  cropId: string;
  sowingDate: string; // YYYY-MM-DD
  plotName?: string;
}

export interface PlantedHarvestTimer {
  id: string;
  cropId: string;
  cropName: string;
  variety?: string;
  plotName: string;
  plantedDate: string; // YYYY-MM-DD
  maturityDays: number;
  targetHarvestDate: string; // YYYY-MM-DD
  status: 'growing' | 'harvest_window' | 'ready' | 'overdue' | 'harvested';
  notes?: string;
  actualHarvestDate?: string;
  harvestYield?: string;
  targetYield?: string;
  createdAt: string;
}

export const INDIAN_LANGUAGES: IndianLanguage[] = [
  { code: 'en', name: 'English', nativeName: 'English', locale: 'en-US' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', locale: 'hi-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', locale: 'mr-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', locale: 'te-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', locale: 'ta-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', locale: 'kn-IN' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', locale: 'gu-IN' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', locale: 'pa-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', locale: 'bn-IN' }
];

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface WeatherLocation {
  name: string;
  state?: string;
  country: string;
  latitude: number;
  longitude: number;
  elevation?: number;
}

export interface SevereWeatherAlert {
  id: string;
  type: 'frost' | 'heavy_rain' | 'high_wind' | 'extreme_heat' | 'thunderstorm';
  severity: 'warning' | 'critical' | 'advisory';
  title: string;
  description: string;
  farmingImpact: string;
  actionAdvice: string;
  timeframe: string;
}

export interface WeatherCurrentData {
  temperature: number;
  apparentTemperature: number;
  relativeHumidity: number;
  precipitation: number;
  weatherCode: number;
  weatherText: string;
  windSpeed: number;
  windDirection: number;
  uvIndex?: number;
  dewPoint?: number;
  soilTemperature?: number;
  isDay: boolean;
}

export interface WeatherHourlyData {
  time: string; // ISO string
  hourLabel: string;
  temperature: number;
  precipitationProbability: number;
  precipitation: number;
  weatherCode: number;
  weatherText: string;
  windSpeed: number;
  relativeHumidity: number;
}

export interface WeatherDailyData {
  date: string;
  dayLabel: string;
  weatherCode: number;
  weatherText: string;
  tempMax: number;
  tempMin: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  uvIndexMax: number;
}

export interface WeatherForecastState {
  location: WeatherLocation;
  current: WeatherCurrentData;
  hourly: WeatherHourlyData[];
  daily: WeatherDailyData[];
  alerts: SevereWeatherAlert[];
  lastUpdated: string;
}

export type SoilTypeId =
  | 'black_clay'
  | 'loam'
  | 'sandy_loam'
  | 'clay_loam'
  | 'red_laterite'
  | 'silt_loam';

export type IrrigationMethod = 'drip' | 'sprinkler' | 'flood' | 'rainfed';

export type AdvisoryStatus = 'optimal' | 'caution' | 'avoid';

export interface SoilProfileConfig {
  id: SoilTypeId;
  name: string;
  regionHint: string;
  fieldCapacity: number; // volumetric % (e.g. 38)
  wiltingPoint: number; // volumetric % (e.g. 18)
  leachingRisk: 'Low' | 'Moderate' | 'High';
  drainageSpeed: 'Slow' | 'Balanced' | 'Fast';
  waterRetentionNote: string;
}

export interface AdvisoryFarmProfile {
  cropId: string;
  soilType: SoilTypeId;
  irrigationMethod: IrrigationMethod;
  growthStage: 'seedling' | 'vegetative' | 'flowering' | 'maturity';
}

export interface SoilCurrentTelemetry {
  temperature: number;
  apparentTemperature: number;
  relativeHumidity: number;
  dewPoint: number;
  precipitation: number;
  weatherCode: number;
  weatherText: string;
  windSpeed: number;
  windGusts: number;
  windDirection: number;
  cloudCover: number;
  surfacePressure: number;
  isDay: boolean;
  vpd: number; // kPa
  soilTempSurface: number; // 0cm °C
  soilTempSeedbed: number; // 6cm °C
  soilTempRootZone: number; // 18cm °C
  soilMoistureSurface: number; // 0-1cm %
  soilMoistureShallow: number; // 3-9cm %
  soilMoistureRootZone: number; // 9-27cm %
  availableWaterPct: number; // 0-100 calibrated to soil profile
  moistureCondition: string;
}

export interface SoilHourlyTelemetry {
  time: string;
  hourLabel: string;
  shortTime: string;
  dateLabel: string;
  isToday: boolean;
  temperature: number;
  relativeHumidity: number;
  dewPoint: number;
  rainProbability: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
  windGusts: number;
  vpd: number;
  et0: number;
  soilTempSurface: number;
  soilTempSeedbed: number;
  soilTempRootZone: number;
  soilMoistureSurface: number; // %
  soilMoistureShallow: number; // %
  soilMoistureRootZone: number; // %
}

export interface SoilDailyOutlook {
  date: string;
  dayLabel: string;
  shortDay: string;
  weatherCode: number;
  weatherText: string;
  tempMax: number;
  tempMin: number;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  windSpeedMax: number;
  uvIndexMax: number;
  et0Daily: number;
  cropEtcDaily: number;
  waterBalanceMm: number;
  sunrise: string;
  sunset: string;
  avgRootMoisture: number; // %
  wateringStatus: AdvisoryStatus;
  fertilizingStatus: AdvisoryStatus;
  sprayingStatus: AdvisoryStatus;
}

export interface HourlyActionSlot {
  time: string;
  label: string;
  shortTime: string;
  dateLabel: string;
  wateringScore: number;
  fertilizingScore: number;
  sprayingScore: number;
  tillageScore: number;
  temperature: number;
  rainProbability: number;
  precipitation: number;
  windSpeed: number;
  relativeHumidity: number;
  soilMoistureRootZone: number;
  soilMoistureSurface: number;
  vpd: number;
}

export interface TaskWindowRecommendation {
  key: 'watering' | 'fertilizing' | 'spraying' | 'tillage';
  title: string;
  status: AdvisoryStatus;
  score: number;
  headline: string;
  bestWindowLabel: string;
  secondaryWindowLabel: string | null;
  reasoning: string;
  tips: string[];
  actionNote: string;
  taskCategory: 'Irrigation' | 'Fertilization' | 'Pest Control' | 'Sowing';
  suggestedTaskTitle: string;
  suggestedDate: string;
}

export interface SoilMicroAlert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  action: string;
}

export interface SoilAdvisoryDataset {
  location: WeatherLocation;
  current: SoilCurrentTelemetry;
  hourly: SoilHourlyTelemetry[];
  dailyRaw: {
    date: string;
    weatherCode: number;
    tempMax: number;
    tempMin: number;
    precipitationSum: number;
    precipitationProbabilityMax: number;
    windSpeedMax: number;
    uvIndexMax: number;
    et0Daily: number;
    sunrise: string;
    sunset: string;
  }[];
  timezone?: string;
  lastUpdated: string;
  source: 'open-meteo' | 'offline-fallback';
}


