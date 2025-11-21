// Utility functions for working with fertility cycle data

export interface Milestone {
  name: string;
  day: number;
  dayEnd?: number | null;
  dayLabel?: string;
  medicalDetails: string;
  monitoringProcedures?: string;
  patientInsights: string;
  tips: string[];
}

interface CycleType {
  name: string;
  description: string;
  duration: number;
  milestones: Milestone[];
}

interface CycleData {
  [key: string]: CycleType;
}

let cycleData: CycleData | null = null;

// Cycle type metadata for display and progress calculations
const cycleTypeMeta: Record<string, { long: string; short: string; duration: number }> = {
  ivf_fresh: { long: "IVF Stimulation Cycle", short: "IVF stim cycle", duration: 28 },
  "ivf-fresh": { long: "IVF Stimulation Cycle", short: "IVF stim cycle", duration: 28 },
  ivf_frozen: { long: "Frozen Embryo Transfer", short: "FET cycle", duration: 21 },
  "ivf-frozen": { long: "Frozen Embryo Transfer", short: "FET cycle", duration: 21 },
  fet: { long: "Frozen Embryo Transfer", short: "FET cycle", duration: 21 },
  iui: { long: "IUI Cycle", short: "IUI cycle", duration: 14 },
  monitoring: { long: "Monitoring Cycle", short: "Monitoring cycle", duration: 14 },
  natural: { long: "Natural Cycle", short: "Natural cycle", duration: 28 },
  egg_freezing: { long: "Egg Freezing Cycle", short: "Egg freezing", duration: 21 },
  "egg-freezing": { long: "Egg Freezing Cycle", short: "Egg freezing", duration: 21 },
};

const MS_IN_DAY = 1000 * 60 * 60 * 24;

const normalizeCycleType = (cycleType?: string) =>
  cycleType?.toLowerCase().replace(/-/g, '_') ?? "";

// Load cycle data from API endpoint
async function loadCycleData(): Promise<CycleData> {
  if (cycleData) return cycleData;
  
  try {
    const response = await fetch('/api/cycles/templates');
    if (!response.ok) {
      throw new Error('Failed to fetch cycle data');
    }
    cycleData = await response.json();
    return cycleData!;
  } catch (error) {
    console.error('Error loading cycle data:', error);
    return {};
  }
}

// Get milestones for a specific cycle type
export async function getMilestonesForCycle(cycleType: string): Promise<Milestone[]> {
  const data = await loadCycleData();
  
  // Normalize cycle type (handle different formats)
  const normalizedType = normalizeCycleType(cycleType);
  
  if (data[normalizedType]) {
    return data[normalizedType].milestones;
  }
  
  // Return empty array if cycle type not found
  return [];
}

// Get cycle information
export async function getCycleInfo(cycleType: string): Promise<CycleType | null> {
  const data = await loadCycleData();
  const normalizedType = normalizeCycleType(cycleType);
  
  return data[normalizedType] || null;
}

// Get next upcoming milestone based on current day
export async function getNextMilestone(cycleType: string, currentDay: number, completedMilestones: string[] = []): Promise<Milestone | null> {
  const milestones = await getMilestonesForCycle(cycleType);
  
  // Find the next milestone that hasn't been completed and is either today or in the future
  const nextMilestone = milestones.find(milestone => 
    milestone.day >= currentDay && !completedMilestones.includes(milestone.name)
  );
  
  return nextMilestone || null;
}

export async function getMilestoneForDay(
  cycleType: string,
  currentDay: number,
  providedMilestones?: Milestone[]
): Promise<Milestone | null> {
  if (!cycleType) return null;
  const milestones = providedMilestones ?? (await getMilestonesForCycle(cycleType));
  if (!milestones.length) return null;

  let current: Milestone | null = null;
  for (const milestone of milestones) {
    const startDay = milestone.day ?? 1;
    const endDay = milestone.dayEnd ?? milestone.day ?? startDay;
    if (currentDay >= startDay && currentDay <= endDay) {
      current = milestone;
      break;
    }
    if (currentDay >= startDay) {
      current = milestone;
    }
  }

  return current ?? milestones[0];
}

// Calculate expected date for a milestone
export function calculateMilestoneDate(startDate: string, milestoneDay: number): Date {
  const cycleStart = new Date(startDate);
  const milestoneDate = new Date(cycleStart);
  milestoneDate.setDate(milestoneDate.getDate() + milestoneDay - 1);
  return milestoneDate;
}

