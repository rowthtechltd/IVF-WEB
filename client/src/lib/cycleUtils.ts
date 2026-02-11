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
  summary?: string; // Milestone summary from Excel data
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
  ivf_fresh: { long: "IVF Cycle", short: "IVF cycle", duration: 28 },
  "ivf-fresh": { long: "IVF Cycle", short: "IVF cycle", duration: 28 },
  ivf_frozen: { long: "FET", short: "FET", duration: 21 },
  "ivf-frozen": { long: "FET", short: "FET", duration: 21 },
  fet: { long: "FET", short: "FET", duration: 21 },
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
  try {
    const response = await fetch('/api/cycles/templates', { cache: 'no-store' });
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
    'Lining Scan': 'monitoring'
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

// Get the latest milestone that is 'in-progress' or 'completed'
export function getLatestActiveMilestone(userMilestones: UserMilestone[]): UserMilestone | null {
  if (!userMilestones || userMilestones.length === 0) return null;

  // Filter milestones that are in-progress or completed
  const activeMilestones = userMilestones.filter(m =>
    m.status === 'in-progress' || m.status === 'completed'
  );

  console.log('[getLatestActiveMilestone] Total milestones:', userMilestones.length);
  console.log('[getLatestActiveMilestone] Active milestones:', activeMilestones.length);
  console.log('[getLatestActiveMilestone] All statuses:', userMilestones.map(m => m.status));

  if (activeMilestones.length === 0) return null;

  // Separate in-progress and completed milestones
  const inProgress = activeMilestones.filter(m => m.status === 'in-progress');
  const completed = activeMilestones.filter(m => m.status === 'completed');

  // Prioritize in-progress milestones - if any exist, return the most recent one
  if (inProgress.length > 0) {
    const sortedInProgress = inProgress.sort((a, b) => {
      const dateA = new Date(a.startDate || a.date || '').getTime();
      const dateB = new Date(b.startDate || b.date || '').getTime();
      return dateB - dateA; // Most recent first
    });
    return sortedInProgress[0];
  }

  // If no in-progress milestones, return the most recent completed one
  if (completed.length > 0) {
    const sortedCompleted = completed.sort((a, b) => {
      const dateA = new Date(a.startDate || a.date || '').getTime();
      const dateB = new Date(b.startDate || b.date || '').getTime();
      return dateB - dateA; // Most recent first
    });
    return sortedCompleted[0];
  }

  return null;
}

// Milestone details mapping from Excel (Column G - milestone_details)
interface MilestoneDetailsData {
  milestone_id: string;
  cycle_template_id: string;
  milestone_name: string;
  milestone_details: string;
}

const MILESTONE_DETAILS_DATA: MilestoneDetailsData[] = [
  { milestone_id: "IVF_DAY1_PERIOD", cycle_template_id: "IVF", milestone_name: "Cycle day 1", milestone_details: "Day 1 period marks the start of a new cycle." },
  { milestone_id: "IVF_BASELINE_BLOODS", cycle_template_id: "IVF", milestone_name: "Baseline blood test", milestone_details: "Blood test to check baseline hormones to prepare for stims." },
  { milestone_id: "IVF_STIMULATION_START", cycle_template_id: "IVF", milestone_name: "Stimulation injections start", milestone_details: "Start stimulation medication" },
  { milestone_id: "IVF_MONITORING_BLOODS", cycle_template_id: "IVF", milestone_name: "Monitoring blood test", milestone_details: "Blood test checks hormone levels to track stim medication and rising estradiol and LH." },
  { milestone_id: "IVF_MONITORING_SCAN", cycle_template_id: "IVF", milestone_name: "Monitoring ultrasound", milestone_details: "A transvaginal probe is used to measure follicle sizes, count developing eggs, and check endometrial thickness for optimal timing." },
  { milestone_id: "IVF_ANTAGONIST_START", cycle_template_id: "IVF", milestone_name: "Antagonist injections start", milestone_details: "Antagonist injections are introduced to block premature LH surges, preventing early ovulation while follicles continue maturing." },
  { milestone_id: "IVF_TRIGGER", cycle_template_id: "IVF", milestone_name: "Trigger injection", milestone_details: "Trigger injection ensures ovulation occurs at the right time." },
  { milestone_id: "IVF_EGG_RETRIEVAL", cycle_template_id: "IVF", milestone_name: "Egg retrieval", milestone_details: "Egg retrieval uses a needle guided by ultrasound to aspirate mature eggs from ovarian follicles under light sedation." },
  { milestone_id: "IVF_EMBRYO_TRANSFER", cycle_template_id: "IVF", milestone_name: "Embryo transfer", milestone_details: "Embryo is placed into your uterus." },
  { milestone_id: "IVF_EMBRYO_FREEZE", cycle_template_id: "IVF", milestone_name: "Embryos frozen", milestone_details: "Embryos are frozen using vitrification (flash-freezing with cryoprotectants) preserving them for future transfer." },
  { milestone_id: "IVF_PREGNANCY_TEST", cycle_template_id: "IVF", milestone_name: "Pregnancy blood test", milestone_details: "Checks hCG levels to see if the embryo implanted successfully." },
  { milestone_id: "IUI_DAY1_PERIOD", cycle_template_id: "IUI", milestone_name: "Cycle day 1", milestone_details: "Day 1 period marks the start of a new cycle." },
  { milestone_id: "IUI_BASELINE_BLOODS", cycle_template_id: "IUI", milestone_name: "Baseline blood test", milestone_details: "Blood checks hormone levels for timed insemination." },
  { milestone_id: "IUI_MONITORING_BLOODS", cycle_template_id: "IUI", milestone_name: "Monitoring blood test", milestone_details: "Blood test checks hormone levels." },
  { milestone_id: "IUI_MONITORING_SCAN", cycle_template_id: "IUI", milestone_name: "Monitoring ultrasound", milestone_details: "Ultrasound checks lining and follicle growth." },
  { milestone_id: "IUI_TRIGGER", cycle_template_id: "IUI", milestone_name: "Trigger injection", milestone_details: "Trigger injection ensures ovulation occurs at the right time." },
  { milestone_id: "IUI_INSEMINATION", cycle_template_id: "IUI", milestone_name: "Insemination (IUI)", milestone_details: "Prepared sperm is placed into uterus to meet egg." },
  { milestone_id: "IUI_PROGESTERONE_START", cycle_template_id: "IUI", milestone_name: "Medication starts", milestone_details: "Progesterone supports the uterine lining." },
  { milestone_id: "IUI_PREGNANCY_TEST", cycle_template_id: "IUI", milestone_name: "Pregnancy blood test", milestone_details: "Checks hCG levels to see if the embryo implanted successfully." },
  { milestone_id: "FET_DAY1_PERIOD", cycle_template_id: "FET", milestone_name: "Cycle day 1", milestone_details: "Day 1 period marks the start of a new cycle." },
  { milestone_id: "FET_MONITORING_BLOODS", cycle_template_id: "FET", milestone_name: "Monitoring blood test", milestone_details: "Blood test checks hormone levels." },
  { milestone_id: "FET_MONITORING_SCAN", cycle_template_id: "FET", milestone_name: "Monitoring ultrasound", milestone_details: "Ultrasound checks lining and follicle growth." },
  { milestone_id: "FET_LH_OV", cycle_template_id: "FET", milestone_name: "Ovulation detected", milestone_details: "Ovulation is detected and egg is released or triggered." },
  { milestone_id: "FET_TRIGGER", cycle_template_id: "FET", milestone_name: "Medication starts", milestone_details: "Progesterone supports the uterine lining." },
  { milestone_id: "FET_TRANSFER", cycle_template_id: "FET", milestone_name: "Embryo transfer", milestone_details: "Thawed embryo is placed into your uterus." },
  { milestone_id: "FET_PREGNANCY_TEST", cycle_template_id: "FET", milestone_name: "Pregnancy blood test", milestone_details: "Checks hCG levels to see if the embryo implanted successfully." },
  { milestone_id: "EGG_FREEZ_DAY1_PERIOD", cycle_template_id: "EGG_FREEZ", milestone_name: "Cycle day 1", milestone_details: "Day 1 period marks the start of a new cycle." },
  { milestone_id: "EGG_FREEZ_BASELINE_BLOODS", cycle_template_id: "EGG_FREEZ", milestone_name: "Baseline blood test", milestone_details: "Blood test to check baseline hormones to prepare for stims." },
  { milestone_id: "EGG_FREEZ_STIMULATION_START", cycle_template_id: "EGG_FREEZ", milestone_name: "Stimulation injections start", milestone_details: "Start stimulation medication" },
  { milestone_id: "EGG_FREEZ_MONITORING_BLOODS", cycle_template_id: "EGG_FREEZ", milestone_name: "Monitoring blood test", milestone_details: "Blood test checks hormone levels." },
  { milestone_id: "EGG_FREEZ_MONITORING_SCAN", cycle_template_id: "EGG_FREEZ", milestone_name: "Monitoring ultrasound", milestone_details: "A transvaginal probe is used to measure follicle sizes, count developing eggs, and check endometrial thickness for optimal timing." },
  { milestone_id: "EGG_FREEZ_ANTAGONIST_START", cycle_template_id: "EGG_FREEZ", milestone_name: "Antagonist injections start", milestone_details: "Antagonist injections are introduced to block premature LH surges, preventing early ovulation while follicles continue maturing." },
  { milestone_id: "EGG_FREEZ_TRIGGER", cycle_template_id: "EGG_FREEZ", milestone_name: "Trigger injection", milestone_details: "Trigger injection ensures ovulation occurs at the right time." },
  { milestone_id: "EGG_FREEZ_RETRIEVAL", cycle_template_id: "EGG_FREEZ", milestone_name: "Egg retrieval", milestone_details: "Egg retrieval uses a needle guided by ultrasound to aspirate mature eggs from ovarian follicles under light sedation." },
  { milestone_id: "EGG_FREEZ_EGG_FREEZE", cycle_template_id: "EGG_FREEZ", milestone_name: "Eggs frozen", milestone_details: "Eggs are safely frozen using vitrification (flash-freezing with cryoprotectants) preserving them for future use." },
];

// Get milestone summary/details by milestone ID, type, or title
export function getMilestoneSummary(
  cycleType: string,
  milestoneType?: string,
  milestoneTitle?: string,
  milestoneId?: string
): string | null {
  const normalizedCycleType = cycleType.toUpperCase().replace(/-/g, '_');

  // Map cycle type
  let cycleTemplateId = normalizedCycleType;
  if (normalizedCycleType === 'IVF_FRESH' || normalizedCycleType === 'IVF') {
    cycleTemplateId = 'IVF';
  } else if (normalizedCycleType === 'IVF_FROZEN' || normalizedCycleType === 'FET') {
    cycleTemplateId = 'FET';
  } else if (normalizedCycleType === 'EGG_FREEZING' || normalizedCycleType === 'EGG_FREEZ') {
    cycleTemplateId = 'EGG_FREEZ';
  } else if (normalizedCycleType === 'IUI') {
    cycleTemplateId = 'IUI';
  }

  if (milestoneType) {
    const normalize = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '').trim();
    const normalizedType = normalize(milestoneType);
    if (['medicationstart', 'medicationstarts'].includes(normalizedType)) {
      if (cycleTemplateId === 'IVF' || cycleTemplateId === 'EGG_FREEZ') {
        return "Start stimulation medication";
      }
      return "Progesterone supports the uterine lining.";
    }
    if (['ovulationdetected'].includes(normalizedType)) {
      return "Ovulation is detected and egg is released or triggered.";
    }
    if (['triggerinjection', 'triggershot'].includes(normalizedType)) {
      return "Trigger injection ensures ovulation occurs at the right time.";
    }
    if (['inseminationiui', 'iuiinsemination'].includes(normalizedType)) {
      return "Prepared sperm is placed into uterus to meet egg.";
    }
    if (['eggsfrozen', 'eggfrozen'].includes(normalizedType)) {
      return "Eggs are safely frozen using vitrification (flash-freezing with cryoprotectants) preserving them for future use.";
    }
  }

  // Try to find by milestone ID first (most reliable)
  if (milestoneId) {
    const normalizedId = milestoneId.toUpperCase().replace(/-/g, '_');
    const match = MILESTONE_DETAILS_DATA.find(
      m => m.milestone_id === normalizedId && m.cycle_template_id === cycleTemplateId
    );
    if (match) return match.milestone_details;
  }

  // Try to find by milestone name/title
  if (milestoneTitle) {
    const normalize = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '').trim();
    const normalizedTitle = normalize(milestoneTitle);

    const match = MILESTONE_DETAILS_DATA.find(m => {
      if (m.cycle_template_id !== cycleTemplateId) return false;
      const normalizedName = normalize(m.milestone_name);
      return normalizedName === normalizedTitle ||
        normalizedName.includes(normalizedTitle) ||
        normalizedTitle.includes(normalizedName);
    });
    if (match) return match.milestone_details;
  }

  // Try to find by milestone type
  if (milestoneType) {
    const normalize = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '').trim();
    const normalizedType = normalize(milestoneType);

    // Map common milestone types to milestone IDs
    const typeToIdMap: { [key: string]: string[] } = {
      'cyclestart': [`${cycleTemplateId}_DAY1_PERIOD`],
      'cycle-start': [`${cycleTemplateId}_DAY1_PERIOD`],
      'menstrualcyclestart': [`${cycleTemplateId}_DAY1_PERIOD`],
      'baselinebloods': [`${cycleTemplateId}_BASELINE_BLOODS`],
      'baseline-blood-test': [`${cycleTemplateId}_BASELINE_BLOODS`],
      'stimulationstart': [`${cycleTemplateId}_STIMULATION_START`],
      'stimulation-start': [`${cycleTemplateId}_STIMULATION_START`],
      'monitoringbloods': [`${cycleTemplateId}_MONITORING_BLOODS`],
      'monitoring-blood-test': [`${cycleTemplateId}_MONITORING_BLOODS`],
      'monitoringscan': [`${cycleTemplateId}_MONITORING_SCAN`],
      'monitoring-ultrasound': [`${cycleTemplateId}_MONITORING_SCAN`],
      'antagoniststart': [`${cycleTemplateId}_ANTAGONIST_START`],
      'antagonist-start': [`${cycleTemplateId}_ANTAGONIST_START`],
      'trigger': [`${cycleTemplateId}_TRIGGER`],
      'triggershot': [`${cycleTemplateId}_TRIGGER`],
      'trigger-shot': [`${cycleTemplateId}_TRIGGER`],
      'eggretrieval': [`${cycleTemplateId}_EGG_RETRIEVAL`, `${cycleTemplateId}_RETRIEVAL`],
      'egg-collection': [`${cycleTemplateId}_EGG_RETRIEVAL`, `${cycleTemplateId}_RETRIEVAL`],
      'embryotransfer': [`${cycleTemplateId}_EMBRYO_TRANSFER`, `${cycleTemplateId}_TRANSFER`],
      'embryo-transfer': [`${cycleTemplateId}_EMBRYO_TRANSFER`, `${cycleTemplateId}_TRANSFER`],
      'embryofreeze': [`${cycleTemplateId}_EMBRYO_FREEZE`],
      'embryo-freeze': [`${cycleTemplateId}_EMBRYO_FREEZE`],
      'pregnancytest': [`${cycleTemplateId}_PREGNANCY_TEST`],
      'pregnancy-blood-test': [`${cycleTemplateId}_PREGNANCY_TEST`],
      'betatest': [`${cycleTemplateId}_PREGNANCY_TEST`],
      'beta-test': [`${cycleTemplateId}_PREGNANCY_TEST`],
      'insemination': [`${cycleTemplateId}_INSEMINATION`],
      'iui': [`${cycleTemplateId}_INSEMINATION`],
      'progesteronestart': [`${cycleTemplateId}_PROGESTERONE_START`],
      'progesterone-start': [`${cycleTemplateId}_PROGESTERONE_START`],
      'ovulation': [`${cycleTemplateId}_LH_OV`],
      'eggfreeze': [`${cycleTemplateId}_EGG_FREEZE`],
      'egg-freeze': [`${cycleTemplateId}_EGG_FREEZE`],
    };

    const possibleIds = typeToIdMap[normalizedType] || [];
    for (const id of possibleIds) {
      const match = MILESTONE_DETAILS_DATA.find(
        m => m.milestone_id === id && m.cycle_template_id === cycleTemplateId
      );
      if (match) return match.milestone_details;
    }
  }

  return null;
}

