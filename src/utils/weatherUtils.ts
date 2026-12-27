import { SevereWeatherAlert, WeatherCurrentData, WeatherDailyData, WeatherHourlyData, WeatherLocation } from '../types';

export const POPULAR_AGRI_LOCATIONS: WeatherLocation[] = [
  { name: 'Nagpur', state: 'Maharashtra', country: 'India', latitude: 21.1458, longitude: 79.0882 },
  { name: 'Nashik', state: 'Maharashtra', country: 'India', latitude: 19.9975, longitude: 73.7898 },
  { name: 'Pune', state: 'Maharashtra', country: 'India', latitude: 18.5204, longitude: 73.8567 },
  { name: 'Ludhiana', state: 'Punjab', country: 'India', latitude: 30.9010, longitude: 75.8573 },
  { name: 'Karnal', state: 'Haryana', country: 'India', latitude: 29.6857, longitude: 76.9905 },
  { name: 'Indore', state: 'Madhya Pradesh', country: 'India', latitude: 22.7196, longitude: 75.8577 },
  { name: 'Guntur', state: 'Andhra Pradesh', country: 'India', latitude: 16.3067, longitude: 80.4365 },
  { name: 'Coimbatore', state: 'Tamil Nadu', country: 'India', latitude: 11.0168, longitude: 76.9558 },
  { name: 'Rajkot', state: 'Gujarat', country: 'India', latitude: 22.3039, longitude: 70.8022 },
  { name: 'Bhopal', state: 'Madhya Pradesh', country: 'India', latitude: 23.2599, longitude: 77.4126 },
  { name: 'Lucknow', state: 'Uttar Pradesh', country: 'India', latitude: 26.8467, longitude: 80.9462 },
  { name: 'Jaipur', state: 'Rajasthan', country: 'India', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Patna', state: 'Bihar', country: 'India', latitude: 25.5941, longitude: 85.1376 },
  { name: 'Bengaluru Rural', state: 'Karnataka', country: 'India', latitude: 13.0827, longitude: 77.5877 }
];

export function decodeWmoCode(code: number): { text: string; iconKey: string; isRain: boolean; isSnow: boolean; isThunder: boolean } {
  switch (code) {
    case 0:
      return { text: 'Clear Sky', iconKey: 'sun', isRain: false, isSnow: false, isThunder: false };
    case 1:
      return { text: 'Mainly Clear', iconKey: 'sun-cloud', isRain: false, isSnow: false, isThunder: false };
    case 2:
      return { text: 'Partly Cloudy', iconKey: 'cloud-sun', isRain: false, isSnow: false, isThunder: false };
    case 3:
      return { text: 'Overcast', iconKey: 'cloud', isRain: false, isSnow: false, isThunder: false };
    case 45:
    case 48:
      return { text: 'Fog & Mist', iconKey: 'fog', isRain: false, isSnow: false, isThunder: false };
    case 51:
    case 53:
    case 55:
      return { text: 'Light Drizzle', iconKey: 'drizzle', isRain: true, isSnow: false, isThunder: false };
    case 56:
    case 57:
      return { text: 'Freezing Drizzle', iconKey: 'freezing-rain', isRain: true, isSnow: true, isThunder: false };
    case 61:
      return { text: 'Light Rain', iconKey: 'rain', isRain: true, isSnow: false, isThunder: false };
    case 63:
      return { text: 'Moderate Rain', iconKey: 'rain', isRain: true, isSnow: false, isThunder: false };
    case 65:
      return { text: 'Heavy Downpour', iconKey: 'heavy-rain', isRain: true, isSnow: false, isThunder: false };
    case 66:
    case 67:
      return { text: 'Freezing Rain', iconKey: 'freezing-rain', isRain: true, isSnow: true, isThunder: false };
    case 71:
    case 73:
    case 75:
      return { text: 'Snowfall', iconKey: 'snow', isRain: false, isSnow: true, isThunder: false };
    case 77:
      return { text: 'Snow Grains', iconKey: 'snow', isRain: false, isSnow: true, isThunder: false };
    case 80:
    case 81:
      return { text: 'Rain Showers', iconKey: 'rain-showers', isRain: true, isSnow: false, isThunder: false };
    case 82:
      return { text: 'Violent Rain Showers', iconKey: 'violent-rain', isRain: true, isSnow: false, isThunder: false };
    case 85:
    case 86:
      return { text: 'Snow Showers', iconKey: 'snow', isRain: false, isSnow: true, isThunder: false };
    case 95:
      return { text: 'Thunderstorm', iconKey: 'thunderstorm', isRain: true, isSnow: false, isThunder: true };
    case 96:
    case 99:
      return { text: 'Severe Thunderstorm & Hail', iconKey: 'hail', isRain: true, isSnow: false, isThunder: true };
    default:
      return { text: 'Fair Weather', iconKey: 'sun-cloud', isRain: false, isSnow: false, isThunder: false };
  }
}

/**
 * Detects severe weather events from forecast metrics:
 * 1. Frost: Min temp <= 3°C or <= 1°C
 * 2. Heavy Rain: Daily precipitation >= 35mm or hourly > 15mm
 * 3. High Winds: Wind gusts/speeds > 35 km/h or > 50 km/h
 * 4. Thunderstorms / Hail: WMO codes 95, 96, 99
 * 5. Extreme Heat: Max temp >= 40°C
 */
export function detectSevereWeatherAlerts(
  current: WeatherCurrentData,
  hourly: WeatherHourlyData[],
  daily: WeatherDailyData[]
): SevereWeatherAlert[] {
  const alerts: SevereWeatherAlert[] = [];

  // 1. Frost Detection
  const frostDay = daily.find(d => d.tempMin <= 3.5);
  const currentFrost = current.temperature <= 3.5;
  if (currentFrost || frostDay) {
    const minTemp = frostDay ? frostDay.tempMin : current.temperature;
    const isCritical = minTemp <= 1.0;
    alerts.push({
      id: `alert-frost-${Date.now()}`,
      type: 'frost',
      severity: isCritical ? 'critical' : 'warning',
      title: isCritical ? 'Critical Ground Frost Warning' : 'Ground Frost Advisory',
      timeframe: frostDay ? `${frostDay.dayLabel} (Min: ${minTemp.toFixed(1)}°C)` : 'Immediate night/morning hours',
      description: `Temperatures dipping down to ${minTemp.toFixed(1)}°C. High risk of cellular freezing in tender crop foliage and floral buds.`,
      farmingImpact: 'Vegetables (tomato, brinjal, potato), papaya, and young fruit orchards vulnerable to cold burn and tissue necrosis.',
      actionAdvice: 'Apply light evening furrow irrigation to raise soil thermal mass. Cover young nursery beds with agro-fabric or straw thatch. Generate night smoke/smudge pots along the upwind field border.'
    });
  }

  // 2. Heavy Rain / Waterlogging Detection
  const heavyRainDay = daily.find(d => d.precipitationSum >= 30 || (d.precipitationProbabilityMax >= 75 && d.precipitationSum >= 20));
  const hourlyHeavyRain = hourly.slice(0, 24).find(h => h.precipitation >= 12);
  if (heavyRainDay || hourlyHeavyRain || current.precipitation >= 10) {
    const sum = heavyRainDay ? heavyRainDay.precipitationSum : (hourlyHeavyRain?.precipitation || current.precipitation);
    const isCritical = sum >= 60;
    alerts.push({
      id: `alert-rain-${Date.now()}`,
      type: 'heavy_rain',
      severity: isCritical ? 'critical' : 'warning',
      title: isCritical ? 'Heavy Downpour & Waterlogging Warning' : 'Moderate to Heavy Rainfall Alert',
      timeframe: heavyRainDay ? `${heavyRainDay.dayLabel} (Est: ${sum.toFixed(1)} mm)` : 'Next 12–24 Hours',
      description: `Expected heavy cumulative precipitation of ${sum.toFixed(1)} mm. High runoff and potential root suffocation.`,
      farmingImpact: 'Risk of standing water in cotton, pulses, and groundnut fields leading to root rot, collar rot, and soil nutrient leaching.',
      actionAdvice: 'Immediately open field drainage ditches and clear boundary channels. Postpone pesticide/fertilizer spraying to prevent chemical wash-off. Move harvested grain sacks to elevated storage.'
    });
  }

  // 3. High Winds / Lodging Threat
  const highWindDay = daily.find(d => d.windSpeedMax >= 35);
  const currentHighWind = current.windSpeed >= 35;
  if (highWindDay || currentHighWind) {
    const windSpeed = highWindDay ? highWindDay.windSpeedMax : current.windSpeed;
    const isCritical = windSpeed >= 50;
    alerts.push({
      id: `alert-wind-${Date.now()}`,
      type: 'high_wind',
      severity: isCritical ? 'critical' : 'warning',
      title: isCritical ? 'Severe Gale-Force Wind Warning' : 'Strong Gusty Winds Alert',
      timeframe: highWindDay ? `${highWindDay.dayLabel} (Up to ${windSpeed.toFixed(0)} km/h)` : 'Active Conditions',
      description: `High wind velocities reaching ${windSpeed.toFixed(0)} km/h capable of mechanical crop damage.`,
      farmingImpact: 'High risk of crop lodging in tall crops (sugarcane, maize, banana, paddy) and fruit dropping in orchards.',
      actionAdvice: 'Provide bamboo staking or earthing-up support to banana, sugarcane, and papaya. Secure shade nets and polyhouse plastic films. Avoid tractor foliar spraying due to severe drift.'
    });
  }

  // 4. Thunderstorm & Hail Warning
  const hailDay = daily.find(d => [96, 99].includes(d.weatherCode));
  const thunderDay = daily.find(d => [95, 96, 99].includes(d.weatherCode));
  if (hailDay || thunderDay || [95, 96, 99].includes(current.weatherCode)) {
    const isHail = !!hailDay || [96, 99].includes(current.weatherCode);
    alerts.push({
      id: `alert-storm-${Date.now()}`,
      type: 'thunderstorm',
      severity: isHail ? 'critical' : 'warning',
      title: isHail ? 'Severe Hailstorm & Lightning Danger' : 'Thunderstorm & Lightning Advisory',
      timeframe: hailDay ? hailDay.dayLabel : (thunderDay ? thunderDay.dayLabel : 'Next 24 Hours'),
      description: isHail 
        ? 'Violent convective cells with localized hail and intense lightning strikes predicted in this zone.'
        : 'Atmospheric instability with lightning bolts, sudden gusty squalls, and localized bursts.',
      farmingImpact: isHail
        ? 'Hail can shatter standing crop canopies, puncture fruit skin, and strip leaves completely.'
        : 'Electrical hazard for farm laborers and livestock in open fields.',
      actionAdvice: 'Suspend all outdoor field operations and keep farm workers/livestock away from tall isolated trees and electric lines. Deploy hail-protection netting over high-value orchards if installed.'
    });
  }

  // 5. Extreme Heat Stress
  const heatDay = daily.find(d => d.tempMax >= 40);
  if (heatDay || current.temperature >= 40) {
    const maxTemp = heatDay ? heatDay.tempMax : current.temperature;
    alerts.push({
      id: `alert-heat-${Date.now()}`,
      type: 'extreme_heat',
      severity: maxTemp >= 43 ? 'critical' : 'warning',
      title: maxTemp >= 43 ? 'Severe Heatwave Stress Warning' : 'High Temperature & Evaporation Advisory',
      timeframe: heatDay ? `${heatDay.dayLabel} (Peak: ${maxTemp.toFixed(1)}°C)` : 'Today Peak Hours',
      description: `Intense solar radiation with daytime mercury surging to ${maxTemp.toFixed(1)}°C. High evapotranspiration rate.`,
      farmingImpact: 'Flower drop, pollen sterility, sun scald on fruit surfaces, and moisture depletion in topsoil.',
      actionAdvice: 'Shift irrigation to nocturnal or pre-dawn cycles via drip. Apply 2% Kaolin spray (anti-transpirant) on orchard canopies to reflect excess infrared radiation. Mulch open soil beds.'
    });
  }

  return alerts;
}

/**
 * Fallback static realistic weather generator if internet connection drops
 */
export function getMockWeatherForecast(location: WeatherLocation): {
  current: WeatherCurrentData;
  hourly: WeatherHourlyData[];
  daily: WeatherDailyData[];
  alerts: SevereWeatherAlert[];
} {
  const current: WeatherCurrentData = {
    temperature: 28.4,
    apparentTemperature: 29.8,
    relativeHumidity: 62,
    precipitation: 0.0,
    weatherCode: 2,
    weatherText: 'Partly Cloudy',
    windSpeed: 14.2,
    windDirection: 210,
    uvIndex: 7.2,
    isDay: true,
    soilTemperature: 24.5
  };

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const now = new Date();

  const hourly: WeatherHourlyData[] = [];
  for (let i = 0; i < 24; i++) {
    const d = new Date(now.getTime() + i * 3600 * 1000);
    const hour = d.getHours();
    const tempVar = Math.sin((hour - 6) / 24 * Math.PI * 2) * 5;
    hourly.push({
      time: d.toISOString(),
      hourLabel: `${hour % 12 === 0 ? 12 : hour % 12} ${hour >= 12 ? 'PM' : 'AM'}`,
      temperature: Math.round((27 + tempVar) * 10) / 10,
      precipitationProbability: i > 12 && i < 18 ? 40 : 10,
      precipitation: i === 14 ? 1.2 : 0,
      weatherCode: i > 12 && i < 18 ? 61 : 2,
      weatherText: i > 12 && i < 18 ? 'Light Rain' : 'Partly Cloudy',
      windSpeed: Math.round((12 + Math.random() * 8) * 10) / 10,
      relativeHumidity: Math.round(55 + Math.random() * 20)
    });
  }

  const daily: WeatherDailyData[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now.getTime() + i * 86400 * 1000);
    const dayName = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : daysOfWeek[d.getDay()]);
    const dateFormatted = `${dayName}, ${d.getDate()} ${months[d.getMonth()]}`;
    const code = i === 2 ? 63 : (i === 4 ? 95 : (i === 1 ? 2 : 1));
    const decoded = decodeWmoCode(code);

    daily.push({
      date: d.toISOString().split('T')[0],
      dayLabel: dateFormatted,
      weatherCode: code,
      weatherText: decoded.text,
      tempMax: Math.round((31 + (i % 3) - 1) * 10) / 10,
      tempMin: Math.round((21 + (i % 2)) * 10) / 10,
      precipitationSum: i === 2 ? 14.5 : (i === 4 ? 22.0 : 0.0),
      precipitationProbabilityMax: i === 2 ? 75 : (i === 4 ? 85 : 15),
      windSpeedMax: i === 4 ? 38.0 : 16.5,
      uvIndexMax: i === 4 ? 4.5 : 8.0
    });
  }

  const alerts = detectSevereWeatherAlerts(current, hourly, daily);

  return { current, hourly, daily, alerts };
}
