import express from 'express';
import {
  APPROVAL_STATUS,
  DEPARTMENT_LABELS,
  DEPARTMENT_LIST,
  GOVERNMENT_ROLES,
  ROLES,
  ROLE_LABELS,
  ROLE_TO_DEPARTMENT,
  sanitizeUser,
} from '../config/constants.js';
import { complaintsRepo, usersRepo } from '../db/repository.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { notifyUser } from '../services/notify.js';
import { hashPassword } from '../utils/crypto.js';
import {
  cleanString,
  isValidEmail,
  isValidMobile,
  normalizeEmail,
  validatePassword,
} from '../utils/validation.js';

const router = express.Router();

// Protect all admin routes
router.use(authenticate);

// Assignable government officers/department heads list (also accessible to Officers & Commissioner)
router.get(
  '/assignees',
  requireRole(ROLES.GOV_ADMIN, ROLES.MUNICIPAL_COMMISSIONER, ROLES.MUNICIPAL_OFFICER),
  asyncHandler(async (_req, res) => {
    const allUsers = await usersRepo.findAll({
      approvalStatus: APPROVAL_STATUS.APPROVED,
      isActive: true,
    });
    const assignees = allUsers
      .filter((u) => GOVERNMENT_ROLES.includes(u.role))
      .map(sanitizeUser);
    res.json({ success: true, assignees });
  })
);

// List all users (Admin only)
router.get(
  '/users',
  requireRole(ROLES.GOV_ADMIN),
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.approvalStatus) filter.approvalStatus = req.query.approvalStatus;
    if (req.query.role) filter.role = req.query.role;
    const users = await usersRepo.findAll(filter);
    res.json({ success: true, users: users.map(sanitizeUser) });
  })
);

// Create authorized government account directly (Admin only)
router.post(
  '/users/government',
  requireRole(ROLES.GOV_ADMIN),
  asyncHandler(async (req, res) => {
    const fullName = cleanString(req.body.fullName, 120);
    const email = normalizeEmail(req.body.email);
    const mobile = cleanString(req.body.mobile, 24);
    const password = String(req.body.password || '');
    const role = cleanString(req.body.role, 50).toUpperCase();
    const employeeId = cleanString(req.body.employeeId, 60);
    const designation = cleanString(req.body.designation, 120);
    const city = cleanString(req.body.city, 80) || 'Smart City';
    const address = cleanString(req.body.address, 240) || 'Municipal HQ';

    if (!GOVERNMENT_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid government role specified.',
      });
    }
    if (!fullName || !isValidEmail(email) || !isValidMobile(mobile)) {
      return res.status(400).json({
        success: false,
        message: 'Full name, valid email, and valid mobile number are required.',
      });
    }
    const pwdErr = validatePassword(password);
    if (pwdErr) {
      return res.status(400).json({ success: false, message: pwdErr });
    }

    const exists = await usersRepo.findOne({ email });
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const passwordHash = await hashPassword(password);
    const created = await usersRepo.create({
      fullName,
      email,
      mobile,
      passwordHash,
      role,
      department: ROLE_TO_DEPARTMENT[role] || null,
      employeeId: employeeId || `GOV-${Math.floor(1000 + Math.random() * 9000)}`,
      designation: designation || ROLE_LABELS[role],
      city,
      address,
      approvalStatus: APPROVAL_STATUS.APPROVED,
      isActive: true,
      createdBy: req.user.id,
    });

    await notifyUser({
      userId: created.id,
      title: 'Authorized Government Account Activated',
      message: `Your ${ROLE_LABELS[role]} account has been provisioned by ${req.user.fullName}.`,
      type: 'SUCCESS',
    });

    res.status(201).json({
      success: true,
      message: `Authorized ${ROLE_LABELS[role]} account created successfully.`,
      user: sanitizeUser(created),
    });
  })
);

// Approve or reject pending government accounts (Admin only)
router.patch(
  '/users/:id/approval',
  requireRole(ROLES.GOV_ADMIN),
  asyncHandler(async (req, res) => {
    const decision = cleanString(req.body.decision, 20).toUpperCase();
    const note = cleanString(req.body.note, 300);

    if (![APPROVAL_STATUS.APPROVED, APPROVAL_STATUS.REJECTED].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be APPROVED or REJECTED.',
      });
    }

    const user = await usersRepo.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const updated = await usersRepo.updateById(user.id, {
      approvalStatus: decision,
      isActive: decision === APPROVAL_STATUS.APPROVED,
      verificationNote: note || user.verificationNote || '',
    });

    await notifyUser({
      userId: user.id,
      title:
        decision === APPROVAL_STATUS.APPROVED
          ? 'Government Account Approved!'
          : 'Government Account Request Rejected',
      message:
        decision === APPROVAL_STATUS.APPROVED
          ? `Your ${ROLE_LABELS[user.role]} account is now active. You may log in securely.`
          : `Your access request was rejected by the Government Admin.${note ? ` Reason: ${note}` : ''}`,
      type: decision === APPROVAL_STATUS.APPROVED ? 'SUCCESS' : 'ALERT',
    });

    res.json({
      success: true,
      message: `Account ${decision.toLowerCase()} successfully.`,
      user: sanitizeUser(updated),
    });
  })
);

