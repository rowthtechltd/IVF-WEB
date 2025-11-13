import type { Cycle, Medication, Symptom, TestResult, Milestone, Appointment, Event } from "@shared/schema";

export interface CycleSummary {
  cycle: Cycle;
  medications: Medication[];
  symptoms: Symptom[];
  testResults: TestResult[];
  milestones: Milestone[];
  appointments: Appointment[];
  events: Event[];
}

export function generateCycleSummaryHTML(summary: CycleSummary, userName?: string): string {
  const { cycle, medications, symptoms, testResults, milestones, appointments, events } = summary;

  const formatDate = (date: string | Date | null | undefined): string => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString('en-AU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatDateTime = (date: string | Date | null | undefined): string => {
    if (!date) return "N/A";
    return new Date(date).toLocaleString('en-AU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const cycleDuration = cycle.endDate && cycle.startDate
    ? Math.floor((new Date(cycle.endDate).getTime() - new Date(cycle.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1
    : null;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Cycle Summary Report - Bloom</title>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      line-height: 1.6;
      color: #333;
      background: #f7f7f7;
      padding: 20px;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
      background: white;
      padding: 40px;
      border-radius: 16px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding-bottom: 20px;
      border-bottom: 2px solid #b7bea0;
    }
    .header h1 {
      color: #404040;
      font-size: 28px;
      margin-bottom: 10px;
    }
    .header .subtitle {
      color: #808080;
      font-size: 14px;
    }
    .section {
      margin-bottom: 40px;
    }
    .section-title {
      font-size: 20px;
      color: #404040;
      margin-bottom: 20px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e0e0e0;
    }
    .info-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 20px;
      margin-bottom: 20px;
    }
    .info-item {
      padding: 15px;
      background: #f7f7f7;
      border-radius: 8px;
    }
    .info-label {
      font-size: 12px;
      color: #808080;
      text-transform: uppercase;
      margin-bottom: 5px;
    }
    .info-value {
      font-size: 16px;
      color: #404040;
      font-weight: 500;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 15px;
    }
    th, td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #e0e0e0;
    }
    th {
      background: #f7f7f7;
      font-weight: 600;
      color: #404040;
      font-size: 14px;
    }
    td {
      font-size: 14px;
      color: #333;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 12px;
      font-weight: 500;
    }
    .badge-active {
      background: #d4edda;
      color: #155724;
    }
    .badge-completed {
      background: #d1ecf1;
      color: #0c5460;
    }
    .badge-cancelled {
      background: #f8d7da;
      color: #721c24;
    }
    .badge-pending {
      background: #fff3cd;
      color: #856404;
    }
    .badge-in-progress {
      background: #cfe2ff;
      color: #084298;
    }
    .empty-state {
      text-align: center;
      padding: 40px;
      color: #808080;
      font-style: italic;
    }
    .notes {
      background: #f7f7f7;
      padding: 15px;
      border-radius: 8px;
      margin-top: 10px;
      font-size: 14px;
      color: #404040;
    }
    @media print {
      body {
        background: white;
        padding: 0;
      }
      .container {
        box-shadow: none;
        padding: 20px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Treatment Cycle Summary Report</h1>
      <div class="subtitle">Generated on ${new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
      ${userName ? `<div class="subtitle" style="margin-top: 5px;">Patient: ${userName}</div>` : ''}
    </div>

    <!-- Cycle Overview -->
    <div class="section">
      <h2 class="section-title">Cycle Overview</h2>
      <div class="info-grid">
        <div class="info-item">
          <div class="info-label">Cycle Type</div>
          <div class="info-value">${cycle.type.toUpperCase()}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Status</div>
          <div class="info-value">
            <span class="badge badge-${cycle.status}">${cycle.status.charAt(0).toUpperCase() + cycle.status.slice(1)}</span>
          </div>
        </div>
        <div class="info-item">
          <div class="info-label">Start Date</div>
          <div class="info-value">${formatDate(cycle.startDate)}</div>
        </div>
        <div class="info-item">
          <div class="info-label">End Date</div>
          <div class="info-value">${cycle.endDate ? formatDate(cycle.endDate) : 'Ongoing'}</div>
        </div>
        ${cycleDuration ? `
        <div class="info-item">
          <div class="info-label">Duration</div>
          <div class="info-value">${cycleDuration} days</div>
        </div>
        ` : ''}
        ${cycle.result ? `
        <div class="info-item">
          <div class="info-label">Result</div>
          <div class="info-value">${cycle.result.charAt(0).toUpperCase() + cycle.result.slice(1)}</div>
        </div>
        ` : ''}
        ${cycle.clinic ? `
        <div class="info-item">
          <div class="info-label">Clinic</div>
          <div class="info-value">${cycle.clinic}</div>
        </div>
        ` : ''}
        ${cycle.doctor ? `
        <div class="info-item">
          <div class="info-label">Doctor</div>
          <div class="info-value">${cycle.doctor}</div>
        </div>
        ` : ''}
      </div>
      ${cycle.notes ? `
      <div class="notes">
        <strong>Cycle Notes:</strong><br>
        ${cycle.notes}
      </div>
      ` : ''}
    </div>

    <!-- Milestones -->
    <div class="section">
      <h2 class="section-title">Treatment Milestones</h2>
      ${milestones.length > 0 ? `
      <table>
        <thead>
          <tr>
            <th>Milestone</th>
            <th>Expected Date</th>
            <th>Start Date</th>
            <th>End Date</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${milestones.map(m => `
          <tr>
            <td><strong>${m.title}</strong></td>
            <td>${formatDate(m.date)}</td>
            <td>${m.startDate ? formatDate(m.startDate) : '-'}</td>
            <td>${m.endDate ? formatDate(m.endDate) : '-'}</td>
            <td><span class="badge badge-${m.status}">${m.status.charAt(0).toUpperCase() + m.status.slice(1)}</span></td>
          </tr>
          ${m.notes ? `<tr><td colspan="5" style="padding-left: 30px; color: #808080; font-size: 12px;">Note: ${m.notes}</td></tr>` : ''}
          `).join('')}
        </tbody>
      </table>
      ` : '<div class="empty-state">No milestones recorded</div>'}
    </div>

    <!-- Medications -->
    <div class="section">
      <h2 class="section-title">Medications</h2>
      ${medications.length > 0 ? `
      <table>
        <thead>
          <tr>
            <th>Medication</th>
            <th>Dosage</th>
            <th>Frequency</th>
            <th>Time</th>
            <th>Start Date</th>
            <th>End Date</th>
          </tr>
        </thead>
        <tbody>
          ${medications.map(m => `
          <tr>
            <td><strong>${m.name}</strong></td>
            <td>${m.dosage}</td>
            <td>${m.frequency}</td>
            <td>${m.time || '-'}</td>
            <td>${formatDate(m.startDate)}</td>
            <td>${m.endDate ? formatDate(m.endDate) : 'Ongoing'}</td>
          </tr>
          ${m.sideEffects ? `<tr><td colspan="6" style="padding-left: 30px; color: #808080; font-size: 12px;">Side Effects: ${m.sideEffects}</td></tr>` : ''}
          ${m.notes ? `<tr><td colspan="6" style="padding-left: 30px; color: #808080; font-size: 12px;">Note: ${m.notes}</td></tr>` : ''}
          `).join('')}
        </tbody>
      </table>
      ` : '<div class="empty-state">No medications recorded</div>'}
    </div>

    <!-- Test Results -->
    <div class="section">
      <h2 class="section-title">Test Results</h2>
      ${testResults.length > 0 ? `
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Test Type</th>
            <th>Name</th>
            <th>Value</th>
            <th>Unit</th>
            <th>Reference Range</th>
          </tr>
        </thead>
        <tbody>
          ${testResults.map(t => `
          <tr>
            <td>${formatDate(t.date)}</td>
            <td>${t.type}</td>
            <td><strong>${t.name}</strong></td>
            <td>${t.value || '-'}</td>
            <td>${t.unit || '-'}</td>
            <td>${t.referenceRange || '-'}</td>
          </tr>
          ${t.notes ? `<tr><td colspan="6" style="padding-left: 30px; color: #808080; font-size: 12px;">Note: ${t.notes}</td></tr>` : ''}
          `).join('')}
        </tbody>
      </table>
      ` : '<div class="empty-state">No test results recorded</div>'}
    </div>

    <!-- Symptoms -->
    <div class="section">
      <h2 class="section-title">Symptoms Log</h2>
      ${symptoms.length > 0 ? `
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Mood</th>
            <th>Bloating</th>
            <th>Fatigue</th>
            <th>Nausea</th>
            <th>Headache</th>
            <th>Mood Swings</th>
          </tr>
        </thead>
        <tbody>
          ${symptoms.map(s => `
          <tr>
            <td>${formatDate(s.date)}</td>
            <td>${s.mood || '-'}</td>
            <td>${s.bloating ? `${s.bloating}/5` : '-'}</td>
            <td>${s.fatigue ? `${s.fatigue}/5` : '-'}</td>
            <td>${s.nausea ? `${s.nausea}/5` : '-'}</td>
            <td>${s.headache ? `${s.headache}/5` : '-'}</td>
            <td>${s.moodSwings ? `${s.moodSwings}/5` : '-'}</td>
          </tr>
          ${s.notes ? `<tr><td colspan="7" style="padding-left: 30px; color: #808080; font-size: 12px;">Note: ${s.notes}</td></tr>` : ''}
          `).join('')}
        </tbody>
      </table>
      ` : '<div class="empty-state">No symptoms recorded</div>'}
    </div>

    <!-- Appointments -->
    <div class="section">
      <h2 class="section-title">Appointments</h2>
      ${appointments.length > 0 ? `
      <table>
        <thead>
          <tr>
            <th>Date & Time</th>
            <th>Type</th>
            <th>Title</th>
            <th>Location</th>
            <th>Doctor</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${appointments.map(a => `
          <tr>
            <td>${formatDateTime(a.date)}</td>
            <td>${a.type}</td>
            <td><strong>${a.title}</strong></td>
            <td>${a.location || '-'}</td>
            <td>${a.doctorName || '-'}</td>
            <td><span class="badge badge-${a.completed ? 'completed' : 'pending'}">${a.completed ? 'Completed' : 'Scheduled'}</span></td>
          </tr>
          ${a.notes ? `<tr><td colspan="6" style="padding-left: 30px; color: #808080; font-size: 12px;">Note: ${a.notes}</td></tr>` : ''}
          `).join('')}
        </tbody>
      </table>
      ` : '<div class="empty-state">No appointments recorded</div>'}
    </div>

    <!-- Events -->
    <div class="section">
      <h2 class="section-title">Events & Notes</h2>
      ${events.length > 0 ? `
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Event Type</th>
            <th>Title</th>
            <th>Phase</th>
            <th>Outcome</th>
          </tr>
        </thead>
        <tbody>
          ${events.map(e => `
          <tr>
            <td>${formatDate(e.date)}</td>
            <td>${e.eventType}</td>
            <td><strong>${e.title}</strong></td>
            <td>${e.phase || '-'}</td>
            <td>${e.outcome ? e.outcome.charAt(0).toUpperCase() + e.outcome.slice(1) : '-'}</td>
          </tr>
          ${e.description ? `<tr><td colspan="5" style="padding-left: 30px; color: #808080; font-size: 12px;">${e.description}</td></tr>` : ''}
          ${e.doctorNotes ? `<tr><td colspan="5" style="padding-left: 30px; color: #0c5460; font-size: 12px;"><strong>Doctor Notes:</strong> ${e.doctorNotes}</td></tr>` : ''}
          ${e.personalNotes ? `<tr><td colspan="5" style="padding-left: 30px; color: #856404; font-size: 12px;"><strong>Personal Notes:</strong> ${e.personalNotes}</td></tr>` : ''}
          `).join('')}
        </tbody>
      </table>
      ` : '<div class="empty-state">No events recorded</div>'}
    </div>

    <div style="margin-top: 40px; padding-top: 20px; border-top: 2px solid #e0e0e0; text-align: center; color: #808080; font-size: 12px;">
      <p>This report was generated by Bloom - Your fertility journey companion</p>
      <p style="margin-top: 5px;">For medical advice, please consult your healthcare provider</p>
    </div>
  </div>
</body>
</html>`;
}



