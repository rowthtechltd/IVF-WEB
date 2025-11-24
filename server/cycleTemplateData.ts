import type { InsertCycleStageTemplate } from "@shared/schema";

export interface CycleTemplateMeta {
  key: string;
  name: string;
  description: string;
  duration: number;
}

export const CYCLE_TEMPLATE_META: Record<string, CycleTemplateMeta> = {
  ivf_fresh: {
    key: "ivf_fresh",
    name: "IVF Cycle",
    description: "Stimulated IVF cycle with fresh embryo transfer",
    duration: 35,
  },
  ivf_frozen: {
    key: "ivf_frozen",
    name: "Frozen Embryo Transfer",
    description: "Transfer of previously frozen embryo aligned with ovulation",
    duration: 28,
  },
  fet: {
    key: "fet",
    name: "Frozen Embryo Transfer",
    description: "Transfer of previously frozen embryo aligned with ovulation",
    duration: 28,
  },
  egg_freezing: {
    key: "egg_freezing",
    name: "Egg Freezing",
    description: "Oocyte cryopreservation preparation and retrieval",
    duration: 21,
  },
  iui: {
    key: "iui",
    name: "Intrauterine Insemination",
    description: "Stimulated or natural cycle leading to insemination",
    duration: 28,
  },
};

export interface CycleStageTemplateSeed extends InsertCycleStageTemplate {
  dayEnd?: number | null;
}

const IVF_FRESH_TEMPLATE: CycleStageTemplateSeed[] = [
  {
    cycleType: "ivf_fresh",
    stage: "Menstrual Cycle Start (Day 1)",
    dayLabel: "Day 1",
    dayStart: 1,
    dayEnd: 1,
    medicalDetails:
      "Day 1 is marked by full menstrual flow before midday and signals the official start of your stimulation cycle.",
    monitoringProcedures: "Baseline ultrasound and bloodwork confirm ovaries are resting before medication begins.",
    patientInsights: "Log the exact time bleeding starts and contact your clinic if you are unsure about the timing.",
  },
  {
    cycleType: "ivf_fresh",
    stage: "Stimulation Start",
    dayLabel: "Days 2–3",
    dayStart: 2,
    dayEnd: 3,
    medicalDetails:
      "Daily hormone injections (FSH with or without antagonist) encourage multiple follicles to develop simultaneously.",
    monitoringProcedures: "Nurse education for self-injection technique plus medication timetable review.",
    patientInsights:
      "Expect mild bloating, mood swings, or headaches as estrogen rises. Rotate injection sites and stay hydrated.",
  },
  {
    cycleType: "ivf_fresh",
    stage: "Monitoring Scans",
    dayLabel: "Days 5–7",
    dayStart: 5,
    dayEnd: 7,
    medicalDetails:
      "Ultrasound and blood tests track follicle size (aiming for 17–22mm) and hormone response to adjust medication doses.",
    monitoringProcedures: "Transvaginal ultrasound plus bloods every few days; antagonist may begin to prevent early ovulation.",
    patientInsights:
      "Scans are quick but frequent—wear comfortable clothes and keep snacks for after blood draws if you feel light-headed.",
  },
  {
    cycleType: "ivf_fresh",
    stage: "Trigger Injection",
    dayLabel: "Day 12",
    dayStart: 12,
    dayEnd: 12,
    medicalDetails:
      "hCG or Lupron trigger matures eggs precisely 34–36 hours before egg collection; timing is critical for retrieval.",
    monitoringProcedures: "Clinic confirms trigger timing and provides written instructions and reminders.",
    patientInsights:
      "Set multiple alarms and involve a support person if possible to double-check timing and reduce nerves.",
  },
  {
    cycleType: "ivf_fresh",
    stage: "Egg Collection",
    dayLabel: "Day 14",
    dayStart: 14,
    dayEnd: 14,
    medicalDetails:
      "Eggs are aspirated via ultrasound-guided procedure under light anaesthetic—typically 20–30 minutes start to finish.",
    monitoringProcedures: "Day-surgery admission with sedation, IV fluids, and recovery monitoring before discharge.",
    patientInsights:
      "Plan a rest day, arrange transport home, and have a heat pack plus light meals ready for post-procedure comfort.",
  },
  {
    cycleType: "ivf_fresh",
    stage: "Fertilisation Update",
    dayLabel: "Day 15",
    dayStart: 15,
    dayEnd: 15,
    medicalDetails:
      "Embryologists confirm how many eggs matured, fertilised, and are progressing in the lab (standard IVF or ICSI).",
    monitoringProcedures: "Daily lab monitoring with phone or SMS updates on embryo development and grading.",
    patientInsights:
      "Keep your phone handy for calls—about 70–80% of collected eggs typically mature and ~80% of those fertilise.",
  },
  {
    cycleType: "ivf_fresh",
    stage: "Fresh Embryo Transfer",
    dayLabel: "Day 20",
    dayStart: 20,
    dayEnd: 20,
    medicalDetails:
      "A single embryo is placed into the uterus via a thin catheter; progesterone support usually continues afterwards.",
    monitoringProcedures: "Quick outpatient procedure with ultrasound guidance; no anaesthetic required.",
    patientInsights:
      "Feels similar to a pap smear with slight cramping—normal activity is safe afterwards alongside mindfulness techniques.",
  },
  {
    cycleType: "ivf_fresh",
    stage: "Pregnancy Blood Test (BETA)",
    dayLabel: "Day 32",
    dayStart: 32,
    dayEnd: 32,
    medicalDetails: "Quantitative hCG blood test approximately 10–12 days post transfer confirms treatment outcome.",
    monitoringProcedures: "Clinic schedules pathology draw and advises whether medications continue pending results.",
    patientInsights:
      "Attend morning collection if possible, bring a support person for results, and keep taking medications until advised.",
  },
];

