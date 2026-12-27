import { Crop, GrowthAlert, TaskRecord, UserCropPlan } from '../types';
import { CROPS_DATA } from '../data';

// Helper to format date YYYY-MM-DD
export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDayDisplay(date: Date, offset: number): string {
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  const str = date.toLocaleDateString('en-US', options);
  if (offset === 0) return `Today (${str})`;
  if (offset === 1) return `Tomorrow (${str})`;
  return `Day +${offset} (${str})`;
}

// Extract numeric min and max days from dayRange string (e.g., "Days 16 - 55")
export function parseDayRange(dayRange?: string): { start: number; end: number } {
  if (!dayRange) return { start: 1, end: 30 };
  const numbers = dayRange.match(/\d+/g);
  if (!numbers || numbers.length === 0) return { start: 1, end: 30 };
  if (numbers.length === 1) return { start: parseInt(numbers[0], 10), end: parseInt(numbers[0], 10) + 15 };
  return { start: parseInt(numbers[0], 10), end: parseInt(numbers[1], 10) };
}

// Generate the 7-day alert schedule based on active user crops
export function generate7DayAlertSchedule(
  plans: UserCropPlan[],
  baseDate: Date = new Date()
): {
  alerts: GrowthAlert[];
  cropSummaries: {
    crop: Crop;
    sowingDate: string;
    currentAgeDays: number;
    currentStageName: string;
    progressPercent: number;
    maturityDays: number;
    activeAlertsCount: number;
  }[];
} {
  const allAlerts: GrowthAlert[] = [];
  const cropSummaries: any[] = [];

  plans.forEach((plan) => {
    if (!plan || !plan.cropId) return;
    const crop = CROPS_DATA.find((c) => c.id === plan.cropId);
    if (!crop) return;

    let sowing = new Date(plan.sowingDate);
    if (isNaN(sowing.getTime())) {
      sowing = new Date(baseDate);
    }
    // Difference in whole days to baseDate
    const diffMs = baseDate.getTime() - sowing.getTime();
    const rawDays = Math.floor(diffMs / (1000 * 60 * 60 * 24)) + 1;
    const currentAgeDays = isNaN(rawDays) ? 1 : Math.max(1, rawDays);

    const defaultStage = {
      name: 'Active Growth',
      dayRange: 'Days 1 - 30',
      description: 'Active vegetative and canopy growth.',
      careTips: ['Maintain soil moisture'],
      waterRequirement: 'Regular'
    };

    // Find current stage for summary
    let currentStage = crop.stages?.[0] || defaultStage;
    if (crop.stages && crop.stages.length > 0) {
      for (const stage of crop.stages) {
        const range = parseDayRange(stage.dayRange);
        if (currentAgeDays >= range.start && currentAgeDays <= range.end) {
          currentStage = stage;
          break;
        } else if (currentAgeDays > range.end) {
          currentStage = stage;
        }
      }
    }

    const maturity = crop.maturityDays || 100;
    const progressPercent = Math.min(100, Math.max(0, Math.round((currentAgeDays / maturity) * 100))) || 0;

    let cropAlertCount = 0;

    // Loop through 7-day window (dayOffset 0 to 6)
    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const targetDate = new Date(baseDate);
      targetDate.setDate(baseDate.getDate() + dayOffset);
      const targetDateStr = formatDateISO(targetDate);
      const dayLabel = formatDayDisplay(targetDate, dayOffset);

      // Crop age on target date
      const dayAge = currentAgeDays + dayOffset;

      // Determine the stage for this specific day
      let activeStage = crop.stages?.[0] || defaultStage;
      if (crop.stages && crop.stages.length > 0) {
        for (let i = 0; i < crop.stages.length; i++) {
          const s = crop.stages[i];
          const range = parseDayRange(s.dayRange);
          if (dayAge >= range.start && dayAge <= range.end) {
            activeStage = s;
            break;
          } else if (dayAge > range.end) {
            activeStage = s;
          }
        }
      }

      const isStageStart = dayAge === parseDayRange(activeStage.dayRange).start;
      const isStageMid = dayAge === Math.floor((parseDayRange(activeStage.dayRange).start + parseDayRange(activeStage.dayRange).end) / 2);

      // Crop-specific tailored agronomy rules
      const dayAlerts: GrowthAlert[] = [];

      // 1. Water & Irrigation rules
      if (crop.id === 'cotton') {
        if (dayAge >= 56 && dayAge <= 110) {
          // Peak flowering & boll filling - critical water
          if (dayOffset % 3 === 0) {
            dayAlerts.push({
              id: `alert-${crop.id}-${dayOffset}-irr`,
              dayOffset,
              calendarDate: targetDateStr,
              dayLabel,
              cropId: crop.id,
              cropName: crop.name,
              cropAgeDays: dayAge,
              stageName: activeStage.name,
              category: 'Irrigation',
              title: 'Critical Boll Formation Drip Cycle',
              description: 'Cotton is in peak boll setting. Moisture stress now triggers square shed and reduces lint quality. Ensure 3-4 hour uniform drip irrigation.',
              urgency: 'Critical',
              dosageTip: 'Maintain 65-75% field capacity moisture.'
            });
          }
        } else if (dayAge > 125) {
          if (dayOffset === 0) {
            dayAlerts.push({
              id: `alert-${crop.id}-${dayOffset}-irr-stop`,
              dayOffset,
              calendarDate: targetDateStr,
              dayLabel,
              cropId: crop.id,
              cropName: crop.name,
              cropAgeDays: dayAge,
              stageName: activeStage.name,
              category: 'Irrigation',
              title: 'Taper Irrigation for Boll Bursting',
              description: 'Withhold or minimize irrigation to prevent stained lint and promote synchronous boll opening in sunlight.',
              urgency: 'Recommended',
              dosageTip: 'Dry field condition prevents fungal boll rot.'
            });
          }
        }
      } else if (crop.id === 'tomato') {
        if (dayAge >= 45 && dayAge <= 70) {
          if (dayOffset % 2 === 0) {
            dayAlerts.push({
              id: `alert-${crop.id}-${dayOffset}-irr`,
              dayOffset,
              calendarDate: targetDateStr,
              dayLabel,
              cropId: crop.id,
              cropName: crop.name,
              cropAgeDays: dayAge,
              stageName: activeStage.name,
              category: 'Irrigation',
              title: 'Steady Drip Irrigation (Anti-Fruit Split)',
              description: 'Maintain strict uniform soil moisture. Avoid alternate wet-dry cycles which cause catastrophic tomato fruit splitting and blossom end rot.',
              urgency: 'Critical',
              dosageTip: 'Run drip for 45 mins in cool morning hours.'
            });
          }
        }
      } else if (crop.id === 'wheat') {
        if (dayAge >= 20 && dayAge <= 25) {
          dayAlerts.push({
            id: `alert-${crop.id}-${dayOffset}-cri`,
            dayOffset,
            calendarDate: targetDateStr,
            dayLabel,
            cropId: crop.id,
            cropName: crop.name,
            cropAgeDays: dayAge,
            stageName: activeStage.name,
            category: 'Irrigation',
            title: 'Crown Root Initiation (CRI) 1st Irrigation',
            description: 'The single most decisive irrigation of wheat crop (21 days after sowing). Missing this window causes severe permanent yield reduction.',
            urgency: 'Critical',
            dosageTip: 'Irrigate field to 5-6 cm depth.'
          });
        }
      } else if (crop.id === 'onion') {
        if (dayAge >= 95) {
          if (dayOffset === 0 || dayOffset === 3) {
            dayAlerts.push({
              id: `alert-${crop.id}-${dayOffset}-neckfall`,
              dayOffset,
              calendarDate: targetDateStr,
              dayLabel,
              cropId: crop.id,
              cropName: crop.name,
              cropAgeDays: dayAge,
              stageName: activeStage.name,
              category: 'Irrigation',
              title: 'Strict Water Withholding Before Digging',
              description: 'Stop irrigation completely 12-15 days prior to harvest so outer tunic scales cure dry and enhance storage life.',
              urgency: 'Critical'
            });
          }
        }
      }

      // 2. Nutrition & Fertigation Alerts
      if (crop.id === 'tomato' && dayAge >= 45 && dayAge <= 65 && (dayOffset === 1 || dayOffset === 5)) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-fert`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Fertilization',
          title: 'Foliar Calcium + Boron Nutrient Spray',
          description: 'Fruit setting window: Apply Calcium Nitrate (5g/L) + Solubor Boron (1g/L) to prevent blossom-end rot and maximize cluster fruit retention.',
          urgency: 'Critical',
          dosageTip: 'Spray during low-wind late afternoon.'
        });
      } else if (crop.id === 'cotton' && dayAge >= 35 && dayAge <= 55 && (dayOffset === 2 || isStageStart)) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-fert`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Fertilization',
          title: 'Square Initiation Split Nitrogen Top-Dress',
          description: 'Apply second split Nitrogen (Urea 40 kg/acre coated with neem oil) along drip line or inter-row band before rain/irrigation.',
          urgency: 'Recommended',
          dosageTip: 'Incorporate 5cm into moist soil.'
        });
      } else if (crop.id === 'onion' && dayAge >= 55 && dayAge <= 80 && dayOffset === 2) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-fert`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Fertilization',
          title: 'Bulb Swelling Sulphate of Potash (SOP)',
          description: 'Bulb enlargement phase demands heavy potassium and sulfur for skin firmness and pungency. Fertigate with 0:0:50 SOP (5 kg/acre).',
          urgency: 'Recommended',
          dosageTip: 'Combine with 2g/L Micronutrient zinc.'
        });
      } else if (crop.id === 'chilli' && dayAge >= 50 && dayAge <= 75 && dayOffset === 1) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-fert`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Fertilization',
          title: 'Flower Retention & Potash Booster',
          description: 'Spray Alpha Naphthyl Acetic Acid (NAA / Planofix @ 4ml in 15L water) to prevent flower shedding, plus 13:0:45 Potassium Nitrate (5g/L).',
          urgency: 'Recommended',
          dosageTip: 'Avoid high temperature mid-day sprays.'
        });
      }

      // 3. Pest & Disease Integrated Pest Management (IPM) Alerts
      if (crop.id === 'cotton' && dayAge >= 45 && dayAge <= 110 && (dayOffset === 0 || dayOffset === 4)) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-ipm`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Pest Control',
          title: 'Pink Bollworm & Whitefly Scouting',
          description: 'Inspect Gossyplure pheromone traps (>8 moths/trap/night indicates ETL threshold). Scout for leaf yellowing from whitefly honeydew.',
          urgency: 'Critical',
          dosageTip: 'Release Trichogramma egg parasitoids or spray NSKE 5%.'
        });
      } else if (crop.id === 'chilli' && dayAge >= 25 && dayAge <= 65 && (dayOffset === 2 || dayOffset === 6)) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-ipm`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Pest Control',
          title: 'Thrips & Yellow Mite (Murda) Inspection',
          description: 'Examine new crown leaves for upward boat-shaped curling (thrips) or downward curling (yellow mites). Clean blue sticky traps.',
          urgency: 'Recommended',
          dosageTip: 'Spray cold-pressed Neem Oil 10,000 ppm (3ml/L).'
        });
      } else if (crop.id === 'tomato' && dayAge >= 30 && (dayOffset === 3 || dayOffset === 6)) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-ipm`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Pest Control',
          title: 'Early Blight & Fruit Borer IPM Check',
          description: 'Scout lower canopy for concentric brown target spots. Install Helilure pheromone traps (5/acre) for fruit borer monitoring.',
          urgency: 'Recommended',
          dosageTip: 'Foliar spray Trichoderma viride or Mancozeb 2g/L if rain is expected.'
        });
      }

      // 4. Cultural & Canopy Care Operations
      if (crop.id === 'tomato' && dayAge >= 25 && dayAge <= 45 && dayOffset === 1) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-canopy`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Canopy Care',
          title: 'Bamboo Staking & Sucker Pruning',
          description: 'Pinch out excess lateral suckers below first flower cluster. Tie main vines to bamboo trellis wire to keep fruits off moist soil.',
          urgency: 'Recommended',
          dosageTip: 'Use soft jute twine; do not girdle stem.'
        });
      } else if (crop.id === 'cotton' && dayAge >= 15 && dayAge <= 25 && dayOffset === 2) {
        dayAlerts.push({
          id: `alert-${crop.id}-${dayOffset}-canopy`,
          dayOffset,
          calendarDate: targetDateStr,
          dayLabel,
          cropId: crop.id,
          cropName: crop.name,
          cropAgeDays: dayAge,
          stageName: activeStage.name,
          category: 'Canopy Care',
          title: 'Gap Filling & Seedling Thinning',
          description: 'Thin hills to maintain single vigorous seedling per spot at 90x45cm spacing. Remove stunted, pathogen-infected seedlings.',
          urgency: 'Routine'
        });
      }

      // 5. Generic Stage Fallback Alert if none triggered for this day
      if (dayAlerts.length === 0) {
        const isOddDay = dayOffset % 2 === 1;
        if (isOddDay) {
          dayAlerts.push({
            id: `alert-${crop.id}-${dayOffset}-routine-care`,
            dayOffset,
            calendarDate: targetDateStr,
            dayLabel,
            cropId: crop.id,
            cropName: crop.name,
            cropAgeDays: dayAge,
            stageName: activeStage.name,
            category: 'Canopy Care',
            title: `${activeStage.name} Field Inspection`,
            description: `${activeStage.description} Care action: ${activeStage.careTips[0] || 'Monitor crop canopy and maintain soil moisture.'}`,
            urgency: 'Routine',
            dosageTip: `Water regime: ${activeStage.waterRequirement}`
          });
        }
      }

      dayAlerts.forEach((alert) => {
        allAlerts.push(alert);
        cropAlertCount++;
      });
    }

    cropSummaries.push({
      crop,
      sowingDate: plan.sowingDate,
      currentAgeDays,
      currentStageName: currentStage.name,
      progressPercent,
      maturityDays: crop.maturityDays,
      activeAlertsCount: cropAlertCount
    });
  });

  // Sort alerts by dayOffset (Day 0 first, up to Day 6), then by Critical first
  allAlerts.sort((a, b) => {
    if (a.dayOffset !== b.dayOffset) return a.dayOffset - b.dayOffset;
    const urgencyWeight = { Critical: 3, Recommended: 2, Routine: 1 };
    return urgencyWeight[b.urgency] - urgencyWeight[a.urgency];
  });

  return { alerts: allAlerts, cropSummaries };
}

// Convert a growth alert directly into a farm task
export function convertAlertToTask(alert: GrowthAlert): TaskRecord {
  return {
    id: `task-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    title: `${alert.cropName}: ${alert.title} - ${alert.description}`,
    date: alert.calendarDate,
    cropId: alert.cropId,
    cropName: alert.cropName,
    category: alert.category === 'Canopy Care' ? 'Pruning' : (alert.category as any),
    completed: false,
    notes: alert.dosageTip ? `Dosage tip: ${alert.dosageTip}` : undefined
  };
}
