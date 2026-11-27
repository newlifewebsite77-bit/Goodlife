import {
  connectGoogleWorkspace,
  getWorkspaceAccessToken,
} from '../config/workspaceOAuth';
import type { Appointment, BusinessSettings } from '../types';
import { mapAppointmentsToExportRows } from '../utils/catalogLogic';

async function ensureWorkspaceToken(): Promise<string> {
  const existing = getWorkspaceAccessToken();
  if (existing) return existing;
  const { accessToken } = await connectGoogleWorkspace();
  return accessToken;
}

function parseSlotTimeTo24Hour(dateStr: string, timeSlot: string): { startIso: string; endIso: string } {
  const match = timeSlot.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  let hours = 9;
  let minutes = 0;
  if (match) {
    hours = parseInt(match[1], 10);
    minutes = parseInt(match[2], 10);
    const meridiem = match[3]?.toUpperCase();
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  const start = new Date(`${dateStr}T${pad(hours)}:${pad(minutes)}:00`);
  const end = new Date(start.getTime() + 45 * 60 * 1000);
  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}

/**
 * Creates a Google Calendar event on the signed-in user's primary calendar.
 * Caller MUST present an explicit user confirmation dialog before invoking.
 */
export async function addAppointmentToGoogleCalendar(
  appointment: Appointment,
  settings: BusinessSettings
): Promise<{ eventId: string; htmlLink: string }> {
  const accessToken = await ensureWorkspaceToken();
  const { startIso, endIso } = parseSlotTimeTo24Hour(
    appointment.appointmentDate,
    appointment.appointmentTime
  );

  const eventBody = {
    summary: `${appointment.serviceName} — ${settings.businessName}`,
    location: appointment.homeCollection
      ? `Home Sample Collection (${appointment.branch})`
      : settings.address,
    description: [
      `Booking ID: ${appointment.bookingId}`,
      `Patient: ${appointment.customerName}`,
      `Phone: ${appointment.phone}`,
      `Test: ${appointment.serviceName} (${appointment.serviceCategory})`,
      `Indicative Price at Booking: INR ${appointment.priceAtBooking}`,
      `Status: ${appointment.status}`,
      appointment.additionalMessage ? `Notes: ${appointment.additionalMessage}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
    start: {
      dateTime: startIso,
    },
    end: {
      dateTime: endIso,
    },
    reminders: {
      useDefault: true,
    },
  };

  const response = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(eventBody),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Calendar API error (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as { id: string; htmlLink: string };
  return { eventId: data.id, htmlLink: data.htmlLink };
}

/**
 * Exports filtered appointments to a newly created Google Spreadsheet via Sheets API v4.
 * Caller MUST present an explicit user confirmation dialog before invoking.
 */
export async function exportAppointmentsToGoogleSheet(
  appointments: Appointment[],
  titlePrefix = 'GOOD SCAN IMAGING Bookings'
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const accessToken = await ensureWorkspaceToken();
  const dateStamp = new Date().toISOString().slice(0, 10);
  const sheetTitle = `${titlePrefix} (${dateStamp})`;

  // 1. Create spreadsheet
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title: sheetTitle },
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Google Sheets creation failed (${createRes.status}): ${errText}`);
  }

  const created = (await createRes.json()) as {
    spreadsheetId: string;
    spreadsheetUrl: string;
    sheets?: { properties?: { title?: string } }[];
  };

  // Follow Sheets best practice: read actual first tab name instead of hardcoding "Sheet1"
  const actualTabName = created.sheets?.[0]?.properties?.title || 'Sheet1';
  const rows = mapAppointmentsToExportRows(appointments);
  const headers = [
    'Booking ID',
    'Customer Name',
    'Phone',
    'Email',
    'Test Name',
    'Test Category',
    'Price at Booking (INR)',
    'Appointment Date',
    'Appointment Time',
    'Age',
    'Gender',
    'Booking Status',
    'Created Date',
    'Admin Notes',
  ];

  const values: (string | number)[][] = [
    headers,
    ...rows.map((r) => [
      r['Booking ID'],
      r['Customer Name'],
      r.Phone,
      r.Email,
      r['Test Name'],
      r['Test Category'],
      r['Price at Booking (INR)'],
      r['Appointment Date'],
      r['Appointment Time'],
      r.Age,
      r.Gender,
      r['Booking Status'],
      r['Created Date'],
      r['Admin Notes'],
    ]),
  ];

  const range = encodeURIComponent(`'${actualTabName}'!A1`);
  const updateRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${created.spreadsheetId}/values/${range}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values }),
    }
  );

  if (!updateRes.ok) {
    const errText = await updateRes.text();
    throw new Error(`Google Sheets population failed (${updateRes.status}): ${errText}`);
  }

  return {
    spreadsheetId: created.spreadsheetId,
    spreadsheetUrl: created.spreadsheetUrl,
  };
}
