// Utility functions for medication data

export interface MedicationInfo {
  id: string;
  name: string;
  generic: string;
  class: string;
  purpose: string;
  route: string;
  timing: string;
  commonSideEffects: string[];
  seriousSideEffects: string[];
  monitoringNotes: string;
  patientNotes: string;
  reference: string;
}

let medicationData: MedicationInfo[] | null = null;

// Load medication data from JSON file
export async function loadMedicationData(): Promise<MedicationInfo[]> {
  if (medicationData) return medicationData;
  
  try {
    const response = await fetch('/data/medications.json');
    if (!response.ok) {
      throw new Error('Failed to fetch medication data');
    }
    const data = await response.json();
    medicationData = data.medications;
    return medicationData!;
  } catch (error) {
    console.error('Error loading medication data:', error);
    return [];
  }
}

// Get medication information by name
export async function getMedicationInfo(name: string): Promise<MedicationInfo | null> {
  const medications = await loadMedicationData();
  return medications.find(med => med.name.toLowerCase() === name.toLowerCase()) || null;
}

// Get all medications
export async function getAllMedications(): Promise<MedicationInfo[]> {
  return await loadMedicationData();
}

