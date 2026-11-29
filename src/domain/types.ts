export type ID = string;
export type ISODate = string;
export type EntityStatus = "active" | "inactive" | "archived";
export type AttendanceStatus =
  "present" | "absent" | "late" | "excused" | "unmarked";
export type InvoiceStatus =
  "draft" | "sent" | "partial" | "paid" | "overdue" | "void";
export type PaymentMethod = "card" | "bank" | "cash" | "other";

export interface Address {
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
}

export interface Guardian {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  relationship: string;
  address: Address;
  billingContact: boolean;
  emergencyContact: boolean;
  notes?: string;
  status: EntityStatus;
}

export interface Student {
  id: ID;
  firstName: string;
  lastName: string;
  preferredName?: string;
  birthDate: ISODate;
  yearLevel: string;
  school: string;
  guardianIds: ID[];
  subjects: string[];
  learningGoals: string[];
  accommodations: string[];
  color: string;
  status: EntityStatus;
  joinedAt: ISODate;
}

export interface Tutor {
  id: ID;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  subjects: string[];
  yearLevels: string[];
  hourlyRateCents: number;
  payRateCents: number;
  employmentType: "employee" | "contractor";
  color: string;
  status: EntityStatus;
  availability: AvailabilityWindow[];
}

export interface AvailabilityWindow {
  day: number;
  start: string;
  end: string;
}

export interface Room {
  id: ID;
  name: string;
  capacity: number;
  features: string[];
  active: boolean;
}

export interface Lesson {
  id: ID;
  title: string;
  studentIds: ID[];
  tutorId: ID;
  subject: string;
  roomId?: ID;
  delivery: "in-person" | "online";
  start: ISODate;
  end: ISODate;
  status: "scheduled" | "completed" | "cancelled";
  recurrence?: string;
  notes?: string;
  packageId?: ID;
}

export interface AttendanceRecord {
  id: ID;
  lessonId: ID;
  studentId: ID;
  status: AttendanceStatus;
  arrivalMinutes: number;
  note?: string;
  markedAt?: ISODate;
}

export interface Assessment {
  id: ID;
  studentId: ID;
  subject: string;
  title: string;
  category: "quiz" | "homework" | "exam" | "project" | "diagnostic";
  date: ISODate;
  score: number;
  maxScore: number;
  weight: number;
  feedback?: string;
}

export interface LessonPackage {
  id: ID;
  studentId: ID;
  name: string;
  purchasedCredits: number;
  usedCredits: number;
  reservedCredits: number;
  priceCents: number;
  purchasedAt: ISODate;
  expiresAt?: ISODate;
  status: "active" | "exhausted" | "expired" | "refunded";
}

export interface TimesheetEntry {
  id: ID;
  tutorId: ID;
  lessonId?: ID;
  date: ISODate;
  minutes: number;
  rateCents: number;
  kind: "teaching" | "planning" | "admin" | "meeting";
  status: "draft" | "submitted" | "approved" | "paid";
  note?: string;
}

export interface InvoiceLine {
  id: ID;
  description: string;
  quantity: number;
  unitPriceCents: number;
  taxRate: number;
  packageId?: ID;
}

export interface Payment {
  id: ID;
  amountCents: number;
  paidAt: ISODate;
  method: PaymentMethod;
  reference?: string;
}

export interface Invoice {
  id: ID;
  number: string;
  guardianId: ID;
  studentId: ID;
  issuedAt: ISODate;
  dueAt: ISODate;
  status: InvoiceStatus;
  lines: InvoiceLine[];
  payments: Payment[];
  note?: string;
}

export interface AuditEvent {
  id: ID;
  at: ISODate;
  actor: string;
  action: string;
  entityType: string;
  entityId: ID;
  summary: string;
}

export interface CenterSettings {
  centerName: string;
  email: string;
  phone: string;
  address: Address;
  timezone: string;
  currency: string;
  invoicePrefix: string;
  defaultTaxRate: number;
  cancellationHours: number;
  weekStartsOn: 0 | 1;
}

export interface AppData {
  schemaVersion: number;
  students: Student[];
  guardians: Guardian[];
  tutors: Tutor[];
  rooms: Room[];
  lessons: Lesson[];
  attendance: AttendanceRecord[];
  assessments: Assessment[];
  packages: LessonPackage[];
  timesheets: TimesheetEntry[];
  invoices: Invoice[];
  audit: AuditEvent[];
  settings: CenterSettings;
}

export type CollectionName = {
  [K in keyof AppData]: AppData[K] extends Array<unknown> ? K : never;
}[keyof AppData];

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface ScheduleConflict {
  type: "tutor" | "student" | "room" | "capacity" | "availability";
  severity: "error" | "warning";
  lessonId?: ID;
  message: string;
}
