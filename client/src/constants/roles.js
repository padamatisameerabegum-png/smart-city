export const ROLES = {
  CITIZEN: 'CITIZEN',
  GOV_ADMIN: 'GOV_ADMIN',
  MUNICIPAL_COMMISSIONER: 'MUNICIPAL_COMMISSIONER',
  MUNICIPAL_OFFICER: 'MUNICIPAL_OFFICER',
  TRAFFIC_DEPT: 'TRAFFIC_DEPT',
  SANITATION_DEPT: 'SANITATION_DEPT',
  WATER_DEPT: 'WATER_DEPT',
  ELECTRICITY_DEPT: 'ELECTRICITY_DEPT',
  PWD_DEPT: 'PWD_DEPT',
};

export const ROLE_OPTIONS = [
  {
    value: ROLES.CITIZEN,
    label: 'Citizen',
    route: '/dashboard/citizen',
    isGov: false,
    department: null,
    badgeColor: 'bg-sky-100 text-sky-800 border-sky-200',
    description: 'Report city issues, track status, and receive AI recommendations.',
  },
  {
    value: ROLES.GOV_ADMIN,
    label: 'Government Admin',
    route: '/dashboard/admin',
    isGov: true,
    department: null,
    badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    description: 'Manage accounts, departments, approvals, and city-wide analytics.',
  },
  {
    value: ROLES.MUNICIPAL_COMMISSIONER,
    label: 'Municipal Commissioner',
    route: '/dashboard/commissioner',
    isGov: true,
    department: null,
    badgeColor: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Oversee department performance, AI executive reports, and approvals.',
  },
  {
    value: ROLES.MUNICIPAL_OFFICER,
    label: 'Municipal Officer',
    route: '/dashboard/officer',
    isGov: true,
    department: null,
    badgeColor: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Coordinate complaints, assign field tasks, and track resolutions.',
  },
  {
    value: ROLES.TRAFFIC_DEPT,
    label: 'Traffic Department',
    route: '/dashboard/traffic',
    isGov: true,
    department: 'TRAFFIC',
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'Manage traffic signals, congestion analysis, and road corridor issues.',
  },
  {
    value: ROLES.SANITATION_DEPT,
    label: 'Sanitation Department',
    route: '/dashboard/sanitation',
    isGov: true,
    department: 'SANITATION',
    badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Manage garbage collection, waste clearance, and sanitation drives.',
  },
  {
    value: ROLES.WATER_DEPT,
    label: 'Water Department',
    route: '/dashboard/water',
    isGov: true,
    department: 'WATER',
    badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    description: 'Resolve pipeline leaks, water supply issues, and pressure failures.',
  },
  {
    value: ROLES.ELECTRICITY_DEPT,
    label: 'Electricity Department',
    route: '/dashboard/electricity',
    isGov: true,
    department: 'ELECTRICITY',
    badgeColor: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    description: 'Restore streetlights, resolve power outages, and secure grid hazards.',
  },
  {
    value: ROLES.PWD_DEPT,
    label: 'Public Works Department (PWD)',
    route: '/dashboard/pwd',
    isGov: true,
    department: 'PWD',
    badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
    description: 'Repair potholes, damaged roads, footpaths, and civic infrastructure.',
  },
];

export const GOV_ROLE_OPTIONS = ROLE_OPTIONS.filter((r) => r.isGov);

export function getRoleMeta(role) {
  return ROLE_OPTIONS.find((r) => r.value === role) || ROLE_OPTIONS[0];
}

export function getDashboardRoute(role) {
  return getRoleMeta(role).route;
}

export const DEPARTMENTS = [
  { key: 'TRAFFIC', label: 'Traffic Department' },
  { key: 'SANITATION', label: 'Sanitation Department' },
  { key: 'WATER', label: 'Water Department' },
  { key: 'ELECTRICITY', label: 'Electricity Department' },
  { key: 'PWD', label: 'Public Works Department (PWD)' },
];

export const COMPLAINT_STATUSES = [
  'SUBMITTED',
  'AI_CLASSIFIED',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_APPROVAL',
  'RESOLVED',
  'REJECTED',
];

export const STATUS_LABELS = {
  SUBMITTED: 'Submitted',
  AI_CLASSIFIED: 'AI Classified',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  AWAITING_APPROVAL: 'Awaiting Approval',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
};

export const DEMO_ACCOUNTS = [
  { role: ROLES.CITIZEN, label: 'Citizen', email: 'citizen@smartcity.gov' },
  { role: ROLES.GOV_ADMIN, label: 'Government Admin', email: 'admin@smartcity.gov' },
  { role: ROLES.MUNICIPAL_COMMISSIONER, label: 'Municipal Commissioner', email: 'commissioner@smartcity.gov' },
  { role: ROLES.MUNICIPAL_OFFICER, label: 'Municipal Officer', email: 'officer@smartcity.gov' },
  { role: ROLES.TRAFFIC_DEPT, label: 'Traffic Dept', email: 'traffic@smartcity.gov' },
  { role: ROLES.SANITATION_DEPT, label: 'Sanitation Dept', email: 'sanitation@smartcity.gov' },
  { role: ROLES.WATER_DEPT, label: 'Water Dept', email: 'water@smartcity.gov' },
  { role: ROLES.ELECTRICITY_DEPT, label: 'Electricity Dept', email: 'electricity@smartcity.gov' },
  { role: ROLES.PWD_DEPT, label: 'PWD Dept', email: 'pwd@smartcity.gov' },
];
