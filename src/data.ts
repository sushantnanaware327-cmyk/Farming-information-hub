import { Crop, DiseaseRecord, SoilTestRecord } from './types';

export const CROPS_DATA: Crop[] = [
  {
    id: 'cotton',
    name: 'Cotton (Kapās)',
    scientificName: 'Gossypium hirsutum',
    category: 'Cash Crop',
    idealPh: '6.5 - 7.5',
    waterNeeds: 'Moderate',
    sunlight: 'Full Sun',
    germinationDays: 7,
    maturityDays: 160,
    spacing: '90 cm x 45 cm',
    description: 'Vital fiber and oilseed crop requiring deep, black fertile soil and ample sunlight during flowering and boll opening.',
    companions: ['Cowpea', 'Marigold', 'Maize (Border crop)'],
    antagonists: ['Tobacco', 'Okra (attracts bollworms)'],
    pests: ['Pink Bollworm', 'Aphids', 'Whitefly', 'Thrips'],
    season: 'Kharif (Monsoon)',
    npkRatio: '4:2:1 (120:60:60 kg/ha)',
    stages: [
      {
        name: 'Germination & Emergence',
        dayRange: 'Days 1 - 15',
        description: 'Seed emergence and cotyledon development.',
        careTips: ['Maintain soil moisture without waterlogging', 'Apply pre-emergence herbicide if needed'],
        waterRequirement: 'Light, continuous moisture'
      },
      {
        name: 'Square Formation & Vegetative',
        dayRange: 'Days 16 - 55',
        description: 'First flower buds (squares) appear and branches spread.',
        careTips: ['Top dress 50% Nitrogen', 'Scout for jassids and thrips on underside of leaves'],
        waterRequirement: 'Moderate every 10-12 days'
      },
      {
        name: 'Flowering & Boll Development',
        dayRange: 'Days 56 - 110',
        description: 'Yellow flowers bloom and convert to fiber-rich green bolls.',
        careTips: ['Apply Potassium Schoenite or SOP for boll filling', 'Pheromone traps for pink bollworm monitoring'],
        waterRequirement: 'Critical peak demand'
      },
      {
        name: 'Boll Bursting & Harvesting',
        dayRange: 'Days 111 - 160',
        description: 'Bolls burst open showcasing clean white cotton fibers.',
        careTips: ['Stop irrigation 2 weeks before picking', 'Pick cotton during dry sunny morning hours'],
        waterRequirement: 'Zero irrigation to prevent staining'
      }
    ]
  },
  {
    id: 'tomato',
    name: 'Tomato (Tamātar)',
    scientificName: 'Solanum lycopersicum',
    category: 'Vegetable',
    idealPh: '6.0 - 6.8',
    waterNeeds: 'Moderate',
    sunlight: 'Full Sun',
    germinationDays: 6,
    maturityDays: 75,
    spacing: '60 cm x 45 cm',
    description: 'High-value fruit vegetable demanding balanced nutrition, calcium to avoid blossom end rot, and strong staking.',
    companions: ['Basil', 'Marigold', 'Garlic', 'Carrots'],
    antagonists: ['Potato', 'Fennel', 'Corn'],
    pests: ['Fruit Borer', 'Whitefly', 'Leaf Miner', 'Red Spider Mite'],
    season: 'All Season',
    npkRatio: '1:2:2 (75:150:150 kg/ha)',
    stages: [
      {
        name: 'Seedling Nursery & Transplanting',
        dayRange: 'Days 1 - 25',
        description: 'Raising healthy seedlings in cocopeat trays and transplanting.',
        careTips: ['Harden seedlings 3 days before field shift', 'Drench with Trichoderma viride'],
        waterRequirement: 'Gentle misting'
      },
      {
        name: 'Vegetative & Staking',
        dayRange: 'Days 26 - 45',
        description: 'Rapid growth, side sucker pruning and bamboo trellising.',
        careTips: ['Prune lowest foliage touching soil', 'Apply balance 19:19:19 fertigation'],
        waterRequirement: 'Regular drip cycles'
      },
      {
        name: 'Flowering & Fruit Set',
        dayRange: 'Days 46 - 65',
        description: 'Cluster flowering and small green berry formation.',
        careTips: ['Foliar spray Boron & Calcium nitrate', 'Avoid moisture fluctuations to prevent fruit split'],
        waterRequirement: 'Steady moisture'
      },
      {
        name: 'Fruit Ripening & Harvest',
        dayRange: 'Days 66 - 90',
        description: 'Fruits turn breaker to deep red stage.',
        careTips: ['Harvest at breaker stage for transport', 'Foliar potassium spray for luster'],
        waterRequirement: 'Moderate'
      }
    ]
  },
  {
    id: 'wheat',
    name: 'Wheat (Gehū̃)',
    scientificName: 'Triticum aestivum',
    category: 'Grain',
    idealPh: '6.0 - 7.5',
    waterNeeds: 'Moderate',
    sunlight: 'Full Sun',
    germinationDays: 5,
    maturityDays: 120,
    spacing: '22 cm row spacing',
    description: 'Premier staple cereal of winter, thriving in cool tillering conditions and warm sunshine during grain filling.',
    companions: ['Mustard (Intercrop)', 'Chickpea'],
    antagonists: ['Barley (disease vector)'],
    pests: ['Aphids', 'Termites', 'Armyworm'],
    season: 'Rabi (Winter)',
    npkRatio: '4:2:1 (120:60:40 kg/ha)',
    stages: [
      {
        name: 'Crown Root Initiation (CRI)',
        dayRange: 'Days 20 - 25',
        description: 'First and most crucial irrigation stage establishing crown roots.',
        careTips: ['Ensure irrigation on 21st day', 'First split Nitrogen application'],
        waterRequirement: 'Critical irrigation'
      },
      {
        name: 'Tillering & Jointing',
        dayRange: 'Days 26 - 60',
        description: 'Producing multiple stalks and node expansion.',
        careTips: ['Weed control at 30-35 days', 'Second split Nitrogen'],
        waterRequirement: 'Irrigate at late jointing'
      },
      {
        name: 'Booting & Flowering',
        dayRange: 'Days 61 - 85',
        description: 'Ear emergence from flag leaf sheath and pollination.',
        careTips: ['Spray 0:52:34 for strong spikelets', 'Monitor for rust symptoms'],
        waterRequirement: 'Irrigate at flowering'
      },
      {
        name: 'Milking & Dough Stage',
        dayRange: 'Days 86 - 120',
        description: 'Grain filling, starchy hardening and golden dry ripening.',
        careTips: ['Avoid heavy watering during windy days to prevent lodging', 'Harvest when moisture is ~12%'],
        waterRequirement: 'Final light irrigation at milk stage'
      }
    ]
  },
  {
    id: 'chilli',
    name: 'Chilli Pepper (Mirchi)',
    scientificName: 'Capsicum annuum',
    category: 'Vegetable',
    idealPh: '6.2 - 7.0',
    waterNeeds: 'Moderate',
    sunlight: 'Full Sun',
    germinationDays: 8,
    maturityDays: 90,
    spacing: '60 cm x 60 cm',
    description: 'Spicy culinary crop with rich capsaicin content, requiring well-drained loam and proactive thrips/mite management.',
    companions: ['Onion', 'Basil', 'Marigold'],
    antagonists: ['Fennel', 'Kohlrabi'],
    pests: ['Yellow Mites', 'Thrips (Murda/Leaf Curl)', 'Fruit Borer'],
    season: 'All Season',
    npkRatio: '3:2:2 (120:80:80 kg/ha)',
    stages: [
      {
        name: 'Transplanting & Establishment',
        dayRange: 'Days 1 - 25',
        description: 'Root establishment in raised beds with silver-black mulch.',
        careTips: ['Drench with bio-fungicide', 'Neem oil preventive spray at 15 days'],
        waterRequirement: 'Frequent light drip'
      },
      {
        name: 'Branching & Pre-Flowering',
        dayRange: 'Days 26 - 50',
        description: 'Dense lateral branching and canopy spread.',
        careTips: ['Blue and yellow sticky traps setup', 'Nutrient spray with Micronutrients + Zinc'],
        waterRequirement: 'Regular interval'
      },
      {
        name: 'Flowering & Fruit Setting',
        dayRange: 'Days 51 - 75',
        description: 'Abundant white flowers setting pungent green pods.',
        careTips: ['Spray Planofix / NAA in low dosage to prevent flower drop', 'Potassium rich fertigation'],
        waterRequirement: 'Moderate, avoid drought stress'
      },
      {
        name: 'Continuous Harvesting',
        dayRange: 'Days 76 - 140',
        description: 'Picking fresh green chillies or drying dark red pods.',
        careTips: ['Weekly picking stimulates fresh flushes', 'Maintain balanced NPK feed'],
        waterRequirement: 'Steady'
      }
    ]
  },
  {
    id: 'onion',
    name: 'Onion (Pyāz)',
    scientificName: 'Allium cepa',
    category: 'Vegetable',
    idealPh: '6.0 - 7.0',
    waterNeeds: 'Moderate',
    sunlight: 'Full Sun',
    germinationDays: 7,
    maturityDays: 110,
    spacing: '15 cm x 10 cm',
    description: 'Essential bulb vegetable requiring friable, loose organic soil and sulfur for pungency and storage firmness.',
    companions: ['Carrot', 'Chilli', 'Beetroot'],
    antagonists: ['Beans', 'Peas', 'Lentils'],
    pests: ['Onion Thrips', 'Purple Blotch', 'Basal Rot'],
    season: 'Rabi (Winter)',
    npkRatio: '2:1:2 (100:50:100 kg/ha + 30 kg Sulfur)',
    stages: [
      {
        name: 'Transplanting & Rooting',
        dayRange: 'Days 1 - 20',
        description: 'Shifting 6-8 week old nursery seedlings to flat beds or ridges.',
        careTips: ['Trim 1/3 top foliage of seedlings before planting', 'Light irrigation immediately after planting'],
        waterRequirement: 'Frequent light'
      },
      {
        name: 'Vegetative Leaf Growth',
        dayRange: 'Days 21 - 55',
        description: 'Developing healthy green leaf blades (foliage is key to bulb size).',
        careTips: ['Apply Nitrogen & Sulfur split', 'Hand weeding at 30 days'],
        waterRequirement: 'Every 6-8 days'
      },
      {
        name: 'Bulb Initiation & Swelling',
        dayRange: 'Days 56 - 95',
        description: 'Base of stem begins rapid horizontal expansion into onion bulb.',
        careTips: ['Top dress Sulphate of Potash (SOP)', 'Foliar spray Mancozeb for purple blotch prevention'],
        waterRequirement: 'Strict steady moisture'
      },
      {
        name: 'Neck Fall & Curing',
        dayRange: 'Days 96 - 110',
        description: '50% of tops naturally soften and fall over, sealing the bulb.',
        careTips: ['Completely withhold irrigation 12-15 days before digging', 'Field cure bulbs under shade for 7 days'],
        waterRequirement: 'Zero irrigation'
      }
    ]
  },
  {
    id: 'rice',
    name: 'Paddy / Rice (Dhān)',
    scientificName: 'Oryza sativa',
    category: 'Grain',
    idealPh: '5.5 - 6.5',
    waterNeeds: 'High',
    sunlight: 'Full Sun',
    germinationDays: 4,
    maturityDays: 125,
    spacing: '20 cm x 15 cm',
    description: 'Major dietary staple requiring puddled submerged clayey soils, balanced nitrogen management, and water depth control.',
    companions: ['Azolla (Bio-fertilizer in water)', 'Sesbania (Green manure)'],
    antagonists: ['Dryland crops'],
    pests: ['Stem Borer', 'Brown Plant Hopper (BPH)', 'Leaf Folder', 'Blast'],
    season: 'Kharif (Monsoon)',
    npkRatio: '4:2:1 (100:50:50 kg/ha + 25 kg Zinc Sulfate)',
    stages: [
      {
        name: 'Transplanting & Tillering',
        dayRange: 'Days 1 - 35',
        description: 'Shifting nursery seedlings to flooded field and active tillering.',
        careTips: ['Maintain 2-3 cm standing water', 'Apply Zinc Sulfate at basal stage'],
        waterRequirement: 'Submerged 3 cm'
      },
      {
        name: 'Panicle Initiation (PI)',
        dayRange: 'Days 36 - 65',
        description: 'Internal development of grain spikes inside the stem.',
        careTips: ['Apply second split Urea with Neem coating', 'Check leaf blades for stem borer dead hearts'],
        waterRequirement: 'Submerged 5 cm'
      },
      {
        name: 'Heading & Flowering',
        dayRange: 'Days 66 - 90',
        description: 'Emergence of panicles and anthesis/pollination.',
        careTips: ['Avoid draining field during flowering', 'Spray Pseudomonas fluorescens for blast resistance'],
        waterRequirement: 'Standing water'
      },
      {
        name: 'Dough Stage & Grain Ripening',
        dayRange: 'Days 91 - 125',
        description: 'Grains turn firm and golden yellow.',
        careTips: ['Drain water 10 days before harvest', 'Harvest when 85% grains turn golden straw color'],
        waterRequirement: 'Drain completely'
      }
    ]
  }
];

