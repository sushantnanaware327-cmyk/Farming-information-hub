import {
  AdvisoryFarmProfile,
  AdvisoryStatus,
  Crop,
  HourlyActionSlot,
  SoilAdvisoryDataset,
  SoilCurrentTelemetry,
  SoilDailyOutlook,
  SoilHourlyTelemetry,
  SoilMicroAlert,
  SoilProfileConfig,
  SoilTestRecord,
  SoilTypeId,
  TaskWindowRecommendation,
  WeatherLocation
} from '../types';
import { decodeWmoCode } from './weatherUtils';

export const SOIL_PROFILES: SoilProfileConfig[] = [
  {
    id: 'black_clay',
    name: 'Black Cotton Soil (Vertisol)',
    regionHint: 'Deccan Plateau, Vidarbha, MP',
    fieldCapacity: 38,
    wiltingPoint: 20,
    leachingRisk: 'Low',
    drainageSpeed: 'Slow',
    waterRetentionNote: 'High water holding; swells when wet and cracks when dry. Avoid over-irrigation and heavy traffic when moist.'
  },
  {
    id: 'loam',
    name: 'Fertile Alluvial Loam',
    regionHint: 'Indo-Gangetic Plains, River Deltas',
    fieldCapacity: 30,
    wiltingPoint: 12,
    leachingRisk: 'Moderate',
    drainageSpeed: 'Balanced',
    waterRetentionNote: 'Ideal air-to-water balance for most vegetables, grains, and cash crops with steady nutrient availability.'
  },
  {
    id: 'sandy_loam',
    name: 'Sandy Loam',
    regionHint: 'Gujarat, Rajasthan, Coastal Belts',
    fieldCapacity: 22,
    wiltingPoint: 8,
    leachingRisk: 'High',
    drainageSpeed: 'Fast',
    waterRetentionNote: 'Warms up rapidly and drains quickly. Split Nitrogen doses and prefer frequent light drip cycles.'
  },
  {
    id: 'clay_loam',
    name: 'Clay Loam',
    regionHint: 'Central & Southern Plains',
    fieldCapacity: 34,
    wiltingPoint: 16,
    leachingRisk: 'Low',
    drainageSpeed: 'Slow',
    waterRetentionNote: 'Good nutrient retention and moisture buffering, but needs surface drainage channels before heavy rain.'
  },
  {
    id: 'red_laterite',
    name: 'Red / Laterite Soil',
    regionHint: 'Karnataka, Telangana, Tamil Nadu, Kerala',
    fieldCapacity: 26,
    wiltingPoint: 11,
    leachingRisk: 'High',
    drainageSpeed: 'Fast',
    waterRetentionNote: 'Low organic buffering and prone to Phosphorus fixation. Combine fertilizers with organic compost.'
  },
  {
    id: 'silt_loam',
    name: 'Silt Loam',
    regionHint: 'Foothills, Valley & Floodplains',
    fieldCapacity: 32,
    wiltingPoint: 13,
    leachingRisk: 'Moderate',
    drainageSpeed: 'Balanced',
    waterRetentionNote: 'Smooth texture with strong capillary moisture rise. Prone to surface crusting after hard downpours.'
  }
];

export const CROP_KC_MAP: Record<string, Record<AdvisoryFarmProfile['growthStage'], number>> = {
  cotton: { seedling: 0.4, vegetative: 0.75, flowering: 1.15, maturity: 0.6 },
  tomato: { seedling: 0.5, vegetative: 0.85, flowering: 1.15, maturity: 0.8 },
  wheat: { seedling: 0.35, vegetative: 0.75, flowering: 1.15, maturity: 0.45 },
  chilli: { seedling: 0.45, vegetative: 0.8, flowering: 1.05, maturity: 0.85 },
  onion: { seedling: 0.5, vegetative: 0.85, flowering: 1.05, maturity: 0.75 },
  rice: { seedling: 1.05, vegetative: 1.15, flowering: 1.25, maturity: 0.9 }
};

export function getSoilProfile(soilType: SoilTypeId): SoilProfileConfig {
  return SOIL_PROFILES.find((s) => s.id === soilType) || SOIL_PROFILES[0];
}

export function getCropKc(cropId: string, stage: AdvisoryFarmProfile['growthStage']): number {
  const map = CROP_KC_MAP[cropId] || { seedling: 0.45, vegetative: 0.8, flowering: 1.1, maturity: 0.7 };
  return map[stage];
}

/**
 * Calibrates raw volumetric soil moisture (%) into plant-available water % (0..100)
 */
export function computeAvailableWaterPct(moisturePct: number, soil: SoilProfileConfig): number {
  const span = Math.max(4, soil.fieldCapacity - soil.wiltingPoint);
  const ratio = (moisturePct - soil.wiltingPoint) / span;
  return Math.max(0, Math.min(100, Math.round(ratio * 100)));
}

export function describeMoistureCondition(availablePct: number, moisturePct: number, soil: SoilProfileConfig): string {
  if (moisturePct >= soil.fieldCapacity + 2) return 'Saturated / Waterlogged';
  if (availablePct >= 75) return 'Optimal Field Moisture';
  if (availablePct >= 50) return 'Adequate Moisture';
  if (availablePct >= 28) return 'Drying — Plan Irrigation';
  return 'Critical Deficit — Irrigate Soon';
}