// Stage data mapping from Excel
interface StageData {
  stage_id: string;
  cycle_template_id: string;
  stage_name: string;
  start_milestone_id: string;
  expected_date: number;
  end_milestone_id: string;
  expected_date2: number;
  ui_priority: number;
  details: string;
}

export interface StageReferenceData {
  stageId: string;
  cycleTemplateId: string;
  stageName: string;
  startMilestoneId: string;
  expectedDate: number | null;
  endMilestoneId: string;
  expectedDate2: number | null;
  uiPriority: number | null;
  details: string;
}

const STAGE_DATA: StageData[] = [
  { stage_id: "EGG_FREEZ_FOLLICULAR", cycle_template_id: "EGG_FREEZ", stage_name: "Follicular Phase", start_milestone_id: "EGG_FREEZ_DAY1_PERIOD", expected_date: 1, end_milestone_id: "EGG_FREEZ_BASELINE_BLOODS", expected_date2: 2, ui_priority: 1, details: "Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common" },
  { stage_id: "EGG_FREEZ_STIMULATION", cycle_template_id: "EGG_FREEZ", stage_name: "Stimulation Phase", start_milestone_id: "EGG_FREEZ_STIMULATION_START", expected_date: 3, end_milestone_id: "EGG_FREEZ_MONITORING_SCAN", expected_date2: 5, ui_priority: 2, details: "FSH/LH injections stimulate follicles\nBloating, tenderness, fatigue possible\nMonitor scans, track symptoms" },
  { stage_id: "EGG_FREEZ_ANTAGONIST", cycle_template_id: "EGG_FREEZ", stage_name: "Antagonist Phase", start_milestone_id: "EGG_FREEZ_ANTAGONIST_START", expected_date: 6, end_milestone_id: "EGG_FREEZ_TRIGGER", expected_date2: 7, ui_priority: 3, details: "Follicles grow, LH suppressed\nBloating, tenderness, mood swings\nFollow injection schedule" },
  { stage_id: "EGG_FREEZ_RETRIEVAL", cycle_template_id: "EGG_FREEZ", stage_name: "Retrieval Phase", start_milestone_id: "EGG_FREEZ_RETRIEVAL", expected_date: 8, end_milestone_id: "EGG_FREEZ_EGG_FREEZE", expected_date2: 9, ui_priority: 4, details: "Eggs retrieved and progesterone rises\nGroggy, bloating, cramps, nausea\nRest, hydrate, and avoid heavy lifting" },
  { stage_id: "FET_FOLLICULAR", cycle_template_id: "FET", stage_name: "Follicular Phase", start_milestone_id: "FET_DAY1_PERIOD", expected_date: 1, end_milestone_id: "FET_MONITORING_SCAN", expected_date2: 3, ui_priority: 1, details: "Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common" },
  { stage_id: "FET_OVULATION", cycle_template_id: "FET", stage_name: "Ovulation Phase", start_milestone_id: "FET_LH_OV", expected_date: 4, end_milestone_id: "FET_TRIGGER", expected_date2: 5, ui_priority: 2, details: "LH rises and egg release triggered\nMild twinges, spotting, bloating\nEat antioxidant-rich foods" },
  { stage_id: "FET_LUTEAL", cycle_template_id: "FET", stage_name: "Luteal Phase", start_milestone_id: "FET_PROGESTERONE_START", expected_date: 6, end_milestone_id: "FET_TRANSFER", expected_date2: 7, ui_priority: 3, details: "Progesterone rises, supports lining\nFatigue, bloating, breast tenderness\nGentle exercise, magnesium-rich foods" },
  { stage_id: "FET_WAIT", cycle_template_id: "FET", stage_name: "Two-Week Wait", start_milestone_id: "FET_TRANSFER", expected_date: 7, end_milestone_id: "FET_PREGNANCY_TEST", expected_date2: 8, ui_priority: 4, details: "Bloating, cramps, fatigue common\nGentle walks, rest, hydrate and avoid heavy lifting" },
  { stage_id: "IUI_FOLLICULAR", cycle_template_id: "IUI", stage_name: "Follicular Phase", start_milestone_id: "IUI_DAY1_PERIOD", expected_date: 1, end_milestone_id: "IUI_MONITORING_SCAN", expected_date2: 4, ui_priority: 1, details: "Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common" },
  { stage_id: "IUI_OVULATION", cycle_template_id: "IUI", stage_name: "Ovulation Phase", start_milestone_id: "IUI_TRIGGER", expected_date: 5, end_milestone_id: "IUI_INSEMINATION", expected_date2: 6, ui_priority: 2, details: "LH rises and egg release triggered\nMild twinges, spotting, bloating\nEat antioxidant-rich foods" },
  { stage_id: "IUI_LUTEAL", cycle_template_id: "IUI", stage_name: "Luteal Phase", start_milestone_id: "IUI_PROGESTERONE_START", expected_date: 7, end_milestone_id: "IUI_PREGNANCY_TEST", expected_date2: 8, ui_priority: 3, details: "Progesterone rises, supports lining\nFatigue, bloating, breast tenderness\nGentle exercise, magnesium-rich foods" },
  { stage_id: "IUI_WAIT", cycle_template_id: "IUI", stage_name: "Two-Week Wait", start_milestone_id: "IUI_INSEMINATION", expected_date: 6, end_milestone_id: "IUI_PREGNANCY_TEST", expected_date2: 8, ui_priority: 4, details: "Bloating, cramps, fatigue common\nGentle walks, rest, hydrate\nMagnesium-rich foods, avoid heavy lifting" },
  { stage_id: "IVF_STIMULATION", cycle_template_id: "IVF", stage_name: "Stimulation Phase", start_milestone_id: "IVF_STIMULATION_START", expected_date: 3, end_milestone_id: "IVF_MONITORING_SCAN", expected_date2: 5, ui_priority: 1, details: "FSH/LH injections stimulate follicles\nBloating, tenderness, fatigue possible\nMonitor scans, track symptoms" },
  { stage_id: "IVF_ANTAGONIST", cycle_template_id: "IVF", stage_name: "Antagonist Phase", start_milestone_id: "IVF_ANTAGONIST_START", expected_date: 6, end_milestone_id: "IVF_TRIGGER", expected_date2: 7, ui_priority: 2, details: "Follicles grow, LH suppressed\nBloating, tenderness, mood swings\nFollow injection schedule" },
  { stage_id: "IVF_RETRIEVAL", cycle_template_id: "IVF", stage_name: "Retrieval Phase", start_milestone_id: "IVF_EGG_RETRIEVAL", expected_date: 8, end_milestone_id: "IVF_EMBRYO_TRANSFER", expected_date2: 9, ui_priority: 3, details: "Eggs retrieved and progesterone rises\nGroggy, bloating, cramps, nausea\nRest, hydrate, and avoid heavy lifting" },
  { stage_id: "IVF_TRANSFER", cycle_template_id: "IVF", stage_name: "Transfer Phase", start_milestone_id: "IVF_EMBRYO_TRANSFER", expected_date: 9, end_milestone_id: "IVF_PREGNANCY_TEST", expected_date2: 11, ui_priority: 4, details: "Prioritise gentle movement and reduce stress\nMagnesium-rich foods, stay hydrated" },
];