export const DISEASES_DATA: DiseaseRecord[] = [
  {
    id: 'early-blight',
    name: 'Early Blight (Alternaria solani)',
    crop: 'Tomato, Potato, Chilli',
    pathogen: 'Fungal',
    symptoms: [
      'Concentric target-like brown/black rings on older lower leaves',
      'Yellow chlorotic halos surrounding leaf spots',
      'Premature defoliation exposing fruits to sunscald',
      'Dark, sunken leathery lesions at stem base'
    ],
    prevention: [
      'Practice strict 3-year crop rotation avoiding Solanaceae family',
      'Mulch soil surface to stop fungal spores splashing from soil',
      'Use drip irrigation instead of overhead sprinklers to keep leaves dry',
      'Prune lower 30 cm foliage to maximize airflow'
    ],
    organicTreatment: [
      'Spray Trichoderma viride or Bacillus subtilis bio-fungicide (5g/L)',
      'Apply 0.5% Baking soda + Horticultural oil solution',
      'Foliar spray cold-pressed Neem Oil (10,000 PPM) with mild soap emulsifier',
      'Extract of raw garlic & turmeric spray'
    ],
    chemicalTreatment: [
      'Mancozeb 75% WP @ 2.5g per litre of water',
      'Azoxystrobin 18.2% + Difenoconazole 11.4% SC @ 1ml per litre'
    ],
    severity: 'High'
  },
  {
    id: 'powdery-mildew',
    name: 'Powdery Mildew (Erysiphe / Leveillula)',
    crop: 'Chilli, Tomato, Cucurbits, Cotton',
    pathogen: 'Fungal',
    symptoms: [
      'White to ash-grey powdery talcum-like fungal patches on leaf surfaces',
      'Upward curling, distortion and necrosis of young leaves',
      'Stunted flowering and premature bud drop'
    ],
    prevention: [
      'Plant resistant hybrids with good inter-plant spacing',
      'Avoid excessive high-nitrogen fertilizers that create soft succulent tissue',
      'Ensure 6+ hours direct sunlight reaches crop canopy'
    ],
    organicTreatment: [
      'Milk spray (1 part fresh milk to 9 parts water in morning sun)',
      'Wettable Sulfur 80% WDG @ 2g per litre',
      'Potassium bicarbonate spray (4g/L of water)',
      'Foliar application of fermented butter-milk (Chaach)'
    ],
    chemicalTreatment: [
      'Hexaconazole 5% EC @ 1ml/L or Myclobutanil 10% WP @ 1g/L'
    ],
    severity: 'Moderate'
  },
  {
    id: 'leaf-curl-virus',
    name: 'Chilli / Tomato Leaf Curl Virus (Begomovirus)',
    crop: 'Chilli, Tomato, Papaya',
    pathogen: 'Viral',
    symptoms: [
      'Severe upward or downward curling, puckering and boat-shaped leaves',
      'Shortening of internodes resulting in bushy, stunted plant architecture',
      'Thickened veins and complete flower sterility'
    ],
    prevention: [
      'Install yellow & blue sticky traps (15 traps per acre) to trap whitefly vectors',
      'Erect nylon insect-proof netting (40 mesh) in nursery seedbeds',
      'Eradicate weed hosts like Parthenium and Datura around field borders'
    ],
    organicTreatment: [
      'Vector management: Spray 2% Neem oil + Pongamia (Karanja) oil',
      'Apply Verticillium lecanii bio-insecticide @ 5g/L',
      'Foliar spray Sour buttermilk (fermented 4 days in copper pot) to boost immunity',
      'Rogue out and bury severely infected virus-positive plants'
    ],
    chemicalTreatment: [
      'Vector control: Diafenthiuron 50% WP @ 1g/L or Acetamiprid 20% SP @ 0.5g/L'
    ],
    severity: 'Critical'
  },
  {
    id: 'pink-bollworm',
    name: 'Pink Bollworm (Pectinophora gossypiella)',
    crop: 'Cotton',
    pathogen: 'Pest Infestation',
    symptoms: [
      'Rosetted flowers that fail to open into normal petals',
      'Small pinhole entry punctures on developing bolls sealed with frass',
      'Premature boll drop, stained fiber lint and hollow damaged seeds'
    ],
    prevention: [
      'Install Gossyplure Pheromone Traps @ 8 traps/acre from 45 days after sowing',
      'Grow non-Bt border refuge rows to sustain insect natural predators',
      'Destroy crop residue and avoid ratooning cotton'
    ],
    organicTreatment: [
      'Release Trichogramma bactrae egg parasitoid @ 60,000/acre weekly',
      'Spray Bacillus thuringiensis (Bt) kurstaki formulation @ 2g/L',
      'Neem Seed Kernel Extract (NSKE 5%) spray during early square stage'
    ],
    chemicalTreatment: [
      'Chlorantraniliprole 18.5% SC @ 0.3ml/L or Emamectin Benzoate 5% SG @ 0.5g/L'
    ],
    severity: 'Critical'
  },
  {
    id: 'nitrogen-chlorosis',
    name: 'Nitrogen & Iron Chlorosis (Nutrient Deficiency)',
    crop: 'All Crops (Tomato, Cotton, Wheat, Rice)',
    pathogen: 'Nutrient Deficiency',
    symptoms: [
      'Uniform yellowing of older lower leaves (Nitrogen deficiency)',
      'Interveinal chlorosis of young top shoots with green veins (Iron/Zinc deficiency)',
      'Stunted thin stems and spindly vegetative growth'
    ],
    prevention: [
      'Conduct bi-annual soil lab testing to calibrate base fertilizer inputs',
      'Incorporate 5 tons of well-rotted Farmyard Manure (FYM) or Vermicompost before sowing',
      'Grow leguminous cover crops (Cowpea, Sunn Hemp) to fix atmospheric nitrogen'
    ],
    organicTreatment: [
      'Drench with enriched Jeevamrutha or Panchagavya (3% spray)',
      'Apply Blood meal, Mustard cake slurry, or Alfalfa meal',
      'Foliar spray Ferrous Sulfate (19% Fe) @ 5g/L + 2g Citric acid',
      'Apply bio-fertilizers Azotobacter / Azospirillum'
    ],
    chemicalTreatment: [
      'Foliar spray Urea 1% solution + Chelated Multi-Micronutrient mixture @ 2g/L'
    ],
    severity: 'Moderate'
  }
];