export function parseOpenMeteoSoilAdvisory(
  data: any,
  location: WeatherLocation,
  soil: SoilProfileConfig
): SoilAdvisoryDataset {
  const hourlyRaw = data.hourly || {};
  const dailyRawApi = data.daily || {};
  const currentRaw = data.current || {};

  const times: string[] = Array.isArray(hourlyRaw.time) ? hourlyRaw.time : [];

  // Match the current hour based on current.time or local clock
  const currentRefIso: string = typeof currentRaw.time === 'string' ? currentRaw.time.slice(0, 13) : new Date().toISOString().slice(0, 13);
  let startIdx = times.findIndex((t) => t.slice(0, 13) >= currentRefIso);
  if (startIdx < 0) startIdx = 0;

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const todayDateStr = (times[startIdx] || new Date().toISOString()).slice(0, 10);

  const hourly: SoilHourlyTelemetry[] = [];
  for (let i = startIdx; i < Math.min(times.length, startIdx + 144); i++) {
    const rawTime = times[i];
    const [datePart, timePart = '00:00'] = rawTime.split('T');
    const hourNum = parseInt(timePart.split(':')[0] || '0', 10);
    const shortTime = `${hourNum % 12 === 0 ? 12 : hourNum % 12} ${hourNum >= 12 ? 'PM' : 'AM'}`;

    const dObj = new Date(`${datePart}T12:00:00`);
    const isToday = datePart === todayDateStr;
    const tomorrowObj = new Date(`${todayDateStr}T12:00:00`);
    tomorrowObj.setDate(tomorrowObj.getDate() + 1);
    const tomorrowStr = tomorrowObj.toISOString().slice(0, 10);
    const dateLabel = isToday
      ? 'Today'
      : datePart === tomorrowStr
      ? 'Tomorrow'
      : `${daysOfWeek[dObj.getDay()]} ${dObj.getDate()} ${months[dObj.getMonth()]}`;

    const m0 = ((hourlyRaw.soil_moisture_0_to_1cm?.[i] ?? 0.16) as number) * 100;
    const m3 = ((hourlyRaw.soil_moisture_3_to_9cm?.[i] ?? 0.19) as number) * 100;
    const m9 = ((hourlyRaw.soil_moisture_9_to_27cm?.[i] ?? 0.24) as number) * 100;

    hourly.push({
      time: rawTime,
      hourLabel: i === startIdx ? 'Now' : `${isToday ? '' : `${daysOfWeek[dObj.getDay()]} `}${shortTime}`,
      shortTime,
      dateLabel,
      isToday,
      temperature: round1(hourlyRaw.temperature_2m?.[i] ?? currentRaw.temperature_2m ?? 26),
      relativeHumidity: Math.round(hourlyRaw.relative_humidity_2m?.[i] ?? currentRaw.relative_humidity_2m ?? 60),
      dewPoint: round1(hourlyRaw.dew_point_2m?.[i] ?? 16),
      rainProbability: Math.round(hourlyRaw.precipitation_probability?.[i] ?? 0),
      precipitation: round1(hourlyRaw.precipitation?.[i] ?? 0),
      weatherCode: hourlyRaw.weather_code?.[i] ?? 0,
      windSpeed: round1(hourlyRaw.wind_speed_10m?.[i] ?? 0),
      windGusts: round1(hourlyRaw.wind_gusts_10m?.[i] ?? hourlyRaw.wind_speed_10m?.[i] ?? 0),
      vpd: round2(hourlyRaw.vapour_pressure_deficit?.[i] ?? 0.9),
      et0: round2(hourlyRaw.et0_fao_evapotranspiration?.[i] ?? 0.1),
      soilTempSurface: round1(hourlyRaw.soil_temperature_0cm?.[i] ?? 24),
      soilTempSeedbed: round1(hourlyRaw.soil_temperature_6cm?.[i] ?? 24),
      soilTempRootZone: round1(hourlyRaw.soil_temperature_18cm?.[i] ?? 25),
      soilMoistureSurface: round1(m0),
      soilMoistureShallow: round1(m3),
      soilMoistureRootZone: round1(m9)
    });
  }

  const nowSlot = hourly[0];
  const rootMoisture = nowSlot ? nowSlot.soilMoistureRootZone : 24;
  const availableWaterPct = computeAvailableWaterPct(rootMoisture, soil);
  const wmoCode = currentRaw.weather_code ?? nowSlot?.weatherCode ?? 0;

  const current: SoilCurrentTelemetry = {
    temperature: round1(currentRaw.temperature_2m ?? nowSlot?.temperature ?? 26),
    apparentTemperature: round1(currentRaw.apparent_temperature ?? nowSlot?.temperature ?? 27),
    relativeHumidity: Math.round(currentRaw.relative_humidity_2m ?? nowSlot?.relativeHumidity ?? 60),
    dewPoint: nowSlot?.dewPoint ?? 16,
    precipitation: round1(currentRaw.precipitation ?? nowSlot?.precipitation ?? 0),
    weatherCode: wmoCode,
    weatherText: decodeWmoCode(wmoCode).text,
    windSpeed: round1(currentRaw.wind_speed_10m ?? nowSlot?.windSpeed ?? 8),
    windGusts: round1(currentRaw.wind_gusts_10m ?? nowSlot?.windGusts ?? 12),
    windDirection: Math.round(currentRaw.wind_direction_10m ?? 0),
    cloudCover: Math.round(currentRaw.cloud_cover ?? 20),
    surfacePressure: Math.round(currentRaw.surface_pressure ?? 1012),
    isDay: currentRaw.is_day === 1,
    vpd: nowSlot?.vpd ?? 0.9,
    soilTempSurface: nowSlot?.soilTempSurface ?? 24,
    soilTempSeedbed: nowSlot?.soilTempSeedbed ?? 24,
    soilTempRootZone: nowSlot?.soilTempRootZone ?? 25,
    soilMoistureSurface: nowSlot?.soilMoistureSurface ?? 16,
    soilMoistureShallow: nowSlot?.soilMoistureShallow ?? 19,
    soilMoistureRootZone: rootMoisture,
    availableWaterPct,
    moistureCondition: describeMoistureCondition(availableWaterPct, rootMoisture, soil)
  };

  const dailyRaw: SoilAdvisoryDataset['dailyRaw'] = [];
  const dTimes: string[] = Array.isArray(dailyRawApi.time) ? dailyRawApi.time : [];
  for (let i = 0; i < Math.min(7, dTimes.length); i++) {
    dailyRaw.push({
      date: dTimes[i],
      weatherCode: dailyRawApi.weather_code?.[i] ?? 0,
      tempMax: round1(dailyRawApi.temperature_2m_max?.[i] ?? 30),
      tempMin: round1(dailyRawApi.temperature_2m_min?.[i] ?? 18),
      precipitationSum: round1(dailyRawApi.precipitation_sum?.[i] ?? 0),
      precipitationProbabilityMax: Math.round(dailyRawApi.precipitation_probability_max?.[i] ?? 0),
      windSpeedMax: round1(dailyRawApi.wind_speed_10m_max?.[i] ?? 12),
      uvIndexMax: round1(dailyRawApi.uv_index_max?.[i] ?? 6),
      et0Daily: round2(dailyRawApi.et0_fao_evapotranspiration?.[i] ?? 3.5),
      sunrise: formatClockFromIso(dailyRawApi.sunrise?.[i]),
      sunset: formatClockFromIso(dailyRawApi.sunset?.[i])
    });
  }

  return {
    location,
    current,
    hourly,
    dailyRaw,
    timezone: data.timezone,
    lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    source: 'open-meteo'
  };
}