const MILESTONE_ID_MAPPINGS: { [key: string]: string[] } = {
  // IVF milestones
  'stimulationstart': ['IVF_STIMULATION_START', 'EGG_FREEZ_STIMULATION_START'],
  'stimulation': ['IVF_STIMULATION_START', 'EGG_FREEZ_STIMULATION_START'],
  'monitoring': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
  'monitoringscan': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
  'scan': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
  'antagonist': ['IVF_ANTAGONIST_START', 'EGG_FREEZ_ANTAGONIST_START'],
  'antagoniststart': ['IVF_ANTAGONIST_START', 'EGG_FREEZ_ANTAGONIST_START'],
  'trigger': ['IVF_TRIGGER', 'EGG_FREEZ_TRIGGER', 'FET_TRIGGER', 'IUI_TRIGGER'],
  'triggershot': ['IVF_TRIGGER', 'EGG_FREEZ_TRIGGER', 'FET_TRIGGER', 'IUI_TRIGGER'],
  'eggcollection': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
  'eggretrieval': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
  'retrieval': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
  'embryotransfer': ['IVF_EMBRYO_TRANSFER', 'FET_TRANSFER'],
  'transfer': ['IVF_EMBRYO_TRANSFER', 'FET_TRANSFER'],
  'frozentransfer': ['FET_TRANSFER'],
  'pregnancytest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
  'betatest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
  'pregnancybloodtest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
  // FET milestones
  'day1': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD', 'IVF_STIMULATION_START'],
  'period': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
  'menstrualcyclestart': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
  'cyclestart': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD', 'IVF_STIMULATION_START'],
  'menstrual': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
  'lh': ['FET_LH_OV'],
  'ovulation': ['FET_LH_OV', 'IUI_TRIGGER'],
  'progesterone': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
  'progesteronestart': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
  'luteal': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
  // IUI milestones
  'insemination': ['IUI_INSEMINATION'],
  'iui': ['IUI_INSEMINATION'],
  'iuiinsemination': ['IUI_INSEMINATION'],
  // Egg freezing
  'baseline': ['EGG_FREEZ_BASELINE_BLOODS'],
  'baselinebloods': ['EGG_FREEZ_BASELINE_BLOODS'],
  'eggfreeze': ['EGG_FREEZ_EGG_FREEZE'],
  'eggfreezing': ['EGG_FREEZ_EGG_FREEZE'],
};