const IVF_FROZEN_TEMPLATE: CycleStageTemplateSeed[] = [
  {
    cycleType: "ivf_frozen",
    stage: "Cycle Preparation",
    dayLabel: "Days 1–7",
    dayStart: 1,
    dayEnd: 7,
    medicalDetails:
      "Hormone tablets, patches, or natural tracking prepare the uterine lining for the timing of a frozen embryo transfer.",
    monitoringProcedures: "Baseline scan plus medication diary review; clinicians may adjust estrogen or progesterone support.",
    patientInsights:
      "Extra appointments and mild side effects (breast tenderness, nausea) are common—set reminders for every dose.",
  },
  {
    cycleType: "ivf_frozen",
    stage: "Lining Scan",
    dayLabel: "Around Day 10",
    dayStart: 10,
    dayEnd: 11,
    medicalDetails: "Transvaginal ultrasound checks endometrial thickness (≥7mm ideal) and triple-line appearance.",
    monitoringProcedures: "May include blood tests for progesterone or LH depending on protocol.",
    patientInsights:
      "Drink water if a full bladder is requested, wear comfortable clothing, and ask about lining quality at the appointment.",
  },
  {
    cycleType: "ivf_frozen",
    stage: "Frozen Embryo Transfer",
    dayLabel: "Day 15",
    dayStart: 15,
    dayEnd: 15,
    medicalDetails:
      "Previously frozen embryo is thawed and transferred in sync with ovulation or progesterone exposure (e.g., day 5 embryo = 5 days post-ovulation).",
    monitoringProcedures: "Outpatient procedure with ultrasound guidance; progesterone typically continues afterwards.",
    patientInsights:
      "Similar to a pap smear—mild cramping only. Relaxation strategies help during the procedure and two-week wait.",
  },
  {
    cycleType: "ivf_frozen",
    stage: "Pregnancy Blood Test (BETA)",
    dayLabel: "Day 27",
    dayStart: 27,
    dayEnd: 27,
    medicalDetails: "hCG blood test roughly 10–12 days after transfer determines success of the frozen cycle.",
    monitoringProcedures: "Clinic schedules pathology and explains whether to maintain medications until results arrive.",
    patientInsights:
      "Continue progesterone until advised otherwise, organise emotional support, and plan for same-day result calls.",
  },
];

