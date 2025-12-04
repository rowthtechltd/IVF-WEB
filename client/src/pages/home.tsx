import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Bell, Lightbulb, Stethoscope, Activity, Plus, BookOpen, Clock, ArrowRight, ClipboardList, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import type { Cycle, Appointment } from "@shared/schema";
import { getMilestonesForCycle, getNextMilestone, calculateMilestoneDate, detectCurrentPhase, type CyclePhase, calculateCycleDay, getCycleTypeLabel, getEstimatedCycleLength, getMilestoneForDay, getSuggestedSymptomsFromMilestone } from "@/lib/cycleUtils";
import { useEffect, useMemo, useState } from "react";
import CycleCalendar from "@/components/cycle-calendar";
import HamburgerMenu from "@/components/hamburger-menu";
import { getRelevantArticles, getFeaturedArticles, formatReadingTime, getCategoryIcon, formatCategory, type EducationArticleData } from "@/lib/educationUtils";
import { Badge } from "@/components/ui/badge";
import { AlertCircle } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { startOfDay } from "date-fns";
export default function Home() {

  const { data: activeCycle } = useQuery<Cycle>({
    queryKey: ["/api/cycles/active"],
  });

  const { data: upcomingAppointments = [] } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments/upcoming"],
  });

  const { data: rawMilestones } = useQuery<any[]>({
    queryKey: activeCycle ? ["/api/cycles", activeCycle.id, "/milestones"] : [],
    enabled: !!activeCycle,
  });
  const milestones = rawMilestones ?? [];

  const [nextMilestoneData, setNextMilestoneData] = useState<{title: string, date: string} | null>(null);
  const [todaysInsights, setTodaysInsights] = useState<any>(null);
  const [cycleMilestones, setCycleMilestones] = useState<any[]>([]);
  const [currentPhase, setCurrentPhase] = useState<CyclePhase | null>(null);
  const [relevantArticles, setRelevantArticles] = useState<EducationArticleData[]>([]);
  const [selectedInsightDate, setSelectedInsightDate] = useState<Date>(new Date());
  const [insightsLoading, setInsightsLoading] = useState(false);
  const cycleDay = activeCycle ? calculateCycleDay(activeCycle.startDate) : 0;
  const estimatedCycleLength = activeCycle ? getEstimatedCycleLength(activeCycle.type) : 0;
  const cycleTypeLabel = activeCycle ? getCycleTypeLabel(activeCycle.type) : "Fertility Cycle";
  const cycleTypeLabelShort = activeCycle ? getCycleTypeLabel(activeCycle.type, "short") : "cycle";
  const cycleProgressPercent = activeCycle ? getCycleProgress() : 0;
  const remainingDays = estimatedCycleLength ? Math.max(estimatedCycleLength - cycleDay, 0) : 0;
  const cycleProgressMarkers = useMemo(() => {
    if (!activeCycle || !cycleMilestones.length) return [];
    const sorted = [...cycleMilestones].sort((a, b) => a.day - b.day);
    const seenNames = new Set<string>();
    const markers: { name: string; day: number }[] = [];

    for (const milestone of sorted) {
      if (!milestone?.name || seenNames.has(milestone.name)) continue;
      seenNames.add(milestone.name);
      markers.push({ name: milestone.name, day: milestone.day });
      if (markers.length === 4) break;
    }

    return markers;
  }, [activeCycle?.id, cycleMilestones]);

  const suggestedSymptoms = useMemo(() => {
    if (!todaysInsights) return [];
    return getSuggestedSymptomsFromMilestone(todaysInsights);
  }, [todaysInsights]);

  useEffect(() => {
    if (!activeCycle) {
      setNextMilestoneData(null);
      setTodaysInsights(null);
      setCycleMilestones([]);
      setCurrentPhase(null);
      return;
    }

    let isMounted = true;
    
    const loadNextMilestone = async () => {
      try {
        const completedTypes = (milestones || [])
          .filter((m: any) => m.status === 'completed' || m.completed)
          .map((m: any) => m.type);
        
        const nextMilestone = await getNextMilestone(
          activeCycle.type,
          Math.max(cycleDay, 1),
          completedTypes
        );
        
        if (nextMilestone && isMounted) {
          const milestoneDate = calculateMilestoneDate(activeCycle.startDate, nextMilestone.day);
          setNextMilestoneData({
            title: nextMilestone.name,
            date: milestoneDate.toLocaleDateString('en-AU', { 
              month: 'short', 
              day: 'numeric', 
              year: 'numeric' 
            })
          });
        } else if (isMounted) {
          const collectionDate = new Date(activeCycle.startDate);
          collectionDate.setDate(collectionDate.getDate() + 14);
          setNextMilestoneData({
            title: "Expected Collection",
            date: collectionDate.toLocaleDateString('en-AU', { 
              month: 'short', 
              day: 'numeric', 
              year: 'numeric' 
            })
          });
        }
      } catch (error) {
        console.error('Error loading next milestone:', error);
        if (isMounted) {
        const collectionDate = new Date(activeCycle.startDate);
        collectionDate.setDate(collectionDate.getDate() + 14);
        setNextMilestoneData({
          title: "Expected Collection",
          date: collectionDate.toLocaleDateString('en-AU', { 
            month: 'short', 
            day: 'numeric', 
            year: 'numeric' 
          })
        });
        }
      }
    };
    
    const loadTemplateInsights = async () => {
      try {
        const allMilestones = await getMilestonesForCycle(activeCycle.type);
        if (!isMounted) return;
        setCycleMilestones(allMilestones);
        
        // Calculate cycle day for selected date
        const selectedDateStart = startOfDay(selectedInsightDate);
        const cycleStartDate = startOfDay(new Date(activeCycle.startDate));
        
        // Check if selected date is before cycle start
        if (selectedDateStart < cycleStartDate) {
          if (isMounted) {
            setTodaysInsights(null);
            setInsightsLoading(false);
          }
          return;
        }
        
        // Calculate cycle day for selected date
        const diff = Math.floor((selectedDateStart.getTime() - cycleStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const selectedCycleDay = Math.max(diff, 1);
        
        // Check if selected date is beyond cycle end (if cycle has end date) or estimated length
        const estimatedLength = getEstimatedCycleLength(activeCycle.type);
        if (activeCycle.endDate) {
          const cycleEndDate = startOfDay(new Date(activeCycle.endDate));
          if (selectedDateStart > cycleEndDate) {
            if (isMounted) {
              setTodaysInsights(null);
              setInsightsLoading(false);
            }
            return;
          }
        } else if (estimatedLength && selectedCycleDay > estimatedLength + 7) {
          // Allow 7 days buffer beyond estimated length
          if (isMounted) {
            setTodaysInsights(null);
            setInsightsLoading(false);
          }
          return;
        }
        
        const currentMilestone = await getMilestoneForDay(
          activeCycle.type,
          selectedCycleDay,
          allMilestones
        );

        if (isMounted) {
        setTodaysInsights(currentMilestone);
          setInsightsLoading(false);
        }
      } catch (error) {
        console.error('Error loading insights:', error);
        if (isMounted) {
          setTodaysInsights(null);
          setCycleMilestones([]);
          setInsightsLoading(false);
        }
      }
    };
    
    const loadCurrentPhase = async () => {
      try {
        const phase = await detectCurrentPhase(
          activeCycle.type,
          Math.max(cycleDay, 1),
          milestones
        );
        if (isMounted) {
        setCurrentPhase(phase);
        }
      } catch (error) {
        console.error('Error detecting current phase:', error);
      }
    };
    
    loadNextMilestone();
    setInsightsLoading(true);
    loadTemplateInsights();
    loadCurrentPhase();

    return () => {
      isMounted = false;
    };
  }, [activeCycle?.id, activeCycle?.type, cycleDay, rawMilestones, selectedInsightDate]);

  // Load relevant educational articles based on phase and cycle type
  useEffect(() => {
    const loadEducationalContent = async () => {
      try {
        if (activeCycle && currentPhase) {
          // Convert phase name to slug format (e.g., "Egg Collection" -> "egg-collection")
          const phaseSlug = currentPhase.name.toLowerCase().replace(/\s+/g, '-');
          const articles = await getRelevantArticles(phaseSlug, activeCycle.type, 3);
          setRelevantArticles(articles);
        } else {
          // Show featured articles if no active cycle
          const articles = await getFeaturedArticles(3);
          setRelevantArticles(articles);
        }
      } catch (error) {
        console.error('Error loading educational content:', error);
      }
    };

    loadEducationalContent();
  }, [activeCycle?.id, currentPhase?.name]);

  const { data: user } = useQuery({
    queryKey: ["/api/auth/user"],
  });

  function getCycleDay() {
    if (!activeCycle) return 0;
    return calculateCycleDay(activeCycle.startDate);
  }

  function getCycleProgress() {
    if (!activeCycle || !cycleMilestones.length || !milestones.length) {
      // Fallback to day-based calculation if no milestone data
      const day = getCycleDay();
      const estimate = activeCycle ? getEstimatedCycleLength(activeCycle.type) : 28;
      return Math.min((day / estimate) * 100, 100);
    }
    
    // Calculate progress based on completed milestones
    const totalMilestones = cycleMilestones.length;
    const completedMilestones = milestones.filter((m: any) => 
      m.status === 'completed' || m.completed === true
    ).length;
    
    return Math.min((completedMilestones / totalMilestones) * 100, 100);
  }

  const getGreeting = () => {
    const hour = new Date().getHours();
    const firstName = (user as any)?.firstName || 'Sarah';
    if (hour < 12) return `Good Morning, ${firstName}`;
    if (hour < 17) return `Good Afternoon, ${firstName}`;
    return `Good Evening, ${firstName}`;
  };

  const getTodayDate = () => {
    return new Date().toLocaleDateString('en-AU', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getStartDate = () => {
    if (!activeCycle) return "Feb 15, 2025"; // Default for demo
    return new Date(activeCycle.startDate).toLocaleDateString('en-AU', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  const getNextUpcomingMilestone = () => {
    if (nextMilestoneData) {
      return nextMilestoneData;
    }
    
    // Fallback while loading
    const collectionDate = new Date(activeCycle?.startDate || new Date());
    collectionDate.setDate(collectionDate.getDate() + 14);
    return {
      title: "Expected Collection",
      date: collectionDate.toLocaleDateString('en-AU', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
      })
    };
  };

  const getAppointmentCountdown = (date: string | Date) => {
    const now = new Date();
    const target = new Date(date);
    const diffMs = target.getTime() - now.getTime();
    const diffMinutes = Math.round(diffMs / (1000 * 60));
    const diffHours = Math.round(diffMs / (1000 * 60 * 60));
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffMinutes < -60) {
      return { label: "Completed", urgency: "muted" as const };
    }
    if (diffMinutes <= 0) {
      return { label: "Happening now", urgency: "critical" as const };
    }
    if (diffHours < 1) {
      return { label: `In ${diffMinutes} mins`, urgency: "critical" as const };
    }
    if (diffHours < 24) {
      return { label: `In ${diffHours} hrs`, urgency: "high" as const };
    }
    if (diffDays === 1) {
      return { label: "Tomorrow", urgency: "medium" as const };
    }
    if (diffDays < 7) {
      return { label: `In ${diffDays} days`, urgency: "low" as const };
    }
    return { label: `In ${Math.round(diffDays / 7)} weeks`, urgency: "low" as const };
  };

  const getUrgencyStyles = (urgency: "critical" | "high" | "medium" | "low" | "muted") => {
    switch (urgency) {
      case "critical":
        return "bg-red-100 text-red-700 border-red-200";
      case "high":
        return "bg-amber-100 text-amber-700 border-amber-200";
      case "medium":
        return "bg-yellow-50 text-yellow-700 border-yellow-100";
      case "low":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header with Greeting Box */}
      <div className="px-6 pt-8 pb-4">
        <Card className="rounded-2xl p-6 shadow-sm relative" style={{ backgroundColor: 'hsl(74, 17%, 78%)' }}>
          <HamburgerMenu className="absolute top-6 right-3 text-white hover:bg-white/10" />
          <div className="text-center">
            <h1 className="text-xl font-bold text-white mb-1" data-testid="greeting-display">
              {getGreeting()}
            </h1>
            <p className="text-sm text-white/80" data-testid="date-display">
              {getTodayDate()}
            </p>
          </div>
        </Card>
      </div>
      
      {/* Dashboard Content */}
      <div className="px-6 space-y-3">
        {/* Cycle Summary Card */}
        <Card className="rounded-2xl p-6 shadow-sm">
          {activeCycle ? (
            <>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-3">
                  <CalendarIcon className="text-muted-foreground" size={20} />
                  <h3 className="font-semibold text-card-foreground" data-testid="cycle-title">
                    {cycleTypeLabel}
                  </h3>
                </div>
                <span className="text-xs bg-muted text-muted-foreground px-3 py-1 rounded-full font-medium" data-testid="cycle-status">
                  Active
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-2" data-testid="cycle-day-info">
                Day {cycleDay} of {cycleTypeLabelShort} • {Math.round(cycleProgressPercent)}% complete
              </p>
              {estimatedCycleLength > 0 && (
                <div className="flex items-center justify-between text-xs text-muted-foreground mb-4">
                  <span>
                    {estimatedCycleLength} day plan
                  </span>
                  <span>
                    {remainingDays > 0 ? `${remainingDays} days remaining` : "Waiting for summary"}
                  </span>
                </div>
              )}
              
              <div className="w-full bg-muted rounded-full h-2 mb-4">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300" 
                  style={{ width: `${cycleProgressPercent}%` }}
                  data-testid="cycle-progress-bar"
                ></div>
              </div>

              {cycleProgressMarkers.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5" data-testid="cycle-progress-markers">
                  {cycleProgressMarkers.map((marker) => (
                    <div key={`${marker.name}-${marker.day}`} className="flex flex-col items-center text-center px-1">
                      <div
                        className={`w-2.5 h-2.5 rounded-full mb-1 ${cycleDay >= marker.day ? "bg-primary" : "bg-muted-foreground/40"}`}
                        aria-hidden="true"
                      />
                      <p className="text-[10px] font-medium text-muted-foreground leading-tight line-clamp-2">
                        {marker.name}
                      </p>
                      <span className="text-[10px] text-muted-foreground/70">
                        Day {marker.day}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              
              {/* Current Phase Indicator */}
              {currentPhase && (
                <div className="mb-4 p-3 bg-muted/50 rounded-lg border border-border" data-testid="phase-indicator">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-lg" role="img" aria-label="phase-icon">{currentPhase.icon}</span>
                    <h4 className={`font-semibold ${currentPhase.color}`} data-testid="phase-name">
                      {currentPhase.name}
                    </h4>
                  </div>
                  <p className="text-xs text-muted-foreground" data-testid="phase-description">
                    {currentPhase.description}
                  </p>
                </div>
              )}
              
              <div className="flex justify-between text-sm">
                <div>
                  <p className="text-muted-foreground">Start Date</p>
                  <p className="font-medium text-card-foreground" data-testid="cycle-start-date">
                    {getStartDate()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-muted-foreground">{getNextUpcomingMilestone().title}</p>
                  <p className="font-medium text-card-foreground" data-testid="cycle-next-milestone">
                    {getNextUpcomingMilestone().date}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <CalendarIcon className="text-muted-foreground" size={20} />
                  <h3 className="font-semibold text-card-foreground" data-testid="cycle-title">
                    No Active Cycle
                  </h3>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                You don't have an active treatment cycle at the moment.
              </p>
              <Link href="/tracking?tab=cycle">
                <Button className="w-full" data-testid="button-start-cycle">
                  <Plus size={16} className="mr-2" />
                  Start New Cycle
                </Button>
              </Link>
            </>
          )}
        </Card>

        {/* Personalized Insights */}
        {activeCycle && (
          <Card className="rounded-2xl p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center space-x-3">
              <Lightbulb className="text-muted-foreground" size={20} />
              <h3 className="font-semibold text-card-foreground" data-testid="insights-title">
                  Personalized Insights
              </h3>
              </div>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="justify-start text-left font-normal"
                    data-testid="insight-date-picker"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {selectedInsightDate.toLocaleDateString('en-AU')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    selected={selectedInsightDate}
                    onSelect={(date) => date && setSelectedInsightDate(date)}
                    initialFocus
                    weekStartsOn={1}
                  />
                </PopoverContent>
              </Popover>
            </div>
            
            {(() => {
              const selectedDateStart = startOfDay(selectedInsightDate);
              const cycleStartDate = startOfDay(new Date(activeCycle.startDate));
              const estimatedLength = getEstimatedCycleLength(activeCycle.type);
              
              // Check if date is before cycle start
              const isBeforeCycle = selectedDateStart < cycleStartDate;
              
              // Check if date is after cycle end
              let isAfterCycle = false;
              if (activeCycle.endDate) {
                const cycleEndDate = startOfDay(new Date(activeCycle.endDate));
                isAfterCycle = selectedDateStart > cycleEndDate;
              } else if (estimatedLength) {
                const diff = Math.floor((selectedDateStart.getTime() - cycleStartDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
                isAfterCycle = diff > estimatedLength + 7; // 7 days buffer
              }
              
              if (isBeforeCycle) {
                return (
                  <div className="text-center py-6">
                    <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground" data-testid="insights-before-cycle-message">
                      Insights are only available from the cycle start date ({new Date(activeCycle.startDate).toLocaleDateString('en-AU')}). Please select a date within your cycle range.
                    </p>
                  </div>
                );
              }
              
              if (isAfterCycle) {
                const endDateText = activeCycle.endDate 
                  ? new Date(activeCycle.endDate).toLocaleDateString('en-AU')
                  : `approximately ${estimatedLength} days from cycle start`;
                return (
                  <div className="text-center py-6">
                    <AlertCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground" data-testid="insights-after-cycle-message">
                      Insights are only available up to the cycle end date ({endDateText}). Please select a date within your cycle range.
                    </p>
                  </div>
                );
              }
              
              if (insightsLoading) {
                return (
                  <p className="text-sm text-muted-foreground" data-testid="insights-loading">
                    Loading insights for your current cycle stage...
                  </p>
                );
              }
              
              if (todaysInsights) {
                return (
                  <>
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">
                        {todaysInsights.name}
                      </span>
                      {todaysInsights.dayLabel && (
                        <Badge variant="outline" className="text-xs px-2 py-0.5">
                          {todaysInsights.dayLabel}
                        </Badge>
                      )}
                    </div>
                {/* Medical Details */}
                <div className="mb-4">
                  <h4 className="font-medium text-card-foreground mb-2 flex items-center space-x-2">
                    <Stethoscope size={14} className="text-primary" />
                    <span>Medical Information</span>
                  </h4>
                  <p className="text-sm text-muted-foreground" data-testid="insights-medical">
                    {todaysInsights.medicalDetails}
                  </p>
                </div>

                {/* Monitoring Procedures */}
                {todaysInsights.monitoringProcedures && (
                  <div className="mb-4">
                    <h4 className="font-medium text-card-foreground mb-2 flex items-center space-x-2">
                      <ClipboardList size={14} className="text-sky-500" />
                      <span>Monitoring & Procedures</span>
                    </h4>
                    <p className="text-sm text-muted-foreground" data-testid="insights-monitoring">
                      {todaysInsights.monitoringProcedures}
                    </p>
                  </div>
                )}
                
                {/* Patient Insights */}
                <div className="mb-4">
                  <h4 className="font-medium text-card-foreground mb-2 flex items-center space-x-2">
                    <Activity size={14} className="text-blue-500" />
                    <span>What to Expect</span>
                  </h4>
                  <p className="text-sm text-muted-foreground" data-testid="insights-patient">
                    {todaysInsights.patientInsights}
                  </p>
                </div>
                
                {/* Tips */}
                {todaysInsights.tips && todaysInsights.tips.length > 0 && (
                  <div>
                    <h4 className="font-medium text-card-foreground mb-3 flex items-center space-x-2">
                      <Lightbulb size={14} className="text-yellow-500" />
                      <span>Today's Tips</span>
                    </h4>
                    <ul className="space-y-2">
                      {todaysInsights.tips.map((tip: string, index: number) => (
                        <li key={index} className="flex items-start space-x-2">
                          <div className="w-1.5 h-1.5 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                          <span className="text-sm text-muted-foreground" data-testid={`suggestion-${index}`}>
                            {tip}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
                );
              }
              
              return (
                <p className="text-sm text-muted-foreground" data-testid="insights-no-data">
                  No insights available for the selected date.
              </p>
              );
            })()}
          </Card>
        )}

        {/* Suggested Symptoms Section */}
        {activeCycle && todaysInsights && (
          <Card className="rounded-2xl p-6 shadow-sm">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <div className="flex items-center space-x-3">
              <Stethoscope className="text-muted-foreground" size={20} />
              <h3 className="font-semibold text-card-foreground" data-testid="suggested-symptoms-title">
                Suggested Symptoms
              </h3>
              </div>
              <Badge variant="secondary" className="text-xs">
                Day {cycleDay}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {todaysInsights.name}
              </Badge>
            </div>
            
            {suggestedSymptoms.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground mb-3" data-testid="suggested-symptoms-description">
                  Based on current medical guidance for this stage, you may notice:
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                  {suggestedSymptoms.map((symptom, index) => (
                      <div 
                        key={index} 
                        className="flex items-start space-x-2 p-3 bg-muted/50 rounded-lg border border-border"
                        data-testid={`suggested-symptom-${index}`}
                      >
                        <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-card-foreground">
                          {symptom}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Logged from {todaysInsights.name.toLowerCase()} stage templates
                        </p>
                      </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-border">
                    <p className="text-xs text-muted-foreground italic" data-testid="suggested-symptoms-note">
                    💡 These symptom expectations come from your cycle stage template. Track anything you experience in the Tracking tab so your care team can review changes.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground" data-testid="no-suggested-symptoms">
                  No specific symptoms are highlighted for this phase. Keep logging how you feel so we can personalize future guidance.
                  </p>
                </div>
            )}
          </Card>
        )}

        {/* Educational Content Section */}
        {relevantArticles.length > 0 && (
          <Card className="rounded-2xl p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <BookOpen className="text-muted-foreground" size={20} />
                <h3 className="font-semibold text-card-foreground" data-testid="education-title">
                  {activeCycle && currentPhase ? "Helpful Resources for Your Phase" : "Featured Articles"}
                </h3>
              </div>
              <Link href="/education">
                <Button variant="ghost" size="sm" data-testid="button-view-all-articles">
                  <span className="text-xs">View All</span>
                  <ArrowRight size={14} className="ml-1" />
                </Button>
              </Link>
            </div>

            <div className="space-y-3">
              {relevantArticles.map((article, index) => {
                // Ensure slug exists and is valid
                if (!article.slug || typeof article.slug !== 'string') {
                  console.warn('Article missing valid slug:', article);
                  return null;
                }
                
                const articlePath = `/education/${article.slug}`;
                
                return (
                  <Link 
                    key={article.id} 
                    href={articlePath}
                  >
                  <div 
                    className="flex items-start space-x-3 p-3 rounded-lg hover:bg-accent transition-colors cursor-pointer"
                    data-testid={`article-card-${index}`}
                  >
                    <div className="text-2xl flex-shrink-0">
                      {getCategoryIcon(article.category)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="secondary" className="text-xs">
                          {formatCategory(article.category)}
                        </Badge>
                        {article.featured && (
                          <Badge className="bg-pink-500 text-white text-xs">
                            Featured
                          </Badge>
                        )}
                      </div>
                      <p className="font-medium text-sm text-card-foreground line-clamp-1 mb-1" data-testid={`article-title-${index}`}>
                        {article.title}
                      </p>
                      <p className="text-xs text-muted-foreground line-clamp-2 mb-2" data-testid={`article-summary-${index}`}>
                        {article.summary}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>{formatReadingTime(article.readingTime)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
                );
              })}
            </div>
          </Card>
        )}

        {/* Next Appointments */}
        <Card className="rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
            <Bell className="text-muted-foreground" size={20} />
              <div>
            <h3 className="font-semibold text-card-foreground" data-testid="appointments-title">
              Next Appointments
            </h3>
                <p className="text-xs text-muted-foreground">
                  We'll surface the most urgent visits for your care team.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/doctors">
                <Button variant="outline" size="sm" className="text-xs">
                  <Plus size={12} className="mr-1" />
                  New
                </Button>
              </Link>
              <Link href="/tracking?tab=events">
                <Button variant="ghost" size="sm" className="text-xs">
                  View all
                </Button>
              </Link>
            </div>
          </div>
          
          {upcomingAppointments.length > 0 ? (
            <div className="space-y-3">
              {upcomingAppointments.slice(0, 3).map((appointment, index) => {
                const countdown = getAppointmentCountdown(appointment.date);
                return (
                  <Link
                    key={appointment.id}
                    href={`/tracking?tab=events&appointmentId=${appointment.id}`}
                    className="block"
                  >
                    <div className="flex items-center justify-between px-3 py-3 rounded-xl border border-border hover:bg-muted/40 transition-colors">
                      <div className="flex-1">
                    <p className="font-medium text-card-foreground" data-testid={`appointment-title-${index}`}>
                      {appointment.title}
                    </p>
                    <p className="text-sm text-muted-foreground" data-testid={`appointment-location-${index}`}>
                          {appointment.location || "Clinic"}
                    </p>
                        <span
                          className={`mt-2 inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-full border ${getUrgencyStyles(countdown.urgency)}`}
                          data-testid={`appointment-countdown-${index}`}
                        >
                          <Clock className="h-3 w-3" />
                          {countdown.label}
                        </span>
                  </div>
                      <div className="text-right ml-4">
                    <p className="text-sm font-medium text-card-foreground" data-testid={`appointment-date-${index}`}>
                      {new Date(appointment.date).toLocaleDateString('en-AU', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </p>
                    <p className="text-xs text-muted-foreground" data-testid={`appointment-time-${index}`}>
                      {new Date(appointment.date).toLocaleTimeString('en-AU', { 
                        hour: '2-digit', 
                        minute: '2-digit' 
                      })}
                    </p>
                        <ExternalLink className="h-4 w-4 text-muted-foreground inline-block mt-2" />
                  </div>
                </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6">
              <p className="text-sm text-muted-foreground mb-3" data-testid="no-appointments">
                No upcoming appointments scheduled.
              </p>
              <Link href="/doctors">
                <Button size="sm" variant="outline">
                  <Plus size={14} className="mr-2" />
                  Schedule appointment
                </Button>
              </Link>
            </div>
          )}
        </Card>

        {/* Calendar */}
        <CycleCalendar activeCycle={activeCycle} />
      </div>
    </div>
  );
}