// Map milestone type/title to milestone ID for stage lookup
function mapMilestoneToStageId(milestoneType: string, milestoneTitle: string, cycleType: string): string | null {
  const normalizedType = milestoneType.toLowerCase().replace(/[-\s_]/g, '_');
  const normalizedTitle = milestoneTitle.toLowerCase().replace(/[-\s_]/g, '_');
  const normalizedCycleType = cycleType.toUpperCase().replace(/-/g, '_');

  // Map cycle type
  let cycleTemplateId = normalizedCycleType;
  if (normalizedCycleType === 'IVF_FRESH' || normalizedCycleType === 'IVF') {
    cycleTemplateId = 'IVF';
  } else if (normalizedCycleType === 'IVF_FROZEN' || normalizedCycleType === 'FET') {
    cycleTemplateId = 'FET';
  } else if (normalizedCycleType === 'EGG_FREEZING' || normalizedCycleType === 'EGG_FREEZ') {
    cycleTemplateId = 'EGG_FREEZ';
  } else if (normalizedCycleType === 'IUI') {
    cycleTemplateId = 'IUI';
  }

  // Create mapping from common milestone names to stage milestone IDs
  const milestoneMappings: { [key: string]: string[] } = {
    // IVF milestones
    'stimulationstart': ['IVF_STIMULATION_START', 'EGG_FREEZ_STIMULATION_START'],
    'stimulation': ['IVF_STIMULATION_START', 'EGG_FREEZ_STIMULATION_START'],
    'monitoring': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
    'monitoringscan': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
    'scan': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
    'antagonist': ['IVF_ANTAGONIST_START', 'EGG_FREEZ_ANTAGONIST_START'],
    'antagoniststart': ['IVF_ANTAGONIST_START', 'EGG_FREEZ_ANTAGONIST_START'],
    'trigger': ['IVF_TRIGGER', 'EGG_FREEZ_TRIGGER', 'FET_TRIGGER', 'IUI_TRIGGER'],
    'triggershot': ['IVF_TRIGGER', 'EGG_FREEZ_TRIGGER', 'FET_TRIGGER', 'IUI_TRIGGER'],
    'eggcollection': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
    'eggretrieval': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
    'retrieval': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
    'embryotransfer': ['IVF_EMBRYO_TRANSFER', 'FET_TRANSFER'],
    'transfer': ['IVF_EMBRYO_TRANSFER', 'FET_TRANSFER'],
    'frozentransfer': ['FET_TRANSFER'],
    'pregnancytest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
    'betatest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
    'pregnancybloodtest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
    // FET milestones
    'day1': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD', 'IVF_STIMULATION_START'],
    'period': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
    'menstrualcyclestart': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
    'cyclestart': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD', 'IVF_STIMULATION_START'],
    'menstrual': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
    'lh': ['FET_LH_OV'],
    'ovulation': ['FET_LH_OV', 'IUI_TRIGGER'],
    'progesterone': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
    'progesteronestart': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
    'luteal': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
    // IUI milestones
    'insemination': ['IUI_INSEMINATION'],
    'iui': ['IUI_INSEMINATION'],
    'iuiinsemination': ['IUI_INSEMINATION'],
    // Egg freezing
    'baseline': ['EGG_FREEZ_BASELINE_BLOODS'],
    'baselinebloods': ['EGG_FREEZ_BASELINE_BLOODS'],
    'eggfreeze': ['EGG_FREEZ_EGG_FREEZE'],
    'eggfreezing': ['EGG_FREEZ_EGG_FREEZE'],
  };

  const normalizeKey = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '');

  const findStageId = (searchKey: string): string | null => {
    if (!searchKey) return null;
    const possibleIds = milestoneMappings[searchKey] || [];

    const filteredIds = possibleIds.filter(id => {
      if (cycleTemplateId === 'IVF' && id.startsWith('IVF_')) return true;
      if (cycleTemplateId === 'FET' && id.startsWith('FET_')) return true;
      if (cycleTemplateId === 'IUI' && id.startsWith('IUI_')) return true;
      if (cycleTemplateId === 'EGG_FREEZ' && id.startsWith('EGG_FREEZ_')) return true;
      return false;
    });

    for (const stage of STAGE_DATA) {
      if (stage.cycle_template_id !== cycleTemplateId) continue;
      if (filteredIds.includes(stage.start_milestone_id)) {
        return stage.stage_id;
      }
    }

    for (const stage of STAGE_DATA) {
      if (stage.cycle_template_id !== cycleTemplateId) continue;
      if (filteredIds.includes(stage.end_milestone_id)) {
        return stage.stage_id;
      }
    }

    const normalizeId = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '');
    for (const stage of STAGE_DATA) {
      if (stage.cycle_template_id !== cycleTemplateId) continue;
      const startIdNormalized = normalizeId(stage.start_milestone_id);
      const endIdNormalized = normalizeId(stage.end_milestone_id);
      if (startIdNormalized.includes(searchKey) || endIdNormalized.includes(searchKey) ||
        searchKey.includes(startIdNormalized) || searchKey.includes(endIdNormalized)) {
        return stage.stage_id;
      }
    }

    return null;
  };

  const stageIdFromType = findStageId(normalizeKey(normalizedType));
  if (stageIdFromType) return stageIdFromType;

  return findStageId(normalizeKey(normalizedTitle));
}