export const CYCLE_STAGE_TEMPLATE_SEED: CycleStageTemplateSeed[] = [
  ...IVF_FRESH_TEMPLATE,
  ...IVF_FROZEN_TEMPLATE,

  // Egg Freezing
  {
    cycleType: "egg_freezing",
    stage: "Menstrual cycle begins",
    dayLabel: "Day 1",
    dayStart: 1,
    dayEnd: 1,
    medicalDetails: "Baseline scan and blood tests to confirm resting ovaries.",
    monitoringProcedures: "Clinic reviews ovarian reserve markers.",
    patientInsights: "Nervous but motivated.",
  },
  {
    cycleType: "egg_freezing",
    stage: "Ovarian stimulation",
    dayLabel: "Days 2–12",
    dayStart: 2,
    dayEnd: 12,
    medicalDetails: "FSH injections with antagonist as needed to grow multiple follicles.",
    monitoringProcedures: "Regular blood tests and ultrasounds like IVF stimulation.",
    patientInsights: "Similar to IVF stimulation phase.",
  },
  {
    cycleType: "egg_freezing",
    stage: "Trigger injection",
    dayLabel: "Day 12–14",
    dayStart: 12,
    dayEnd: 14,
    medicalDetails: "Trigger to mature eggs prior to retrieval (hCG or Lupron).",
    monitoringProcedures: "Clinic schedules precise trigger timing.",
    patientInsights: "Excited and nervous.",
  },
  {
    cycleType: "egg_freezing",
    stage: "Egg collection & freezing",
    dayLabel: "Day 14–15",
    dayStart: 14,
    dayEnd: 15,
    medicalDetails: "Eggs retrieved via ultrasound and frozen unfertilised.",
    monitoringProcedures: "Procedure under sedation with post-operative check.",
    patientInsights: "Mild cramping during recovery.",
  },

  // IUI Cycle
  {
    cycleType: "iui",
    stage: "Period begins",
    dayLabel: "Day 1",
    dayStart: 1,
    dayEnd: 1,
    medicalDetails: "Start of monitored cycle for IUI. Day 1 is marked by full menstrual flow before midday.",
    monitoringProcedures: "Baseline scan to ensure ovaries and lining are ready for stimulation.",
    patientInsights: "Log the exact time bleeding starts and contact your clinic if unsure about timing.",
  },
  {
    cycleType: "iui",
    stage: "Ovulation Induction",
    dayLabel: "Days 2–10",
    dayStart: 2,
    dayEnd: 10,
    medicalDetails: "Oral medications (Clomid/Letrozole) or low-dose injectables to stimulate 1–2 dominant follicles.",
    monitoringProcedures: "Regular monitoring scans to track follicle growth, aiming for 1–2 follicles at 18–22mm.",
    patientInsights: "Simpler than IVF—focus is on growing 1–2 quality follicles. Possible mild bloating or hot flushes.",
  },
  {
    cycleType: "iui",
    stage: "Follicle Tracking Scan",
    dayLabel: "Days 8–12",
    dayStart: 8,
    dayEnd: 12,
    medicalDetails: "Ultrasound confirms follicle size (target 18–22mm) and endometrial thickness (≥7mm ideal).",
    monitoringProcedures: "Transvaginal ultrasound plus optional blood tests for LH or progesterone levels.",
    patientInsights: "Scans are quick and less frequent than IVF. Wear comfortable clothes and ask about follicle count.",
  },
  {
    cycleType: "iui",
    stage: "Trigger injection",
    dayLabel: "Day 12–14",
    dayStart: 12,
    dayEnd: 14,
    medicalDetails: "hCG trigger shot induces ovulation 24–36 hours before insemination procedure.",
    monitoringProcedures: "Clinic provides precise trigger timing and written instructions.",
    patientInsights: "Set alarms for trigger timing. IUI scheduled 24–36 hours after trigger injection.",
  },
  {
    cycleType: "iui",
    stage: "Insemination",
    dayLabel: "Day 13–15",
    dayStart: 13,
    dayEnd: 15,
    medicalDetails: "Washed sperm is placed directly into the uterus via a thin catheter—quick outpatient procedure.",
    monitoringProcedures: "Partner provides sample (or donor sample thawed) 1–2 hours before procedure.",
    patientInsights: "Feels similar to a pap smear with mild cramping. Normal activity is safe afterwards.",
  },
  {
    cycleType: "iui",
    stage: "Luteal support & wait",
    dayLabel: "Day 15+",
    dayStart: 15,
    dayEnd: null,
    medicalDetails: "Progesterone support may continue. Pregnancy test scheduled approximately 14 days after insemination.",
    monitoringProcedures: "Clinic schedules blood test (BETA hCG) to confirm pregnancy outcome.",
    patientInsights: "Two-week wait can feel long. Continue medications until advised and plan emotional support.",
  },

  // Donor Conception Milestones (overlay for any cycle type)
  {
    cycleType: "donor_conception",
    stage: "Counselling Session",
    dayLabel: "Pre-cycle",
    dayStart: -30,
    dayEnd: -14,
    medicalDetails: "Mandatory counselling session covers legal, emotional, and practical aspects of donor conception.",
    monitoringProcedures: "Clinic arranges session with qualified counsellor; both partners typically attend.",
    patientInsights: "Important time to discuss expectations, legal rights, and emotional preparation for donor conception journey.",
  },
  {
    cycleType: "donor_conception",
    stage: "Donor Screening & Legal Checks",
    dayLabel: "Pre-cycle",
    dayStart: -21,
    dayEnd: -7,
    medicalDetails: "Donor undergoes medical screening, genetic testing, and legal consent documentation.",
    monitoringProcedures: "Clinic coordinates screening timeline and ensures all legal requirements are met before cycle start.",
    patientInsights: "Waiting period can feel long but ensures donor safety and legal compliance. Stay in touch with clinic for updates.",
  },
  {
    cycleType: "donor_conception",
    stage: "Waiting Period",
    dayLabel: "Pre-cycle",
    dayStart: -14,
    dayEnd: -1,
    medicalDetails: "Mandatory waiting period between counselling and cycle start (typically 2–4 weeks) for reflection and preparation.",
    monitoringProcedures: "Clinic confirms cycle start date once waiting period and all checks are complete.",
    patientInsights: "Use this time to prepare emotionally, organise support, and ask any remaining questions before treatment begins.",
  },
];

