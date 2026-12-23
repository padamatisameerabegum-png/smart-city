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

export const ALL_ROLES = Object.values(ROLES);

export const GOVERNMENT_ROLES = [
  ROLES.GOV_ADMIN,
  ROLES.MUNICIPAL_COMMISSIONER,
  ROLES.MUNICIPAL_OFFICER,
  ROLES.TRAFFIC_DEPT,
  ROLES.SANITATION_DEPT,
  ROLES.WATER_DEPT,
  ROLES.ELECTRICITY_DEPT,
  ROLES.PWD_DEPT,
];

export const DEPARTMENT_ROLES = [
  ROLES.TRAFFIC_DEPT,
  ROLES.SANITATION_DEPT,
  ROLES.WATER_DEPT,
  ROLES.ELECTRICITY_DEPT,
  ROLES.PWD_DEPT,
];

export const ROLE_LABELS = {
  [ROLES.CITIZEN]: 'Citizen',
  [ROLES.GOV_ADMIN]: 'Government Admin',
  [ROLES.MUNICIPAL_COMMISSIONER]: 'Municipal Commissioner',
  [ROLES.MUNICIPAL_OFFICER]: 'Municipal Officer',
  [ROLES.TRAFFIC_DEPT]: 'Traffic Department',
  [ROLES.SANITATION_DEPT]: 'Sanitation Department',
  [ROLES.WATER_DEPT]: 'Water Department',
  [ROLES.ELECTRICITY_DEPT]: 'Electricity Department',
  [ROLES.PWD_DEPT]: 'Public Works Department (PWD)',
};

export const DEPARTMENTS = {
  TRAFFIC: 'TRAFFIC',
  SANITATION: 'SANITATION',
  WATER: 'WATER',
  ELECTRICITY: 'ELECTRICITY',
  PWD: 'PWD',
};

export const DEPARTMENT_LIST = Object.values(DEPARTMENTS);

export const DEPARTMENT_LABELS = {
  [DEPARTMENTS.TRAFFIC]: 'Traffic Department',
  [DEPARTMENTS.SANITATION]: 'Sanitation Department',
  [DEPARTMENTS.WATER]: 'Water Department',
  [DEPARTMENTS.ELECTRICITY]: 'Electricity Department',
  [DEPARTMENTS.PWD]: 'Public Works Department (PWD)',
};

export const ROLE_TO_DEPARTMENT = {
  [ROLES.TRAFFIC_DEPT]: DEPARTMENTS.TRAFFIC,
  [ROLES.SANITATION_DEPT]: DEPARTMENTS.SANITATION,
  [ROLES.WATER_DEPT]: DEPARTMENTS.WATER,
  [ROLES.ELECTRICITY_DEPT]: DEPARTMENTS.ELECTRICITY,
  [ROLES.PWD_DEPT]: DEPARTMENTS.PWD,
};

export const DEPARTMENT_TO_ROLE = {
  [DEPARTMENTS.TRAFFIC]: ROLES.TRAFFIC_DEPT,
  [DEPARTMENTS.SANITATION]: ROLES.SANITATION_DEPT,
  [DEPARTMENTS.WATER]: ROLES.WATER_DEPT,
  [DEPARTMENTS.ELECTRICITY]: ROLES.ELECTRICITY_DEPT,
  [DEPARTMENTS.PWD]: ROLES.PWD_DEPT,
};

export const APPROVAL_STATUS = {
  APPROVED: 'APPROVED',
  PENDING: 'PENDING',
  REJECTED: 'REJECTED',
};

export const COMPLAINT_STATUS = {
  SUBMITTED: 'SUBMITTED',
  AI_CLASSIFIED: 'AI_CLASSIFIED',
  ASSIGNED: 'ASSIGNED',
  IN_PROGRESS: 'IN_PROGRESS',
  AWAITING_APPROVAL: 'AWAITING_APPROVAL',
  RESOLVED: 'RESOLVED',
  REJECTED: 'REJECTED',
};

export const COMPLAINT_STATUS_LIST = Object.values(COMPLAINT_STATUS);

export const PRIORITY_LEVELS = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
};

export const CATEGORIES = [
  { key: 'TRAFFIC', label: 'Traffic & Congestion', department: DEPARTMENTS.TRAFFIC },
  { key: 'SANITATION', label: 'Garbage & Sanitation', department: DEPARTMENTS.SANITATION },
  { key: 'WATER', label: 'Water Supply & Leakage', department: DEPARTMENTS.WATER },
  { key: 'ELECTRICITY', label: 'Streetlights & Power', department: DEPARTMENTS.ELECTRICITY },
  { key: 'PWD', label: 'Roads & Potholes (PWD)', department: DEPARTMENTS.PWD },
  { key: 'OTHER', label: 'Other Civic Issue', department: DEPARTMENTS.PWD },
];

export const ACTION_APPROVAL_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export function sanitizeUser(user) {
  if (!user) return null;
  const obj = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  const id = obj.id || (obj._id ? String(obj._id) : undefined);
  return {
    id,
    fullName: obj.fullName,
    email: obj.email,
    mobile: obj.mobile,
    role: obj.role,
    roleLabel: ROLE_LABELS[obj.role] || obj.role,
    department: obj.department || ROLE_TO_DEPARTMENT[obj.role] || null,
    employeeId: obj.employeeId || null,
    designation: obj.designation || null,
    city: obj.city || '',
    address: obj.address || '',
    approvalStatus: obj.approvalStatus,
    isActive: obj.isActive !== false,
    verificationNote: obj.verificationNote || '',
    createdBy: obj.createdBy || null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    lastLoginAt: obj.lastLoginAt || null,
  };
}
