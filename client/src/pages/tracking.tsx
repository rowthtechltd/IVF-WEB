import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon, Pill, Activity, TestTube, Plus, Clock, Syringe, Target, AlertCircle, CheckCircle2, MapPin, Stethoscope, X, Play, Pause, Info, Lightbulb, FileText } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Cycle, Medication, Symptom } from "@shared/schema";
import { getMilestonesForCycle, getMilestoneByName, detectCurrentPhase, type CyclePhase } from "@/lib/cycleUtils";
import { loadMedicationData, getMedicationInfo, type MedicationInfo } from "@/lib/medicationUtils";

export default function Tracking() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("cycle");
  const [newCycleType, setNewCycleType] = useState("");
  const [newCycleStartDate, setNewCycleStartDate] = useState("");
  const [newCycleClinic, setNewCycleClinic] = useState("");
  const [newCycleDoctor, setNewCycleDoctor] = useState("");
  const [selectedSymptom, setSelectedSymptom] = useState("");
  const [symptomSeverity, setSymptomSeverity] = useState("");
  const [symptomDuration, setSymptomDuration] = useState("");
  const [showAddTest, setShowAddTest] = useState(false);
  const [selectedTestType, setSelectedTestType] = useState("");
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [showCycleActions, setShowCycleActions] = useState(false);
  const [milestoneType, setMilestoneType] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");
  const [milestoneNotes, setMilestoneNotes] = useState("");
  const [editingMilestone, setEditingMilestone] = useState<any>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editMilestoneStatus, setEditMilestoneStatus] = useState("");
  const [editMilestoneDate, setEditMilestoneDate] = useState("");
  const [editMilestoneStartDate, setEditMilestoneStartDate] = useState("");
  const [editMilestoneEndDate, setEditMilestoneEndDate] = useState("");
  const [editMilestoneNotes, setEditMilestoneNotes] = useState("");
  const [symptomDate, setSymptomDate] = useState<Date>(new Date());
  const [symptomNotes, setSymptomNotes] = useState("");
  const [testDate, setTestDate] = useState<Date>(new Date());
  const [testNotes, setTestNotes] = useState("");
  const [showAddMedication, setShowAddMedication] = useState(false);
  const [medicationSearch, setMedicationSearch] = useState("");
  const [selectedMedicationType, setSelectedMedicationType] = useState("");
  const [medicationName, setMedicationName] = useState("");
  const [medicationDosage, setMedicationDosage] = useState("");
  const [medicationTime, setMedicationTime] = useState("");
  const [medicationFrequency, setMedicationFrequency] = useState("");
  const [medicationReminder, setMedicationReminder] = useState(false);
  const [medicationStartDate, setMedicationStartDate] = useState<Date>(new Date());
  const [selectedMedication, setSelectedMedication] = useState("");
  const [showEndMedication, setShowEndMedication] = useState(false);
  const [endingMedication, setEndingMedication] = useState<Medication | null>(null);
  const [medicationEndDate, setMedicationEndDate] = useState<Date>(new Date());
  const [selectedMedicationInfo, setSelectedMedicationInfo] = useState<MedicationInfo | null>(null);
  const [showMedicationInfo, setShowMedicationInfo] = useState(false);
  const [showAddEvent, setShowAddEvent] = useState(false);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState<Date>(new Date());
  const [eventTime, setEventTime] = useState("");
  
  // Load cycle-specific milestones from JSON
  const [cycleMilestones, setCycleMilestones] = useState<any[]>([]);
  const [selectedMilestoneDetails, setSelectedMilestoneDetails] = useState<any>(null);
  const [eventLocation, setEventLocation] = useState("");
  const [eventNotes, setEventNotes] = useState("");
  const [currentPhase, setCurrentPhase] = useState<CyclePhase | null>(null);
  
  const [location] = useLocation();

  // Handle URL parameters to set initial tab and trigger actions
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const tab = searchParams.get('tab');
    const action = searchParams.get('action');

    // Set the active tab based on URL parameter
    if (tab) {
      setActiveTab(tab);
    }

    // Trigger specific actions based on URL parameter
    if (action === 'add-test') {
      setShowAddTest(true);
    } else if (action === 'add-event') {
      setShowAddEvent(true);
    } else if (action === 'add-medication') {
      setShowAddMedication(true);
    }
  }, [location]);

  const { data: activeCycle } = useQuery<Cycle>({
    queryKey: ["/api/cycles/active"],
  });
  
  // Load cycle-specific milestones from JSON
  useEffect(() => {
    if (!activeCycle) return;
    
    const loadCycleMilestones = async () => {
      try {
        const milestones = await getMilestonesForCycle(activeCycle.type);
        setCycleMilestones(milestones);
      } catch (error) {
        console.error('Error loading cycle milestones:', error);
      }
    };
    
    loadCycleMilestones();
  }, [activeCycle]);

  const { data: medications = [] } = useQuery<Medication[]>({
    queryKey: ["/api/cycles", activeCycle?.id, "medications"],
    enabled: !!activeCycle,
  });

  const { data: medicationLogs = [] } = useQuery<any[]>({
    queryKey: ["/api/cycles", activeCycle?.id, "medication-logs"],
    enabled: !!activeCycle,
  });

  const { data: events = [] } = useQuery<any[]>({
    queryKey: activeCycle ? ["/api/cycles", activeCycle.id, "events"] : [],
    enabled: !!activeCycle,
  });

  // Filter medications for today
  const todaysMedications = medications.filter((medication) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Handle date strings (YYYY-MM-DD format from database)
    const startDateStr = medication.startDate instanceof Date 
      ? medication.startDate.toISOString().split('T')[0]
      : medication.startDate;
    const startDate = new Date(startDateStr + 'T00:00:00');
    
    const endDateStr = medication.endDate 
      ? (medication.endDate instanceof Date 
          ? medication.endDate.toISOString().split('T')[0]
          : medication.endDate)
      : null;
    const endDate = endDateStr ? new Date(endDateStr + 'T00:00:00') : null;

    // Check if today is within medication date range
    if (today < startDate) {
      console.log(`[Today's Meds] ${medication.name}: Not started yet (start: ${startDateStr}, today: ${today.toISOString().split('T')[0]})`);
      return false;
    }
    if (endDate && today > endDate) {
      console.log(`[Today's Meds] ${medication.name}: Already ended (end: ${endDateStr}, today: ${today.toISOString().split('T')[0]})`);
      return false;
    }

    // Check frequency to see if medication should be taken today
    const daysSinceStart = Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    let shouldShow = false;
    switch (medication.frequency) {
      case 'daily':
      case 'twice-daily':
      case 'three-times':
        shouldShow = true; // Daily medications are always shown
        break;
      case 'every-other-day':
        shouldShow = daysSinceStart % 2 === 0;
        break;
      case 'weekly':
        shouldShow = daysSinceStart % 7 === 0;
        break;
      case 'once':
        shouldShow = daysSinceStart === 0;
        break;
      default:
        console.warn(`[Today's Meds] ${medication.name}: Unknown frequency "${medication.frequency}", showing anyway`);
        shouldShow = true; // Default to showing if frequency is unknown
    }
    
    console.log(`[Today's Meds] ${medication.name}: start=${startDateStr}, end=${endDateStr || 'none'}, frequency=${medication.frequency}, daysSinceStart=${daysSinceStart}, shouldShow=${shouldShow}`);
    
    return shouldShow;
  });
  
  console.log(`[Today's Meds] Total medications: ${medications.length}, Today's medications: ${todaysMedications.length}`);

  const { data: milestones = [] } = useQuery<any[]>({
    queryKey: ["/api/cycles", activeCycle?.id, "milestones"],
    enabled: !!activeCycle,
  });

  const { data: testResults = [] } = useQuery<any[]>({
    queryKey: activeCycle ? [`/api/cycles/${activeCycle.id}/test-results`] : [],
    enabled: !!activeCycle,
  });

  const { data: loggedSymptoms = [] } = useQuery<Symptom[]>({
    queryKey: activeCycle ? ["/api/cycles", activeCycle.id, "symptoms"] : [],
    enabled: !!activeCycle,
  });

  // Helper function to convert severity value to text
  const getSeverityText = (value: number): string => {
    if (value <= 1) return 'Mild';
    if (value <= 2) return 'Moderate';
    if (value <= 3) return 'Severe';
    return 'Very Severe';
  };
  
  // Detect current phase
  useEffect(() => {
    if (!activeCycle) return;
    
    const loadCurrentPhase = async () => {
      try {
        const cycleDay = Math.floor((new Date().getTime() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const phase = await detectCurrentPhase(activeCycle.type, cycleDay, milestones);
        setCurrentPhase(phase);
      } catch (error) {
        console.error('Error detecting current phase:', error);
      }
    };
    
    loadCurrentPhase();
  }, [activeCycle?.id, milestones?.length]);

  const startCycleMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/cycles", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cycles"] });
      toast({
        title: "Cycle started",
        description: "Your new treatment cycle has been created.",
      });
      // Reset form
      setNewCycleType("");
      setNewCycleStartDate("");
      setNewCycleClinic("");
      setNewCycleDoctor("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to start cycle. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleStartCycle = () => {
    if (!newCycleType || !newCycleStartDate) {
      toast({
        title: "Required fields",
        description: "Please fill in cycle type and start date.",
        variant: "destructive",
      });
      return;
    }

    startCycleMutation.mutate({
      type: newCycleType,
      startDate: newCycleStartDate,
      clinic: newCycleClinic,
      doctor: newCycleDoctor,
    });
  };

  const finishCycleMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("PATCH", `/api/cycles/${activeCycle?.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cycles"] });
      toast({
        title: "Cycle completed",
        description: "Your cycle has been marked as completed.",
      });
      setShowCycleActions(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update cycle. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleFinishCycle = (result: string) => {
    if (!activeCycle) return;
    
    finishCycleMutation.mutate({
      status: "completed",
      endDate: new Date().toISOString().split('T')[0],
      result: result
    });
  };

  const saveSymptomMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/symptoms", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cycles", activeCycle?.id, "symptoms"] });
      toast({
        title: "Symptom logged",
        description: "Your symptom has been successfully recorded.",
      });
      // Reset form
      setSelectedSymptom("");
      setSymptomSeverity("");
      setSymptomDuration("");
      setSymptomNotes("");
      setSymptomDate(new Date());
    },
    onError: (error: any) => {
      console.error("Error saving symptom:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to save symptom. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveSymptom = () => {
    if (!activeCycle) {
      toast({
        title: "No active cycle",
        description: "Please start a cycle before logging symptoms.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedSymptom || !symptomSeverity) {
      toast({
        title: "Required fields",
        description: "Please select a symptom and severity level.",
        variant: "destructive",
      });
      return;
    }

    // Map severity to 1-5 scale
    const severityMap: { [key: string]: number } = {
      "mild": 1,
      "moderate": 2,
      "severe": 3,
      "very-severe": 4,
    };
    const severityValue = severityMap[symptomSeverity] || 2;

    // Map selected symptom to schema fields
    const symptomData: any = {
      cycleId: activeCycle.id,
      date: symptomDate.toISOString().split('T')[0],
    };

    // Map symptom type to schema field
    const symptomFieldMap: { [key: string]: string } = {
      "bloating": "bloating",
      "fatigue": "fatigue",
      "nausea": "nausea",
      "headaches": "headache",
      "mood-swings": "moodSwings",
      "cramping": "bloating", // Map cramping to bloating (cramping can cause bloating sensation)
      "breast-tenderness": "bloating", // Map to bloating field (or could use notes)
      "anxiety": "moodSwings", // Map anxiety to moodSwings
      "hot-flashes": "moodSwings", // Map hot flashes to moodSwings
      "spotting": "moodSwings", // Map to moodSwings (or could use notes)
      "discharge": "moodSwings", // Map to moodSwings (or could use notes)
      "sleep-issues": "fatigue", // Map sleep issues to fatigue
    };

    const fieldName = symptomFieldMap[selectedSymptom];
    if (fieldName) {
      symptomData[fieldName] = severityValue;
    }

    // Build notes string - ALWAYS include symptom type and severity for display
    const notesParts: string[] = [];
    
    // Always add symptom type and severity at the beginning
    const symptomName = selectedSymptom.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    let symptomInfo = `Symptom: ${symptomName} | Severity: ${symptomSeverity}`;
    if (symptomDuration) {
      const durationLabel = (selectedSymptom === "discharge" || selectedSymptom === "spotting") ? "Appearance" : "Duration";
      symptomInfo += ` | ${durationLabel}: ${symptomDuration}`;
    }
    notesParts.push(symptomInfo);
    
    // Add user notes if provided
    if (symptomNotes) {
      notesParts.push(symptomNotes);
    }

    // Set notes (always has at least symptom info)
    symptomData.notes = notesParts.join('\n\n');

    saveSymptomMutation.mutate(symptomData);
  };

  const handleCancelCycle = () => {
    if (!activeCycle) return;
    
    finishCycleMutation.mutate({
      status: "cancelled",
      endDate: new Date().toISOString().split('T')[0]
    });
  };

  const handleGenerateSummary = async () => {
    if (!activeCycle) return;
    
    try {
      // Fetch HTML with authentication
      const response = await apiRequest("GET", `/api/cycles/${activeCycle.id}/summary?format=html`);
      const html = await response.text();
      
      // Create blob and open in new window
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const newWindow = window.open(url, '_blank', 'noopener,noreferrer');
      
      if (newWindow) {
        // Clean up blob URL after window opens
        setTimeout(() => URL.revokeObjectURL(url), 100);
        
        toast({
          title: "Summary generated",
          description: "Your cycle summary report has been opened in a new window. You can print or save it from there.",
        });
      } else {
        toast({
          title: "Popup blocked",
          description: "Please allow popups for this site to view the summary report.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error generating summary:", error);
      toast({
        title: "Error",
        description: "Failed to generate summary report. Please try again.",
        variant: "destructive",
      });
    }
  };

  const saveMilestoneMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/milestones", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cycles", activeCycle?.id, "milestones"] });
      toast({
        title: "Milestone added",
        description: "Your milestone has been successfully recorded.",
      });
      // Reset form
      setMilestoneType("");
      setMilestoneDate("");
      setMilestoneNotes("");
      setShowMilestoneForm(false);
      // Reset edit form if it was used
      setEditingMilestone(null);
      setEditMilestoneStatus("");
      setEditMilestoneDate("");
      setEditMilestoneNotes("");
      setShowEditDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save milestone. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveMilestone = () => {
    // Check if this is being called from the edit form for a new milestone
    if (editingMilestone && editingMilestone.isNew) {
      if (!editMilestoneStatus || !editMilestoneDate || !activeCycle) {
        toast({
          title: "Required fields",
          description: "Please fill in status and date.",
          variant: "destructive",
        });
        return;
      }

      // Validate start date is provided when status is not pending
      if (editMilestoneStatus !== 'pending' && !editMilestoneStartDate) {
        toast({
          title: "Start date required",
          description: "Please provide the actual start date for this milestone.",
          variant: "destructive",
        });
        return;
      }

      // Validate end date is provided when status is completed or cancelled
      if ((editMilestoneStatus === 'completed' || editMilestoneStatus === 'cancelled') && !editMilestoneEndDate) {
        toast({
          title: "End date required",
          description: `Please provide the actual end date when ${editMilestoneStatus === 'completed' ? 'completing' : 'cancelling'} a milestone.`,
          variant: "destructive",
        });
        return;
      }

      saveMilestoneMutation.mutate({
        cycleId: activeCycle.id,
        type: editingMilestone.type,
        title: editingMilestone.title,
        date: editMilestoneDate,
        startDate: editMilestoneStartDate || undefined,
        endDate: editMilestoneEndDate || undefined,
        notes: editMilestoneNotes,
        status: editMilestoneStatus,
        completed: editMilestoneStatus === "completed",
      });
      return;
    }

    // Original save milestone logic for regular form
    if (!milestoneType || !milestoneDate || !activeCycle) {
      toast({
        title: "Required fields",
        description: "Please fill in milestone type and date.",
        variant: "destructive",
      });
      return;
    }

    // Create a readable title for the milestone
    const titles = {
      "stimulation-start": "Stimulation Started",
      "trigger-shot": "Trigger Shot",
      "egg-collection": "Egg Collection",
      "embryo-transfer": "Embryo Transfer",
      "lining-prep": "Lining Preparation", 
      "frozen-transfer": "Frozen Embryo Transfer",
      "iui-procedure": "IUI Procedure",
      "beta-test": "Beta Test",
      "other": "Other Milestone"
    };

    saveMilestoneMutation.mutate({
      cycleId: activeCycle.id,
      type: milestoneType,
      title: titles[milestoneType as keyof typeof titles] || milestoneType,
      date: milestoneDate,
      notes: milestoneNotes,
    });
  };

  const updateMilestoneMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("PATCH", `/api/milestones/${editingMilestone.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cycles", activeCycle?.id, "milestones"] });
      toast({
        title: "Milestone updated",
        description: "Your milestone has been successfully updated.",
      });
      setEditingMilestone(null);
      setEditMilestoneStatus("");
      setEditMilestoneDate("");
      setEditMilestoneNotes("");
      setShowEditDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update milestone. Please try again.",
        variant: "destructive",
      });
    },
  });

  const saveTestResultMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/test-results", data);
    },
    onSuccess: () => {
      if (activeCycle) {
        queryClient.invalidateQueries({ queryKey: [`/api/cycles/${activeCycle.id}/test-results`] });
      }
      toast({
        title: "Test result saved",
        description: "Your test result has been saved successfully.",
      });
      // Reset form
      setShowAddTest(false);
      setSelectedTestType("");
      setTestDate(new Date());
      setTestNotes("");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to save test result. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveTest = () => {
    if (!activeCycle) {
      toast({
        title: "No active cycle",
        description: "Please start a cycle before logging test results.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedTestType) {
      toast({
        title: "Test type required",
        description: "Please select a test type.",
        variant: "destructive",
      });
      return;
    }

    // Map test type to the format expected by the API
    // Schema expects: type (blood, ultrasound, etc.) and name (specific test name)
    let type: string;
    let name: string;

    switch (selectedTestType) {
      case 'blood-work':
        type = 'blood';
        name = 'general_blood_work';
        break;
      case 'ultrasounds':
        type = 'ultrasound';
        name = 'ultrasound_scan';
        break;
      case 'lining-scan':
        type = 'ultrasound';
        name = 'endometrial_thickness';
        break;
      case 'egg-collection':
        type = 'procedure';
        name = 'egg_collection';
        break;
      default:
        type = 'other';
        name = selectedTestType;
    }

    saveTestResultMutation.mutate({
      cycleId: activeCycle.id,
      type: type,
      name: name,
      date: testDate.toISOString().split('T')[0],
      value: testNotes || null,
      notes: testNotes || null,
    });
  };

  const handleUpdateMilestone = () => {
    if (!editMilestoneStatus || !editMilestoneDate) {
      toast({
        title: "Required fields",
        description: "Please fill in status and date.",
        variant: "destructive",
      });
      return;
    }

    // Validate start date is provided when status is not pending
    if (editMilestoneStatus !== 'pending' && !editMilestoneStartDate) {
      toast({
        title: "Start date required",
        description: "Please provide the actual start date for this milestone.",
        variant: "destructive",
      });
      return;
    }

    // Validate end date is provided when status is completed or cancelled
    if ((editMilestoneStatus === 'completed' || editMilestoneStatus === 'cancelled') && !editMilestoneEndDate) {
      toast({
        title: "End date required",
        description: `Please provide the actual end date when ${editMilestoneStatus === 'completed' ? 'completing' : 'cancelling'} a milestone.`,
        variant: "destructive",
      });
      return;
    }

    updateMilestoneMutation.mutate({
      date: editMilestoneDate,
      startDate: editMilestoneStartDate || undefined,
      endDate: editMilestoneEndDate || undefined,
      notes: editMilestoneNotes,
      status: editMilestoneStatus,
      completed: editMilestoneStatus === "completed",
    });
  };

  const addMedicationMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/medications", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cycles", activeCycle?.id, "medications"] });
      toast({
        title: "Medication added",
        description: "Your medication has been successfully added.",
      });
      // Reset form
      setSelectedMedication("");
      setMedicationName("");
      setMedicationDosage("");
      setMedicationTime("");
      setMedicationFrequency("");
      setMedicationReminder(false);
      setMedicationStartDate(new Date());
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to add medication. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAddMedication = () => {
    if (!activeCycle) {
      toast({
        title: "No active cycle",
        description: "Please start a cycle before adding medications.",
        variant: "destructive",
      });
      return;
    }

    const name = selectedMedication === "Custom" ? medicationName : selectedMedication;
    
    if (!name || !medicationDosage || !medicationFrequency) {
      toast({
        title: "Required fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    // Format date in local timezone to avoid timezone offset issues
    const year = medicationStartDate.getFullYear();
    const month = String(medicationStartDate.getMonth() + 1).padStart(2, '0');
    const day = String(medicationStartDate.getDate()).padStart(2, '0');
    const formattedStartDate = `${year}-${month}-${day}`;

    addMedicationMutation.mutate({
      cycleId: activeCycle.id,
      name: name,
      dosage: medicationDosage,
      frequency: medicationFrequency,
      time: medicationTime,
      startDate: formattedStartDate,
    });
  };

  const endMedicationMutation = useMutation({
    mutationFn: async (data: { id: string; endDate: string }) => {
      await apiRequest("PATCH", `/api/medications/${data.id}`, { endDate: data.endDate });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cycles", activeCycle?.id, "medications"] });
      toast({
        title: "Medication ended",
        description: "End date has been set for this medication.",
      });
      setShowEndMedication(false);
      setEndingMedication(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to end medication. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEndMedication = () => {
    if (!endingMedication) return;

    // Format date in local timezone to avoid timezone offset issues
    const year = medicationEndDate.getFullYear();
    const month = String(medicationEndDate.getMonth() + 1).padStart(2, '0');
    const day = String(medicationEndDate.getDate()).padStart(2, '0');
    const formattedDate = `${year}-${month}-${day}`;

    endMedicationMutation.mutate({
      id: endingMedication.id,
      endDate: formattedDate,
    });
  };

  const handleEditPendingMilestone = (milestoneType: string, title: string) => {
    // Check if this milestone already exists in saved milestones
    const existingMilestone = milestones.find(m => m.type === milestoneType);
    
    if (existingMilestone) {
      // Edit existing milestone
      setEditingMilestone(existingMilestone);
      setEditMilestoneStatus(existingMilestone.status || "pending");
      setEditMilestoneDate(existingMilestone.date);
      setEditMilestoneStartDate(existingMilestone.startDate || "");
      setEditMilestoneEndDate(existingMilestone.endDate || "");
      setEditMilestoneNotes(existingMilestone.notes || "");
    } else {
      // Create new milestone from template
      const newMilestone = {
        id: `temp-${milestoneType}`,
        type: milestoneType,
        title: title,
        cycleId: activeCycle?.id,
        isNew: true
      };
      setEditingMilestone(newMilestone);
      setEditMilestoneStatus("in-progress");
      setEditMilestoneDate("");
      setEditMilestoneNotes("");
    }
    setShowEditDialog(true);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle2 className="text-primary-foreground" size={16} />;
      case "in-progress":
        return <AlertCircle className="text-primary-foreground" size={16} />;
      case "cancelled":
        return <X className="text-primary-foreground" size={16} />;
      case "pending":
        return <Clock className="text-muted-foreground" size={16} />;
      default:
        return <AlertCircle className="text-muted-foreground" size={16} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-primary";
      case "in-progress":
        return "bg-primary/80";
      case "cancelled":
        return "bg-slate-500";
      case "pending":
        return "bg-muted";
      default:
        return "bg-muted";
    }
  };

  const getBadgeStyles = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-primary/10 text-primary border-primary/20";
      case "in-progress":
        return "bg-primary/5 text-primary/80 border-primary/30";
      case "pending":
        return "bg-muted text-muted-foreground border-border";
      case "cancelled":
        return "bg-slate-50 text-slate-600 border-slate-200";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  const getPredictiveText = (milestoneName: string, cycleType: string, startDate: string) => {
    const milestone = cycleMilestones.find(m => m.name === milestoneName);
    if (milestone) {
      return `Usually day ${milestone.day} of cycle`;
    }
    
    // Fallback for unmapped types
    return "Pending";
  };

  // Load medication data
  const [commonMedications, setCommonMedications] = useState<Array<{name: string, type: string, category: string}>>([]);
  
  useEffect(() => {
    const loadMedications = async () => {
      try {
        console.log('[Medications] Loading medication data...');
        const medications = await loadMedicationData();
        console.log('[Medications] Loaded medications:', medications.length, medications.map(m => m.name));
        
        if (medications.length === 0) {
          console.warn('[Medications] No medications loaded, using fallback');
          // Fallback to basic list if JSON fails to load
          setCommonMedications([
            { name: "Gonal-F", type: "hormone", category: "Recombinant FSH" },
            { name: "Puregon", type: "hormone", category: "Recombinant FSH" },
            { name: "Menopur", type: "hormone", category: "hMG" },
            { name: "Orgalutran", type: "hormone", category: "GnRH Antagonist" },
            { name: "Cetrotide", type: "hormone", category: "GnRH Antagonist" },
            { name: "Lucrin", type: "hormone", category: "GnRH Agonist" },
            { name: "Ovidrel", type: "hormone", category: "hCG Trigger" },
            { name: "Pregnyl", type: "hormone", category: "hCG Trigger" },
            { name: "Crinone", type: "progesterone", category: "Progesterone" },
            { name: "Utrogestan", type: "progesterone", category: "Progesterone" }
          ]);
        } else {
          // Map to the format expected by the UI
          const mappedMedications = medications.map(med => ({
            name: med.name,
            type: med.class.toLowerCase().replace(/\s+/g, '-'), // Convert class to type format
            category: med.class // Use class as category
          }));
          console.log('[Medications] Mapped medications:', mappedMedications.length, mappedMedications.map(m => m.name));
          setCommonMedications(mappedMedications);
        }
      } catch (error) {
        console.error('[Medications] Error loading medications:', error);
        // Fallback to basic list if JSON fails to load
        setCommonMedications([
          { name: "Gonal-F", type: "hormone", category: "Recombinant FSH" },
          { name: "Puregon", type: "hormone", category: "Recombinant FSH" },
          { name: "Menopur", type: "hormone", category: "hMG" },
          { name: "Orgalutran", type: "hormone", category: "GnRH Antagonist" },
          { name: "Cetrotide", type: "hormone", category: "GnRH Antagonist" },
          { name: "Lucrin", type: "hormone", category: "GnRH Agonist" },
          { name: "Ovidrel", type: "hormone", category: "hCG Trigger" },
          { name: "Pregnyl", type: "hormone", category: "hCG Trigger" },
          { name: "Crinone", type: "progesterone", category: "Progesterone" },
          { name: "Utrogestan", type: "progesterone", category: "Progesterone" }
        ]);
      }
    };
    loadMedications();
  }, []);

  const filteredMedications = commonMedications.filter(med => {
    const searchMatch = med.name.toLowerCase().includes(medicationSearch.toLowerCase());
    // Map filter values to medication classes
    let typeMatch = true;
    if (selectedMedicationType && selectedMedicationType !== "" && selectedMedicationType !== "all") {
      const categoryLower = med.category.toLowerCase();
      typeMatch = 
        (selectedMedicationType === "recombinant-fsh" && categoryLower.includes("recombinant fsh")) ||
        (selectedMedicationType === "hmg" && categoryLower.includes("hmg")) ||
        (selectedMedicationType === "gnrh-antagonist" && categoryLower.includes("gnrh antagonist")) ||
        (selectedMedicationType === "gnrh-agonist" && categoryLower.includes("gnrh agonist")) ||
        (selectedMedicationType === "hcg" && categoryLower.includes("hcg")) ||
        (selectedMedicationType === "progesterone" && categoryLower.includes("progesterone")) ||
        med.type === selectedMedicationType;
    }
    return searchMatch && typeMatch;
  });

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="px-6 pt-8 pb-6">
        <Card className="rounded-2xl p-5 shadow-sm" style={{ backgroundColor: 'hsl(74, 17%, 78%)' }}>
          <div className="text-center">
            <h1 className="text-xl font-bold text-foreground mb-1" data-testid="header-title">
              Track Your Journey
            </h1>
            <p className="text-sm text-muted-foreground" data-testid="header-subtitle">
              Log medications, symptoms & test results
            </p>
          </div>
        </Card>
      </div>
      
      {/* Tabs */}
      <div className="px-6 mb-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-4 bg-muted rounded-2xl p-1 w-full h-auto">
            <TabsTrigger 
              value="cycle"
              className="py-3 px-4 rounded-xl text-sm font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              data-testid="tab-cycle"
            >
              Cycle
            </TabsTrigger>
            <TabsTrigger 
              value="meds"
              className="py-3 px-4 rounded-xl text-sm font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              data-testid="tab-meds"
            >
              Meds
            </TabsTrigger>
            <TabsTrigger 
              value="symptoms"
              className="py-3 px-4 rounded-xl text-sm font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              data-testid="tab-symptoms"
            >
              Symptoms
            </TabsTrigger>
            <TabsTrigger 
              value="events"
              className="py-3 px-4 rounded-xl text-sm font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm"
              data-testid="tab-events"
            >
              Results
            </TabsTrigger>
          </TabsList>
          
          {/* Cycle Tab */}
          <TabsContent value="cycle" className="mt-6 space-y-3">
            {!activeCycle ? (
              /* Start New Cycle */
              <Card className="rounded-2xl p-6 shadow-sm">
                <div className="flex items-center space-x-3 mb-4">
                  <CalendarIcon className="text-foreground" size={20} />
                  <div>
                    <h3 className="font-semibold text-foreground" data-testid="start-cycle-title">
                      Start New Cycle
                    </h3>
                    <p className="text-sm text-muted-foreground" data-testid="start-cycle-subtitle">
                      Begin tracking a new treatment cycle
                    </p>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="cycle-type" className="text-sm font-medium text-foreground">
                      Cycle Type
                    </Label>
                    <Select value={newCycleType} onValueChange={setNewCycleType}>
                      <SelectTrigger className="mt-1" data-testid="select-cycle-type">
                        <SelectValue placeholder="Select cycle type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ivf-fresh">IVF Fresh Cycle</SelectItem>
                        <SelectItem value="ivf-frozen">IVF Frozen Cycle (FET)</SelectItem>
                        <SelectItem value="iui">IUI Cycle</SelectItem>
                        <SelectItem value="monitoring">Monitoring Cycle</SelectItem>
                        <SelectItem value="natural">Natural Cycle</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="start-date" className="text-sm font-medium text-foreground">
                      Start Date
                    </Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={newCycleStartDate}
                      onChange={(e) => setNewCycleStartDate(e.target.value)}
                      className="mt-1"
                      data-testid="input-start-date"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="clinic" className="text-sm font-medium text-foreground">
                      Clinic
                    </Label>
                    <Input
                      id="clinic"
                      value={newCycleClinic}
                      onChange={(e) => setNewCycleClinic(e.target.value)}
                      placeholder="Enter clinic name"
                      className="mt-1"
                      data-testid="input-clinic"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="doctor" className="text-sm font-medium text-foreground">
                      Doctor
                    </Label>
                    <Input
                      id="doctor"
                      value={newCycleDoctor}
                      onChange={(e) => setNewCycleDoctor(e.target.value)}
                      placeholder="Enter doctor name"
                      className="mt-1"
                      data-testid="input-doctor"
                    />
                  </div>
                  
                  <Button
                    onClick={handleStartCycle}
                    disabled={startCycleMutation.isPending || !newCycleType || !newCycleStartDate}
                    className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
                    data-testid="button-start-cycle"
                  >
                    {startCycleMutation.isPending ? "Starting..." : "Start Cycle Tracking"}
                  </Button>
                </div>
              </Card>
            ) : (
              /* Detailed Cycle Status View */
              <>
                {/* Cycle Progress Header */}
                <Card className="rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <Target className="text-primary" size={24} />
                      <div>
                        <h3 className="font-semibold text-foreground" data-testid="cycle-status-title">
                          {activeCycle.type === 'ivf-fresh' ? 'IVF Fresh Cycle' : 
                           activeCycle.type === 'ivf-frozen' ? 'Frozen Embryo Transfer' :
                           activeCycle.type === 'iui' ? 'IUI Cycle' :
                           activeCycle.type === 'monitoring' ? 'Monitoring Cycle' : 'Natural Cycle'}
                        </h3>
                        <p className="text-sm text-muted-foreground" data-testid="cycle-status-subtitle">
                          Day {Math.ceil((Date.now() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24))} • Started {new Date(activeCycle.startDate).toLocaleDateString('en-AU')}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20" data-testid="cycle-status-badge">
                      {activeCycle.status}
                    </Badge>
                  </div>

                  {/* Progress Bar */}
                  <div className="mb-6">
                    <div className="flex justify-between text-sm text-muted-foreground mb-2">
                      <span>Cycle Progress</span>
                      <span>
                        {activeCycle.type === 'ivf-fresh' ? '~28 days' :
                         activeCycle.type === 'ivf-frozen' ? '~21 days' :
                         activeCycle.type === 'iui' ? '~14 days' : '~28 days'}
                      </span>
                    </div>
                    <Progress 
                      value={Math.min(100, (Math.ceil((Date.now() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) / 28) * 100)} 
                      className="h-2"
                      data-testid="cycle-progress-bar"
                    />
                  </div>

                  {/* Current Phase Indicator */}
                  {currentPhase && (
                    <div className="mb-4 p-4 bg-muted/50 rounded-lg border border-border" data-testid="phase-indicator-tracking">
                      <div className="flex items-center space-x-2 mb-2">
                        <span className="text-xl" role="img" aria-label="phase-icon">{currentPhase.icon}</span>
                        <h4 className={`font-semibold ${currentPhase.color}`} data-testid="phase-name-tracking">
                          {currentPhase.name}
                        </h4>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3" data-testid="phase-description-tracking">
                        {currentPhase.description}
                      </p>
                      {currentPhase.tips && currentPhase.tips.length > 0 && (
                        <div className="space-y-1.5">
                          {currentPhase.tips.slice(0, 3).map((tip, index) => (
                            <div key={index} className="flex items-start space-x-2">
                              <Lightbulb className="text-amber-500 mt-0.5 flex-shrink-0" size={14} />
                              <span className="text-xs text-muted-foreground" data-testid={`phase-tip-${index}`}>
                                {tip}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Clinic & Doctor Info */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    {activeCycle.clinic && (
                      <div className="flex items-center space-x-2">
                        <MapPin className="text-muted-foreground" size={16} />
                        <span className="text-sm font-medium text-foreground" data-testid="cycle-clinic">
                          {activeCycle.clinic}
                        </span>
                      </div>
                    )}
                    {activeCycle.doctor && (
                      <div className="flex items-center space-x-2">
                        <Stethoscope className="text-muted-foreground" size={16} />
                        <span className="text-sm font-medium text-foreground" data-testid="cycle-doctor">
                          {activeCycle.doctor}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 text-xs px-2" 
                      onClick={() => setShowMilestoneForm(!showMilestoneForm)}
                      data-testid="button-add-milestone"
                    >
                      <Plus size={14} className="mr-1 flex-shrink-0" />
                      <span>Add</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="flex-1 text-xs px-2" 
                      onClick={() => setShowCycleActions(!showCycleActions)}
                      data-testid="button-manage-cycle"
                    >
                      <CalendarIcon size={14} className="mr-1 flex-shrink-0" />
                      <span>Manage</span>
                    </Button>
                  </div>
                </Card>

                {/* Sleek Edit Milestone Dialog */}
                <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-lg font-semibold text-foreground">
                        {editingMilestone?.title}
                      </DialogTitle>
                      <div className="sr-only">Edit milestone status, date, and notes</div>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label className="text-sm font-medium text-foreground">Status</Label>
                          <Select value={editMilestoneStatus} onValueChange={setEditMilestoneStatus}>
                            <SelectTrigger className="mt-1" data-testid="select-milestone-status">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="in-progress">In Progress</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-sm font-medium text-foreground">Expected Date</Label>
                          <Input
                            type="date"
                            value={editMilestoneDate}
                            onChange={(e) => setEditMilestoneDate(e.target.value)}
                            className="mt-1"
                            data-testid="input-milestone-expected-date"
                          />
                        </div>
                      </div>
                      
                      {/* Show Start Date when status is not pending */}
                      {editMilestoneStatus && editMilestoneStatus !== 'pending' && (
                        <div>
                          <Label className="text-sm font-medium text-foreground">
                            Actual Start Date {editMilestoneStatus === 'in-progress' && <span className="text-red-500">*</span>}
                          </Label>
                          <Input
                            type="date"
                            value={editMilestoneStartDate}
                            onChange={(e) => setEditMilestoneStartDate(e.target.value)}
                            className="mt-1"
                            data-testid="input-milestone-start-date"
                            required={editMilestoneStatus !== 'pending'}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            When did you start this milestone?
                          </p>
                        </div>
                      )}
                      
                      {/* Show End Date when status is completed or cancelled */}
                      {(editMilestoneStatus === 'completed' || editMilestoneStatus === 'cancelled') && (
                        <div>
                          <Label className="text-sm font-medium text-foreground">
                            Actual End Date <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            type="date"
                            value={editMilestoneEndDate}
                            onChange={(e) => setEditMilestoneEndDate(e.target.value)}
                            className="mt-1"
                            data-testid="input-milestone-end-date"
                            required
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            When did you {editMilestoneStatus === 'completed' ? 'complete' : 'cancel'} this milestone?
                          </p>
                        </div>
                      )}
                      
                      <div>
                        <Label className="text-sm font-medium text-foreground">Notes (optional)</Label>
                        <Textarea
                          placeholder="Add details about this milestone..."
                          value={editMilestoneNotes}
                          onChange={(e) => setEditMilestoneNotes(e.target.value)}
                          className="mt-1"
                          rows={3}
                          data-testid="textarea-milestone-notes"
                        />
                      </div>
                      
                      <div className="flex gap-2 pt-2">
                        <Button 
                          className="flex-1 text-xs sm:text-sm px-3" 
                          onClick={editingMilestone?.isNew ? handleSaveMilestone : handleUpdateMilestone}
                          disabled={saveMilestoneMutation.isPending || updateMilestoneMutation.isPending}
                        >
                          {editingMilestone?.isNew 
                            ? (saveMilestoneMutation.isPending ? "Saving..." : "Save")
                            : (updateMilestoneMutation.isPending ? "Updating..." : "Update")
                          }
                        </Button>
                        <Button 
                          variant="outline" 
                          className="flex-1 text-xs sm:text-sm px-3" 
                          onClick={() => setShowEditDialog(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>

                {/* Milestone Details Dialog */}
                <Dialog open={!!selectedMilestoneDetails} onOpenChange={() => setSelectedMilestoneDetails(null)}>
                  <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                      <DialogTitle className="text-lg font-semibold text-foreground">
                        {selectedMilestoneDetails?.name}
                      </DialogTitle>
                      {selectedMilestoneDetails?.day && (
                        <p className="text-sm text-muted-foreground">
                          Usually occurs on day {selectedMilestoneDetails.day} of your cycle
                        </p>
                      )}
                    </DialogHeader>
                    {selectedMilestoneDetails && (
                      <div className="space-y-4 py-4">
                        {/* Medical Details */}
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <Stethoscope size={16} className="text-primary" />
                            <h4 className="font-medium text-foreground">Medical Details</h4>
                          </div>
                          <p className="text-sm text-muted-foreground pl-6">
                            {selectedMilestoneDetails.medicalDetails}
                          </p>
                        </div>
                        
                        {/* Patient Insights */}
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <AlertCircle size={16} className="text-blue-500" />
                            <h4 className="font-medium text-foreground">What to Expect</h4>
                          </div>
                          <p className="text-sm text-muted-foreground pl-6">
                            {selectedMilestoneDetails.patientInsights}
                          </p>
                        </div>
                        
                        {/* Tips */}
                        {selectedMilestoneDetails.tips && selectedMilestoneDetails.tips.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Lightbulb size={16} className="text-yellow-500" />
                              <h4 className="font-medium text-foreground">Helpful Tips</h4>
                            </div>
                            <ul className="text-sm text-muted-foreground pl-6 space-y-1">
                              {selectedMilestoneDetails.tips.map((tip: string, index: number) => (
                                <li key={index} className="flex items-start space-x-2">
                                  <span className="text-primary mt-1">•</span>
                                  <span>{tip}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </DialogContent>
                </Dialog>

                {/* Add Milestone Form */}
                {showMilestoneForm && (
                  <Card className="rounded-2xl p-6 shadow-sm border-primary/20">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-foreground" data-testid="add-milestone-title">
                        Add Milestone
                      </h3>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setShowMilestoneForm(false)}
                        data-testid="button-close-milestone-form"
                      >
                        <X size={16} />
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="milestone-type" className="text-sm font-medium text-foreground">
                          Milestone Type
                        </Label>
                        <Select value={milestoneType} onValueChange={setMilestoneType}>
                          <SelectTrigger className="mt-1" data-testid="select-milestone-type">
                            <SelectValue placeholder="Select milestone" />
                          </SelectTrigger>
                          <SelectContent>
                            {activeCycle?.type === 'ivf-fresh' && (
                              <>
                                <SelectItem value="stimulation-start">Stimulation Started</SelectItem>
                                <SelectItem value="trigger-shot">Trigger Shot</SelectItem>
                                <SelectItem value="egg-collection">Egg Collection</SelectItem>
                                <SelectItem value="embryo-transfer">Embryo Transfer</SelectItem>
                              </>
                            )}
                            {activeCycle?.type === 'ivf-frozen' && (
                              <>
                                <SelectItem value="lining-prep">Lining Preparation</SelectItem>
                                <SelectItem value="frozen-transfer">Frozen Embryo Transfer</SelectItem>
                              </>
                            )}
                            {activeCycle?.type === 'iui' && (
                              <SelectItem value="iui-procedure">IUI Procedure</SelectItem>
                            )}
                            <SelectItem value="beta-test">Beta Test</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="milestone-date" className="text-sm font-medium text-foreground">
                          Date
                        </Label>
                        <Input
                          id="milestone-date"
                          type="date"
                          value={milestoneDate}
                          onChange={(e) => setMilestoneDate(e.target.value)}
                          className="mt-1"
                          data-testid="input-milestone-date"
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="milestone-notes" className="text-sm font-medium text-foreground">
                          Notes (optional)
                        </Label>
                        <Textarea
                          id="milestone-notes"
                          placeholder="Add any details about this milestone..."
                          value={milestoneNotes}
                          onChange={(e) => setMilestoneNotes(e.target.value)}
                          className="mt-1"
                          rows={3}
                          data-testid="textarea-milestone-notes"
                        />
                      </div>
                      
                      <div className="flex gap-2">
                        <Button 
                          className="flex-1 text-xs sm:text-sm px-3" 
                          onClick={handleSaveMilestone}
                          disabled={saveMilestoneMutation.isPending}
                          data-testid="button-save-milestone"
                        >
                          {saveMilestoneMutation.isPending ? "Saving..." : "Save"}
                        </Button>
                        <Button 
                          variant="outline" 
                          className="flex-1 text-xs sm:text-sm px-3" 
                          onClick={() => setShowMilestoneForm(false)}
                          data-testid="button-cancel-milestone"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </Card>
                )}

                {/* Cycle Management Actions */}
                {showCycleActions && (
                  <Card className="rounded-2xl p-6 shadow-sm border-primary/20">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-semibold text-foreground" data-testid="cycle-actions-title">
                        Cycle Management
                      </h3>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => setShowCycleActions(false)}
                        data-testid="button-close-cycle-actions"
                      >
                        <X size={16} />
                      </Button>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="p-4 bg-muted/30 rounded-xl">
                        <h4 className="font-medium text-foreground mb-2" data-testid="finish-cycle-title">
                          Complete Cycle
                        </h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Mark this cycle as completed with a result
                        </p>
                        <div className="flex space-x-2">
                          <Button 
                            size="sm" 
                            className="bg-green-600 hover:bg-green-700 text-white"
                            onClick={() => handleFinishCycle('positive')}
                            disabled={finishCycleMutation.isPending}
                            data-testid="button-positive-result"
                          >
                            Positive Result
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleFinishCycle('negative')}
                            disabled={finishCycleMutation.isPending}
                            data-testid="button-negative-result"
                          >
                            Negative Result
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline"
                            onClick={() => handleFinishCycle('ongoing')}
                            disabled={finishCycleMutation.isPending}
                            data-testid="button-ongoing-result"
                          >
                            Ongoing
                          </Button>
                        </div>
                      </div>
                      
                      <div className="p-4 bg-red-50 dark:bg-red-950/20 rounded-xl">
                        <h4 className="font-medium text-foreground mb-2" data-testid="cancel-cycle-title">
                          Cancel Cycle
                        </h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Cancel this cycle if treatment was discontinued
                        </p>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="border-red-200 text-red-600 hover:bg-red-50"
                          onClick={handleCancelCycle}
                          disabled={finishCycleMutation.isPending}
                          data-testid="button-cancel-cycle"
                        >
                          {finishCycleMutation.isPending ? "Cancelling..." : "Cancel Cycle"}
                        </Button>
                      </div>

                      <div className="p-4 bg-blue-50 dark:bg-blue-950/20 rounded-xl">
                        <h4 className="font-medium text-foreground mb-2" data-testid="generate-summary-title">
                          Generate Summary Report
                        </h4>
                        <p className="text-sm text-muted-foreground mb-4">
                          Create a comprehensive report of your cycle for your records or to share with your doctor
                        </p>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="border-blue-200 text-blue-600 hover:bg-blue-50"
                          onClick={handleGenerateSummary}
                          data-testid="button-generate-summary"
                        >
                          <FileText size={16} className="mr-2" />
                          Generate Summary
                        </Button>
                      </div>
                    </div>
                  </Card>
                )}

                {/* Milestones Timeline */}
                <Card className="rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center space-x-3 mb-4">
                    <CheckCircle2 className="text-primary" size={20} />
                    <h3 className="font-semibold text-foreground" data-testid="milestones-title">
                      Cycle Milestones
                    </h3>
                  </div>

                  <div className="space-y-4">
                    {/* Cycle Start - Always completed */}
                    <div className="flex items-center space-x-3 p-3 border border-border rounded-xl">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                        <CheckCircle2 className="text-primary-foreground" size={16} />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-foreground" data-testid="milestone-cycle-start">
                          Cycle Started
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {new Date(activeCycle.startDate).toLocaleDateString('en-AU')}
                        </p>
                      </div>
                      <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                        Completed
                      </Badge>
                    </div>

                    {/* Show actual saved milestones */}
                    {milestones.map((milestone) => {
                      // Determine status from milestone data
                      const getDisplayStatus = (milestone: any) => {
                        // Use the new status field if available, fallback to completed boolean
                        if (milestone.status) return milestone.status;
                        if (milestone.completed === false) return "in-progress";
                        if (milestone.completed === true) return "completed"; 
                        return "pending"; // default to pending instead of in-progress
                      };
                      
                      const displayStatus = getDisplayStatus(milestone);
                      const statusLabels = {
                        "in-progress": "In Progress",
                        "completed": "Completed", 
                        "cancelled": "Cancelled",
                        "pending": "Pending"
                      };
                      
                      return (
                        <div 
                          key={milestone.id} 
                          className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                          onClick={() => {
                            setEditingMilestone(milestone);
                            setEditMilestoneStatus(displayStatus);
                            setEditMilestoneDate(milestone.date);
                            setEditMilestoneNotes(milestone.notes || "");
                            setShowEditDialog(true);
                          }}
                        >
                          <div className={`w-8 h-8 ${getStatusColor(displayStatus)} rounded-full flex items-center justify-center`}>
                            {getStatusIcon(displayStatus)}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium text-foreground" data-testid={`milestone-${milestone.id}`}>
                              {milestone.title}
                            </h4>
                            <p className="text-sm text-muted-foreground">
                              {displayStatus !== "pending" ? (
                                <>
                                  {new Date(milestone.date).toLocaleDateString('en-AU')}
                                  {milestone.notes && " • " + milestone.notes}
                                </>
                              ) : (
                                getPredictiveText(milestone.title, activeCycle.type, activeCycle.startDate) + (milestone.notes ? " • " + milestone.notes : "")
                              )}
                            </p>
                            {/* Add info button to show milestone details */}
                            <div className="mt-2 flex items-center space-x-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-6 px-2 text-xs"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const loadMilestoneDetails = async () => {
                                    const details = await getMilestoneByName(activeCycle.type, milestone.title);
                                    setSelectedMilestoneDetails(details);
                                  };
                                  loadMilestoneDetails();
                                }}
                              >
                                <Info size={12} className="mr-1" />
                                Details
                              </Button>
                            </div>
                          </div>
                          <Badge variant="outline" className={getBadgeStyles(displayStatus)}>
                            {statusLabels[displayStatus as keyof typeof statusLabels] || "Pending"}
                          </Badge>
                        </div>
                      );
                    })}

                    {/* Dynamic milestones based on cycle type */}
                    {activeCycle.type === 'ivf-fresh' && (
                      <>
                        {!milestones.some(m => m.type === 'stimulation-start') && (
                          <div className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                               onClick={() => handleEditPendingMilestone('stimulation-start', 'Ovarian Stimulation')}>
                            <div className={`w-8 h-8 ${getStatusColor("pending")} rounded-full flex items-center justify-center`}>
                              {getStatusIcon("pending")}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground" data-testid="milestone-stimulation">
                                Ovarian Stimulation
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {getPredictiveText('stimulation-start', activeCycle.type, activeCycle.startDate)}
                              </p>
                            </div>
                            <Badge variant="outline" className={getBadgeStyles("pending")}>
                              Pending
                            </Badge>
                          </div>
                        )}

                        {!milestones.some(m => m.type === 'egg-collection') && (
                          <div className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                               onClick={() => handleEditPendingMilestone('egg-collection', 'Egg Collection')}>
                            <div className={`w-8 h-8 ${getStatusColor("pending")} rounded-full flex items-center justify-center`}>
                              {getStatusIcon("pending")}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground" data-testid="milestone-egg-collection">
                                Egg Collection
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {getPredictiveText('egg-collection', activeCycle.type, activeCycle.startDate)}
                              </p>
                            </div>
                            <Badge variant="outline" className={getBadgeStyles("pending")}>
                              Pending
                            </Badge>
                          </div>
                        )}

                        {!milestones.some(m => m.type === 'embryo-transfer') && (
                          <div className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                               onClick={() => handleEditPendingMilestone('embryo-transfer', 'Embryo Transfer')}>
                            <div className={`w-8 h-8 ${getStatusColor("pending")} rounded-full flex items-center justify-center`}>
                              {getStatusIcon("pending")}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground" data-testid="milestone-embryo-transfer">
                                Embryo Transfer
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {getPredictiveText('embryo-transfer', activeCycle.type, activeCycle.startDate)}
                              </p>
                            </div>
                            <Badge variant="outline" className={getBadgeStyles("pending")}>
                              Pending
                            </Badge>
                          </div>
                        )}
                      </>
                    )}

                    {activeCycle.type === 'ivf-frozen' && (
                      <>
                        {!milestones.some(m => m.type === 'lining-prep') && (
                          <div className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                               onClick={() => handleEditPendingMilestone('lining-prep', 'Lining Preparation')}>
                            <div className={`w-8 h-8 ${getStatusColor("pending")} rounded-full flex items-center justify-center`}>
                              {getStatusIcon("pending")}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground" data-testid="milestone-lining-prep">
                                Lining Preparation
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {getPredictiveText('lining-prep', activeCycle.type, activeCycle.startDate)}
                              </p>
                            </div>
                            <Badge variant="outline" className={getBadgeStyles("pending")}>
                              Pending
                            </Badge>
                          </div>
                        )}

                        {!milestones.some(m => m.type === 'frozen-transfer') && (
                          <div className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                               onClick={() => handleEditPendingMilestone('frozen-transfer', 'Frozen Embryo Transfer')}>
                            <div className={`w-8 h-8 ${getStatusColor("pending")} rounded-full flex items-center justify-center`}>
                              {getStatusIcon("pending")}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground" data-testid="milestone-frozen-transfer">
                                Frozen Embryo Transfer
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {getPredictiveText('frozen-transfer', activeCycle.type, activeCycle.startDate)}
                              </p>
                            </div>
                            <Badge variant="outline" className={getBadgeStyles("pending")}>
                              Pending
                            </Badge>
                          </div>
                        )}
                      </>
                    )}

                    {activeCycle.type === 'iui' && (
                      <>
                        {!milestones.some(m => m.type === 'iui-procedure') && (
                          <div className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                               onClick={() => handleEditPendingMilestone('iui-procedure', 'IUI Procedure')}>
                            <div className={`w-8 h-8 ${getStatusColor("pending")} rounded-full flex items-center justify-center`}>
                              {getStatusIcon("pending")}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground" data-testid="milestone-iui-procedure">
                                IUI Procedure
                              </h4>
                              <p className="text-sm text-muted-foreground">
                                {getPredictiveText('iui-procedure', activeCycle.type, activeCycle.startDate)}
                              </p>
                            </div>
                            <Badge variant="outline" className={getBadgeStyles("pending")}>
                              Pending
                            </Badge>
                          </div>
                        )}
                      </>
                    )}

                    {/* Beta Test - Common to all cycle types */}
                    {!milestones.some(m => m.type === 'beta-test') && (
                      <div className="flex items-center space-x-3 p-3 border border-border rounded-xl cursor-pointer hover:bg-muted/30 transition-colors"
                           onClick={() => handleEditPendingMilestone('beta-test', 'Beta Test')}>
                        <div className={`w-8 h-8 ${getStatusColor("pending")} rounded-full flex items-center justify-center`}>
                          {getStatusIcon("pending")}
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-foreground" data-testid="milestone-beta-test">
                            Beta Test
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {getPredictiveText('beta-test', activeCycle.type, activeCycle.startDate)}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-muted-foreground cursor-pointer hover:bg-muted">
                          Pending
                        </Badge>
                      </div>
                    )}
                  </div>
                </Card>

                {/* Upcoming Events */}
                <Card className="rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center space-x-3 mb-4">
                    <CalendarIcon className="text-primary" size={20} />
                    <h3 className="font-semibold text-foreground" data-testid="upcoming-events-title">
                      Upcoming Events
                    </h3>
                  </div>

                  <div className="space-y-3">
                    {activeCycle.type === 'ivf-fresh' && (
                      <>
                        <div className="flex items-center justify-between p-3 border border-border rounded-xl">
                          <div>
                            <h4 className="font-medium text-foreground text-sm" data-testid="event-monitoring">
                              Monitoring Scan
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              Every 2-3 days during stimulation • Days {Math.ceil((Date.now() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 2}-{Math.ceil((Date.now() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 12}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {Math.ceil((Date.now() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) <= 12 ? 'Active' : 'Completed'}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 border border-border rounded-xl">
                          <div>
                            <h4 className="font-medium text-foreground text-sm" data-testid="event-trigger-shot">
                              Trigger Shot
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              Expected around day 12-14 • {new Date(new Date(activeCycle.startDate).getTime() + 12 * 24 * 60 * 60 * 1000).toLocaleDateString('en-AU')}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            {milestones.some(m => m.type === 'trigger-shot') ? 'Completed' : 'Upcoming'}
                          </Badge>
                        </div>
                      </>
                    )}

                    {activeCycle.type === 'ivf-frozen' && (
                      <>
                        <div className="flex items-center justify-between p-3 border border-border rounded-xl">
                          <div>
                            <h4 className="font-medium text-foreground text-sm" data-testid="event-lining-check">
                              Lining Check
                            </h4>
                            <p className="text-xs text-muted-foreground">
                              Monitor endometrial thickness
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs">
                            Upcoming
                          </Badge>
                        </div>
                      </>
                    )}

                    {activeCycle.type === 'iui' && (
                      <div className="flex items-center justify-between p-3 border border-border rounded-xl">
                        <div>
                          <h4 className="font-medium text-foreground text-sm" data-testid="event-ovulation-monitoring">
                            Ovulation Monitoring
                          </h4>
                          <p className="text-xs text-muted-foreground">
                            Track follicle development
                          </p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          Ongoing
                        </Badge>
                      </div>
                    )}

                    <div className="flex items-center justify-between p-3 border border-border rounded-xl">
                      <div>
                        <h4 className="font-medium text-foreground text-sm" data-testid="event-next-appointment">
                          Next Appointment
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Schedule your next clinic visit
                        </p>
                      </div>
                      <Button variant="outline" size="sm" className="text-xs" data-testid="button-schedule-appointment">
                        Schedule
                      </Button>
                    </div>
                  </div>
                </Card>

                {/* Active Medications Summary */}
                <Card className="rounded-2xl p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <Syringe className="text-primary" size={20} />
                      <h3 className="font-semibold text-foreground" data-testid="active-medications-title">
                        Active Medications
                      </h3>
                    </div>
                    <Button variant="outline" size="sm" data-testid="button-view-all-meds">
                      View All
                    </Button>
                  </div>

                  {medications.length === 0 ? (
                    <div className="text-center py-6">
                      <p className="text-muted-foreground text-sm" data-testid="no-active-medications">
                        No medications scheduled. Add medications in the Meds tab.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {medications.slice(0, 3).map((medication) => (
                        <div key={medication.id} className="flex items-center justify-between p-3 bg-muted/30 rounded-xl">
                          <div>
                            <h4 className="font-medium text-foreground text-sm" data-testid={`active-med-name-${medication.id}`}>
                              {medication.name}
                            </h4>
                            <p className="text-xs text-muted-foreground" data-testid={`active-med-schedule-${medication.id}`}>
                              {medication.dosage} • {medication.time}
                            </p>
                          </div>
                          <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
                            Today
                          </Badge>
                        </div>
                      ))}
                      {medications.length > 3 && (
                        <p className="text-xs text-center text-muted-foreground pt-2" data-testid="more-medications-count">
                          +{medications.length - 3} more medications
                        </p>
                      )}
                    </div>
                  )}
                </Card>
              </>
            )}
          </TabsContent>
          
          {/* Medications Tab */}
          <TabsContent value="meds" className="mt-6 space-y-3">
            <Card className="rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <Syringe className="text-stone-600" size={24} />
                  <h3 className="font-semibold text-foreground" data-testid="medications-title">
                    Today's Medications
                  </h3>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  data-testid="button-add-medication"
                  onClick={() => setShowAddMedication(true)}
                >
                  <Plus size={16} className="mr-2" />
                  Add Medication
                </Button>
              </div>
              
              {todaysMedications.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground" data-testid="no-medications">
                    No medications scheduled for today. Add your medication schedule to track doses.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {todaysMedications.map((medication) => (
                    <div key={medication.id} className="border border-border rounded-xl p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h4 className="font-medium text-foreground" data-testid={`medication-name-${medication.id}`}>
                            {medication.name}
                          </h4>
                          <div className="text-sm text-muted-foreground space-y-1">
                            <p data-testid={`medication-dosage-${medication.id}`}>
                              {medication.dosage}
                            </p>
                            <div className="flex items-center space-x-1">
                              <Clock size={12} />
                              <span data-testid={`medication-time-${medication.id}`}>
                                {medication.time}
                              </span>
                            </div>
                          </div>
                        </div>
                        <Button variant="outline" size="sm" data-testid={`button-log-${medication.id}`}>
                          Log Dose
                        </Button>
                      </div>
                      
                      <div>
                        <Label className="text-xs font-medium text-muted-foreground">
                          Notes (optional)
                        </Label>
                        <Textarea
                          placeholder="Any side effects or observations..."
                          className="mt-1"
                          rows={2}
                          data-testid={`textarea-med-notes-${medication.id}`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
            
            {/* Medication History */}
            <Card className="rounded-2xl p-6 shadow-sm">
              <div className="flex items-center space-x-3 mb-4">
                <Pill className="text-stone-600" size={24} />
                <h3 className="font-semibold text-foreground" data-testid="medication-history-title">
                  Medication History
                </h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4" data-testid="medication-history-subtitle">
                What's been taken to date this cycle
              </p>
              
              {medications.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground" data-testid="no-medication-history">
                    No medications logged for this cycle yet.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {medications.map((medication) => (
                    <div key={medication.id} className="border border-border rounded-xl p-4">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium text-foreground" data-testid={`history-med-name-${medication.id}`}>
                              {medication.name}
                            </h4>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0"
                              onClick={async () => {
                                const info = await getMedicationInfo(medication.name);
                                if (info) {
                                  setSelectedMedicationInfo(info);
                                  setShowMedicationInfo(true);
                                }
                              }}
                              data-testid={`info-history-${medication.id}`}
                              title="View medication information"
                            >
                              <Info size={14} className="text-muted-foreground" />
                            </Button>
                          </div>
                          <p className="text-sm text-muted-foreground" data-testid={`history-med-dosage-${medication.id}`}>
                            {medication.dosage} • {medication.frequency}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Started: {(() => {
                              const startDateStr = medication.startDate instanceof Date 
                                ? medication.startDate.toISOString().split('T')[0]
                                : medication.startDate;
                              const startDate = new Date(startDateStr + 'T00:00:00');
                              return startDate.toLocaleDateString('en-AU');
                            })()}
                            {medication.endDate && (() => {
                              const endDateStr = medication.endDate instanceof Date 
                                ? medication.endDate.toISOString().split('T')[0]
                                : medication.endDate;
                              const endDate = new Date(endDateStr + 'T00:00:00');
                              const startDateStr = medication.startDate instanceof Date 
                                ? medication.startDate.toISOString().split('T')[0]
                                : medication.startDate;
                              const startDate = new Date(startDateStr + 'T00:00:00');
                              
                              // Validate: end date should not be before start date
                              if (endDate < startDate) {
                                console.warn(`[Medication History] ${medication.name}: End date (${endDateStr}) is before start date (${startDateStr})`);
                                return null; // Don't show end date if it's invalid
                              }
                              return ` • Ended: ${endDate.toLocaleDateString('en-AU')}`;
                            })()}
                          </p>
                        </div>
                        {!medication.endDate && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEndingMedication(medication);
                              setMedicationEndDate(new Date());
                              setShowEndMedication(true);
                            }}
                            data-testid={`button-end-${medication.id}`}
                          >
                            End
                          </Button>
                        )}
                      </div>
                      
                      <div className="bg-muted rounded-lg p-3 mt-3">
                        {(() => {
                          // Calculate dots based on frequency
                          const dotsPerDay = medication.frequency === 'daily' ? 1 
                            : medication.frequency === 'twice-daily' ? 2
                            : medication.frequency === 'three-times' ? 3
                            : 1;
                          const totalDots = 14 * dotsPerDay;
                          
                          // Get medication start date
                          const startDateStr = medication.startDate instanceof Date 
                            ? medication.startDate.toISOString().split('T')[0]
                            : medication.startDate;
                          const startDate = new Date(startDateStr + 'T00:00:00');
                          
                          // Get logs for this medication
                          const medLogs = medicationLogs.filter(log => log.medicationId === medication.id);
                          
                          // Create a map of dates to logged doses
                          const loggedDosesByDate = new Map<string, number>();
                          medLogs.forEach(log => {
                            const logDate = log.date instanceof Date 
                              ? log.date.toISOString().split('T')[0]
                              : log.date;
                            if (log.taken) {
                              loggedDosesByDate.set(logDate, (loggedDosesByDate.get(logDate) || 0) + 1);
                            }
                          });
                          
                          // Generate dots for 14 days
                          const dots = [];
                          for (let day = 0; day < 14; day++) {
                            const currentDate = new Date(startDate);
                            currentDate.setDate(currentDate.getDate() + day);
                            const dateStr = currentDate.toISOString().split('T')[0];
                            const loggedCount = loggedDosesByDate.get(dateStr) || 0;
                            
                            // Check if medication should be taken on this day based on frequency
                            const shouldTake = (() => {
                              switch (medication.frequency) {
                                case 'daily':
                                case 'twice-daily':
                                case 'three-times':
                                  return true;
                                case 'every-other-day':
                                  return day % 2 === 0;
                                case 'weekly':
                                  return day % 7 === 0;
                                case 'once':
                                  return day === 0;
                                default:
                                  return true;
                              }
                            })();
                            
                            // Check if date is within medication range
                            const endDateStr = medication.endDate 
                              ? (medication.endDate instanceof Date 
                                  ? medication.endDate.toISOString().split('T')[0]
                                  : medication.endDate)
                              : null;
                            let endDate = endDateStr ? new Date(endDateStr + 'T00:00:00') : null;
                            
                            // Validate end date - if it's before start date, ignore it
                            if (endDate && endDate < startDate) {
                              console.warn(`[Medication Tracker] ${medication.name}: End date (${endDateStr}) is before start date (${startDateStr}), ignoring end date`);
                              endDate = null;
                            }
                            
                            const isWithinRange = currentDate >= startDate && (!endDate || currentDate <= endDate);
                            
                            // Create dots for this day - always create dots even if not scheduled
                            for (let dose = 0; dose < dotsPerDay; dose++) {
                              const isLogged = shouldTake && isWithinRange && loggedCount > dose;
                              dots.push({
                                day: day + 1,
                                dose: dose + 1,
                                isLogged,
                                shouldTake: shouldTake && isWithinRange
                              });
                            }
                          }
                          
                          // Organize dots by day for better display
                          // For multiple doses per day, stack them vertically
                          const dotsByDay = new Map<number, typeof dots>();
                          dots.forEach(dot => {
                            if (!dotsByDay.has(dot.day)) {
                              dotsByDay.set(dot.day, []);
                            }
                            dotsByDay.get(dot.day)!.push(dot);
                          });
                          
                          return (
                            <>
                              <div className="grid grid-cols-14 gap-1" style={{ gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
                                {Array.from({ length: 14 }, (_, dayIndex) => {
                                  const day = dayIndex + 1;
                                  const dayDots = dotsByDay.get(day) || [];
                                  
                                  return (
                                    <div key={day} className="flex flex-col gap-0.5 items-center">
                                      {dayDots.length > 0 ? (
                                        dayDots.map((dot, doseIndex) => (
                                          <div
                                            key={`${dot.day}-${dot.dose}`}
                                            className={`w-4 h-4 rounded-sm flex-shrink-0 ${
                                              dot.isLogged 
                                                ? 'bg-primary' 
                                                : dot.shouldTake 
                                                  ? 'bg-muted-foreground/20 border border-border' 
                                                  : 'bg-transparent'
                                            }`}
                                            title={`Day ${dot.day}, Dose ${dot.dose}: ${dot.isLogged ? 'Taken' : dot.shouldTake ? 'Not taken' : 'Not scheduled'}`}
                                            data-testid={`dose-day-${medication.id}-${dot.day}-${dot.dose}`}
                                          />
                                        ))
                                      ) : (
                                        // Placeholder for days with no doses
                                        <div className="w-4 h-4 rounded-sm bg-transparent" />
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                                <span>Day 1</span>
                                <span>Day 14</span>
                              </div>
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Add Medication Dialog */}
            <Dialog open={showAddMedication} onOpenChange={setShowAddMedication}>
              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold text-foreground">
                    Add Medication
                  </DialogTitle>
                  <div className="sr-only">Search and add medications to your treatment plan</div>
                </DialogHeader>
                
                <div className="space-y-6 py-4">
                  {/* Search and Filter Section */}
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-foreground">
                        Search Medications
                      </Label>
                      <Input
                        placeholder="Type medication name (e.g., Gonal-f, Crinone...)"
                        value={medicationSearch}
                        onChange={(e) => setMedicationSearch(e.target.value)}
                        className="mt-1"
                        data-testid="medication-search"
                      />
                    </div>
                    
                    <div>
                      <Label className="text-sm font-medium text-foreground">
                        Filter by Type
                      </Label>
                      <Select value={selectedMedicationType} onValueChange={setSelectedMedicationType}>
                        <SelectTrigger className="mt-1" data-testid="medication-type-filter">
                          <SelectValue placeholder="All medication types" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          <SelectItem value="recombinant-fsh">Recombinant FSH</SelectItem>
                          <SelectItem value="hmg">hMG (FSH + LH)</SelectItem>
                          <SelectItem value="gnrh-antagonist">GnRH Antagonist</SelectItem>
                          <SelectItem value="gnrh-agonist">GnRH Agonist</SelectItem>
                          <SelectItem value="hcg">hCG (Trigger)</SelectItem>
                          <SelectItem value="progesterone">Progesterone</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Medication List */}
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    <Label className="text-sm font-medium text-foreground">
                      Available Medications ({filteredMedications.length} of {commonMedications.length})
                    </Label>
                    
                    {commonMedications.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>Loading medications...</p>
                      </div>
                    ) : filteredMedications.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No medications found matching your search.</p>
                        <p className="text-xs mt-1">Try adjusting your search or filter criteria.</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {filteredMedications.map((medication, index) => (
                          <div 
                            key={index}
                            className="flex items-center justify-between p-3 border border-border rounded-xl hover:bg-muted/30 transition-colors"
                          >
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h4 className="font-medium text-foreground" data-testid={`med-option-${medication.name}`}>
                                  {medication.name}
                                </h4>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0"
                                  onClick={async () => {
                                    const info = await getMedicationInfo(medication.name);
                                    if (info) {
                                      setSelectedMedicationInfo(info);
                                      setShowMedicationInfo(true);
                                    }
                                  }}
                                  data-testid={`info-${medication.name}`}
                                  title="View medication information"
                                >
                                  <Info size={14} className="text-muted-foreground" />
                                </Button>
                              </div>
                              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                <Badge variant="outline" className="text-xs">
                                  {medication.category}
                                </Badge>
                                <span className="capitalize">{medication.type}</span>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              className="h-8 w-8 rounded-full p-0"
                              onClick={() => {
                                setSelectedMedication(medication.name);
                                setShowAddMedication(false);
                                // Reset form when selecting new medication
                                setMedicationDosage("");
                                setMedicationTime("");
                                setMedicationFrequency("");
                                setMedicationReminder(false);
                              }}
                              data-testid={`add-${medication.name}`}
                            >
                              <Plus size={16} />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Quick Add Custom Medication */}
                  <div className="border-t pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">Not found?</h4>
                        <p className="text-sm text-muted-foreground">Add a custom medication</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedMedication("Custom");
                          setShowAddMedication(false);
                          setMedicationDosage("");
                          setMedicationTime("");
                          setMedicationFrequency("");
                          setMedicationReminder(false);
                        }}
                        data-testid="add-custom-medication"
                      >
                        <Plus size={16} className="mr-2" />
                        Add Custom
                      </Button>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Medication Information Dialog */}
            <Dialog open={showMedicationInfo} onOpenChange={setShowMedicationInfo}>
              <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
                {selectedMedicationInfo && (
                  <>
                    <DialogHeader>
                      <DialogTitle className="text-lg font-semibold text-foreground">
                        {selectedMedicationInfo.name}
                      </DialogTitle>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-xs">
                          {selectedMedicationInfo.class}
                        </Badge>
                      </div>
                    </DialogHeader>
                    
                    <div className="space-y-6 py-4">
                      {/* Generic Name */}
                      <div>
                        <p className="text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">Generic:</span> {selectedMedicationInfo.generic}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          <span className="font-medium text-foreground">Class:</span> {selectedMedicationInfo.class}
                        </p>
                      </div>

                      {/* Purpose */}
                      <div>
                        <h4 className="font-medium text-foreground mb-2">Purpose</h4>
                        <p className="text-sm text-muted-foreground">
                          {selectedMedicationInfo.purpose}
                        </p>
                      </div>

                      {/* Route & Timing */}
                      <div>
                        <h4 className="font-medium text-foreground mb-2 flex items-center gap-2">
                          <Stethoscope size={16} />
                          Administration
                        </h4>
                        <div className="space-y-2 text-sm text-muted-foreground">
                          <p>
                            <span className="font-medium text-foreground">Route:</span> {selectedMedicationInfo.route}
                          </p>
                          <p>
                            <span className="font-medium text-foreground">Timing/Dosing:</span> {selectedMedicationInfo.timing}
                          </p>
                        </div>
                      </div>

                      {/* Common Side Effects */}
                      {selectedMedicationInfo.commonSideEffects && selectedMedicationInfo.commonSideEffects.length > 0 && (
                        <div>
                          <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                            <AlertCircle size={16} className="text-amber-500" />
                            Common Side Effects
                          </h4>
                          <ul className="space-y-2">
                            {selectedMedicationInfo.commonSideEffects.map((effect, index) => (
                              <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                                <div className="w-1.5 h-1.5 bg-amber-500 rounded-full mt-2 flex-shrink-0"></div>
                                <span>{effect}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Serious Side Effects */}
                      {selectedMedicationInfo.seriousSideEffects && selectedMedicationInfo.seriousSideEffects.length > 0 && (
                        <div>
                          <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                            <AlertCircle size={16} className="text-red-500" />
                            Serious Side Effects
                          </h4>
                          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                            <ul className="space-y-2">
                              {selectedMedicationInfo.seriousSideEffects.map((effect, index) => (
                                <li key={index} className="flex items-start gap-2 text-sm text-red-900">
                                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full mt-2 flex-shrink-0"></div>
                                  <span>{effect}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {/* Monitoring Notes */}
                      {selectedMedicationInfo.monitoringNotes && (
                        <div>
                          <h4 className="font-medium text-foreground mb-2 flex items-center gap-2">
                            <Target size={16} className="text-blue-500" />
                            Monitoring Notes
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {selectedMedicationInfo.monitoringNotes}
                          </p>
                        </div>
                      )}

                      {/* Patient Notes */}
                      {selectedMedicationInfo.patientNotes && (
                        <div>
                          <h4 className="font-medium text-foreground mb-2 flex items-center gap-2">
                            <Lightbulb size={16} className="text-yellow-500" />
                            Patient Notes
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {selectedMedicationInfo.patientNotes}
                          </p>
                        </div>
                      )}

                      {/* Reference */}
                      {selectedMedicationInfo.reference && (
                        <div className="text-xs text-muted-foreground italic">
                          Reference: {selectedMedicationInfo.reference}
                        </div>
                      )}

                      {/* Important Note */}
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <p className="text-xs text-amber-900">
                          <strong>Important:</strong> Always follow your doctor's specific instructions. 
                          If you experience severe side effects or have concerns, contact your clinic immediately.
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </DialogContent>
            </Dialog>

            {/* Medication Details Dialog */}
            <Dialog open={!!selectedMedication} onOpenChange={() => setSelectedMedication("")}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold text-foreground">
                    {selectedMedication === "Custom" ? "Add Custom Medication" : `Add ${selectedMedication}`}
                  </DialogTitle>
                  <div className="sr-only">Configure medication dosage, timing, and reminder settings</div>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  {selectedMedication === "Custom" && (
                    <div>
                      <Label className="text-sm font-medium text-foreground">
                        Medication Name
                      </Label>
                      <Input
                        placeholder="Enter medication name"
                        value={medicationName}
                        onChange={(e) => setMedicationName(e.target.value)}
                        className="mt-1"
                        data-testid="custom-medication-name"
                      />
                    </div>
                  )}
                  
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Dosage & Instructions
                    </Label>
                    <Input
                      placeholder="e.g., 75 IU, 1 tablet, 0.25mg"
                      value={medicationDosage}
                      onChange={(e) => setMedicationDosage(e.target.value)}
                      className="mt-1"
                      data-testid="medication-dosage"
                    />
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Time to Take
                    </Label>
                    <Input
                      type="time"
                      value={medicationTime}
                      onChange={(e) => setMedicationTime(e.target.value)}
                      className="mt-1"
                      data-testid="medication-time"
                    />
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Frequency
                    </Label>
                    <Select value={medicationFrequency} onValueChange={setMedicationFrequency}>
                      <SelectTrigger className="mt-1" data-testid="medication-frequency">
                        <SelectValue placeholder="How often?" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="once">One-off dose</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="twice-daily">Twice daily</SelectItem>
                        <SelectItem value="three-times">Three times daily</SelectItem>
                        <SelectItem value="every-other-day">Every other day</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="as-needed">As needed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Start Date
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal mt-1"
                          data-testid="medication-start-date"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {medicationStartDate.toLocaleDateString()}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={medicationStartDate}
                          onSelect={(date) => date && setMedicationStartDate(date)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="medication-reminder"
                      checked={medicationReminder}
                      onChange={(e) => setMedicationReminder(e.target.checked)}
                      className="h-4 w-4 rounded border-border"
                      data-testid="medication-reminder-checkbox"
                    />
                    <Label htmlFor="medication-reminder" className="text-sm font-medium text-foreground">
                      Set reminder notifications
                    </Label>
                  </div>
                  
                  <div className="flex gap-2 pt-4">
                    <Button 
                      className="flex-1 text-xs sm:text-sm px-3"
                      disabled={!medicationDosage || !medicationTime || !medicationFrequency || addMedicationMutation.isPending}
                      onClick={handleAddMedication}
                      data-testid="save-medication"
                    >
                      {addMedicationMutation.isPending ? "Adding..." : "Add"}
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1 text-xs sm:text-sm px-3"
                      onClick={() => {
                        setSelectedMedication("");
                        setMedicationDosage("");
                        setMedicationTime("");
                        setMedicationFrequency("");
                        setMedicationReminder(false);
                      }}
                      data-testid="cancel-medication"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* End Medication Dialog */}
            <Dialog open={showEndMedication} onOpenChange={setShowEndMedication}>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold text-foreground">
                    End Medication
                  </DialogTitle>
                  <div className="sr-only">Set an end date for this medication</div>
                </DialogHeader>
                
                <div className="space-y-4 py-4">
                  {endingMedication && (
                    <div className="mb-4">
                      <p className="text-sm text-muted-foreground">
                        Setting end date for:
                      </p>
                      <p className="font-medium text-foreground">{endingMedication.name}</p>
                      <p className="text-sm text-muted-foreground">{endingMedication.dosage}</p>
                    </div>
                  )}
                  
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      End Date
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal mt-1"
                          data-testid="medication-end-date"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {medicationEndDate.toLocaleDateString()}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={medicationEndDate}
                          onSelect={(date) => date && setMedicationEndDate(date)}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div className="flex space-x-2 pt-4">
                    <Button 
                      className="flex-1"
                      onClick={handleEndMedication}
                      disabled={endMedicationMutation.isPending}
                      data-testid="confirm-end-medication"
                    >
                      {endMedicationMutation.isPending ? "Saving..." : "Set End Date"}
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1"
                      onClick={() => {
                        setShowEndMedication(false);
                        setEndingMedication(null);
                      }}
                      data-testid="cancel-end-medication"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </TabsContent>
          
          {/* Symptoms Tab */}
          <TabsContent value="symptoms" className="mt-6 space-y-3">
            <Card className="rounded-2xl p-6 shadow-sm">
              <div className="flex items-center space-x-3 mb-4">
                <Activity className="text-stone-600" size={24} />
                <h3 className="font-semibold text-foreground" data-testid="symptoms-title">
                  Log Symptoms
                </h3>
              </div>
              
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="symptom-select" className="text-sm font-medium text-foreground">
                      Select Symptom
                    </Label>
                    <Select value={selectedSymptom} onValueChange={(value) => {
                      setSelectedSymptom(value);
                      setSymptomSeverity("");
                      setSymptomDuration("");
                    }}>
                      <SelectTrigger className="mt-1" data-testid="select-symptom">
                        <SelectValue placeholder="Choose a symptom to track" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cramping">Cramping</SelectItem>
                        <SelectItem value="bloating">Bloating</SelectItem>
                        <SelectItem value="fatigue">Fatigue</SelectItem>
                        <SelectItem value="nausea">Nausea</SelectItem>
                        <SelectItem value="breast-tenderness">Breast Tenderness</SelectItem>
                        <SelectItem value="headaches">Headaches</SelectItem>
                        <SelectItem value="mood-swings">Mood Swings</SelectItem>
                        <SelectItem value="anxiety">Anxiety</SelectItem>
                        <SelectItem value="hot-flashes">Hot Flashes</SelectItem>
                        <SelectItem value="spotting">Spotting</SelectItem>
                        <SelectItem value="discharge">Vaginal Discharge</SelectItem>
                        <SelectItem value="sleep-issues">Sleep Issues</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label className="text-sm font-medium text-foreground">
                      Date
                    </Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full mt-1 justify-start text-left font-normal"
                          data-testid="symptom-date-picker"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {symptomDate ? symptomDate.toLocaleDateString('en-AU') : "Pick a date"}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={symptomDate}
                          onSelect={(date) => date && setSymptomDate(date)}
                          initialFocus
                          weekStartsOn={1}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                {selectedSymptom && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="severity-select" className="text-sm font-medium text-foreground">
                        Severity Level
                      </Label>
                      <Select value={symptomSeverity} onValueChange={setSymptomSeverity}>
                        <SelectTrigger className="mt-1" data-testid="select-severity">
                          <SelectValue placeholder="Rate severity" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="mild">Mild</SelectItem>
                          <SelectItem value="moderate">Moderate</SelectItem>
                          <SelectItem value="severe">Severe</SelectItem>
                          <SelectItem value="very-severe">Very Severe</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {(selectedSymptom === "cramping" || selectedSymptom === "headaches" || selectedSymptom === "anxiety") && (
                      <div>
                        <Label htmlFor="duration-select" className="text-sm font-medium text-foreground">
                          Duration
                        </Label>
                        <Select value={symptomDuration} onValueChange={setSymptomDuration}>
                          <SelectTrigger className="mt-1" data-testid="select-duration">
                            <SelectValue placeholder="How long did it last?" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="few-minutes">A few minutes</SelectItem>
                            <SelectItem value="30-minutes">30 minutes</SelectItem>
                            <SelectItem value="1-hour">1 hour</SelectItem>
                            <SelectItem value="few-hours">A few hours</SelectItem>
                            <SelectItem value="half-day">Half day</SelectItem>
                            <SelectItem value="all-day">All day</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {(selectedSymptom === "discharge" || selectedSymptom === "spotting") && (
                      <div>
                        <Label htmlFor="appearance-select" className="text-sm font-medium text-foreground">
                          Appearance
                        </Label>
                        <Select value={symptomDuration} onValueChange={setSymptomDuration}>
                          <SelectTrigger className="mt-1" data-testid="select-appearance">
                            <SelectValue placeholder="Describe appearance" />
                          </SelectTrigger>
                          <SelectContent>
                            {selectedSymptom === "discharge" ? (
                              <>
                                <SelectItem value="clear">Clear</SelectItem>
                                <SelectItem value="white">White</SelectItem>
                                <SelectItem value="yellow">Yellow</SelectItem>
                                <SelectItem value="brown">Brown</SelectItem>
                                <SelectItem value="green">Green</SelectItem>
                              </>
                            ) : (
                              <>
                                <SelectItem value="light-pink">Light Pink</SelectItem>
                                <SelectItem value="brown">Brown</SelectItem>
                                <SelectItem value="red">Red</SelectItem>
                                <SelectItem value="dark-red">Dark Red</SelectItem>
                              </>
                            )}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                )}
                
                <div>
                  <Label htmlFor="symptom-notes" className="text-sm font-medium text-foreground">
                    Notes
                  </Label>
                  <Textarea
                    id="symptom-notes"
                    placeholder="Any additional details about this symptom..."
                    className="mt-1"
                    rows={3}
                    value={symptomNotes}
                    onChange={(e) => setSymptomNotes(e.target.value)}
                    data-testid="textarea-symptom-notes"
                  />
                </div>
                
                <Button 
                  className="w-full" 
                  data-testid="button-save-symptoms"
                  disabled={!selectedSymptom || !symptomSeverity || saveSymptomMutation.isPending}
                  onClick={handleSaveSymptom}
                >
                  {saveSymptomMutation.isPending ? "Logging..." : "Log Symptom"}
                </Button>
              </div>
            </Card>

            {/* Display Logged Symptoms */}
            {loggedSymptoms.length > 0 && (
              <Card className="rounded-2xl p-6 shadow-sm">
                <div className="flex items-center space-x-3 mb-4">
                  <Activity className="text-stone-600" size={24} />
                  <h3 className="font-semibold text-foreground" data-testid="logged-symptoms-title">
                    Logged Symptoms
                  </h3>
                </div>
                
                <div className="space-y-3">
                  {loggedSymptoms.map((symptom) => {
                    // Get all symptoms from schema fields (primary source)
                    const allSymptoms: Array<{name: string, severity: string, value: number, duration?: string}> = [];
                    
                    // Add symptoms from schema fields - check ALL fields
                    if (symptom.bloating !== null && symptom.bloating !== undefined) {
                      allSymptoms.push({
                        name: 'Bloating',
                        severity: getSeverityText(symptom.bloating),
                        value: symptom.bloating
                      });
                    }
                    if (symptom.fatigue !== null && symptom.fatigue !== undefined) {
                      allSymptoms.push({
                        name: 'Fatigue',
                        severity: getSeverityText(symptom.fatigue),
                        value: symptom.fatigue
                      });
                    }
                    if (symptom.nausea !== null && symptom.nausea !== undefined) {
                      allSymptoms.push({
                        name: 'Nausea',
                        severity: getSeverityText(symptom.nausea),
                        value: symptom.nausea
                      });
                    }
                    if (symptom.headache !== null && symptom.headache !== undefined) {
                      allSymptoms.push({
                        name: 'Headache',
                        severity: getSeverityText(symptom.headache),
                        value: symptom.headache
                      });
                    }
                    if (symptom.moodSwings !== null && symptom.moodSwings !== undefined) {
                      allSymptoms.push({
                        name: 'Mood Swings',
                        severity: getSeverityText(symptom.moodSwings),
                        value: symptom.moodSwings
                      });
                    }
                    
                    // Debug logging
                    console.log("[Display] Symptom record:", {
                      id: symptom.id,
                      date: symptom.date,
                      bloating: symptom.bloating,
                      fatigue: symptom.fatigue,
                      nausea: symptom.nausea,
                      headache: symptom.headache,
                      moodSwings: symptom.moodSwings,
                      allSymptomsCount: allSymptoms.length
                    });
                    
                    // Parse symptoms from notes (for symptoms that don't map to schema fields)
                    const notesLines = symptom.notes?.split('\n\n') || [];
                    const symptomInfos = notesLines.filter(line => line.includes('Symptom:'));
                    const userNotes = notesLines.filter(line => !line.includes('Symptom:')).join('\n\n') || '';
                    
                    // Get existing symptom names from schema fields
                    const existingNames = allSymptoms.map(s => s.name.toLowerCase());
                    
                    // Parse symptoms from notes and add if not already in schema fields
                    symptomInfos.forEach(info => {
                      const symptomMatch = info.match(/Symptom:\s*(.+?)\s*\|/);
                      const severityMatch = info.match(/Severity:\s*(.+?)(?:\s*\||$)/);
                      const durationMatch = info.match(/Duration:\s*(.+?)(?:\s*\||$)/) || info.match(/Appearance:\s*(.+?)(?:\s*\||$)/);
                      
                      if (symptomMatch && severityMatch) {
                        const symptomName = symptomMatch[1];
                        const severity = severityMatch[1];
                        const duration = durationMatch ? durationMatch[1] : undefined;
                        
                        // Only add if not already in schema fields
                        const nameLower = symptomName.toLowerCase();
                        const isInSchema = existingNames.some(n => 
                          (nameLower.includes('bloating') && n.includes('bloating')) ||
                          (nameLower.includes('fatigue') && n.includes('fatigue')) ||
                          (nameLower.includes('nausea') && n.includes('nausea')) ||
                          (nameLower.includes('headache') && n.includes('headache')) ||
                          (nameLower.includes('mood') && n.includes('mood'))
                        );
                        
                        if (!isInSchema) {
                          allSymptoms.push({
                            name: symptomName,
                            severity: severity,
                            value: 0, // Not in schema fields
                            duration: duration
                          });
                        }
                      }
                    });
                    
                    // Remove duplicates by name (case-insensitive)
                    const uniqueSymptoms = allSymptoms.filter((s, index, self) => 
                      index === self.findIndex(t => t.name.toLowerCase() === s.name.toLowerCase())
                    );
                    
                    return (
                      <div 
                        key={symptom.id} 
                        className="p-4 border border-border rounded-lg bg-muted/30"
                        data-testid={`logged-symptom-${symptom.id}`}
                      >
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-sm font-medium text-muted-foreground" data-testid={`symptom-date-${symptom.id}`}>
                                📅 {new Date(symptom.date).toLocaleDateString('en-AU')}
                              </span>
                              <Badge variant="secondary" className="text-xs">
                                {uniqueSymptoms.length} {uniqueSymptoms.length === 1 ? 'symptom' : 'symptoms'}
                              </Badge>
                            </div>
                            <div className="space-y-2">
                              {uniqueSymptoms.map((s, index) => (
                                <div key={index} className="flex items-center gap-3 text-sm">
                                  <span className="font-medium text-foreground">{s.name}</span>
                                  <span className="text-muted-foreground">
                                    {s.severity} {s.value > 0 && `(${s.value}/5)`}
                                  </span>
                                  {s.duration && (
                                    <span className="text-muted-foreground text-xs">
                                      • {s.duration}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        {userNotes && (
                          <div className="mt-3 pt-3 border-t border-border">
                            <p className="text-sm text-muted-foreground" data-testid={`symptom-notes-${symptom.id}`}>
                              {userNotes}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            {loggedSymptoms.length === 0 && (
              <Card className="rounded-2xl p-6 shadow-sm">
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground" data-testid="no-logged-symptoms">
                    No symptoms logged yet. Use the form above to log your symptoms.
                  </p>
                </div>
              </Card>
            )}
          </TabsContent>
          
          {/* Tests Tab */}
          <TabsContent value="events" className="mt-6 space-y-3">
            <Card className="rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <TestTube className="text-stone-600" size={24} />
                  <h3 className="font-semibold text-foreground" data-testid="tests-title">
                    Test Results
                  </h3>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  data-testid="button-add-test"
                  onClick={() => setShowAddTest(!showAddTest)}
                >
                  <Plus size={16} className="mr-2" />
                  Add Test
                </Button>
              </div>
              
              {showAddTest && (
                <div className="border border-border rounded-xl p-4 mb-6">
                  <h4 className="font-medium text-foreground mb-4" data-testid="add-test-title">
                    Add New Test
                  </h4>
                  
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="test-type-select" className="text-sm font-medium text-foreground">
                          Test Type
                        </Label>
                        <Select value={selectedTestType} onValueChange={setSelectedTestType}>
                          <SelectTrigger className="mt-1" data-testid="select-test-type">
                            <SelectValue placeholder="Choose test type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="blood-work">Blood Work</SelectItem>
                            <SelectItem value="ultrasounds">Ultrasounds</SelectItem>
                            <SelectItem value="lining-scan">Lining Scan</SelectItem>
                            <SelectItem value="egg-collection">Egg Collection</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label className="text-sm font-medium text-foreground">
                          Date
                        </Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full mt-1 justify-start text-left font-normal"
                              data-testid="test-date-picker"
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {testDate ? testDate.toLocaleDateString('en-AU') : "Pick a date"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={testDate}
                              onSelect={(date) => date && setTestDate(date)}
                              initialFocus
                              weekStartsOn={1}
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                    </div>

                    {selectedTestType === 'lining-scan' && (
                      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
                        <div className="flex items-start gap-2">
                          <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                          <div className="flex-1">
                            <p className="text-sm font-medium text-blue-900 mb-1">
                              Lining Scan Information
                            </p>
                            <p className="text-sm text-blue-800">
                              <strong>Ideal thickness: ≥7mm</strong>
                            </p>
                            <p className="text-xs text-blue-700 mt-1">
                              Your endometrial lining should be at least 7mm thick for optimal embryo transfer success. Track your measurements here.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {selectedTestType && (
                      <div>
                        <Label htmlFor="test-notes" className="text-sm font-medium text-foreground">
                          Notes {selectedTestType === 'lining-scan' && <span className="text-muted-foreground font-normal">(include thickness measurement in mm)</span>}
                        </Label>
                        <Textarea
                          id="test-notes"
                          placeholder={
                            selectedTestType === 'blood-work' 
                              ? 'Enter details about your blood work results...' 
                              : selectedTestType === 'ultrasounds' 
                              ? 'Enter details about your ultrasound findings...' 
                              : selectedTestType === 'lining-scan'
                              ? 'Enter lining thickness (mm) and other details...'
                              : 'Enter details about your egg collection procedure...'
                          }
                          value={testNotes}
                          onChange={(e) => setTestNotes(e.target.value)}
                          className="mt-1"
                          rows={3}
                          data-testid="textarea-test-notes"
                        />
                      </div>
                    )}

                    <div className="flex space-x-2">
                      <Button 
                        className="flex-1" 
                        data-testid="button-save-test"
                        disabled={!selectedTestType || saveTestResultMutation.isPending}
                        onClick={handleSaveTest}
                      >
                        {saveTestResultMutation.isPending ? "Saving..." : "Save Test"}
                      </Button>
                      <Button 
                        variant="outline" 
                        className="flex-1"
                        onClick={() => {
                          setShowAddTest(false);
                          setSelectedTestType("");
                          setTestDate(new Date());
                        }}
                        data-testid="button-cancel-test"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                {/* Blood Tests */}
                <div>
                  <h4 className="font-medium text-foreground mb-3" data-testid="blood-tests-title">
                    Blood Tests
                  </h4>
                  {testResults.filter((tr: any) => tr.type === 'blood').length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground" data-testid="no-blood-tests">
                        No blood tests recorded yet. Add your hormone levels and other blood work results.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {testResults
                        .filter((tr: any) => tr.type === 'blood')
                        .map((test: any) => (
                          <Card key={test.id} className="p-4">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h5 className="font-medium text-foreground">{test.name}</h5>
                                <p className="text-sm text-muted-foreground mt-1">
                                  Date: {new Date(test.date).toLocaleDateString('en-AU')}
                                </p>
                                {test.value && (
                                  <p className="text-sm text-foreground mt-1">
                                    Value: {test.value} {test.unit ? test.unit : ''}
                                  </p>
                                )}
                                {test.notes && (
                                  <p className="text-sm text-muted-foreground mt-2">{test.notes}</p>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                    </div>
                  )}
                </div>
                
                {/* Ultrasounds */}
                <div>
                  <h4 className="font-medium text-foreground mb-3" data-testid="ultrasounds-title">
                    Ultrasounds
                  </h4>
                  {testResults.filter((tr: any) => tr.type === 'ultrasound').length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground" data-testid="no-ultrasounds">
                        No ultrasound results logged. Track follicle count, endometrial thickness, and other findings.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {testResults
                        .filter((tr: any) => tr.type === 'ultrasound')
                        .map((test: any) => (
                          <Card key={test.id} className="p-4">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <h5 className="font-medium text-foreground">
                                    {test.name === 'endometrial_thickness' ? 'Lining Scan' : test.name}
                                  </h5>
                                  {test.name === 'endometrial_thickness' && (
                                    <Badge variant="outline" className="text-xs">
                                      Ideal: ≥7mm
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground mt-1">
                                  Date: {new Date(test.date).toLocaleDateString('en-AU')}
                                </p>
                                {test.value && (
                                  <p className="text-sm text-foreground mt-1">
                                    {test.name === 'endometrial_thickness' ? 'Thickness: ' : 'Value: '}
                                    {test.value} {test.unit ? test.unit : ''}
                                  </p>
                                )}
                                {test.notes && (
                                  <p className="text-sm text-muted-foreground mt-2">{test.notes}</p>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                    </div>
                  )}
                </div>
                
                {/* Procedures (Egg Collection, etc.) */}
                <div>
                  <h4 className="font-medium text-foreground mb-3" data-testid="procedures-title">
                    Procedures
                  </h4>
                  {testResults.filter((tr: any) => tr.type === 'procedure' || tr.type === 'other').length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground" data-testid="no-procedures">
                        No procedures recorded. Track egg collection and other procedures.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {testResults
                        .filter((tr: any) => tr.type === 'procedure' || tr.type === 'other')
                        .map((test: any) => (
                          <Card key={test.id} className="p-4">
                            <div className="flex justify-between items-start">
                              <div className="flex-1">
                                <h5 className="font-medium text-foreground">
                                  {test.name === 'egg_collection' ? 'Egg Collection' : test.name}
                                </h5>
                                <p className="text-sm text-muted-foreground mt-1">
                                  Date: {new Date(test.date).toLocaleDateString('en-AU')}
                                </p>
                                {test.value && (
                                  <p className="text-sm text-foreground mt-1">
                                    Value: {test.value} {test.unit ? test.unit : ''}
                                  </p>
                                )}
                                {test.notes && (
                                  <p className="text-sm text-muted-foreground mt-2">{test.notes}</p>
                                )}
                              </div>
                            </div>
                          </Card>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* Upcoming Events Section */}
            <Card className="rounded-2xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <CalendarIcon className="text-stone-600" size={24} />
                  <h3 className="font-semibold text-foreground" data-testid="upcoming-events-title">
                    Upcoming Events
                  </h3>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  data-testid="button-add-event"
                  onClick={() => setShowAddEvent(!showAddEvent)}
                >
                  <Plus size={16} className="mr-2" />
                  Add Event
                </Button>
              </div>
              
              {showAddEvent && (
                <div className="border border-border rounded-xl p-4 mb-6">
                  <h4 className="font-medium text-foreground mb-4" data-testid="add-event-title">
                    Add New Event
                  </h4>
                  
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="event-title" className="text-sm font-medium text-foreground">
                        Event Title
                      </Label>
                      <Input
                        id="event-title"
                        placeholder="e.g., Blood Test, Ultrasound, Doctor Appointment"
                        value={eventTitle}
                        onChange={(e) => setEventTitle(e.target.value)}
                        className="mt-1"
                        data-testid="input-event-title"
                      />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-foreground">
                          Date
                        </Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full mt-1 justify-start text-left font-normal"
                              data-testid="event-date-picker"
                            >
                              <CalendarIcon className="mr-2 h-4 w-4" />
                              {eventDate ? eventDate.toLocaleDateString('en-AU') : "Pick a date"}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={eventDate}
                              onSelect={(date) => date && setEventDate(date)}
                              initialFocus
                              weekStartsOn={1}
                            />
                          </PopoverContent>
                        </Popover>
                      </div>
                      
                      <div>
                        <Label htmlFor="event-time" className="text-sm font-medium text-foreground">
                          Time
                        </Label>
                        <Input
                          id="event-time"
                          type="time"
                          value={eventTime}
                          onChange={(e) => setEventTime(e.target.value)}
                          className="mt-1"
                          data-testid="input-event-time"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="event-location" className="text-sm font-medium text-foreground">
                        Location
                      </Label>
                      <Input
                        id="event-location"
                        placeholder="e.g., Clinic name, Hospital, Lab"
                        value={eventLocation}
                        onChange={(e) => setEventLocation(e.target.value)}
                        className="mt-1"
                        data-testid="input-event-location"
                      />
                    </div>

                    <div>
                      <Label htmlFor="event-notes" className="text-sm font-medium text-foreground">
                        Notes (optional)
                      </Label>
                      <Textarea
                        id="event-notes"
                        placeholder="Any additional details about this event..."
                        value={eventNotes}
                        onChange={(e) => setEventNotes(e.target.value)}
                        className="mt-1"
                        rows={3}
                        data-testid="textarea-event-notes"
                      />
                    </div>

                    <div className="flex space-x-2">
                      <Button 
                        className="flex-1" 
                        data-testid="button-save-event"
                        disabled={!eventTitle || !eventDate || !eventTime}
                        onClick={async () => {
                          if (!activeCycle) {
                            toast({
                              title: "No active cycle",
                              description: "Please start a cycle before adding events.",
                              variant: "destructive",
                            });
                            return;
                          }

                          if (!eventTitle || !eventDate || !eventTime) {
                            toast({
                              title: "Required fields",
                              description: "Please fill in event title, date, and time.",
                              variant: "destructive",
                            });
                            return;
                          }

                          try {
                            const eventData = {
                              eventType: "general_note",
                              title: eventTitle,
                              date: eventDate.toISOString().split('T')[0],
                              time: eventTime,
                              location: eventLocation || null,
                              personalNotes: eventNotes || null,
                              cycleId: activeCycle.id,
                            };

                            await apiRequest("POST", "/api/events", eventData);
                            
                            queryClient.invalidateQueries({ queryKey: ["/api/cycles", activeCycle.id, "events"] });
                            
                            toast({
                              title: "Event saved",
                              description: "Your event has been saved successfully.",
                            });

                            // Reset form
                            setShowAddEvent(false);
                            setEventTitle("");
                            setEventDate(new Date());
                            setEventTime("");
                            setEventLocation("");
                            setEventNotes("");
                          } catch (error) {
                            console.error("Error saving event:", error);
                            toast({
                              title: "Error",
                              description: "Failed to save event. Please try again.",
                              variant: "destructive",
                            });
                          }
                        }}
                      >
                        Save Event
                      </Button>
                      <Button 
                        variant="outline" 
                        className="flex-1"
                        onClick={() => {
                          setShowAddEvent(false);
                          setEventTitle("");
                          setEventDate(new Date());
                          setEventTime("");
                          setEventLocation("");
                          setEventNotes("");
                        }}
                        data-testid="button-cancel-event"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Upcoming Events List */}
              {events.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground" data-testid="no-upcoming-events">
                    No upcoming events scheduled. Add your appointments and important dates to stay organized.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {events
                    .filter(event => {
                      // Show upcoming events (today or future)
                      const eventDate = new Date(event.date);
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      eventDate.setHours(0, 0, 0, 0);
                      return eventDate >= today;
                    })
                    .sort((a, b) => {
                      // Sort by date, earliest first
                      return new Date(a.date).getTime() - new Date(b.date).getTime();
                    })
                    .map((event) => {
                      const eventDate = new Date(event.date);
                      return (
                        <div key={event.id} className="border border-border rounded-xl p-4">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-foreground mb-1" data-testid={`event-title-${event.id}`}>
                                {event.title}
                              </h4>
                              <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <CalendarIcon size={14} />
                                  <span data-testid={`event-date-${event.id}`}>
                                    {eventDate.toLocaleDateString('en-AU')}
                                  </span>
                                </div>
                                {event.time && (
                                  <div className="flex items-center gap-1">
                                    <Clock size={14} />
                                    <span data-testid={`event-time-${event.id}`}>
                                      {event.time}
                                    </span>
                                  </div>
                                )}
                                {event.location && (
                                  <div className="flex items-center gap-1">
                                    <MapPin size={14} />
                                    <span data-testid={`event-location-${event.id}`}>
                                      {event.location}
                                    </span>
                                  </div>
                                )}
                              </div>
                              {event.personalNotes && (
                                <p className="text-sm text-muted-foreground mt-2" data-testid={`event-notes-${event.id}`}>
                                  {event.personalNotes}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}