function mapMilestoneToStageIdFromData(
  stageData: StageReferenceData[],
  milestoneType: string,
  milestoneTitle: string,
  cycleType: string
): string | null {
  const normalizedType = milestoneType.toLowerCase().replace(/[-\s_]/g, '_');
  const normalizedTitle = milestoneTitle.toLowerCase().replace(/[-\s_]/g, '_');
  const normalizedCycleType = cycleType.toUpperCase().replace(/-/g, '_');

  let cycleTemplateId = normalizedCycleType;
  if (normalizedCycleType === 'IVF_FRESH' || normalizedCycleType === 'IVF') {
    cycleTemplateId = 'IVF';
  } else if (normalizedCycleType === 'IVF_FROZEN' || normalizedCycleType === 'FET') {
    cycleTemplateId = 'FET';
  } else if (normalizedCycleType === 'EGG_FREEZING' || normalizedCycleType === 'EGG_FREEZ') {
    cycleTemplateId = 'EGG_FREEZ';
  } else if (normalizedCycleType === 'IUI') {
    cycleTemplateId = 'IUI';
  }

  const milestoneMappings: { [key: string]: string[] } = {
    'stimulationstart': ['IVF_STIMULATION_START', 'EGG_FREEZ_STIMULATION_START'],
    'stimulation': ['IVF_STIMULATION_START', 'EGG_FREEZ_STIMULATION_START'],
    'monitoring': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
    'monitoringscan': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
    'scan': ['IVF_MONITORING_SCAN', 'EGG_FREEZ_MONITORING_SCAN', 'FET_MONITORING_SCAN', 'IUI_MONITORING_SCAN'],
    'antagonist': ['IVF_ANTAGONIST_START', 'EGG_FREEZ_ANTAGONIST_START'],
    'antagoniststart': ['IVF_ANTAGONIST_START', 'EGG_FREEZ_ANTAGONIST_START'],
    'antagonistinjectionsstart': ['IVF_ANTAGONIST_START', 'EGG_FREEZ_ANTAGONIST_START'],
    'trigger': ['IVF_TRIGGER', 'EGG_FREEZ_TRIGGER', 'FET_TRIGGER', 'IUI_TRIGGER'],
    'triggershot': ['IVF_TRIGGER', 'EGG_FREEZ_TRIGGER', 'FET_TRIGGER', 'IUI_TRIGGER'],
    'eggcollection': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
    'eggretrieval': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
    'retrieval': ['IVF_EGG_RETRIEVAL', 'EGG_FREEZ_RETRIEVAL'],
    'embryotransfer': ['IVF_EMBRYO_TRANSFER', 'FET_TRANSFER'],
    'transfer': ['IVF_EMBRYO_TRANSFER', 'FET_TRANSFER'],
    'frozentransfer': ['FET_TRANSFER'],
    'embryofreeze': ['IVF_EMBRYO_FREEZE'],
    'embryosfrozen': ['IVF_EMBRYO_FREEZE'],
    'pregnancytest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
    'betatest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
    'pregnancybloodtest': ['IVF_PREGNANCY_TEST', 'FET_PREGNANCY_TEST', 'IUI_PREGNANCY_TEST'],
    'day1': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD', 'IVF_STIMULATION_START'],
    'period': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
    'menstrualcyclestart': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
    'cyclestart': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD', 'IVF_STIMULATION_START'],
    'menstrual': ['FET_DAY1_PERIOD', 'IUI_DAY1_PERIOD', 'EGG_FREEZ_DAY1_PERIOD'],
    'lh': ['FET_LH_OV'],
    'ovulation': ['FET_LH_OV', 'IUI_TRIGGER'],
    'ovulationdetected': ['FET_LH_OV'],
    'progesterone': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
    'progesteronestart': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
    'luteal': ['FET_PROGESTERONE_START', 'IUI_PROGESTERONE_START'],
    'insemination': ['IUI_INSEMINATION'],
    'iui': ['IUI_INSEMINATION'],
    'iuiinsemination': ['IUI_INSEMINATION'],
    'baseline': ['IVF_BASELINE_BLOODS', 'EGG_FREEZ_BASELINE_BLOODS', 'IUI_BASELINE_BLOODS'],
    'baselinebloods': ['IVF_BASELINE_BLOODS', 'EGG_FREEZ_BASELINE_BLOODS', 'IUI_BASELINE_BLOODS'],
    'baselinebloodtest': ['IVF_BASELINE_BLOODS', 'EGG_FREEZ_BASELINE_BLOODS', 'IUI_BASELINE_BLOODS'],
    'eggfreeze': ['EGG_FREEZ_EGG_FREEZE'],
    'eggfreezing': ['EGG_FREEZ_EGG_FREEZE'],
  };

  const normalizeKey = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '');

  const findStageId = (searchKey: string): string | null => {
    if (!searchKey) return null;
    const possibleIds = milestoneMappings[searchKey] || [];

    const filteredIds = possibleIds.filter(id => {
      if (cycleTemplateId === 'IVF' && id.startsWith('IVF_')) return true;
      if (cycleTemplateId === 'FET' && id.startsWith('FET_')) return true;
      if (cycleTemplateId === 'IUI' && id.startsWith('IUI_')) return true;
      if (cycleTemplateId === 'EGG_FREEZ' && id.startsWith('EGG_FREEZ_')) return true;
      return false;
    });

    for (const stage of stageData) {
      if (stage.cycleTemplateId !== cycleTemplateId) continue;
      if (filteredIds.includes(stage.startMilestoneId)) {
        return stage.stageId;
      }
    }

    for (const stage of stageData) {
      if (stage.cycleTemplateId !== cycleTemplateId) continue;
      if (filteredIds.includes(stage.endMilestoneId)) {
        return stage.stageId;
      }
    }

    const normalizeId = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '');
    for (const stage of stageData) {
      if (stage.cycleTemplateId !== cycleTemplateId) continue;
      const startIdNormalized = normalizeId(stage.startMilestoneId);
      const endIdNormalized = normalizeId(stage.endMilestoneId);
      if (startIdNormalized.includes(searchKey) || endIdNormalized.includes(searchKey) ||
        searchKey.includes(startIdNormalized) || searchKey.includes(endIdNormalized)) {
        return stage.stageId;
      }
    }

    return null;
  };

  const stageIdFromType = findStageId(normalizeKey(normalizedType));
  if (stageIdFromType) return stageIdFromType;

  return findStageId(normalizeKey(normalizedTitle));
}

function resolveCycleTemplateId(cycleType: string): string {
  const normalizedCycleType = cycleType.toUpperCase().replace(/-/g, '_');
  if (normalizedCycleType === 'IVF_FRESH' || normalizedCycleType === 'IVF') {
    return 'IVF';
  }
  if (normalizedCycleType === 'IVF_FROZEN' || normalizedCycleType === 'FET') {
    return 'FET';
  }
  if (normalizedCycleType === 'EGG_FREEZING' || normalizedCycleType === 'EGG_FREEZ') {
    return 'EGG_FREEZ';
  }
  if (normalizedCycleType === 'IUI') {
    return 'IUI';
  }
  return normalizedCycleType;
}

function mapMilestoneToTemplateId(
  milestoneType: string,
  milestoneTitle: string,
  cycleType: string
): string | null {
  const cycleTemplateId = resolveCycleTemplateId(cycleType);
  const normalizeKey = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '');

  const findMilestoneId = (searchKey: string): string | null => {
    if (!searchKey) return null;
    const possibleIds = MILESTONE_ID_MAPPINGS[searchKey] || [];
    const filteredIds = possibleIds.filter(id => {
      if (cycleTemplateId === 'IVF' && id.startsWith('IVF_')) return true;
      if (cycleTemplateId === 'FET' && id.startsWith('FET_')) return true;
      if (cycleTemplateId === 'IUI' && id.startsWith('IUI_')) return true;
      if (cycleTemplateId === 'EGG_FREEZ' && id.startsWith('EGG_FREEZ_')) return true;
      return false;
    });
    return filteredIds[0] || null;
  };

  return (
    findMilestoneId(normalizeKey(milestoneType)) ||
    findMilestoneId(normalizeKey(milestoneTitle))
  );
}

function toDayKey(value?: string | Date): number | null {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return Date.UTC(value.getFullYear(), value.getMonth(), value.getDate()) / MS_IN_DAY;
  }

  const stringValue = String(value);
  const match = stringValue.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return Date.UTC(year, month, day) / MS_IN_DAY;
  }

  const parsed = new Date(stringValue);
  if (Number.isNaN(parsed.getTime())) return null;
  return Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()) / MS_IN_DAY;
}

// Get stage details for a milestone
export function getStageDetails(cycleType: string, milestoneType: string, milestoneTitle: string, cycleDay?: number): string | null {
  const stageInfo = getStageInfo(cycleType, milestoneType, milestoneTitle, cycleDay);
  return stageInfo?.details ?? null;
}

export function getStageInfo(
  cycleType: string,
  milestoneType: string,
  milestoneTitle: string,
  cycleDay?: number
): { name: string; details: string } | null {
  return getStageInfoFromData(
    STAGE_DATA.map((stage) => ({
      stageId: stage.stage_id,
      cycleTemplateId: stage.cycle_template_id,
      stageName: stage.stage_name,
      startMilestoneId: stage.start_milestone_id,
      expectedDate: stage.expected_date,
      endMilestoneId: stage.end_milestone_id,
      expectedDate2: stage.expected_date2,
      uiPriority: stage.ui_priority,
      details: stage.details,
    })),
    cycleType,
    milestoneType,
    milestoneTitle,
    cycleDay,
  );
}

