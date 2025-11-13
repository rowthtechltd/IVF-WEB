import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import type { Cycle, Appointment, Medication } from "@shared/schema";

interface CycleCalendarProps {
  activeCycle?: Cycle;
}

export default function CycleCalendar({ activeCycle }: CycleCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const { data: appointments = [] } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments/upcoming"],
  });

  const { data: milestones = [] } = useQuery<any[]>({
    queryKey: activeCycle ? ["/api/cycles", activeCycle.id, "/milestones"] : [],
    enabled: !!activeCycle,
  });

  const { data: medications = [] } = useQuery<Medication[]>({
    queryKey: activeCycle ? ["/api/cycles", activeCycle.id, "medications"] : [],
    enabled: !!activeCycle,
  });

  const daysInMonth = new Date(
    currentDate.getFullYear(),
    currentDate.getMonth() + 1,
    0
  ).getDate();

  // Get first day of month (0 = Sunday, 1 = Monday, etc.)
  // Convert to Monday-based indexing (0 = Monday, 1 = Tuesday, etc.)
  const firstDayOfMonth = (new Date(
    currentDate.getFullYear(),
    currentDate.getMonth(),
    1
  ).getDay() + 6) % 7;

  const monthName = currentDate.toLocaleDateString("en-AU", {
    month: "long",
    year: "numeric",
  });

  const getCycleDay = (date: Date) => {
    if (!activeCycle) return null;
    const startDate = new Date(activeCycle.startDate);
    const dayDiff = Math.floor((date.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    // Only show cycle days for approximately 30 days from start
    if (dayDiff >= 1 && dayDiff <= 30) {
      return dayDiff;
    }
    return null;
  };

  const hasAppointment = (date: Date) => {
    return appointments.some((apt) => {
      const aptDate = new Date(apt.date);
      return (
        aptDate.getDate() === date.getDate() &&
        aptDate.getMonth() === date.getMonth() &&
        aptDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const hasMilestone = (date: Date) => {
    return milestones.some((milestone) => {
      const milestoneDate = new Date(milestone.date);
      return (
        milestoneDate.getDate() === date.getDate() &&
        milestoneDate.getMonth() === date.getMonth() &&
        milestoneDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const hasMedication = (date: Date) => {
    return medications.some((medication) => {
      const startDate = new Date(medication.startDate);
      const endDate = medication.endDate 
        ? new Date(medication.endDate)
        : (activeCycle?.endDate ? new Date(activeCycle.endDate) : null);

      // Check if date is within medication range
      const isAfterStart = date >= new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
      const isBeforeEnd = !endDate || date <= new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

      if (!isAfterStart || !isBeforeEnd) return false;

      // Check frequency
      const daysSinceStart = Math.floor((date.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      
      switch (medication.frequency) {
        case 'daily':
          return true;
        case 'twice-daily':
        case 'three-times':
          return true;
        case 'every-other-day':
          return daysSinceStart % 2 === 0;
        case 'weekly':
          return daysSinceStart % 7 === 0;
        case 'once':
          return daysSinceStart === 0;
        default:
          return false;
      }
    });
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const previousMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)
    );
  };

  const nextMonth = () => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)
    );
  };

  const days = useMemo(() => {
    const daysArray = [];
    
    // Add empty cells for days before the first day of month
    for (let i = 0; i < firstDayOfMonth; i++) {
      daysArray.push(null);
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
      daysArray.push({
        day,
        date,
        isToday: isToday(date),
        hasAppointment: hasAppointment(date),
        hasMilestone: hasMilestone(date),
        hasMedication: hasMedication(date),
        cycleDay: getCycleDay(date),
      });
    }

    return daysArray;
  }, [currentDate, appointments, milestones, medications, activeCycle]);

  return (
    <Card className="rounded-2xl p-4 shadow-sm">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={previousMonth}
          className="h-8 w-8"
          data-testid="button-prev-month"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h3 className="font-semibold text-sm" data-testid="calendar-month">
          {monthName}
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={nextMonth}
          className="h-8 w-8"
          data-testid="button-next-month"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
          <div
            key={day}
            className="text-center text-xs font-medium text-muted-foreground"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Days */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((dayData, index) => {
          if (!dayData) {
            return <div key={`empty-${index}`} className="aspect-square" />;
          }

          return (
            <button
              key={dayData.day}
              className={`
                aspect-square rounded-lg text-xs font-medium relative
                transition-colors flex flex-col items-center justify-center
                ${dayData.isToday
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent"
                }
                ${!dayData.isToday ? "text-foreground" : ""}
              `}
              data-testid={`calendar-day-${dayData.day}`}
            >
              <span className="text-xs">{dayData.day}</span>
              
              {/* Cycle Day Number */}
              {dayData.cycleDay && (
                <span className="text-[9px] font-semibold text-primary mt-0.5">
                  ({dayData.cycleDay})
                </span>
              )}

              {/* Indicators for appointments, milestones, and medications */}
              <div className="flex gap-0.5 mt-0.5">
                {dayData.hasAppointment && (
                  <div className="w-1 h-1 rounded-full bg-blue-500" data-testid={`appointment-indicator-${dayData.day}`} />
                )}
                {dayData.hasMilestone && (
                  <div className="w-1 h-1 rounded-full bg-amber-500" data-testid={`milestone-indicator-${dayData.day}`} />
                )}
                {dayData.hasMedication && (
                  <div className="w-1 h-1 rounded-full bg-green-500" data-testid={`medication-indicator-${dayData.day}`} />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-4 flex gap-3 text-xs text-muted-foreground justify-center">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-blue-500" />
          <span>Appointment</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-amber-500" />
          <span>Milestone</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-green-500" />
          <span>Medication</span>
        </div>
      </div>
    </Card>
  );
}