export const INITIAL_SOIL_RECORDS: SoilTestRecord[] = [
  {
    id: 'soil-rec-1',
    date: '2026-04-15',
    plotName: 'North Field (Cotton Plot)',
    cropId: 'cotton',
    cropName: 'Cotton',
    nitrogenPpm: 42,
    phosphorusPpm: 38,
    potassiumPpm: 130,
    soilPh: 7.4,
    organicCarbonPct: 0.52,
    electricalConductivity: 0.45,
    notes: 'Post-harvest test. Low organic carbon, requires FYM compost.'
  },
  {
    id: 'soil-rec-2',
    date: '2026-06-10',
    plotName: 'North Field (Cotton Plot)',
    cropId: 'cotton',
    cropName: 'Cotton',
    nitrogenPpm: 54,
    phosphorusPpm: 48,
    potassiumPpm: 155,
    soilPh: 7.2,
    organicCarbonPct: 0.68,
    electricalConductivity: 0.42,
    notes: 'After applying green manure dhaincha and bone meal.'
  },
  {
    id: 'soil-rec-3',
    date: '2026-08-01',
    plotName: 'North Field (Cotton Plot)',
    cropId: 'cotton',
    cropName: 'Cotton',
    nitrogenPpm: 60,
    phosphorusPpm: 55,
    potassiumPpm: 172,
    soilPh: 7.1,
    organicCarbonPct: 0.82,
    electricalConductivity: 0.38,
    notes: 'Optimal balance achieved during active square and boll formation.'
  }
];