export function getStageInfoFromData(
  stageData: StageReferenceData[],
  cycleType: string,
  milestoneType: string,
  milestoneTitle: string,
  cycleDay?: number
): { name: string; details: string } | null {
  const cycleTemplateId = resolveCycleTemplateId(cycleType);

  // Try to find stage by milestone ID
  const stageId = mapMilestoneToStageIdFromData(
    stageData,
    milestoneType,
    milestoneTitle,
    cycleType,
  );
  if (stageId) {
    const stage = stageData.find(s => s.stageId === stageId);
    if (stage) return { name: stage.stageName, details: stage.details };
  }

  // Fallback: try to find stage by cycle day
  if (cycleDay !== undefined) {
    const matchingStages = stageData.filter(s =>
      s.cycleTemplateId === cycleTemplateId &&
      cycleDay >= (s.expectedDate ?? 0) &&
      (cycleDay <= (s.expectedDate2 ?? 0) || !s.expectedDate2)
    );

    if (matchingStages.length > 0) {
      // Return the most advanced stage when ranges overlap
      const sorted = matchingStages.sort((a, b) => {
        const priorityDiff = (b.uiPriority ?? 0) - (a.uiPriority ?? 0);
        if (priorityDiff !== 0) return priorityDiff;
        return (b.expectedDate ?? 0) - (a.expectedDate ?? 0);
      });
      return { name: sorted[0].stageName, details: sorted[0].details };
    }

    // Special handling for early days (Day 1-2) of IVF cycles
    // IVF doesn't have a stage for Day 1-2, so use Stimulation phase details
    if (cycleTemplateId === 'IVF' && cycleDay >= 1 && cycleDay < 3) {
      const stimulationStage = stageData.find(s =>
        s.cycleTemplateId === 'IVF' && s.stageId === 'IVF_STIMULATION'
      );
      if (stimulationStage) {
        return { name: stimulationStage.stageName, details: stimulationStage.details };
      }
    }
  }

  return null;
}

export function getStageInfoFromMilestones(
  stageData: StageReferenceData[] | null,
  cycleType: string,
  milestones: Array<{
    type: string;
    title: string;
    date?: string;
    startDate?: string;
    endDate?: string;
  }> = [],
  referenceDate: Date = new Date(),
): { name: string; details: string } | null {
  if (!cycleType || milestones.length === 0) return null;

  const data =
    stageData && stageData.length > 0
      ? stageData
      : STAGE_DATA.map((stage) => ({
        stageId: stage.stage_id,
        cycleTemplateId: stage.cycle_template_id,
        stageName: stage.stage_name,
        startMilestoneId: stage.start_milestone_id,
        expectedDate: stage.expected_date,
        endMilestoneId: stage.end_milestone_id,
        expectedDate2: stage.expected_date2,
        uiPriority: stage.ui_priority,
        details: stage.details,
      }));

  const cycleTemplateId = resolveCycleTemplateId(cycleType);
  const referenceKey = toDayKey(referenceDate);
  if (referenceKey === null) return null;

  const milestoneDayById = new Map<string, number>();
  for (const milestone of milestones) {
    const milestoneId = mapMilestoneToTemplateId(milestone.type, milestone.title, cycleType);
    if (!milestoneId) continue;

    const dayKey = toDayKey(milestone.startDate || milestone.date || milestone.endDate);
    if (dayKey === null) continue;

    const existing = milestoneDayById.get(milestoneId);
    if (existing === undefined || dayKey < existing) {
      milestoneDayById.set(milestoneId, dayKey);
    }
  }

  const candidates = data.filter((stage) => {
    if (stage.cycleTemplateId !== cycleTemplateId) return false;
    const startDay = milestoneDayById.get(stage.startMilestoneId);
    const endDay = milestoneDayById.get(stage.endMilestoneId);

    if (startDay === undefined && endDay === undefined) {
      return false;
    }

    if (startDay !== undefined && endDay !== undefined) {
      return referenceKey >= startDay && referenceKey <= endDay;
    }

    if (startDay !== undefined) {
      return referenceKey >= startDay;
    }

    return referenceKey <= (endDay as number);
  });

  if (!candidates.length) return null;

  const sorted = candidates.sort((a, b) => {
    const priorityDiff = (b.uiPriority ?? 0) - (a.uiPriority ?? 0);
    if (priorityDiff !== 0) return priorityDiff;
    return (b.expectedDate ?? 0) - (a.expectedDate ?? 0);
  });

  return { name: sorted[0].stageName, details: sorted[0].details };
}