export function buildOfflineSoilAdvisoryFallback(
  location: WeatherLocation,
  soil: SoilProfileConfig
): SoilAdvisoryDataset {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const baseTemp = 26.5;
  const hourly: SoilHourlyTelemetry[] = [];
  const todayDateStr = now.toISOString().slice(0, 10);

  for (let i = 0; i < 96; i++) {
    const d = new Date(now.getTime() + i * 3600 * 1000);
    const iso = d.toISOString().slice(0, 16);
    const datePart = iso.slice(0, 10);
    const hourNum = d.getHours();
    const shortTime = `${hourNum % 12 === 0 ? 12 : hourNum % 12} ${hourNum >= 12 ? 'PM' : 'AM'}`;
    const isToday = datePart === todayDateStr;
    const isTomorrow = i < 48 && !isToday && d.getDate() === new Date(now.getTime() + 86400000).getDate();
    const dateLabel = isToday
      ? 'Today'
      : isTomorrow
      ? 'Tomorrow'
      : `${daysOfWeek[d.getDay()]} ${d.getDate()} ${months[d.getMonth()]}`;

    const diurnal = Math.sin(((hourNum - 9) / 24) * Math.PI * 2);
    const temp = round1(baseTemp + diurnal * 5.2);
    const rh = Math.max(32, Math.min(88, Math.round(62 - diurnal * 20)));
    const rainWindow = i >= 54 && i <= 62;
    const rainProb = rainWindow ? 65 : i >= 48 && i <= 66 ? 30 : 8;
    const rainMm = rainWindow ? 1.8 : 0;
    const wind = round1(7 + Math.max(0, diurnal) * 6 + (rainWindow ? 5 : 0));
    const moistureBoost = i > 56 ? 4.5 : -i * 0.04;
    const mSurface = round1(Math.max(soil.wiltingPoint - 1, Math.min(soil.fieldCapacity, soil.wiltingPoint + 5 + moistureBoost)));
    const mShallow = round1(Math.max(soil.wiltingPoint, Math.min(soil.fieldCapacity, soil.wiltingPoint + 7 + moistureBoost * 0.7)));
    const mRoot = round1(Math.max(soil.wiltingPoint + 1, Math.min(soil.fieldCapacity + 1, soil.wiltingPoint + 9 + moistureBoost * 0.4)));

    hourly.push({
      time: iso,
      hourLabel: i === 0 ? 'Now' : `${isToday ? '' : `${daysOfWeek[d.getDay()]} `}${shortTime}`,
      shortTime,
      dateLabel,
      isToday,
      temperature: temp,
      relativeHumidity: rh,
      dewPoint: round1(temp - (100 - rh) / 5),
      rainProbability: rainProb,
      precipitation: rainMm,
      weatherCode: rainWindow ? 61 : diurnal > 0.3 ? 1 : 2,
      windSpeed: wind,
      windGusts: round1(wind * 1.45),
      vpd: round2(Math.max(0.25, 0.45 + (1 - rh / 100) * 1.9)),
      et0: round2(Math.max(0.02, diurnal > 0 ? diurnal * 0.45 : 0.03)),
      soilTempSurface: round1(temp - 1.5),
      soilTempSeedbed: round1(baseTemp - 1.0 + diurnal * 2.2),
      soilTempRootZone: round1(baseTemp - 0.5 + diurnal * 0.6),
      soilMoistureSurface: mSurface,
      soilMoistureShallow: mShallow,
      soilMoistureRootZone: mRoot
    });
  }

  const nowSlot = hourly[0];
  const avail = computeAvailableWaterPct(nowSlot.soilMoistureRootZone, soil);

  const dailyRaw: SoilAdvisoryDataset['dailyRaw'] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    dailyRaw.push({
      date: d.toISOString().slice(0, 10),
      weatherCode: i === 2 ? 61 : i === 5 ? 2 : 1,
      tempMax: round1(30.5 + (i % 3) - 1),
      tempMin: round1(18.5 + (i % 2) * 1.2),
      precipitationSum: i === 2 ? 11.4 : i === 3 ? 2.2 : 0,
      precipitationProbabilityMax: i === 2 ? 72 : i === 3 ? 35 : 12,
      windSpeedMax: i === 2 ? 22 : 14,
      uvIndexMax: i === 2 ? 5.1 : 7.8,
      et0Daily: i === 2 ? 2.8 : 3.9,
      sunrise: '06:34 AM',
      sunset: '06:08 PM'
    });
  }

  return {
    location,
    current: {
      temperature: nowSlot.temperature,
      apparentTemperature: round1(nowSlot.temperature + 1.1),
      relativeHumidity: nowSlot.relativeHumidity,
      dewPoint: nowSlot.dewPoint,
      precipitation: 0,
      weatherCode: 2,
      weatherText: 'Partly Cloudy',
      windSpeed: nowSlot.windSpeed,
      windGusts: nowSlot.windGusts,
      windDirection: 220,
      cloudCover: 35,
      surfacePressure: 1013,
      isDay: now.getHours() >= 6 && now.getHours() < 18,
      vpd: nowSlot.vpd,
      soilTempSurface: nowSlot.soilTempSurface,
      soilTempSeedbed: nowSlot.soilTempSeedbed,
      soilTempRootZone: nowSlot.soilTempRootZone,
      soilMoistureSurface: nowSlot.soilMoistureSurface,
      soilMoistureShallow: nowSlot.soilMoistureShallow,
      soilMoistureRootZone: nowSlot.soilMoistureRootZone,
      availableWaterPct: avail,
      moistureCondition: describeMoistureCondition(avail, nowSlot.soilMoistureRootZone, soil)
    },
    hourly,
    dailyRaw,
    lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    source: 'offline-fallback'
  };
}