export function calculateCycleDay(startDate?: string | Date, referenceDate: Date = new Date()): number {
  if (!startDate) return 0;
  const start = new Date(startDate);
  if (Number.isNaN(start.getTime())) return 0;

  const startUTC = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const refUTC = Date.UTC(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
  const diffDays = Math.floor((refUTC - startUTC) / MS_IN_DAY);

  return Math.max(diffDays + 1, 0);
}

export function getCycleTypeLabel(cycleType?: string, variant: "long" | "short" = "long"): string {
  if (!cycleType) return variant === "long" ? "Fertility Cycle" : "cycle";
  const normalized = normalizeCycleType(cycleType);
  const meta = cycleTypeMeta[normalized] ?? cycleTypeMeta[cycleType];
  if (!meta) {
    const formatted = cycleType
      .replace(/[-_]/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase());
    return variant === "long" ? formatted : formatted.split(" ")[0]?.toLowerCase() || "cycle";
  }
  return variant === "long" ? meta.long : meta.short;
}

export function getEstimatedCycleLength(cycleType?: string): number {
  if (!cycleType) return 28;
  const normalized = normalizeCycleType(cycleType);
  return cycleTypeMeta[normalized]?.duration ?? 28;
}

// Map internal milestone types to readable names for existing UI
export function mapMilestoneType(milestoneName: string): string {
  const mapping: { [key: string]: string } = {
    'Stimulation Start': 'stimulation-start',
    'Egg Collection': 'egg-collection', 
    'Fresh Embryo Transfer': 'embryo-transfer',
    'Frozen Embryo Transfer': 'frozen-transfer',
    'Pregnancy Blood Test (BETA)': 'beta-test',
    'Pregnancy Test': 'beta-test',
    'Insemination': 'iui-procedure',
    'Lining Scan': 'lining-prep'
  };
  
  return mapping[milestoneName] || milestoneName.toLowerCase().replace(/\s+/g, '-');
}

// Get milestone by name from cycle data
export async function getMilestoneByName(cycleType: string, milestoneName: string): Promise<Milestone | null> {
  const milestones = await getMilestonesForCycle(cycleType);
  return milestones.find(m => m.name === milestoneName) || null;
}

// Phase detection types
export interface CyclePhase {
  name: string;
  description: string;
  color: string; // Tailwind color class
  icon: string; // Emoji or icon identifier
  tips: string[];
}

interface UserMilestone {
  title: string;
  status: string;
  startDate?: string;
  endDate?: string;
  date: string;
  type: string;
}

// Detect current phase based on cycle type, day, and milestone completion
export async function detectCurrentPhase(
  cycleType: string,
  currentDay: number,
  userMilestones: UserMilestone[] = []
): Promise<CyclePhase> {
  const normalizedType = normalizeCycleType(cycleType);
  
  // Helper to check if a milestone is completed or in progress
  // Checks both type (slug) and title for flexibility
  const isMilestoneActive = (searchTerm: string): boolean => {
    const normalizedSearch = searchTerm.toLowerCase().replace(/\s+/g, '-');
    const milestone = userMilestones.find(m => {
      const normalizedType = (m.type || '').toLowerCase();
      const normalizedTitle = (m.title || '').toLowerCase();
      // Check if type matches the search term (with normalization)
      if (normalizedType === normalizedSearch || normalizedType.includes(normalizedSearch)) {
        return true;
      }
      // Fallback: check if title contains any significant words from search term
      const searchWords = searchTerm.toLowerCase().split(/\s+/);
      return searchWords.some(word => word.length > 3 && normalizedTitle.includes(word));
    });
    return milestone?.status === 'completed' || milestone?.status === 'in-progress';
  };
  
  // IVF Fresh Cycle Phases
  if (normalizedType === 'ivf_fresh') {
    // Phase 7: Testing (Day 32+)
    if (currentDay >= 32 || isMilestoneActive('beta-test') || isMilestoneActive('Pregnancy Blood Test')) {
      return {
        name: 'Testing Phase',
        description: 'Pregnancy blood test (BETA hCG) to determine success',
        color: 'text-purple-600',
        icon: '🔬',
        tips: [
          'Continue all medications until instructed otherwise',
          'Morning test is typically preferred',
          'Results usually available same day',
          'Have support available for results'
        ]
      };
    }
    
    // Phase 6: Two-Week Wait (Days 20-31)
    if (currentDay >= 20 || isMilestoneActive('embryo-transfer')) {
      return {
        name: 'Two-Week Wait',
        description: 'Post-transfer waiting period before pregnancy test',
        color: 'text-blue-600',
        icon: '⏳',
        tips: [
          'Normal activity is safe',
          'Mindfulness and relaxation techniques help',
          'Avoid taking early home pregnancy tests',
          'Stay busy with enjoyable activities'
        ]
      };
    }
    
    // Phase 5: Pre-Transfer (Days 15-19)
    if (currentDay >= 15 || isMilestoneActive('Fertilisation Update')) {
      return {
        name: 'Embryo Development',
        description: 'Embryos developing in the lab before transfer',
        color: 'text-green-600',
        icon: '🧬',
        tips: [
          'Expect daily updates from the clinic',
          'About 70-80% of collected eggs typically mature',
          'Around 80% of mature eggs fertilize',
          'Stay near your phone for clinic calls'
        ]
      };
    }
    
    // Phase 4: Collection & Fertilization (Day 14)
    if (currentDay >= 14 || isMilestoneActive('egg-collection')) {
      return {
        name: 'Egg Collection',
        description: 'Egg retrieval procedure under sedation',
        color: 'text-orange-600',
        icon: '🥚',
        tips: [
          'Take the day off work',
          'Have someone drive you home',
          'Use heat pack for mild cramping',
          'Expect fertilization update the next day'
        ]
      };
    }
    
    // Phase 3: Pre-Collection (Days 12-13)
    if (currentDay >= 12 || isMilestoneActive('trigger-shot')) {
      return {
        name: 'Trigger & Collection Prep',
        description: 'Final egg maturation before collection',
        color: 'text-amber-600',
        icon: '💉',
        tips: [
          'Trigger must be given at precise time',
          'Set multiple alarms/reminders',
          'Collection is 34-36 hours after trigger',
          'Rest and stay hydrated'
        ]
      };
    }
    
    // Phase 2: Stimulation (Days 3-11)
    if (currentDay >= 3 || isMilestoneActive('stimulation-start')) {
      return {
        name: 'Ovarian Stimulation',
        description: 'Daily hormone injections to grow follicles',
        color: 'text-pink-600',
        icon: '💊',
        tips: [
          'Rotate injection sites daily',
          'Stay well hydrated',
          'Light exercise like walking helps',
          'Track side effects in your notes'
        ]
      };
    }
    
    // Phase 1: Pre-Stimulation (Days 1-2)
    return {
      name: 'Cycle Start',
      description: 'Beginning of menstrual cycle and treatment preparation',
      color: 'text-slate-600',
      icon: '📅',
      tips: [
        'Mark exact time period starts',
        'Call clinic if uncertain about day 1',
        'Prepare medications and supplies',
        'Review treatment calendar'
      ]
    };
  }
  
  // Frozen Embryo Transfer (FET) Phases
  if (normalizedType === 'fet' || normalizedType === 'ivf_frozen') {
    // Phase 4: Testing (Day 27+)
    if (currentDay >= 27 || isMilestoneActive('beta-test')) {
      return {
        name: 'Testing Phase',
        description: 'Pregnancy blood test (BETA hCG)',
        color: 'text-purple-600',
        icon: '🔬',
        tips: [
          'Continue medications until results',
          'Morning test preferred',
          'Have support available',
          'Results typically same day'
        ]
      };
    }
    
    // Phase 3: Two-Week Wait (Days 15-26)
    if (currentDay >= 15 || isMilestoneActive('frozen-transfer')) {
      return {
        name: 'Two-Week Wait',
        description: 'Post-transfer waiting period',
        color: 'text-blue-600',
        icon: '⏳',
        tips: [
          'Normal activity is fine',
          'Relaxation strategies help',
          'Avoid early testing',
          'Stay positive and busy'
        ]
      };
    }
    
    // Phase 2: Lining Development (Days 10-14)
    if (currentDay >= 10 || isMilestoneActive('lining-prep')) {
      return {
        name: 'Lining Preparation',
        description: 'Preparing uterine lining for transfer',
        color: 'text-green-600',
        icon: '🌱',
        tips: [
          'Continue medications as prescribed',
          'Lining should be ≥7mm for transfer',
          'Ask about lining quality at scan',
          'Drink water before scan if requested'
        ]
      };
    }
    
    // Phase 1: Preparation (Days 1-9)
    return {
      name: 'Cycle Preparation',
      description: 'Hormone preparation for frozen transfer',
      color: 'text-slate-600',
      icon: '📋',
      tips: [
        'Set medication reminders',
        'Track any side effects',
        'Keep medication diary',
        'Extra monitoring appointments expected'
      ]
    };
  }
  
  // IUI (Intrauterine Insemination) Phases
  if (normalizedType === 'iui') {
    // Phase 4: Testing (Day 28+)
    if (currentDay >= 28 || isMilestoneActive('beta-test')) {
      return {
        name: 'Testing Phase',
        description: 'Pregnancy blood test',
        color: 'text-purple-600',
        icon: '🔬',
        tips: [
          'Continue prescribed medications',
          'Have emotional support available',
          'Discuss next steps with clinic',
          'Results same day'
        ]
      };
    }
    
    // Phase 3: Two-Week Wait (Days 14-27)
    if (currentDay >= 14 || isMilestoneActive('iui-procedure')) {
      return {
        name: 'Two-Week Wait',
        description: 'Post-insemination waiting period',
        color: 'text-blue-600',
        icon: '⏳',
        tips: [
          'Can return to normal activities',
          'Light exercise recommended',
          'Stay relaxed and positive',
          'Avoid early testing'
        ]
      };
    }
    
    // Phase 2: Pre-Procedure (Days 12-13)
    if (currentDay >= 12 || isMilestoneActive('Follicle Tracking')) {
      return {
        name: 'Follicle Monitoring',
        description: 'Confirming follicle maturity',
        color: 'text-green-600',
        icon: '🔍',
        tips: [
          'Scans may be at short notice',
          'Keep phone available',
          'Flexible schedule helpful',
          'Results discussed same day'
        ]
      };
    }
    
    // Phase 1: Ovulation Induction (Days 3-11)
    return {
      name: 'Ovulation Induction',
      description: 'Medications to grow 1-2 follicles',
      color: 'text-pink-600',
      icon: '💊',
      tips: [
        'Record cycle days',
        'Follow clinic instructions carefully',
        'Monitor for side effects',
        'Similar to light IVF stimulation'
      ]
    };
  }
  
  // Egg Freezing Phases
  if (normalizedType === 'egg_freezing') {
    // Phase 5: Collection (Day 14+)
    if (currentDay >= 14 || isMilestoneActive('Egg Collection')) {
      return {
        name: 'Egg Collection',
        description: 'Egg retrieval and freezing procedure',
        color: 'text-orange-600',
        icon: '❄️',
        tips: [
          'Take the day off',
          'Someone must drive you home',
          'Heat pack for comfort',
          'Eggs frozen immediately after collection'
        ]
      };
    }
    
    // Phase 4: Pre-Collection (Days 12-13)
    if (currentDay >= 12 || isMilestoneActive('Trigger Injection')) {
      return {
        name: 'Trigger & Collection Prep',
        description: 'Final egg maturation',
        color: 'text-amber-600',
        icon: '💉',
        tips: [
          'Precise timing critical',
          'Set multiple alarms',
          'Collection 34-36 hours after',
          'Rest and hydrate'
        ]
      };
    }
    
    // Phase 3: Monitoring (Days 7-11)
    if (currentDay >= 7 || isMilestoneActive('Monitoring Scan')) {
      return {
        name: 'Monitoring Phase',
        description: 'Tracking follicle growth',
        color: 'text-blue-600',
        icon: '📊',
        tips: [
          'Regular scans and blood tests',
          'Medication dose may be adjusted',
          'Wear comfortable clothes',
          'Keep snacks for after bloods'
        ]
      };
    }
    
    // Phase 2: Stimulation (Days 3-6)
    if (currentDay >= 3 || isMilestoneActive('Stimulation Start')) {
      return {
        name: 'Ovarian Stimulation',
        description: 'Daily hormone injections',
        color: 'text-pink-600',
        icon: '💊',
        tips: [
          'Rotate injection sites',
          'Stay hydrated',
          'Light exercise helps',
          'Track how you feel'
        ]
      };
    }
    
    // Phase 1: Cycle Start (Days 1-2)
    return {
      name: 'Cycle Start',
      description: 'Beginning of treatment',
      color: 'text-slate-600',
      icon: '📅',
      tips: [
        'Mark exact period start time',
        'Call clinic if uncertain',
        'Prepare supplies',
        'Review calendar'
      ]
    };
  }
  
  // Donor Conception Phases
  if (normalizedType === 'donor_conception') {
    // Phase 4: Treatment (Day 45+)
    if (currentDay >= 45 || isMilestoneActive('Treatment Start')) {
      return {
        name: 'Treatment Underway',
        description: 'Following chosen treatment pathway',
        color: 'text-green-600',
        icon: '🌟',
        tips: [
          'Seek peer support',
          'Continue counselling if helpful',
          'Stay connected with support network',
          'Treatment specific to chosen pathway'
        ]
      };
    }
    
    // Phase 3: Matching (Days 30-44)
    if (currentDay >= 30 || isMilestoneActive('Donor Matching')) {
      return {
        name: 'Donor Matching',
        description: 'Reviewing and selecting donor',
        color: 'text-blue-600',
        icon: '🤝',
        tips: [
          'Consider physical characteristics',
          'Think about personality traits',
          'Discuss thoroughly with partner',
          'Take time to make decision'
        ]
      };
    }
    
    // Phase 2: Screening (Days 14-29)
    if (currentDay >= 14 || isMilestoneActive('Donor Screening')) {
      return {
        name: 'Screening & Legal',
        description: 'Donor screening and legal processes',
        color: 'text-amber-600',
        icon: '📋',
        tips: [
          'Ask about wait times',
          'Use time for emotional preparation',
          'Consider support groups',
          'Complete all paperwork'
        ]
      };
    }
    
    // Phase 1: Counselling (Days 1-13)
    return {
      name: 'Counselling Phase',
      description: 'Mandatory counselling and preparation',
      color: 'text-purple-600',
      icon: '💭',
      tips: [
        'Write questions in advance',
        'Be honest about concerns',
        'Take time to process',
        'Involves exploration of future implications'
      ]
    };
  }
  
  // Default fallback
  return {
    name: 'Active Cycle',
    description: 'Treatment in progress',
    color: 'text-slate-600',
    icon: '🔄',
    tips: [
      'Track all appointments and medications',
      'Keep notes on how you feel',
      'Stay connected with your clinic'
    ]
  };
}

// Extract symptoms from patient insights text
export function extractSymptoms(patientInsights: string): string[] {
  if (!patientInsights) return [];
  
  // Common symptom keywords to look for
  const symptomKeywords = [
    'bloating', 'bloated',
    'mood swings', 'mood swing',
    'headache', 'headaches',
    'nausea', 'nauseous',
    'fatigue', 'tired', 'tiredness',
    'cramping', 'cramps',
    'spotting', 'bleeding',
    'abdominal heaviness', 'abdominal pain',
    'breast tenderness', 'breast pain',
    'hot flashes', 'hot flush',
    'dizziness', 'dizzy',
    'constipation',
    'diarrhea', 'diarrhoea',
    'insomnia', 'sleep issues',
    'irritability', 'irritable',
    'anxiety', 'anxious',
    'depression', 'depressed',
    'back pain', 'backache',
    'joint pain',
    'swelling', 'swollen',
    'tenderness',
    'discomfort',
    'pain',
    'soreness', 'sore'
  ];
  
  const symptoms: string[] = [];
  const lowerText = patientInsights.toLowerCase();
  
  // Extract symptoms based on keywords
  symptomKeywords.forEach(keyword => {
    if (lowerText.includes(keyword)) {
      // Try to extract the full sentence or phrase containing the symptom
      const sentences = patientInsights.split(/[.,;]/);
      sentences.forEach(sentence => {
        const lowerSentence = sentence.toLowerCase();
        if (lowerSentence.includes(keyword) && !symptoms.includes(sentence.trim())) {
          // Clean up the sentence
          let symptomText = sentence.trim();
          // Remove leading words like "may", "might", "sometimes", "can"
          symptomText = symptomText.replace(/^(may|might|sometimes|can|could|will|would)\s+/i, '');
          // Capitalize first letter
          symptomText = symptomText.charAt(0).toUpperCase() + symptomText.slice(1);
          if (symptomText.length > 3) {
            symptoms.push(symptomText);
          }
        }
      });
    }
  });
  
  // If no symptoms found, try to extract common phrases
  if (symptoms.length === 0) {
    // Look for patterns like "mild X", "some X", "X possible"
    const patterns = [
      /(mild|some|slight|moderate|severe)\s+([a-z\s]+?)(?:\.|,|$)/gi,
      /([a-z\s]+?)\s+(?:possible|expected|common|normal)/gi
    ];
    
    patterns.forEach(pattern => {
      const matches = patientInsights.match(pattern);
      if (matches) {
        matches.forEach(match => {
          const cleaned = match.trim().replace(/^(may|might|sometimes|can|could|will|would)\s+/i, '');
          if (cleaned.length > 5 && cleaned.length < 100) {
            symptoms.push(cleaned.charAt(0).toUpperCase() + cleaned.slice(1));
          }
        });
      }
    });
  }
  
  // Remove duplicates and return
  return [...new Set(symptoms)].slice(0, 6); // Limit to 6 symptoms
}

export function getSuggestedSymptomsFromMilestone(milestone: Milestone | null | undefined): string[] {
  if (!milestone) return [];
  const sources = [
    milestone.patientInsights,
    milestone.medicalDetails,
    milestone.monitoringProcedures
  ].filter(Boolean) as string[];

  const allSymptoms = sources.flatMap((text) => extractSymptoms(text));
  return [...new Set(allSymptoms)].slice(0, 6);
}