// Get milestone template by milestone type/name
export async function getMilestoneByType(
  cycleType: string,
  milestoneType: string,
  milestoneTitle?: string
): Promise<Milestone | null> {
  const milestones = await getMilestonesForCycle(cycleType);
  if (!milestones.length) return null;

  // Normalize inputs for matching - remove all special chars and spaces
  const normalize = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '').trim();

  // First, try to use the reverse mapping to get the expected milestone name
  // e.g., "stimulation-start" -> "Stimulation Start"
  const reverseMapping: { [key: string]: string } = {
    'stimulationstart': 'Stimulation Start',
    'stimulation-start': 'Stimulation Start',
    'menstrualcyclestart': 'Menstrual Cycle Start',
    'menstrual-cycle-start': 'Menstrual Cycle Start',
    'eggcollection': 'Egg Collection',
    'egg-collection': 'Egg Collection',
    'triggershot': 'Trigger Shot',
    'trigger-shot': 'Trigger Shot',
    'embryotransfer': 'Embryo Transfer',
    'embryo-transfer': 'Embryo Transfer',
    'betatest': 'Pregnancy Blood Test (BETA)',
    'beta-test': 'Pregnancy Blood Test (BETA)',
    'pregnancybloodtest': 'Pregnancy Blood Test (BETA)',
  };

  const normalizedType = normalize(milestoneType);
  const expectedName = reverseMapping[normalizedType];

  // Try exact name match first if we have a mapping
  if (expectedName) {
    const exactMatch = milestones.find(m =>
      normalize(m.name) === normalize(expectedName) ||
      m.name.toLowerCase().includes(expectedName.toLowerCase()) ||
      expectedName.toLowerCase().includes(m.name.toLowerCase())
    );
    if (exactMatch) return exactMatch;
  }

  // Try to match by milestone type (e.g., "stimulation-start")
  let matched = milestones.find(m => {
    const normalizedName = normalize(m.name);
    // Check for exact match or substring match
    if (normalizedName === normalizedType || normalizedName.includes(normalizedType) || normalizedType.includes(normalizedName)) {
      return true;
    }
    // Also check if milestone type maps to this name (e.g., "stimulation-start" -> "Stimulation Start")
    const mappedType = mapMilestoneType(m.name);
    const normalizedMapped = normalize(mappedType);
    return normalizedMapped === normalizedType || normalizedMapped.includes(normalizedType);
  });

  // If not found and we have a title, try matching by title
  if (!matched && milestoneTitle) {
    const normalizedTitle = normalize(milestoneTitle);
    matched = milestones.find(m => {
      const normalizedName = normalize(m.name);
      // Check for exact match or substring match
      if (normalizedName === normalizedTitle || normalizedName.includes(normalizedTitle) || normalizedTitle.includes(normalizedName)) {
        return true;
      }
      // Check if title contains key words from milestone name
      const nameWords = normalizedName.split(/\s+/).filter(w => w.length > 3);
      const titleWords = normalizedTitle.split(/\s+/).filter(w => w.length > 3);
      return nameWords.some(nw => titleWords.includes(nw)) || titleWords.some(tw => nameWords.includes(tw));
    });
  }

  return matched || null;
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
    // Phase 7: Testing (Day 32+) - Note: CSV data should be used instead
    // This is a fallback only if CSV data is not available
    if (currentDay >= 32 || isMilestoneActive('beta-test') || isMilestoneActive('Pregnancy Blood Test')) {
      return {
        name: 'Transfer Phase', // Match CSV: IVF_TRANSFER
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
    // Phase 4: Testing (Day 27+) - Note: CSV data should be used instead
    // This is a fallback only if CSV data is not available
    if (currentDay >= 27 || isMilestoneActive('beta-test')) {
      return {
        name: 'Two-Week Wait', // Match CSV: FET_WAIT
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

    // Phase 2: Ovulation Phase (Days 4-14) - Use JSON data instead
    if (currentDay >= 4 || isMilestoneActive('ovulation') || isMilestoneActive('trigger')) {
      return {
        name: 'Ovulation Phase',
        description: 'LH rises and egg release triggered',
        color: 'text-green-600',
        icon: '🌱',
        tips: [
          'Mild twinges, spotting, bloating',
          'Eat antioxidant-rich foods',
          'Follow medication schedule',
          'Monitor for ovulation signs'
        ]
      };
    }

    // Phase 1: Follicular Phase (Days 1-3) - Use CSV data instead
    // This fallback should rarely be used if CSV data is loaded properly
    return {
      name: 'Follicular Phase',
      description: 'Period starts new cycle',
      color: 'text-slate-600',
      icon: '📋',
      tips: [
        'Set medication reminders',
        'Track any side effects',
        'Keep medication diary',
        'Monitor for side effects'
      ]
    };
  }

  // IUI (Intrauterine Insemination) Phases
  if (normalizedType === 'iui') {
    // Phase 4: Testing (Day 28+) - Note: CSV data should be used instead
    // This is a fallback only if CSV data is not available
    if (currentDay >= 28 || isMilestoneActive('beta-test')) {
      return {
        name: 'Two-Week Wait', // Match CSV: IUI_WAIT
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

// JSON data interfaces
interface MilestoneData {
  milestone_id: string;
  cycle_template_id: string;
  order: string;
  expected_day_offset: string;
  milestone_name: string;
  milestone_type: string;
  milestone_details: string;
}

interface StageData {
  milestone_id: string;
  cycle_template_id: string;
  stage_id: string;
  stage_name: string;
  stage_ui_priority: number;
  stage_details: string;
}

// Cache for JSON data
let milestonesData: MilestoneData[] | null = null;
let stagesData: StageData[] | null = null;

// Load milestones data from JSON
async function loadMilestonesData(): Promise<MilestoneData[]> {
  if (milestonesData) {
    return milestonesData;
  }

  try {
    const response = await fetch('/milestones.json');
    if (!response.ok) {
      throw new Error('Failed to fetch milestones data');
    }
    const data = await response.json();
    // Filter out the header row
    milestonesData = data.filter((item: any) => item.milestone_id !== 'Unique identifier');
    return milestonesData;
  } catch (error) {
    console.error('[loadMilestonesData] Error loading milestones data:', error);
    return [];
  }
}

// Load stages data from JSON
async function loadStagesData(): Promise<StageData[]> {
  if (stagesData) {
    return stagesData;
  }

  try {
    const response = await fetch('/stages.json');
    if (!response.ok) {
      throw new Error('Failed to fetch stages data');
    }
    stagesData = await response.json();
    return stagesData;
  } catch (error) {
    console.error('[loadStagesData] Error loading stages data:', error);
    return [];
  }
}

// Map milestone name to milestone ID
export async function getMilestoneIdByName(
  cycleType: string,
  milestoneName: string,
  milestoneType?: string
): Promise<string | null> {
  const milestones = await loadMilestonesData();
  if (!milestones.length) {
    return null;
  }

  const normalizedCycleType = cycleType.toUpperCase().replace(/-/g, '_');
  let cycleTemplateId = normalizedCycleType;

  // Map cycle type to template ID
  if (normalizedCycleType === 'IVF_FRESH' || normalizedCycleType === 'IVF') {
    cycleTemplateId = 'IVF';
  } else if (normalizedCycleType === 'IVF_FROZEN' || normalizedCycleType === 'FET') {
    cycleTemplateId = 'FET';
  } else if (normalizedCycleType === 'EGG_FREEZING' || normalizedCycleType === 'EGG_FREEZ') {
    cycleTemplateId = 'EGG_FREEZ';
  } else if (normalizedCycleType === 'IUI') {
    cycleTemplateId = 'IUI';
  }

  const normalize = (str: string) => str.toLowerCase().replace(/[-\s_]/g, '').trim();
  const normalizedName = normalize(milestoneName);

  // Find milestone by name and cycle type - prioritize exact matches
  let milestone = milestones.find(m => {
    if (m.cycle_template_id !== cycleTemplateId) return false;
    const milestoneNameNormalized = normalize(m.milestone_name);
    return milestoneNameNormalized === normalizedName; // Exact match only
  });
  
  // If no exact match, try partial matches
  if (!milestone) {
    milestone = milestones.find(m => {
      if (m.cycle_template_id !== cycleTemplateId) return false;
      const milestoneNameNormalized = normalize(m.milestone_name);
      return milestoneNameNormalized.includes(normalizedName) || normalizedName.includes(milestoneNameNormalized);
    });
  }
  
  // If still no match, try type-based matching as last resort
  if (!milestone && milestoneType) {
    milestone = milestones.find(m => {
      if (m.cycle_template_id !== cycleTemplateId) return false;
      return m.milestone_type === milestoneType;
    });
  }

  return milestone?.milestone_id || null;
}

// Get stage info directly by milestone ID
export async function getStageInfoByMilestoneId(milestoneId: string): Promise<{ name: string; details: string } | null> {
  const stages = await loadStagesData();
  if (!stages.length) {
    return null;
  }

  const stage = stages.find(s => s.milestone_id === milestoneId);
  if (!stage) return null;

  return {
    name: stage.stage_name,
    details: stage.stage_details
  };
}

// Test function to debug stage detection
export async function testStageDetection() {
  console.log('=== Testing Stage Detection ===');
  
  // Test different variations of FET transfer milestone names
  const testMilestones = [
    { title: 'Embryo transfer', type: 'procedure', status: 'completed' },
    { title: 'Transfer', type: 'procedure', status: 'completed' },
    { title: 'Frozen Embryo Transfer', type: 'procedure', status: 'completed' },
    { title: 'FET Transfer', type: 'procedure', status: 'completed' },
    { title: 'Embryo Transfer', type: 'transfer', status: 'completed' },
  ];
  
  const testCycle = {
    type: 'fet',
    startDate: '2024-01-01'
  };
  
  console.log('Testing cycle:', testCycle);
  
  for (const testMilestone of testMilestones) {
    console.log('\n--- Testing milestone:', testMilestone);
    
    // Test milestone ID lookup
    const milestoneId = await getMilestoneIdByName(testCycle.type, testMilestone.title, testMilestone.type);
    console.log('Milestone ID found:', milestoneId);
    
    if (milestoneId) {
      const stageInfo = await getStageInfoByMilestoneId(milestoneId);
      console.log('Stage info from JSON:', stageInfo);
    }
    
    // Test CSV fallback
    const stageData = STAGE_DATA.map((stage) => ({
      stageId: stage.stage_id,
      cycleTemplateId: stage.cycle_template_id,
      stageName: stage.stage_name,
      startMilestoneId: stage.start_milestone_id,
      expectedDate: stage.expected_date,
      endMilestoneId: stage.end_milestone_id,
      expectedDate2: stage.expected_date2,
      uiPriority: stage.ui_priority,
      details: stage.details,
    }));
    
    const csvStageInfo = getStageInfoFromData(
      stageData,
      testCycle.type,
      testMilestone.type,
      testMilestone.title,
      undefined
    );
    console.log('CSV stage info:', csvStageInfo);
  }
}

// Make test function available globally for debugging
if (typeof window !== 'undefined') {
  (window as any).testStageDetection = testStageDetection;
}

// Enhanced stage detection using JSON data
export async function getStageInfoWithJsonFallback(
  stageReferenceData: StageReferenceData[],
  activeCycle: any,
  milestones: any[],
  currentDay: number
): Promise<StageDetectionResult> {
  if (!activeCycle) {
    return {
      stage: {
        name: 'Treatment Cycle',
        description: `Day ${currentDay} of cycle`,
        details: 'Stage information pending'
      },
      source: 'day_based',
      confidence: 'low'
    };
  }

  // Step 1: Try to get stage info from latest active milestone using JSON data
  const latestActiveMilestone = getLatestActiveMilestone(milestones);

  if (latestActiveMilestone) {
    // Simple hardcoded mapping for IUI cycle to bypass JSON loading issues
    if (activeCycle.type.toLowerCase() === 'iui') {
      const iuiStageMapping: { [key: string]: { name: string; details: string } } = {
        'cycle day 1': { name: 'Follicular Phase', details: 'Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common' },
        'baseline blood test': { name: 'Follicular Phase', details: 'Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common' },
        'monitoring blood test': { name: 'Follicular Phase', details: 'Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common' },
        'monitoring ultrasound': { name: 'Follicular Phase', details: 'Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common' },
        'trigger injection': { name: 'Ovulation Phase', details: 'LH rises and egg release triggered\nMild twinges, spotting, bloating\nEat antioxidant-rich foods' },
        'insemination (iui)': { name: 'Two-Week Wait', details: 'Bloating, cramps, fatigue common\nGentle walks, rest, hydrate\nMagnesium-rich foods, avoid heavy lifting' },
        'medication starts': { name: 'Luteal Phase', details: 'Progesterone rises, supports lining\nFatigue, bloating, breast tenderness\nGentle exercise, magnesium-rich foods' },
        'pregnancy blood test': { name: 'Two-Week Wait', details: 'Bloating, cramps, fatigue common\nGentle walks, rest, hydrate\nMagnesium-rich foods, avoid heavy lifting' }
      };
      
      const normalizedTitle = latestActiveMilestone.title.toLowerCase();
      const stageInfo = iuiStageMapping[normalizedTitle];
      
      if (stageInfo) {
        return {
          stage: {
            name: stageInfo.name,
            description: stageInfo.details,
            details: stageInfo.details
          },
          source: 'current_milestone',
          confidence: 'high'
        };
      }
    }
    
    // Simple hardcoded mapping for Egg Freezing cycle to bypass JSON loading issues
    if (activeCycle.type.toLowerCase() === 'egg-freezing' || activeCycle.type.toLowerCase() === 'egg_freezing') {
      const eggFreezingStageMapping: { [key: string]: { name: string; details: string } } = {
        'cycle day 1': { name: 'Follicular Phase', details: 'Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common' },
        'baseline blood test': { name: 'Follicular Phase', details: 'Period starts new cycle\nHormones drop, lining sheds\nFatigue, cramps, bloating common' },
        'stimulation starts': { name: 'Stimulation Phase', details: 'FSH/LH injections stimulate follicles\nBloating, tenderness, fatigue possible\nMonitor scans, track symptoms' },
        'stimulation injections start': { name: 'Stimulation Phase', details: 'FSH/LH injections stimulate follicles\nBloating, tenderness, fatigue possible\nMonitor scans, track symptoms' },
        'monitoring blood test': { name: 'Stimulation Phase', details: 'FSH/LH injections stimulate follicles\nBloating, tenderness, fatigue possible\nMonitor scans, track symptoms' },
        'monitoring ultrasound': { name: 'Stimulation Phase', details: 'FSH/LH injections stimulate follicles\nBloating, tenderness, fatigue possible\nMonitor scans, track symptoms' },
        'antagonist starts': { name: 'Antagonist Phase', details: 'Follicles grow, LH suppressed\nBloating, tenderness, mood swings\nFollow injection schedule' },
        'antagonist injections start': { name: 'Antagonist Phase', details: 'Follicles grow, LH suppressed\nBloating, tenderness, mood swings\nFollow injection schedule' },
        'trigger injection': { name: 'Antagonist Phase', details: 'Follicles grow, LH suppressed\nBloating, tenderness, mood swings\nFollow injection schedule' },
        'egg retrieval': { name: 'Retrieval Phase', details: 'Eggs retrieved and progesterone rises\nGroggy, bloating, cramps, nausea\nRest, hydrate, and avoid heavy lifting' },
        'eggs frozen': { name: 'Retrieval Phase', details: 'Eggs retrieved and progesterone rises\nGroggy, bloating, cramps, nausea\nRest, hydrate, and avoid heavy lifting' },
        'egg freezing': { name: 'Retrieval Phase', details: 'Eggs retrieved and progesterone rises\nGroggy, bloating, cramps, nausea\nRest, hydrate, and avoid heavy lifting' }
      };
      
      const normalizedTitle = latestActiveMilestone.title.toLowerCase();
      const stageInfo = eggFreezingStageMapping[normalizedTitle];
      
      if (stageInfo) {
        return {
          stage: {
            name: stageInfo.name,
            description: stageInfo.details,
            details: stageInfo.details
          },
          source: 'current_milestone',
          confidence: 'high'
        };
      }
    }
    
    // Original JSON-based logic for other cycles
    const milestoneId = await getMilestoneIdByName(
      activeCycle.type,
      latestActiveMilestone.title,
      latestActiveMilestone.type
    );
    console.log('[Stage Detection] Milestone ID found:', milestoneId);

    if (milestoneId) {
      const stageInfo = await getStageInfoByMilestoneId(milestoneId);
      console.log('[Stage Detection] Stage info:', stageInfo ? stageInfo.name : 'NOT FOUND');
      if (stageInfo) {
        console.log('[Stage Detection] Returning stage:', stageInfo.name);
        return {
          stage: {
            name: stageInfo.name,
            description: stageInfo.details,
            details: stageInfo.details
          },
          source: 'current_milestone',
          confidence: 'high'
        };
      }
    }

    // Fallback to CSV data if JSON lookup fails
    if (stageReferenceData && stageReferenceData.length > 0) {
      const csvStageInfo = getStageInfoFromData(
        stageReferenceData,
        activeCycle.type,
        latestActiveMilestone.type,
        latestActiveMilestone.title,
        undefined
      );

      if (csvStageInfo) {
        return {
          stage: {
            name: csvStageInfo.name,
            description: csvStageInfo.details,
            details: csvStageInfo.details
          },
          source: 'current_milestone',
          confidence: 'high'
        };
      }
    }
  }

  // Step 2: Find best fallback milestone with JSON data
  const fallbackResult = await findBestFallbackMilestoneWithJson(
    milestones,
    stageReferenceData,
    activeCycle.type,
    currentDay
  );

  if (fallbackResult) {
    const blendedStage = blendStageWithCurrentContext(
      fallbackResult.stageInfo,
      currentDay,
      fallbackResult.daysAgo,
      activeCycle.type
    );

    return {
      stage: {
        name: blendedStage.name,
        description: blendedStage.description,
        details: fallbackResult.stageInfo.details
      },
      source: 'fallback_milestone',
      fallbackMilestone: {
        title: fallbackResult.milestone.title,
        date: fallbackResult.milestone.startDate || fallbackResult.milestone.date || '',
        daysAgo: fallbackResult.daysAgo
      },
      confidence: fallbackResult.daysAgo <= 7 ? 'medium' : 'low'
    };
  }

  // Step 3: Try cycle day-based lookup as final fallback
  if (currentDay > 0 && stageReferenceData && stageReferenceData.length > 0) {
    const dayBasedStageInfo = getStageInfoFromData(
      stageReferenceData,
      activeCycle.type,
      '',
      '',
      currentDay
    );

    if (dayBasedStageInfo) {
      return {
        stage: {
          name: dayBasedStageInfo.name,
          description: `Day ${currentDay}: ${dayBasedStageInfo.details}`,
          details: dayBasedStageInfo.details
        },
        source: 'day_based',
        confidence: 'medium'
      };
    }
  }

  // Step 4: No reliable stage data available
  return {
    stage: {
      name: 'Treatment Cycle',
      description: `Day ${currentDay} of ${activeCycle.type} cycle`,
      details: 'Stage information pending - continue following your treatment plan'
    },
    source: 'day_based',
    confidence: 'low'
  };
}

// Enhanced fallback milestone finder using JSON data
async function findBestFallbackMilestoneWithJson(
  milestones: UserMilestone[],
  stageReferenceData: StageReferenceData[],
  cycleType: string,
  currentDay: number
): Promise<FallbackMilestoneResult | null> {
  if (!milestones || milestones.length === 0) {
    return null;
  }

  const currentDate = new Date();
  const candidates: Array<{
    milestone: UserMilestone;
    score: FallbackScore;
    stageInfo: { name: string; details: string } | null;
    daysAgo: number;
  }> = [];

  // Evaluate each milestone using JSON data first, then CSV fallback
  for (const milestone of milestones) {
    if (milestone.status !== 'completed' && milestone.status !== 'in-progress') continue;

    const milestoneDate = new Date(milestone.startDate || milestone.date || '');
    const daysAgo = Math.floor((currentDate.getTime() - milestoneDate.getTime()) / MS_IN_DAY);

    if (daysAgo > 90) continue;

    // Try JSON data first
    const milestoneId = await getMilestoneIdByName(cycleType, milestone.title, milestone.type);
    let stageInfo: { name: string; details: string } | null = null;

    if (milestoneId) {
      stageInfo = await getStageInfoByMilestoneId(milestoneId);
    }

    // Fallback to CSV data if JSON lookup fails
    if (!stageInfo && stageReferenceData && stageReferenceData.length > 0) {
      stageInfo = getStageInfoFromData(
        stageReferenceData,
        cycleType,
        milestone.type,
        milestone.title,
        undefined
      );
    }

    if (!stageInfo) continue;

    const score = calculateFallbackScore(milestone, currentDate, true);
    if (daysAgo > 60) {
      score.total = score.total * 0.3;
    }

    candidates.push({
      milestone,
      score,
      stageInfo,
      daysAgo
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.score.total - a.score.total);

  const best = candidates[0];
  return {
    milestone: best.milestone,
    stageInfo: best.stageInfo!,
    daysAgo: best.daysAgo,
    relevanceScore: best.score.total
  };
}