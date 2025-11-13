import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Bell, Lightbulb, Stethoscope, Activity, Plus, BookOpen, Clock, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import type { Cycle, Appointment } from "@shared/schema";
import { getMilestonesForCycle, getNextMilestone, calculateMilestoneDate, detectCurrentPhase, extractSymptoms, type CyclePhase } from "@/lib/cycleUtils";
import { useEffect, useState } from "react";
import CycleCalendar from "@/components/cycle-calendar";
import HamburgerMenu from "@/components/hamburger-menu";
import { getRelevantArticles, getFeaturedArticles, formatReadingTime, getCategoryIcon, formatCategory, type EducationArticleData } from "@/lib/educationUtils";
import { Badge } from "@/components/ui/badge";
import { AlertCircle } from "lucide-react";

export default function Home() {
  const { data: activeCycle } = useQuery<Cycle>({
    queryKey: ["/api/cycles/active"],
  });

  const { data: upcomingAppointments = [] } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments/upcoming"],
  });

  const { data: milestones = [] } = useQuery<any[]>({
    queryKey: activeCycle ? ["/api/cycles", activeCycle.id, "/milestones"] : [],
    enabled: !!activeCycle,
  });

  const [nextMilestoneData, setNextMilestoneData] = useState<{title: string, date: string} | null>(null);
  const [todaysInsights, setTodaysInsights] = useState<any>(null);
  const [cycleMilestones, setCycleMilestones] = useState<any[]>([]);
  const [currentPhase, setCurrentPhase] = useState<CyclePhase | null>(null);
  const [relevantArticles, setRelevantArticles] = useState<EducationArticleData[]>([]);

  useEffect(() => {
    if (!activeCycle) return;
    
    const loadNextMilestone = async () => {
      try {
        const cycleDay = Math.floor((new Date().getTime() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const completedTypes = milestones
          .filter((m: any) => m.status === 'completed' || m.completed)
          .map((m: any) => m.type);
        
        const nextMilestone = await getNextMilestone(activeCycle.type, cycleDay, completedTypes);
        
        if (nextMilestone) {
          const milestoneDate = calculateMilestoneDate(activeCycle.startDate, nextMilestone.day);
          setNextMilestoneData({
            title: nextMilestone.name,
            date: milestoneDate.toLocaleDateString('en-AU', { 
              month: 'short', 
              day: 'numeric', 
              year: 'numeric' 
            })
          });
        } else {
          // Fallback to expected collection date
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
        // Fallback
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
    };
    
    loadNextMilestone();
    
    // Load today's insights based on current milestone
    const loadTodaysInsights = async () => {
      try {
        const cycleDay = Math.floor((new Date().getTime() - new Date(activeCycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const allMilestones = await getMilestonesForCycle(activeCycle.type);
        setCycleMilestones(allMilestones);
        
        // Find the current or most recent milestone
        let currentMilestone = null;
        for (let i = allMilestones.length - 1; i >= 0; i--) {
          if (allMilestones[i].day <= cycleDay) {
            currentMilestone = allMilestones[i];
            break;
          }
        }
        
        // If no milestone found (very early in cycle), use the first milestone
        if (!currentMilestone && allMilestones.length > 0) {
          currentMilestone = allMilestones[0];
        }
        
        setTodaysInsights(currentMilestone);
      } catch (error) {
        console.error('Error loading today\'s insights:', error);
      }
    };
    
    loadTodaysInsights();
    
    // Load current phase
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

  const getCycleDay = () => {
    if (!activeCycle) return 12; // Default for demo
    const startDate = new Date(activeCycle.startDate);
    const today = new Date();
    return Math.floor((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  };

  const getCycleProgress = () => {
    if (!activeCycle || !cycleMilestones.length || !milestones.length) {
      // Fallback to day-based calculation if no milestone data
      const day = getCycleDay();
      return Math.min((day / 14) * 100, 100);
    }
    
    // Calculate progress based on completed milestones
    const totalMilestones = cycleMilestones.length;
    const completedMilestones = milestones.filter((m: any) => 
      m.status === 'completed' || m.completed === true
    ).length;
    
    return Math.min((completedMilestones / totalMilestones) * 100, 100);
  };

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
                  <Calendar className="text-muted-foreground" size={20} />
                  <h3 className="font-semibold text-card-foreground" data-testid="cycle-title">
                    IVF Stimulation Cycle
                  </h3>
                </div>
                <span className="text-xs bg-muted text-muted-foreground px-3 py-1 rounded-full font-medium" data-testid="cycle-status">
                  Active
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-4" data-testid="cycle-day-info">
                Day {getCycleDay()} • {Math.round(getCycleProgress())}% Complete
              </p>
              
              <div className="w-full bg-muted rounded-full h-2 mb-4">
                <div 
                  className="bg-primary h-2 rounded-full transition-all duration-300" 
                  style={{ width: `${getCycleProgress()}%` }}
                  data-testid="cycle-progress-bar"
                ></div>
              </div>
              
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
                  <Calendar className="text-muted-foreground" size={20} />
                  <h3 className="font-semibold text-card-foreground" data-testid="cycle-title">
                    No Active Cycle
                  </h3>
                </div>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                You don't have an active treatment cycle at the moment.
              </p>
              <Link href="/tracking">
                <Button className="w-full" data-testid="button-start-cycle">
                  <Plus size={16} className="mr-2" />
                  Start New Cycle
                </Button>
              </Link>
            </>
          )}
        </Card>

        {/* Today's Insights */}
        {activeCycle && (
          <Card className="rounded-2xl p-6 shadow-sm">
            <div className="flex items-center space-x-3 mb-4">
              <Lightbulb className="text-muted-foreground" size={20} />
              <h3 className="font-semibold text-card-foreground" data-testid="insights-title">
                Today's Insights
              </h3>
              {todaysInsights && (
                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">
                  {todaysInsights.name}
                </span>
              )}
            </div>
            
            {todaysInsights ? (
              <>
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
            ) : (
              <p className="text-sm text-muted-foreground" data-testid="insights-loading">
                Loading insights for your current cycle stage...
              </p>
            )}
          </Card>
        )}

        {/* Suggested Symptoms Section */}
        {activeCycle && todaysInsights && (
          <Card className="rounded-2xl p-6 shadow-sm">
            <div className="flex items-center space-x-3 mb-4">
              <Stethoscope className="text-muted-foreground" size={20} />
              <h3 className="font-semibold text-card-foreground" data-testid="suggested-symptoms-title">
                Suggested Symptoms
              </h3>
              <Badge variant="secondary" className="text-xs">
                Day {getCycleDay()}
              </Badge>
            </div>
            
            {(() => {
              const symptoms = extractSymptoms(todaysInsights.patientInsights || '');
              return symptoms.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground mb-3" data-testid="suggested-symptoms-description">
                    Common symptoms you may experience during this stage of your cycle:
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {symptoms.map((symptom, index) => (
                      <div 
                        key={index} 
                        className="flex items-start space-x-2 p-3 bg-muted/50 rounded-lg border border-border"
                        data-testid={`suggested-symptom-${index}`}
                      >
                        <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                        <span className="text-sm text-card-foreground">{symptom}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-4 pt-3 border-t border-border">
                    <p className="text-xs text-muted-foreground italic" data-testid="suggested-symptoms-note">
                      💡 Remember: These are common symptoms, but everyone's experience is different. Track your symptoms in the Tracking section.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground" data-testid="no-suggested-symptoms">
                    No specific symptoms expected for this stage. Continue monitoring how you feel.
                  </p>
                </div>
              );
            })()}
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
              {relevantArticles.map((article, index) => (
                <Link key={article.id} href={`/education/${article.slug}`}>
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
              ))}
            </div>
          </Card>
        )}

        {/* Next Appointments */}
        <Card className="rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-3 mb-4">
            <Bell className="text-muted-foreground" size={20} />
            <h3 className="font-semibold text-card-foreground" data-testid="appointments-title">
              Next Appointments
            </h3>
          </div>
          
          {upcomingAppointments.length > 0 ? (
            <div className="space-y-3">
              {upcomingAppointments.slice(0, 2).map((appointment, index) => (
                <div key={appointment.id} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                  <div>
                    <p className="font-medium text-card-foreground" data-testid={`appointment-title-${index}`}>
                      {appointment.title}
                    </p>
                    <p className="text-sm text-muted-foreground" data-testid={`appointment-location-${index}`}>
                      {appointment.location}
                    </p>
                  </div>
                  <div className="text-right">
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
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-sm text-muted-foreground" data-testid="no-appointments">
                No upcoming appointments scheduled
              </p>
            </div>
          )}
        </Card>

        {/* Calendar */}
        <CycleCalendar activeCycle={activeCycle} />
      </div>
    </div>
  );
}