// Activate/deactivate user account (Admin only)
router.patch(
  '/users/:id/status',
  requireRole(ROLES.GOV_ADMIN),
  asyncHandler(async (req, res) => {
    const user = await usersRepo.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    if (user.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own admin account.',
      });
    }
    const isActive = Boolean(req.body.isActive);
    const updated = await usersRepo.updateById(user.id, { isActive });
    res.json({
      success: true,
      message: `Account ${isActive ? 'activated' : 'deactivated'}.`,
      user: sanitizeUser(updated),
    });
  })
);

// Delete user (Admin only, cannot self-delete)
router.delete(
  '/users/:id',
  requireRole(ROLES.GOV_ADMIN),
  asyncHandler(async (req, res) => {
    if (req.params.id === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own admin account.',
      });
    }
    const ok = await usersRepo.deleteById(req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    res.json({ success: true, message: 'User removed successfully.' });
  })
);

// Department performance metrics (shared helper for Admin & Commissioner)
export async function computeDepartmentStats() {
  const complaints = await complaintsRepo.findAll();
  const users = await usersRepo.findAll();

  return DEPARTMENT_LIST.map((dept) => {
    const list = complaints.filter((c) => c.department === dept);
    const resolved = list.filter((c) => c.status === 'RESOLVED').length;
    const inProgress = list.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED').length;
    const critical = list.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').length;
    const open = list.filter((c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED').length;
    const staffCount = users.filter(
      (u) => u.department === dept && u.approvalStatus === APPROVAL_STATUS.APPROVED
    ).length;

    return {
      department: dept,
      label: DEPARTMENT_LABELS[dept],
      total: list.length,
      open,
      inProgress,
      resolved,
      critical,
      staffCount,
      resolutionRate: list.length ? Math.round((resolved / list.length) * 100) : 0,
      avgSeverity: list.length
        ? Math.round(list.reduce((s, c) => s + (Number(c.severityScore) || 50), 0) / list.length)
        : 0,
    };
  });
}

router.get(
  '/departments',
  requireRole(ROLES.GOV_ADMIN, ROLES.MUNICIPAL_COMMISSIONER, ROLES.MUNICIPAL_OFFICER),
  asyncHandler(async (_req, res) => {
    const departments = await computeDepartmentStats();
    res.json({ success: true, departments });
  })
);

router.get(
  '/analytics',
  requireRole(ROLES.GOV_ADMIN, ROLES.MUNICIPAL_COMMISSIONER),
  asyncHandler(async (_req, res) => {
    const [users, complaints, departments] = await Promise.all([
      usersRepo.findAll(),
      complaintsRepo.findAll(),
      computeDepartmentStats(),
    ]);

    const statusCounts = {};
    const priorityCounts = {};
    for (const c of complaints) {
      statusCounts[c.status] = (statusCounts[c.status] || 0) + 1;
      priorityCounts[c.priority] = (priorityCounts[c.priority] || 0) + 1;
    }

    const totalComplaints = complaints.length;
    const resolvedComplaints = complaints.filter((c) => c.status === 'RESOLVED').length;
    const openComplaints = complaints.filter(
      (c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED'
    ).length;
    const criticalOpen = complaints.filter(
      (c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED'
    ).length;

    const totalUsers = users.length;
    const citizens = users.filter((u) => u.role === ROLES.CITIZEN).length;
    const govUsers = users.filter(
      (u) => GOVERNMENT_ROLES.includes(u.role) && u.approvalStatus === APPROVAL_STATUS.APPROVED
    ).length;
    const pendingApprovals = users.filter(
      (u) => u.approvalStatus === APPROVAL_STATUS.PENDING
    ).length;

    res.json({
      success: true,
      summary: {
        totalUsers,
        citizens,
        govUsers,
        pendingApprovals,
        totalComplaints,
        openComplaints,
        resolvedComplaints,
        criticalOpen,
        resolutionRate: totalComplaints
          ? Math.round((resolvedComplaints / totalComplaints) * 100)
          : 0,
      },
      statusBreakdown: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
      priorityBreakdown: Object.entries(priorityCounts).map(([priority, count]) => ({
        priority,
        count,
      })),
      departments,
    });
  })
);

export default router;
