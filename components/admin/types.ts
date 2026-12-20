export type AdminJob = {
  id: number;
  reference: string;
  status: string;
  package: string;
  customer_name: string;
  customer_phone: string;
  area: string;
  address: string;
  roof_type: string;
  panel_count: number;
  preferred_date: string;
  time_slot: string;
  payment_method: string;
  estimated_price: number | null;
  is_quote: number;
  is_demo: number;
  crew_note: string | null;
  completed_at: string | null;
  assigned_crew_id: number | null;
  crew_name: string | null;
  crew_member_one: string | null;
  crew_member_two: string | null;
  route_order: number | null;
  route_confirmed: number;
  photo_count: number;
  before_count: number;
  after_count: number;
  has_review: number;
  auto_generated: number;
  created_at: string;
};

export type AdminCrew = { id: number; name: string; member_one: string; member_two: string; active: number; created_at: string };

export type AdminReminder = {
  id: number;
  type: string;
  status: string;
  channel: string;
  due_at: string;
  sent_at: string | null;
  booking_id: number | null;
  body: string;
  reference: string | null;
  customer_name: string | null;
  preferred_date: string | null;
  time_slot: string | null;
  package: string | null;
};

export type AdminMessage = {
  id: number;
  created_at: string;
  kind: string;
  channel: string;
  status: string;
  to_phone: string;
  body: string;
  reference: string | null;
};

export type AdminStats = {
  visitsPerCrew: Array<{ crewId: number; crewName: string; members: string; visits: number }>;
  unassignedCompleted: number;
  revenueByPackage: Array<{ package: string; jobs: number; estimated_revenue: number; demo_jobs: number }>;
  scheduledRenewals: number;
  activeRecurringPlans: number;
  counts: Record<string, number>;
  totalJobs: number;
};

export type AdminData = {
  today: string;
  jobs: AdminJob[];
  crews: AdminCrew[];
  reminders: AdminReminder[];
  messages: AdminMessage[];
  customers: Array<{ id: number; name: string; email: string; phone: string; created_at: string; booking_count: number; completed_count: number; last_completed_date: string | null }>;
  enquiries: {
    contracts: Array<Record<string, unknown>>;
    demos: Array<Record<string, unknown>>;
    waitlist: Array<Record<string, unknown>>;
    contact: Array<Record<string, unknown>>;
  };
  dustEvents: Array<{ id: number; event_date: string; title: string; note: string; created_at: string }>;
  stats: AdminStats;
};

export type RouteStop = {
  bookingId: number;
  reference: string;
  customerName: string;
  area: string;
  address: string;
  timeSlot: string;
  panelCount: number;
  package: string;
  wasAssigned: boolean;
  routeOrder: number;
};

export type RouteGroup = { crewId: number; crewName: string; memberOne: string; memberTwo: string; stops: RouteStop[] };