/**
 * Evaluates hourly suitability scores (0..100) for Watering, Fertilizing, Foliar Spray, and Tillage
 */
export function evaluateAdvisorySchedule(
  dataset: SoilAdvisoryDataset,
  profile: AdvisoryFarmProfile,
  crop: Crop,
  latestSoilTest?: SoilTestRecord | null
): {
  soilProfile: SoilProfileConfig;
  cropKc: number;
  todayEtc: number;
  sevenDayWaterBalance: number;
  availableWaterPct: number;
  moistureCondition: string;
  hourlyScores: HourlyActionSlot[];
  dailyOutlook: SoilDailyOutlook[];
  recommendations: TaskWindowRecommendation[];
  microAlerts: SoilMicroAlert[];
} {
  const soil = getSoilProfile(profile.soilType);
  const cropKc = getCropKc(crop.id, profile.growthStage);
  const availNow = computeAvailableWaterPct(dataset.current.soilMoistureRootZone, soil);
  const moistureCondition = describeMoistureCondition(availNow, dataset.current.soilMoistureRootZone, soil);

  // Sum upcoming rainfall in windows starting from each hour
  const futureRainSum = (fromIdx: number, hoursAhead: number): number => {
    let sum = 0;
    for (let j = fromIdx; j < Math.min(dataset.hourly.length, fromIdx + hoursAhead); j++) {
      sum += dataset.hourly[j].precipitation;
    }
    return sum;
  };

  const maxRainProb = (fromIdx: number, hoursAhead: number): number => {
    let maxP = 0;
    for (let j = fromIdx; j < Math.min(dataset.hourly.length, fromIdx + hoursAhead); j++) {
      maxP = Math.max(maxP, dataset.hourly[j].rainProbability);
    }
    return maxP;
  };

  const hourlyScores: HourlyActionSlot[] = dataset.hourly.slice(0, 48).map((slot, idx) => {
    const hourOfDay = parseInt(slot.time.split('T')[1]?.split(':')[0] || '0', 10);
    const rainNext6h = futureRainSum(idx, 6);
    const rainNext12h = futureRainSum(idx, 12);
    const rainNext24h = futureRainSum(idx, 24);
    const rainProbNext6h = maxRainProb(idx, 6);
    const rainProbNext24h = maxRainProb(idx, 24);
    const slotAvail = computeAvailableWaterPct(slot.soilMoistureRootZone, soil);
    const surfaceAvail = computeAvailableWaterPct(slot.soilMoistureSurface, soil);

    // --- 1. WATERING SCORE ---
    let water = 68;
    // Best time of day: low evaporation dawn (5–9 AM) and dusk (5–8 PM)
    if (hourOfDay >= 5 && hourOfDay <= 9) water += 24;
    else if (hourOfDay >= 17 && hourOfDay <= 20) water += 16;
    else if (hourOfDay >= 11 && hourOfDay <= 15) {
      water -= profile.irrigationMethod === 'sprinkler' ? 32 : profile.irrigationMethod === 'flood' ? 22 : 12;
    } else if (hourOfDay >= 21 || hourOfDay <= 4) {
      // Night irrigation okay for drip, less ideal for sprinkler due to leaf wetness
      water += profile.irrigationMethod === 'sprinkler' ? -10 : 6;
    }

    // Soil moisture need
    if (profile.growthStage === 'maturity' && crop.id === 'cotton') {
      water -= 45; // Cotton boll opening requires dry soil
    } else if (slotAvail < 30) {
      water += 14;
    } else if (slotAvail > 85) {
      water -= 28;
    } else if (slot.soilMoistureRootZone >= soil.fieldCapacity + 1) {
      water -= 45;
    }

    // Rain coming -> hold watering
    if (rainNext12h >= 8 || slot.precipitation >= 2) water -= 55;
    else if (rainNext12h >= 3 || rainProbNext6h >= 65) water -= 32;

    // High wind affects sprinklers badly
    if (profile.irrigationMethod === 'sprinkler' && slot.windSpeed > 18) water -= 25;
    // High heat/VPD increases evaporative loss if midday
    if (slot.vpd > 2.2 && hourOfDay >= 11 && hourOfDay <= 16) water -= 14;

    // --- 2. FERTILIZING SCORE (Soil application / top-dressing) ---
    let fert = 70;
    if (hourOfDay >= 6 && hourOfDay <= 10) fert += 20;
    else if (hourOfDay >= 16 && hourOfDay <= 18) fert += 14;
    else if (hourOfDay >= 11 && hourOfDay <= 15 && slot.temperature > 30) fert -= 22; // Urea volatilization
    else if (hourOfDay >= 20 || hourOfDay <= 4) fert -= 15; // Visibility/practicality

    // Leaching risk with heavy rain
    const leachingMultiplier = soil.leachingRisk === 'High' ? 1.35 : soil.leachingRisk === 'Moderate' ? 1.0 : 0.8;
    if (rainNext24h >= 15 || slot.precipitation >= 2) fert -= Math.round(48 * leachingMultiplier);
    else if (rainNext24h >= 6 || rainProbNext24h >= 75) fert -= Math.round(28 * leachingMultiplier);
    else if (rainNext24h >= 1 && rainNext24h < 4) fert += 8; // Light drizzle helps incorporate granules!

    // Soil moisture: slightly moist is ideal to dissolve fertilizer without runoff
    if (surfaceAvail >= 30 && surfaceAvail <= 75) fert += 12;
    else if (slot.soilMoistureRootZone >= soil.fieldCapacity + 2) fert -= 35; // Waterlogged runoff
    else if (surfaceAvail < 12) fert -= 18; // Too dry; nutrients won't mobilize

    // Soil temperature for microbial activity & root uptake
    if (slot.soilTempRootZone >= 16 && slot.soilTempRootZone <= 30) fert += 8;
    else if (slot.soilTempRootZone < 10) fert -= 26;
    else if (slot.soilTempRootZone > 34) fert -= 15;

    // High wind scatters broadcast urea/DAP
    if (slot.windSpeed > 22) fert -= 22;

    // --- 3. FOLIAR SPRAY SCORE ---
    let spray = 72;
    if (hourOfDay >= 6 && hourOfDay <= 9) spray += 20;
    else if (hourOfDay >= 16 && hourOfDay <= 19) spray += 15;
    else if (hourOfDay >= 11 && hourOfDay <= 15 && slot.temperature > 29) spray -= 28;
    else if (hourOfDay >= 20 || hourOfDay <= 4) spray -= 20;

    if (slot.windSpeed > 18 || slot.windGusts > 26) spray -= 48;
    else if (slot.windSpeed > 12) spray -= 22;
    else if (slot.windSpeed < 9) spray += 8;

    if (slot.precipitation > 0 || rainNext6h >= 1.5 || rainProbNext6h >= 55) spray -= 52;
    else if (rainProbNext6h >= 35) spray -= 20;

    if (slot.relativeHumidity < 35) spray -= 18; // Rapid droplet evaporation
    if (slot.relativeHumidity > 88) spray -= 12; // Runoff / slow drying

    // --- 4. TILLAGE / FIELD WORK SCORE ---
    let tillage = 76;
    if (hourOfDay >= 6 && hourOfDay <= 11) tillage += 12;
    else if (hourOfDay >= 15 && hourOfDay <= 18) tillage += 8;
    else if (hourOfDay >= 12 && hourOfDay <= 14 && slot.temperature > 35) tillage -= 20;
    else if (hourOfDay >= 20 || hourOfDay <= 5) tillage -= 30;

    // Compaction risk on clay soils
    const isHeavySoil = profile.soilType === 'black_clay' || profile.soilType === 'clay_loam';
    if (slot.soilMoistureRootZone >= soil.fieldCapacity - 1) tillage -= isHeavySoil ? 52 : 34;
    else if (slotAvail > 78 && isHeavySoil) tillage -= 24;
    else if (slotAvail >= 25 && slotAvail <= 65) tillage += 12;

    if (slot.precipitation > 0.5 || rainProbNext6h >= 60) tillage -= 35;

    return {
      time: slot.time,
      label: slot.hourLabel,
      shortTime: slot.shortTime,
      dateLabel: slot.dateLabel,
      wateringScore: clampScore(water),
      fertilizingScore: clampScore(fert),
      sprayingScore: clampScore(spray),
      tillageScore: clampScore(tillage),
      temperature: slot.temperature,
      rainProbability: slot.rainProbability,
      precipitation: slot.precipitation,
      windSpeed: slot.windSpeed,
      relativeHumidity: slot.relativeHumidity,
      soilMoistureRootZone: slot.soilMoistureRootZone,
      soilMoistureSurface: slot.soilMoistureSurface,
      vpd: slot.vpd
    };
  });

  // 7-day outlook with Crop ETc & water balance
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  let sevenDayWaterBalance = 0;
  const dailyOutlook: SoilDailyOutlook[] = dataset.dailyRaw.map((d, idx) => {
    const dt = new Date(`${d.date}T12:00:00`);
    const shortDay = idx === 0 ? 'Today' : idx === 1 ? 'Tmrw' : daysOfWeek[dt.getDay()];
    const dayLabel = `${idx === 0 ? 'Today' : idx === 1 ? 'Tomorrow' : daysOfWeek[dt.getDay()]}, ${dt.getDate()} ${months[dt.getMonth()]}`;
    const cropEtcDaily = round2(d.et0Daily * cropKc);
    const effectiveRain = round2(d.precipitationSum * 0.8); // ~80% effective infiltration
    const waterBalanceMm = round2(effectiveRain - cropEtcDaily);
    sevenDayWaterBalance += waterBalanceMm;

    // Average root moisture from hourly if available, else estimate from soil balance
    const dayHours = dataset.hourly.filter((h) => h.time.startsWith(d.date));
    const avgRootMoisture =
      dayHours.length > 0
        ? round1(dayHours.reduce((acc, h) => acc + h.soilMoistureRootZone, 0) / dayHours.length)
        : round1(Math.max(soil.wiltingPoint, Math.min(soil.fieldCapacity, dataset.current.soilMoistureRootZone + waterBalanceMm * 0.15)));

    const availDay = computeAvailableWaterPct(avgRootMoisture, soil);

    const wateringStatus: AdvisoryStatus =
      profile.growthStage === 'maturity' && crop.id === 'cotton'
        ? 'avoid'
        : d.precipitationSum >= 6 || d.precipitationProbabilityMax >= 70 || availDay >= 85
        ? 'avoid'
        : d.precipitationSum >= 2 || availDay >= 68
        ? 'caution'
        : 'optimal';

    const fertilizingStatus: AdvisoryStatus =
      d.precipitationSum >= 12 || d.precipitationProbabilityMax >= 75
        ? 'avoid'
        : d.precipitationSum >= 5 || d.windSpeedMax >= 25 || d.tempMax >= 38
        ? 'caution'
        : 'optimal';

    const sprayingStatus: AdvisoryStatus =
      d.precipitationSum >= 3 || d.precipitationProbabilityMax >= 60 || d.windSpeedMax >= 24
        ? 'avoid'
        : d.windSpeedMax >= 16 || d.precipitationProbabilityMax >= 35
        ? 'caution'
        : 'optimal';

    return {
      date: d.date,
      dayLabel,
      shortDay,
      weatherCode: d.weatherCode,
      weatherText: decodeWmoCode(d.weatherCode).text,
      tempMax: d.tempMax,
      tempMin: d.tempMin,
      precipitationSum: d.precipitationSum,
      precipitationProbabilityMax: d.precipitationProbabilityMax,
      windSpeedMax: d.windSpeedMax,
      uvIndexMax: d.uvIndexMax,
      et0Daily: d.et0Daily,
      cropEtcDaily,
      waterBalanceMm,
      sunrise: d.sunrise,
      sunset: d.sunset,
      avgRootMoisture,
      wateringStatus,
      fertilizingStatus,
      sprayingStatus
    };
  });

  const todayEtc = dailyOutlook[0]?.cropEtcDaily ?? round2(3.2 * cropKc);
  sevenDayWaterBalance = round1(sevenDayWaterBalance);

  // Helper to extract best contiguous 2-3 hour windows
  const findBestWindows = (key: 'wateringScore' | 'fertilizingScore' | 'sprayingScore' | 'tillageScore') => {
    const scored = hourlyScores.map((h, i) => ({ h, i, s: h[key] }));
    const sorted = [...scored].sort((a, b) => b.s - a.s);
    const top = sorted[0];
    if (!top) {
      return { best: null, secondary: null, peakScore: 50, suggestedDate: new Date().toISOString().slice(0, 10) };
    }

    const formatWindow = (centerIdx: number): string => {
      // Expand to contiguous slots >= score - 12 (max 4 hrs)
      const anchor = hourlyScores[centerIdx];
      let start = centerIdx;
      let end = centerIdx;
      while (end - start < 3 && end + 1 < hourlyScores.length && hourlyScores[end + 1].dateLabel === anchor.dateLabel && hourlyScores[end + 1][key] >= anchor[key] - 12) {
        end++;
      }
      while (end - start < 3 && start - 1 >= 0 && hourlyScores[start - 1].dateLabel === anchor.dateLabel && hourlyScores[start - 1][key] >= anchor[key] - 12) {
        start--;
      }
      const startSlot = hourlyScores[start];
      const endSlot = hourlyScores[end];
      if (start === end) return `${anchor.dateLabel} • ${anchor.shortTime}`;
      return `${anchor.dateLabel} • ${startSlot.shortTime} – ${endSlot.shortTime}`;
    };

    const bestLabel = formatWindow(top.i);
    const secondaryCandidate = sorted.find((cand) => Math.abs(cand.i - top.i) >= 8 && cand.s >= 55);
    const secondaryLabel = secondaryCandidate ? formatWindow(secondaryCandidate.i) : null;

    return {
      best: bestLabel,
      secondary: secondaryLabel,
      peakScore: top.s,
      suggestedDate: top.h.time.slice(0, 10)
    };
  };

  // --- BUILD RECOMMENDATIONS ---
  const wWin = findBestWindows('wateringScore');
  const fWin = findBestWindows('fertilizingScore');
  const sWin = findBestWindows('sprayingScore');
  const tWin = findBestWindows('tillageScore');

  const rain24hTotal = round1(dataset.hourly.slice(0, 24).reduce((s, h) => s + h.precipitation, 0));
  const rain48hTotal = round1(dataset.hourly.slice(0, 48).reduce((s, h) => s + h.precipitation, 0));

  const waterStatus: AdvisoryStatus =
    profile.growthStage === 'maturity' && crop.id === 'cotton'
      ? 'avoid'
      : rain24hTotal >= 8 || availNow >= 88
      ? 'avoid'
      : wWin.peakScore >= 72
      ? 'optimal'
      : wWin.peakScore >= 52
      ? 'caution'
      : 'avoid';

  const waterHeadline =
    profile.growthStage === 'maturity' && crop.id === 'cotton'
      ? 'Withhold irrigation for boll opening'
      : rain24hTotal >= 8
      ? `Pause watering — ${rain24hTotal} mm rain forecast`
      : availNow < 30
      ? 'Root zone drying fast — irrigate promptly'
      : availNow >= 85
      ? 'Soil near field capacity — delay next cycle'
      : 'Irrigate in cool morning window to cut loss';

  const estimatedLitersPerSqm = round1(Math.max(1.5, todayEtc * (profile.irrigationMethod === 'drip' ? 1.05 : profile.irrigationMethod === 'sprinkler' ? 1.25 : 1.5)));

  const wateringRec: TaskWindowRecommendation = {
    key: 'watering',
    title: 'Best Time for Watering',
    status: waterStatus,
    score: wWin.peakScore,
    headline: waterHeadline,
    bestWindowLabel: waterStatus === 'avoid' ? 'Hold off for next 24–48 hrs' : wWin.best || 'Tomorrow • 6:00 AM – 8:00 AM',
    secondaryWindowLabel: waterStatus === 'avoid' ? wWin.best : wWin.secondary,
    reasoning:
      `Root-zone moisture (9–27 cm) is ${dataset.current.soilMoistureRootZone}% (${availNow}% available water for ${soil.name}). ` +
      `Today's crop water demand (ETc) is ${todayEtc} mm/day with ${rain24hTotal} mm rain expected in 24h.`,
    tips: [
      `Target ~${estimatedLitersPerSqm} L/m² (${Math.round(estimatedLitersPerSqm * 4.047)} kL/acre) via ${profile.irrigationMethod} method.`,
      dataset.current.vpd > 1.8
        ? `High VPD (${dataset.current.vpd} kPa) accelerates evaporation — avoid midday watering between 11 AM and 4 PM.`
        : `Moderate VPD (${dataset.current.vpd} kPa) supports efficient leaf cooling and minimal runoff.`,
      soil.drainageSpeed === 'Slow'
        ? 'Split irrigation into shorter pulses to avoid surface ponding and root oxygen stress.'
        : 'Use organic mulch around rows to slow rapid sandy/laterite drainage losses.'
    ],
    actionNote: `Crop Kc (${profile.growthStage}): ${cropKc.toFixed(2)} • 7-day balance: ${sevenDayWaterBalance > 0 ? '+' : ''}${sevenDayWaterBalance} mm`,
    taskCategory: 'Irrigation',
    suggestedTaskTitle: `Irrigate ${crop.name} (${wWin.best || 'early morning'}) — ${estimatedLitersPerSqm} L/m²`,
    suggestedDate: wWin.suggestedDate
  };

  // Fertilizing recommendation informed by soil moisture, leaching risk, soil temp & latest soil test!
  const soilTestMatched = latestSoilTest && (!latestSoilTest.cropId || latestSoilTest.cropId === crop.id) ? latestSoilTest : latestSoilTest;
  const fertStatus: AdvisoryStatus =
    rain24hTotal >= 12 || dataset.current.soilMoistureRootZone >= soil.fieldCapacity + 2
      ? 'avoid'
      : fWin.peakScore >= 72
      ? 'optimal'
      : fWin.peakScore >= 52
      ? 'caution'
      : 'avoid';

  const phNote = soilTestMatched
    ? `Latest soil test (${soilTestMatched.date}): pH ${soilTestMatched.soilPh}, N ${soilTestMatched.nitrogenPpm} / P ${soilTestMatched.phosphorusPpm} / K ${soilTestMatched.potassiumPpm} ppm.`
    : `Target NPK ratio for ${crop.name}: ${crop.npkRatio} (ideal pH ${crop.idealPh}).`;

  const fertTips: string[] = [];
  if (soil.leachingRisk === 'High') {
    fertTips.push(`High leaching risk in ${soil.name} — split Nitrogen into 3 smaller doses instead of one heavy broadcast.`);
  } else {
    fertTips.push(`Incorporate granular urea/NPK slightly into moist topsoil to cut ammonia volatilization loss.`);
  }
  if (rain24hTotal >= 6) {
    fertTips.push(`Delay broadcasting until ${rain24hTotal} mm rain clears to prevent wash-off and nitrate leaching.`);
  } else if (dataset.current.soilMoistureSurface < soil.wiltingPoint) {
    fertTips.push('Topsoil is dry right now — apply light irrigation immediately before or after top-dressing.');
  } else {
    fertTips.push(`Soil root temperature (${dataset.current.soilTempRootZone}°C) supports active nutrient uptake.`);
  }
  if (soilTestMatched && soilTestMatched.soilPh > 7.6) {
    fertTips.push(`Alkaline soil test (pH ${soilTestMatched.soilPh}) limits P and Zinc availability — consider gypsum/organic manure and chelated micronutrients.`);
  } else if (soilTestMatched && soilTestMatched.soilPh < 5.8) {
    fertTips.push(`Acidic soil test (pH ${soilTestMatched.soilPh}) — consider agricultural lime before basal Phosphate doses.`);
  } else {
    fertTips.push(`Target application right after morning dew lifts so granules reach the soil, not wet leaves.`);
  }

  const fertHeadline =
    rain24hTotal >= 12
      ? `Hold fertilizer — ${rain24hTotal} mm rain may leach nutrients`
      : fertStatus === 'optimal'
      ? 'Favorable soil moisture for nutrient uptake'
      : 'Use caution — split doses & incorporate lightly';

  const fertilizingRec: TaskWindowRecommendation = {
    key: 'fertilizing',
    title: 'Best Time for Fertilizing',
    status: fertStatus,
    score: fWin.peakScore,
    headline: fertHeadline,
    bestWindowLabel: fertStatus === 'avoid' ? 'Postpone until heavy rain passes' : fWin.best || 'Tomorrow • 7:00 AM – 9:30 AM',
    secondaryWindowLabel: fWin.secondary,
    reasoning:
      `Surface moisture (0–1 cm) is ${dataset.current.soilMoistureSurface}%, root-zone temp is ${dataset.current.soilTempRootZone}°C, and ${rain48hTotal} mm rain is forecast over 48h. ${phNote}`,
    tips: fertTips,
    actionNote: `Leaching risk: ${soil.leachingRisk} • Recommended NPK: ${crop.npkRatio}`,
    taskCategory: 'Fertilization',
    suggestedTaskTitle: `Apply fertilizer top-dress for ${crop.name} (${fWin.best || 'morning window'})`,
    suggestedDate: fWin.suggestedDate
  };

  // Foliar spraying
  const sprayStatus: AdvisoryStatus =
    sWin.peakScore >= 72 ? 'optimal' : sWin.peakScore >= 50 ? 'caution' : 'avoid';

  const sprayRec: TaskWindowRecommendation = {
    key: 'spraying',
    title: 'Foliar Spray & Crop Protection',
    status: sprayStatus,
    score: sWin.peakScore,
    headline:
      dataset.current.windSpeed > 18
        ? `High wind (${dataset.current.windSpeed} km/h) — drift hazard`
        : sprayStatus === 'optimal'
        ? 'Calm air & dry canopy ideal for spraying'
        : 'Wait for calmer wind & zero rain window',
    bestWindowLabel: sprayStatus === 'avoid' ? 'Avoid spraying today' : sWin.best || 'Tomorrow • 6:30 AM – 8:30 AM',
    secondaryWindowLabel: sWin.secondary,
    reasoning:
      `Current wind is ${dataset.current.windSpeed} km/h (gusts ${dataset.current.windGusts} km/h), RH ${dataset.current.relativeHumidity}%, with dew point ${dataset.current.dewPoint}°C.`,
    tips: [
      'Maintain wind speed below 12 km/h to prevent drift onto neighboring plots.',
      'Ensure at least 4–6 rain-free hours after foliar nutrients or fungicides.',
      dataset.current.relativeHumidity > 80
        ? 'High humidity slows droplet drying — use a non-ionic spreader/sticker at label rate.'
        : 'Spray undersides of leaves thoroughly during cool hours to protect pollinators.'
    ],
    actionNote: `Wind gusts: ${dataset.current.windGusts} km/h • RH: ${dataset.current.relativeHumidity}%`,
    taskCategory: 'Pest Control',
    suggestedTaskTitle: `Foliar spray window for ${crop.name} (${sWin.best || 'calm morning'})`,
    suggestedDate: sWin.suggestedDate
  };

  // Tillage / Field work
  const tillageStatus: AdvisoryStatus =
    tWin.peakScore >= 72 ? 'optimal' : tWin.peakScore >= 50 ? 'caution' : 'avoid';

  const tillageRec: TaskWindowRecommendation = {
    key: 'tillage',
    title: 'Tillage, Weeding & Trafficability',
    status: tillageStatus,
    score: tWin.peakScore,
    headline:
      dataset.current.soilMoistureRootZone >= soil.fieldCapacity - 1
        ? 'Too wet for machinery — compaction risk'
        : tillageStatus === 'optimal'
        ? 'Soil firm & workable for field operations'
        : 'Light manual work only — check dampness',
    bestWindowLabel: tillageStatus === 'avoid' ? 'Allow 24–48 hrs drying' : tWin.best || 'Tomorrow • 7:30 AM – 10:30 AM',
    secondaryWindowLabel: tWin.secondary,
    reasoning:
      `${soil.name} has ${soil.drainageSpeed.toLowerCase()} drainage. At ${dataset.current.soilMoistureRootZone}% moisture (field capacity ~${soil.fieldCapacity}%), wheel compaction is ${dataset.current.soilMoistureRootZone >= soil.fieldCapacity - 2 ? 'high' : 'low to moderate'}.`,
    tips: [
      soil.id === 'black_clay'
        ? 'Never drive heavy tractors on wet black clay soil — it destroys root pore structure.'
        : 'Perform shallow inter-cultivation to break surface crust and boost aeration.',
      'Weeding in dry midday warmth helps uprooted weeds desiccate faster before re-rooting.'
    ],
    actionNote: `Soil drainage: ${soil.drainageSpeed} • Seedbed temp (6 cm): ${dataset.current.soilTempSeedbed}°C`,
    taskCategory: 'Sowing',
    suggestedTaskTitle: `Inter-cultivation & weeding for ${crop.name}`,
    suggestedDate: tWin.suggestedDate
  };

  // --- SOIL & MICRO-CLIMATE ALERTS ---
  const microAlerts: SoilMicroAlert[] = [];
  if (dataset.current.vpd >= 2.0) {
    microAlerts.push({
      id: 'vpd-stress',
      severity: dataset.current.vpd >= 2.8 ? 'critical' : 'warning',
      title: `High Evaporative Stress (VPD ${dataset.current.vpd} kPa)`,
      detail: 'Dry air is pulling moisture rapidly from crop stomata, increasing risk of mid-afternoon wilting and flower drop.',
      action: 'Shift drip cycle earlier to pre-dawn and avoid foliar fertilizer sprays during hot afternoon hours.'
    });
  }
  if (rain24hTotal >= 12 && soil.leachingRisk !== 'Low') {
    microAlerts.push({
      id: 'leaching-risk',
      severity: 'warning',
      title: `Nutrient Leaching Alert (${rain24hTotal} mm Rain in 24h)`,
      detail: `${soil.name} drains ${soil.drainageSpeed.toLowerCase()}ly; surface-applied nitrogen or water-soluble fertilizer may wash below the root zone.`,
      action: 'Defer urea/NPK top-dressing until rain clears and clear field drainage furrows.'
    });
  }
  if (dataset.current.temperature >= 31 && dataset.current.soilMoistureSurface > 15 && dataset.current.windSpeed > 15) {
    microAlerts.push({
      id: 'urea-vol',
      severity: 'warning',
      title: 'Urea Volatilization Risk',
      detail: 'Warm surface soil combined with breeze speeds above 15 km/h causes rapid ammonia gas loss from uncovered urea.',
      action: 'Place fertilizer inside moist furrows or cover lightly with soil, or apply in the cool morning window.'
    });
  }
  if (dataset.current.relativeHumidity >= 78 && dataset.current.temperature >= 18 && dataset.current.temperature <= 30) {
    microAlerts.push({
      id: 'fungal-window',
      severity: 'info',
      title: 'Elevated Leaf Wetness & Fungal Pressure',
      detail: `Humidity at ${dataset.current.relativeHumidity}% with ${dataset.current.temperature}°C air favors downy mildew, blight, and rust spores.`,
      action: 'Switch away from overhead sprinklers and inspect lower leaves for early fungal lesions.'
    });
  }
  if (dataset.current.soilMoistureRootZone >= soil.fieldCapacity + 1) {
    microAlerts.push({
      id: 'saturation',
      severity: 'critical',
      title: 'Root Zone Near Saturation',
      detail: `Measured moisture (${dataset.current.soilMoistureRootZone}%) exceeds ${soil.name} field capacity (${soil.fieldCapacity}%), risking root hypoxia.`,
      action: 'Pause all irrigation immediately, open drainage outlets, and avoid tractor traffic.'
    });
  }
  if (dataset.current.soilTempSeedbed < 14) {
    microAlerts.push({
      id: 'cold-soil',
      severity: 'info',
      title: `Cool Seedbed Soil (${dataset.current.soilTempSeedbed}°C at 6 cm)`,
      detail: 'Cool root temperatures slow Phosphorus uptake and delay seed germination for warm-season crops.',
      action: 'Consider plastic or straw mulching to preserve daytime soil warmth.'
    });
  }

  return {
    soilProfile: soil,
    cropKc,
    todayEtc,
    sevenDayWaterBalance,
    availableWaterPct: availNow,
    moistureCondition,
    hourlyScores,
    dailyOutlook,
    recommendations: [wateringRec, fertilizingRec, sprayRec, tillageRec],
    microAlerts
  };
}

function clampScore(v: number): number {
  return Math.max(5, Math.min(100, Math.round(v)));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

function formatClockFromIso(iso?: string): string {
  if (!iso || !iso.includes('T')) return '--:--';
  const [hStr, mStr] = iso.split('T')[1].split(':');
  const h = parseInt(hStr || '0', 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${mStr || '00'} ${ampm}`;
}
