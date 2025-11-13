import {
  users,
  cycles,
  medications,
  medicationLogs,
  symptoms,
  testResults,
  appointments,
  milestones,
  doctors,
  doctorReviews,
  forumPosts,
  forumComments,
  chatMessages,
  events,
  type User,
  type UpsertUser,
  type Cycle,
  type InsertCycle,
  type Medication,
  type InsertMedication,
  type MedicationLog,
  type InsertMedicationLog,
  type Symptom,
  type InsertSymptom,
  type TestResult,
  type InsertTestResult,
  type Appointment,
  type InsertAppointment,
  type Milestone,
  type InsertMilestone,
  type Doctor,
  type InsertDoctor,
  type DoctorReview,
  type InsertDoctorReview,
  type ForumPost,
  type InsertForumPost,
  type ForumComment,
  type InsertForumComment,
  type ChatMessage,
  type InsertChatMessage,
  type Event,
  type InsertEvent,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, and, avg, count, sql, like, or, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations - mandatory for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Profile operations
  updateUserProfile(id: string, data: Partial<User>): Promise<User>;
  completeOnboarding(id: string, data: { age: number; location: string; treatmentType: string; clinicName?: string }): Promise<User>;

  // Cycle operations
  getUserCycles(userId: string): Promise<Cycle[]>;
  getActiveCycle(userId: string): Promise<Cycle | undefined>;
  getCycleById(id: string): Promise<Cycle | undefined>;
  createCycle(cycle: InsertCycle): Promise<Cycle>;
  updateCycle(id: string, data: Partial<Cycle>): Promise<Cycle>;
  endCycle(id: string, result: string, notes?: string): Promise<Cycle>;

  // Medication operations
  getCycleMedications(cycleId: string): Promise<Medication[]>;
  createMedication(medication: InsertMedication): Promise<Medication>;
  updateMedication(id: string, data: Partial<Medication>): Promise<Medication>;
  deleteMedication(id: string): Promise<void>;

  // Medication logging
  logMedication(log: InsertMedicationLog): Promise<MedicationLog>;
  getMedicationLogs(medicationId: string, date?: string): Promise<MedicationLog[]>;

  // Symptom operations
  getCycleSymptoms(cycleId: string): Promise<Symptom[]>;
  createSymptom(symptom: InsertSymptom): Promise<Symptom>;
  updateSymptom(id: string, data: Partial<Symptom>): Promise<Symptom>;
  getSymptomsByDate(cycleId: string, date: string): Promise<Symptom | undefined>;

  // Test results
  getCycleTestResults(cycleId: string): Promise<TestResult[]>;
  createTestResult(result: InsertTestResult): Promise<TestResult>;
  updateTestResult(id: string, data: Partial<TestResult>): Promise<TestResult>;

  // Appointments
  getCycleAppointments(cycleId: string): Promise<Appointment[]>;
  getUserUpcomingAppointments(userId: string): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, data: Partial<Appointment>): Promise<Appointment>;

  // Milestone operations
  getCycleMilestones(cycleId: string): Promise<Milestone[]>;
  getMilestoneById(id: string): Promise<Milestone | undefined>;
  createMilestone(milestone: InsertMilestone): Promise<Milestone>;
  updateMilestone(id: string, data: Partial<Milestone>): Promise<Milestone>;
  deleteMilestone(id: string): Promise<void>;

  // Doctor operations
  searchDoctors(query?: string, location?: string, specialty?: string, bulkBilling?: boolean, sortBy?: "rating" | "name" | "reviews" | "distance", telehealth?: boolean, weekendHours?: boolean, experience?: string, distance?: string): Promise<Doctor[]>;
  getDoctor(id: string): Promise<Doctor | undefined>;
  createDoctor(doctor: InsertDoctor): Promise<Doctor>;
  updateDoctor(id: string, data: Partial<Doctor>): Promise<Doctor>;
  deleteDoctor(id: string): Promise<void>;
  getDoctorReviews(doctorId: string): Promise<DoctorReview[]>;
  createDoctorReview(review: InsertDoctorReview): Promise<DoctorReview>;
  updateDoctorReview(id: string, data: Partial<DoctorReview>): Promise<DoctorReview>;
  deleteDoctorReview(id: string): Promise<void>;

  // Forum operations
  getForumPosts(category?: string, limit?: number): Promise<(ForumPost & { user: User; commentCount: number })[]>;
  getForumPost(id: string): Promise<(ForumPost & { user: User }) | undefined>;
  createForumPost(post: InsertForumPost): Promise<ForumPost>;
  deleteForumPost(id: string, userId: string): Promise<void>;
  getForumComments(postId: string): Promise<(ForumComment & { user: User })[]>;
  createForumComment(comment: InsertForumComment): Promise<ForumComment>;
  likeForumPost(postId: string): Promise<void>;
  reactToForumPost(postId: string, userId: string, reaction: string): Promise<void>;

  // Chat operations
  getUserChatMessages(userId: string, limit?: number): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;

  // Event logging operations
  getUserEvents(userId: string): Promise<Event[]>;
  getCycleEvents(cycleId: string): Promise<Event[]>;
  getEventById(id: string): Promise<Event | undefined>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: string, data: Partial<Event>): Promise<Event>;
  deleteEvent(id: string): Promise<void>;

  // Cycle summary operations
  getCycleSummary(cycleId: string): Promise<{
    cycle: Cycle;
    medications: Medication[];
    symptoms: Symptom[];
    testResults: TestResult[];
    milestones: Milestone[];
    appointments: Appointment[];
    events: Event[];
  }>;

  // User data export
  exportUserData(userId: string): Promise<{
    user: User;
    cycles: Cycle[];
    medications: Medication[];
    medicationLogs: MedicationLog[];
    symptoms: Symptom[];
    testResults: TestResult[];
    appointments: Appointment[];
    milestones: Milestone[];
    events: Event[];
    forumPosts: ForumPost[];
    forumComments: ForumComment[];
    chatMessages: ChatMessage[];
    doctorReviews: DoctorReview[];
  }>;

  // User deletion
  deleteUserData(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations - mandatory for Replit Auth
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      const [user] = await db
        .insert(users)
        .values(userData)
        .onConflictDoUpdate({
          target: users.id,
          set: {
            ...userData,
            updatedAt: new Date(),
          },
        })
        .returning();
      return user;
    } catch (error: any) {
      if (error?.code === '23505' && error?.constraint === 'users_email_unique') {
        const [existingUser] = await db.select().from(users).where(sql`${users.email} = ${userData.email}`);
        if (existingUser) {
          const [updated] = await db
            .update(users)
            .set({
              firstName: userData.firstName,
              lastName: userData.lastName,
              profileImageUrl: userData.profileImageUrl,
              updatedAt: new Date(),
            })
            .where(sql`${users.email} = ${userData.email}`)
            .returning();
          return updated;
        }
      }
      throw error;
    }
  }

  // Profile operations
  async updateUserProfile(id: string, data: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async completeOnboarding(id: string, data: { age: number; location: string; treatmentType: string; clinicName?: string }): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        age: data.age,
        location: data.location,
        treatmentType: data.treatmentType,
        clinicName: data.clinicName,
        onboardingCompleted: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Cycle operations
  async getUserCycles(userId: string): Promise<Cycle[]> {
    return await db
      .select()
      .from(cycles)
      .where(eq(cycles.userId, userId))
      .orderBy(desc(cycles.createdAt));
  }

  async getActiveCycle(userId: string): Promise<Cycle | undefined> {
    const [cycle] = await db
      .select()
      .from(cycles)
      .where(and(eq(cycles.userId, userId), eq(cycles.status, "active")))
      .orderBy(desc(cycles.createdAt))
      .limit(1);
    return cycle;
  }

  async getCycleById(id: string): Promise<Cycle | undefined> {
    const [cycle] = await db
      .select()
      .from(cycles)
      .where(eq(cycles.id, id))
      .limit(1);
    return cycle;
  }

  async createCycle(cycle: InsertCycle & { userId: string }): Promise<Cycle> {
    const [newCycle] = await db.insert(cycles).values(cycle).returning();
    return newCycle;
  }

  async updateCycle(id: string, data: Partial<Cycle>): Promise<Cycle> {
    const [cycle] = await db
      .update(cycles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(cycles.id, id))
      .returning();
    return cycle;
  }

  async endCycle(id: string, result: string, notes?: string): Promise<Cycle> {
    const [cycle] = await db
      .update(cycles)
      .set({
        status: "completed",
        result,
        notes,
        endDate: new Date().toISOString().split('T')[0],
        updatedAt: new Date(),
      })
      .where(eq(cycles.id, id))
      .returning();
    return cycle;
  }

  // Milestone operations
  async getCycleMilestones(cycleId: string): Promise<Milestone[]> {
    return await db
      .select()
      .from(milestones)
      .where(eq(milestones.cycleId, cycleId))
      .orderBy(milestones.date);
  }

  async getMilestoneById(id: string): Promise<Milestone | undefined> {
    const [milestone] = await db
      .select()
      .from(milestones)
      .where(eq(milestones.id, id))
      .limit(1);
    return milestone;
  }

  async createMilestone(milestone: InsertMilestone): Promise<Milestone> {
    const [newMilestone] = await db.insert(milestones).values(milestone).returning();
    return newMilestone;
  }

  async updateMilestone(id: string, data: Partial<Milestone>): Promise<Milestone> {
    const [milestone] = await db
      .update(milestones)
      .set(data)
      .where(eq(milestones.id, id))
      .returning();
    return milestone;
  }

  async deleteMilestone(id: string): Promise<void> {
    await db.delete(milestones).where(eq(milestones.id, id));
  }

  // Medication operations
  async getCycleMedications(cycleId: string): Promise<Medication[]> {
    return await db
      .select()
      .from(medications)
      .where(eq(medications.cycleId, cycleId))
      .orderBy(medications.name);
  }

  async createMedication(medication: InsertMedication): Promise<Medication> {
    const [newMedication] = await db.insert(medications).values(medication).returning();
    return newMedication;
  }

  async updateMedication(id: string, data: Partial<Medication>): Promise<Medication> {
    const [medication] = await db
      .update(medications)
      .set(data)
      .where(eq(medications.id, id))
      .returning();
    return medication;
  }

  async deleteMedication(id: string): Promise<void> {
    await db.delete(medications).where(eq(medications.id, id));
  }

  // Medication logging
  async logMedication(log: InsertMedicationLog): Promise<MedicationLog> {
    const [newLog] = await db.insert(medicationLogs).values(log).returning();
    return newLog;
  }

  async getMedicationLogs(medicationId: string, date?: string): Promise<MedicationLog[]> {
    const conditions = [eq(medicationLogs.medicationId, medicationId)];
    if (date) {
      conditions.push(eq(medicationLogs.date, date));
    }
    return await db
      .select()
      .from(medicationLogs)
      .where(and(...conditions))
      .orderBy(desc(medicationLogs.createdAt));
  }

  async getCycleMedicationLogs(cycleId: string): Promise<MedicationLog[]> {
    const medications = await this.getCycleMedications(cycleId);
    const medicationIds = medications.map(m => m.id);
    
    if (medicationIds.length === 0) {
      return [];
    }

    return await db
      .select()
      .from(medicationLogs)
      .where(inArray(medicationLogs.medicationId, medicationIds))
      .orderBy(asc(medicationLogs.date), desc(medicationLogs.createdAt));
  }

  // Symptom operations
  async getCycleSymptoms(cycleId: string): Promise<Symptom[]> {
    return await db
      .select()
      .from(symptoms)
      .where(eq(symptoms.cycleId, cycleId))
      .orderBy(desc(symptoms.date));
  }

  async createSymptom(symptom: InsertSymptom): Promise<Symptom> {
    const [newSymptom] = await db.insert(symptoms).values(symptom).returning();
    return newSymptom;
  }

  async updateSymptom(id: string, data: Partial<Symptom>): Promise<Symptom> {
    // Get existing symptom to merge data
    const existing = await this.getSymptomById(id);
    if (!existing) {
      throw new Error("Symptom not found");
    }

    console.log("[Storage] Updating symptom:", id);
    console.log("[Storage] Existing symptom:", {
      bloating: existing.bloating,
      fatigue: existing.fatigue,
      nausea: existing.nausea,
      headache: existing.headache,
      moodSwings: existing.moodSwings,
      notes: existing.notes?.substring(0, 100)
    });
    console.log("[Storage] New data:", {
      bloating: data.bloating,
      fatigue: data.fatigue,
      nausea: data.nausea,
      headache: data.headache,
      moodSwings: data.moodSwings,
      notes: data.notes?.substring(0, 100)
    });

    // Build update object - preserve ALL existing symptom fields
    const updateFields: Partial<Symptom> = {
      // Always preserve existing values, only update if new value is provided
      bloating: (data.bloating !== null && data.bloating !== undefined) ? data.bloating : existing.bloating,
      fatigue: (data.fatigue !== null && data.fatigue !== undefined) ? data.fatigue : existing.fatigue,
      nausea: (data.nausea !== null && data.nausea !== undefined) ? data.nausea : existing.nausea,
      headache: (data.headache !== null && data.headache !== undefined) ? data.headache : existing.headache,
      moodSwings: (data.moodSwings !== null && data.moodSwings !== undefined) ? data.moodSwings : existing.moodSwings,
      mood: (data.mood !== null && data.mood !== undefined) ? data.mood : existing.mood,
      // Merge notes instead of replacing
      notes: data.notes 
        ? (existing.notes ? `${existing.notes}\n\n${data.notes}` : data.notes)
        : existing.notes,
      // Preserve other fields
      cycleId: existing.cycleId,
      date: existing.date,
    };

    console.log("[Storage] Merged update fields:", {
      bloating: updateFields.bloating,
      fatigue: updateFields.fatigue,
      nausea: updateFields.nausea,
      headache: updateFields.headache,
      moodSwings: updateFields.moodSwings,
      notes: updateFields.notes?.substring(0, 100)
    });

    const [symptom] = await db
      .update(symptoms)
      .set(updateFields)
      .where(eq(symptoms.id, id))
      .returning();
    
    console.log("[Storage] Updated symptom result:", {
      bloating: symptom.bloating,
      fatigue: symptom.fatigue,
      nausea: symptom.nausea,
      headache: symptom.headache,
      moodSwings: symptom.moodSwings,
      notes: symptom.notes?.substring(0, 100)
    });
    
    return symptom;
  }

  async getSymptomById(id: string): Promise<Symptom | undefined> {
    const [symptom] = await db
      .select()
      .from(symptoms)
      .where(eq(symptoms.id, id))
      .limit(1);
    return symptom;
  }

  async getSymptomsByDate(cycleId: string, date: string): Promise<Symptom | undefined> {
    const [symptom] = await db
      .select()
      .from(symptoms)
      .where(and(eq(symptoms.cycleId, cycleId), eq(symptoms.date, date)))
      .limit(1);
    return symptom;
  }

  // Test results
  async getCycleTestResults(cycleId: string): Promise<TestResult[]> {
    return await db
      .select()
      .from(testResults)
      .where(eq(testResults.cycleId, cycleId))
      .orderBy(desc(testResults.date));
  }

  async createTestResult(result: InsertTestResult): Promise<TestResult> {
    const [newResult] = await db.insert(testResults).values(result).returning();
    return newResult;
  }

  async updateTestResult(id: string, data: Partial<TestResult>): Promise<TestResult> {
    const [result] = await db
      .update(testResults)
      .set(data)
      .where(eq(testResults.id, id))
      .returning();
    return result;
  }

  // Appointments
  async getCycleAppointments(cycleId: string): Promise<Appointment[]> {
    return await db
      .select()
      .from(appointments)
      .where(eq(appointments.cycleId, cycleId))
      .orderBy(appointments.date);
  }

  async getUserUpcomingAppointments(userId: string): Promise<Appointment[]> {
    const userCycles = await db
      .select({ id: cycles.id })
      .from(cycles)
      .where(eq(cycles.userId, userId));
    
    const cycleIds = userCycles.map(c => c.id);
    
    // Get appointments from appointments table (only if user has cycles)
    let regularAppointments: Appointment[] = [];
    if (cycleIds.length > 0) {
      regularAppointments = await db
        .select()
        .from(appointments)
        .where(
          and(
            inArray(appointments.cycleId, cycleIds),
            sql`${appointments.date} >= NOW()`,
            eq(appointments.completed, false)
          )
        )
        .orderBy(appointments.date);
    }

    // Get doctor_visit events and convert them to Appointment format
    // These don't require a cycle, so we always check for them
    // Use >= CURRENT_DATE to include today and future dates
    const doctorVisitEvents = await db
      .select()
      .from(events)
      .where(
        and(
          eq(events.userId, userId),
          eq(events.eventType, "doctor_visit"),
          sql`${events.date} >= CURRENT_DATE`
        )
      )
      .orderBy(events.date);

    console.log(`[getUserUpcomingAppointments] Found ${doctorVisitEvents.length} doctor_visit events for user ${userId}`);
    if (doctorVisitEvents.length > 0) {
      console.log(`[getUserUpcomingAppointments] Event dates:`, doctorVisitEvents.map(e => ({ id: e.id, date: e.date, title: e.title })));
    }

    // Convert events to Appointment-like objects
    const eventAppointments: Appointment[] = doctorVisitEvents.map((event) => {
      // Handle date conversion - event.date is a Date object or string
      let appointmentDate: Date;
      if (event.date instanceof Date) {
        appointmentDate = new Date(event.date);
      } else {
        const dateStr = typeof event.date === 'string' ? event.date : String(event.date);
        appointmentDate = event.time 
          ? new Date(`${dateStr}T${event.time}`)
          : new Date(dateStr);
      }
      
      // Set time if provided
      if (event.time) {
        const [hours, minutes] = event.time.split(':');
        appointmentDate.setHours(parseInt(hours) || 0, parseInt(minutes) || 0, 0, 0);
      }

      return {
        id: event.id,
        cycleId: event.cycleId || "",
        type: "consultation", // Default type for doctor_visit events
        title: event.title,
        date: appointmentDate,
        location: event.location || null,
        doctorName: event.doctorName || null,
        notes: event.personalNotes || null,
        completed: false,
        createdAt: event.createdAt,
      } as Appointment;
    });

    // Combine and sort all appointments
    const allAppointments = [...regularAppointments, ...eventAppointments]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .slice(0, 5);

    console.log(`[getUserUpcomingAppointments] Returning ${allAppointments.length} total appointments (${regularAppointments.length} regular, ${eventAppointments.length} from events)`);

    return allAppointments;
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const [newAppointment] = await db.insert(appointments).values(appointment).returning();
    return newAppointment;
  }

  async updateAppointment(id: string, data: Partial<Appointment>): Promise<Appointment> {
    const [appointment] = await db
      .update(appointments)
      .set(data)
      .where(eq(appointments.id, id))
      .returning();
    return appointment;
  }

  // Doctor operations
  async searchDoctors(query?: string, location?: string, specialty?: string, bulkBilling?: boolean, sortBy?: "rating" | "name" | "reviews" | "distance", telehealth?: boolean, weekendHours?: boolean, experience?: string, distance?: string): Promise<Doctor[]> {
    const conditions = [];
    
    if (query && query.trim()) {
      const trimmedQuery = query.trim();
      conditions.push(
        or(
          like(doctors.name, `%${trimmedQuery}%`),
          like(doctors.clinic, `%${trimmedQuery}%`),
          like(doctors.specialty, `%${trimmedQuery}%`)
        )
      );
    }
    
    if (location) {
      conditions.push(like(doctors.location, `%${location}%`));
    }
    
    if (specialty && specialty !== "all") {
      // Use case-insensitive matching for specialty
      conditions.push(like(doctors.specialty, `%${specialty}%`));
    }
    
    if (bulkBilling !== undefined && bulkBilling !== null) {
      conditions.push(eq(doctors.bulkBilling, bulkBilling));
    }

    // Note: telehealth, weekendHours, experience filters are not yet in database schema
    // These are accepted but not applied as filters yet
    // Distance filter can be applied based on location matching
    
    if (distance && distance !== "all") {
      // For now, distance filter is handled by location matching
      // In a real implementation, you'd calculate actual distances
      // For now, we'll just log it
      console.log(`[searchDoctors] Distance filter requested: ${distance} (not yet implemented)`);
    }

    console.log(`[searchDoctors] Query params: query=${query}, location=${location}, specialty=${specialty}, bulkBilling=${bulkBilling}, telehealth=${telehealth}, weekendHours=${weekendHours}, experience=${experience}, distance=${distance}, sortBy=${sortBy}`);
    console.log(`[searchDoctors] Conditions count: ${conditions.length}`);
    console.log(`[searchDoctors] SortBy value: "${sortBy}" (type: ${typeof sortBy})`);

    let result = await db
      .select()
      .from(doctors)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    // Apply sorting - use in-memory sort for all cases to ensure consistency
    const actualSortBy = (sortBy || "rating").trim();
    console.log(`[searchDoctors] Applying sort: "${actualSortBy}" to ${result.length} doctors`);
    
    if (actualSortBy === "name") {
      // Sort by name alphabetically (A-Z)
      result.sort((a: Doctor, b: Doctor) => {
        const nameA = (a.name || "").toLowerCase();
        const nameB = (b.name || "").toLowerCase();
        return nameA.localeCompare(nameB);
      });
    } else if (actualSortBy === "reviews") {
      // Sort by review count descending, then by rating
      result.sort((a: Doctor, b: Doctor) => {
        const reviewsA = a.reviewCount || 0;
        const reviewsB = b.reviewCount || 0;
        if (reviewsB !== reviewsA) {
          return reviewsB - reviewsA;
        }
        // If review counts are equal, sort by rating
        const ratingA = a.rating ? Number(a.rating) : 0;
        const ratingB = b.rating ? Number(b.rating) : 0;
        return ratingB - ratingA;
      });
    } else if (actualSortBy === "distance") {
      // Sort by location name (alphabetical) as a proxy for distance
      result.sort((a: Doctor, b: Doctor) => {
        const locationA = (a.location || "").toLowerCase();
        const locationB = (b.location || "").toLowerCase();
        return locationA.localeCompare(locationB);
      });
    } else {
      // Default: sort by rating descending, then by review count
      result.sort((a: Doctor, b: Doctor) => {
        const ratingA = a.rating ? Number(a.rating) : 0;
        const ratingB = b.rating ? Number(b.rating) : 0;
        if (ratingB !== ratingA) {
          return ratingB - ratingA;
        }
        // If ratings are equal, sort by review count
        const reviewsA = a.reviewCount || 0;
        const reviewsB = b.reviewCount || 0;
        return reviewsB - reviewsA;
      });
    }
    
    console.log(`[searchDoctors] Returning ${result.length} doctors sorted by ${actualSortBy}`);
    if (result.length > 0) {
      console.log(`[searchDoctors] First 3 doctors after sorting:`, result.slice(0, 3).map((d: Doctor) => ({ 
        name: d.name, 
        rating: d.rating ? Number(d.rating).toFixed(1) : "N/A", 
        reviewCount: d.reviewCount || 0, 
        location: d.location 
      })));
    }
    return result;
  }

  async getDoctor(id: string): Promise<Doctor | undefined> {
    const [doctor] = await db.select().from(doctors).where(eq(doctors.id, id));
    return doctor;
  }

  async createDoctor(doctor: InsertDoctor): Promise<Doctor> {
    const [newDoctor] = await db.insert(doctors).values(doctor).returning();
    return newDoctor;
  }

  async updateDoctor(id: string, data: Partial<Doctor>): Promise<Doctor> {
    const [updated] = await db
      .update(doctors)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(doctors.id, id))
      .returning();
    if (!updated) {
      throw new Error("Doctor not found");
    }
    return updated;
  }

  async deleteDoctor(id: string): Promise<void> {
    // Check if doctor exists
    const doctor = await this.getDoctor(id);
    if (!doctor) {
      throw new Error("Doctor not found");
    }
    // Delete doctor (reviews will be cascade deleted due to foreign key)
    await db.delete(doctors).where(eq(doctors.id, id));
  }

  async getDoctorReviews(doctorId: string): Promise<DoctorReview[]> {
    return await db
      .select()
      .from(doctorReviews)
      .where(eq(doctorReviews.doctorId, doctorId))
      .orderBy(desc(doctorReviews.createdAt));
  }

  async createDoctorReview(review: InsertDoctorReview): Promise<DoctorReview> {
    const [newReview] = await db.insert(doctorReviews).values(review).returning();
    
    // Update doctor's average rating and review count
    await this.updateDoctorRating(review.doctorId);

    return newReview;
  }

  async updateDoctorReview(id: string, data: Partial<DoctorReview>): Promise<DoctorReview> {
    const [updated] = await db
      .update(doctorReviews)
      .set(data)
      .where(eq(doctorReviews.id, id))
      .returning();
    
    if (!updated) {
      throw new Error("Review not found");
    }

    // Update doctor's average rating and review count
    await this.updateDoctorRating(updated.doctorId);

    return updated;
  }

  async deleteDoctorReview(id: string): Promise<void> {
    // Get review to find doctorId before deletion
    const [review] = await db
      .select()
      .from(doctorReviews)
      .where(eq(doctorReviews.id, id));
    
    if (!review) {
      throw new Error("Review not found");
    }

    const doctorId = review.doctorId;

    // Delete review
    await db.delete(doctorReviews).where(eq(doctorReviews.id, id));

    // Update doctor's average rating and review count
    await this.updateDoctorRating(doctorId);
  }

  // Helper method to update doctor rating and review count
  private async updateDoctorRating(doctorId: string): Promise<void> {
    const avgRating = await db
      .select({ avg: avg(doctorReviews.rating) })
      .from(doctorReviews)
      .where(eq(doctorReviews.doctorId, doctorId));
    
    const reviewCount = await db
      .select({ count: count() })
      .from(doctorReviews)
      .where(eq(doctorReviews.doctorId, doctorId));

    await db
      .update(doctors)
      .set({
        rating: avgRating[0]?.avg ? avgRating[0].avg.toString() : null,
        reviewCount: reviewCount[0]?.count || 0,
        updatedAt: new Date(),
      })
      .where(eq(doctors.id, doctorId));
  }

  // Forum operations
  async getForumPosts(category?: string, limit = 20): Promise<(ForumPost & { user: User; commentCount: number })[]> {
    const conditions = category ? [eq(forumPosts.category, category)] : [];
    
    const posts = await db
      .select({
        post: forumPosts,
        user: users,
        commentCount: sql<number>`CAST(COUNT(${forumComments.id}) AS INTEGER)`,
      })
      .from(forumPosts)
      .leftJoin(users, eq(forumPosts.userId, users.id))
      .leftJoin(forumComments, eq(forumPosts.id, forumComments.postId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .groupBy(forumPosts.id, users.id)
      .orderBy(desc(forumPosts.createdAt))
      .limit(limit);

    return posts.map(p => ({
      ...p.post,
      user: p.user!,
      commentCount: p.commentCount,
    }));
  }

  async getForumPost(id: string): Promise<(ForumPost & { user: User }) | undefined> {
    const [result] = await db
      .select({
        post: forumPosts,
        user: users,
      })
      .from(forumPosts)
      .leftJoin(users, eq(forumPosts.userId, users.id))
      .where(eq(forumPosts.id, id));

    if (!result) return undefined;

    return {
      ...result.post,
      user: result.user!,
    };
  }

  async createForumPost(post: InsertForumPost): Promise<ForumPost> {
    const [newPost] = await db.insert(forumPosts).values(post).returning();
    return newPost;
  }

  async deleteForumPost(id: string, userId: string): Promise<void> {
    // First verify the user owns the post
    const post = await db.select().from(forumPosts).where(eq(forumPosts.id, id)).limit(1);
    if (!post.length || post[0].userId !== userId) {
      throw new Error("Unauthorized: Cannot delete this post");
    }
    
    // Delete associated comments first
    await db.delete(forumComments).where(eq(forumComments.postId, id));
    
    // Then delete the post
    await db.delete(forumPosts).where(eq(forumPosts.id, id));
  }

  async getForumComments(postId: string): Promise<(ForumComment & { user: User })[]> {
    const comments = await db
      .select({
        comment: forumComments,
        user: users,
      })
      .from(forumComments)
      .leftJoin(users, eq(forumComments.userId, users.id))
      .where(eq(forumComments.postId, postId))
      .orderBy(forumComments.createdAt);

    return comments.map(c => ({
      ...c.comment,
      user: c.user!,
    }));
  }

  async createForumComment(comment: InsertForumComment): Promise<ForumComment> {
    const [newComment] = await db.insert(forumComments).values(comment).returning();
    return newComment;
  }

  async likeForumPost(postId: string): Promise<void> {
    await db
      .update(forumPosts)
      .set({ likes: sql`${forumPosts.likes} + 1`, updatedAt: new Date() })
      .where(eq(forumPosts.id, postId));
  }

  async reactToForumPost(postId: string, userId: string, reaction: string): Promise<void> {
    // For now, just increment the likes count for any reaction
    // In a full implementation, you would store the specific reaction type and user
    await db
      .update(forumPosts)
      .set({ likes: sql`${forumPosts.likes} + 1`, updatedAt: new Date() })
      .where(eq(forumPosts.id, postId));
  }

  // Chat operations
  async getUserChatMessages(userId: string, limit = 50): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(chatMessages.createdAt)
      .limit(limit);
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db.insert(chatMessages).values(message).returning();
    return newMessage;
  }

  // Event logging operations
  async getUserEvents(userId: string): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(eq(events.userId, userId))
      .orderBy(desc(events.date), desc(events.createdAt));
  }

  async getCycleEvents(cycleId: string): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(eq(events.cycleId, cycleId))
      .orderBy(desc(events.date), desc(events.createdAt));
  }

  async getEventById(id: string): Promise<Event | undefined> {
    const [event] = await db
      .select()
      .from(events)
      .where(eq(events.id, id));
    return event;
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const [newEvent] = await db.insert(events).values(event).returning();
    return newEvent;
  }

  async updateEvent(id: string, data: Partial<Event>): Promise<Event> {
    const [updatedEvent] = await db
      .update(events)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(events.id, id))
      .returning();
    return updatedEvent;
  }

  async deleteEvent(id: string): Promise<void> {
    await db.delete(events).where(eq(events.id, id));
  }

  // Cycle summary operations
  async getCycleSummary(cycleId: string): Promise<{
    cycle: Cycle;
    medications: Medication[];
    symptoms: Symptom[];
    testResults: TestResult[];
    milestones: Milestone[];
    appointments: Appointment[];
    events: Event[];
  }> {
    // Get cycle
    const cycle = await this.getCycleById(cycleId);
    if (!cycle) {
      throw new Error("Cycle not found");
    }

    // Get all related data
    const [medications, symptoms, testResults, milestones, appointments, cycleEvents] = await Promise.all([
      this.getCycleMedications(cycleId),
      this.getCycleSymptoms(cycleId),
      this.getCycleTestResults(cycleId),
      this.getCycleMilestones(cycleId),
      this.getCycleAppointments(cycleId),
      this.getCycleEvents(cycleId),
    ]);

    return {
      cycle,
      medications,
      symptoms,
      testResults,
      milestones,
      appointments,
      events: cycleEvents,
    };
  }

  async exportUserData(userId: string): Promise<{
    user: User;
    cycles: Cycle[];
    medications: Medication[];
    medicationLogs: MedicationLog[];
    symptoms: Symptom[];
    testResults: TestResult[];
    appointments: Appointment[];
    milestones: Milestone[];
    events: Event[];
    forumPosts: ForumPost[];
    forumComments: ForumComment[];
    chatMessages: ChatMessage[];
    doctorReviews: DoctorReview[];
  }> {
    // Get user - CRITICAL: Verify user exists before exporting
    const user = await this.getUser(userId);
    if (!user) {
      console.error(`[Storage] User ${userId} not found - cannot export data`);
      throw new Error("User not found - account may have been deleted");
    }

    // Get all cycles for user
    const userCycles = await this.getUserCycles(userId);
    const cycleIds = userCycles.map(c => c.id);

    // Get all related data
    const [
      allMedications,
      allSymptoms,
      allTestResults,
      allAppointments,
      allMilestones,
      allEvents,
      userForumPosts,
      userForumComments,
      userChatMessages,
      userDoctorReviews,
    ] = await Promise.all([
      // Get all medications for all cycles
      cycleIds.length > 0
        ? db
            .select()
            .from(medications)
            .where(inArray(medications.cycleId, cycleIds))
        : Promise.resolve([]),
      
      // Get all symptoms for all cycles
      cycleIds.length > 0
        ? db
            .select()
            .from(symptoms)
            .where(inArray(symptoms.cycleId, cycleIds))
        : Promise.resolve([]),
      
      // Get all test results for all cycles
      cycleIds.length > 0
        ? db
            .select()
            .from(testResults)
            .where(inArray(testResults.cycleId, cycleIds))
        : Promise.resolve([]),
      
      // Get all appointments for all cycles
      cycleIds.length > 0
        ? db
            .select()
            .from(appointments)
            .where(inArray(appointments.cycleId, cycleIds))
        : Promise.resolve([]),
      
      // Get all milestones for all cycles
      cycleIds.length > 0
        ? db
            .select()
            .from(milestones)
            .where(inArray(milestones.cycleId, cycleIds))
        : Promise.resolve([]),
      
      // Get all events for user
      this.getUserEvents(userId),
      
      // Get all forum posts by user
      db
        .select()
        .from(forumPosts)
        .where(eq(forumPosts.userId, userId)),
      
      // Get all forum comments by user
      db
        .select()
        .from(forumComments)
        .where(eq(forumComments.userId, userId)),
      
      // Get all chat messages by user
      this.getUserChatMessages(userId, 10000), // Get all messages
      
      // Get all doctor reviews by user
      db
        .select()
        .from(doctorReviews)
        .where(eq(doctorReviews.userId, userId)),
    ]);

    // Get medication logs properly (after we have medications)
    const medicationIds = allMedications.map(m => m.id);
    const finalMedicationLogs = medicationIds.length > 0
      ? await db
          .select()
          .from(medicationLogs)
          .where(inArray(medicationLogs.medicationId, medicationIds))
      : [];

    return {
      user,
      cycles: userCycles,
      medications: allMedications,
      medicationLogs: finalMedicationLogs,
      symptoms: allSymptoms,
      testResults: allTestResults,
      appointments: allAppointments,
      milestones: allMilestones,
      events: allEvents,
      forumPosts: userForumPosts,
      forumComments: userForumComments,
      chatMessages: userChatMessages,
      doctorReviews: userDoctorReviews,
    };
  }

  async deleteUserData(userId: string): Promise<void> {
    await db.delete(users).where(eq(users.id, userId));
  }
}

export const storage = new DatabaseStorage();
