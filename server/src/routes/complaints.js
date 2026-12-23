import express from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import {
  COMPLAINT_STATUS,
  COMPLAINT_STATUS_LIST,
  DEPARTMENT_LABELS,
  DEPARTMENT_LIST,
  DEPARTMENT_ROLES,
  DEPARTMENT_TO_ROLE,
  ROLES,
  ROLE_LABELS,
  ROLE_TO_DEPARTMENT,
} from '../config/constants.js';
import { ENV } from '../config/env.js';
import { complaintsRepo, usersRepo } from '../db/repository.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { analyzeComplaint } from '../services/aiAgent.js';
import { notifyRole, notifyUser } from '../services/notify.js';
import { cleanString } from '../utils/validation.js';

const router = express.Router();

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, ENV.UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
    cb(null, `${uuidv4()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new Error('Only image files (JPEG, PNG, WebP, GIF) are allowed.'));
    }
    return cb(null, true);
  },
});

export function getScopedComplaintsFilter(user) {
  if (user.role === ROLES.CITIZEN) {
    return { citizenId: user.id };
  }
  if (DEPARTMENT_ROLES.includes(user.role)) {
    const dept = user.department || ROLE_TO_DEPARTMENT[user.role];
    return { department: dept };
  }
  // GOV_ADMIN, MUNICIPAL_COMMISSIONER, MUNICIPAL_OFFICER see all complaints
  return {};
}

function canViewComplaint(user, complaint) {
  if (user.role === ROLES.CITIZEN) return complaint.citizenId === user.id;
  if (DEPARTMENT_ROLES.includes(user.role)) {
    const dept = user.department || ROLE_TO_DEPARTMENT[user.role];
    return complaint.department === dept;
  }
  return true;
}

function canModifyComplaint(user, complaint) {
  if (
    [ROLES.GOV_ADMIN, ROLES.MUNICIPAL_COMMISSIONER, ROLES.MUNICIPAL_OFFICER].includes(user.role)
  ) {
    return true;
  }
  if (DEPARTMENT_ROLES.includes(user.role)) {
    const dept = user.department || ROLE_TO_DEPARTMENT[user.role];
    return complaint.department === dept;
  }
  return false;
}

// List complaints (strictly scoped by authenticated user's DB role)
router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const filter = getScopedComplaintsFilter(req.user);

    if (req.query.status && COMPLAINT_STATUS_LIST.includes(req.query.status)) {
      filter.status = req.query.status;
    }
    if (req.query.priority && ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(req.query.priority)) {
      filter.priority = req.query.priority;
    }
    if (
      req.query.department &&
      DEPARTMENT_LIST.includes(req.query.department) &&
      !DEPARTMENT_ROLES.includes(req.user.role) &&
      req.user.role !== ROLES.CITIZEN
    ) {
      filter.department = req.query.department;
    }

    let complaints = await complaintsRepo.findAll(filter);

    if (req.query.search) {
      const q = String(req.query.search).toLowerCase().trim();
      complaints = complaints.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.ticketCode.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
      );
    }

    res.json({ success: true, complaints });
  })
);

// Get single complaint
router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const complaint = await complaintsRepo.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (!canViewComplaint(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this complaint.',
      });
    }
    res.json({ success: true, complaint });
  })
);

// Create complaint (Citizens, Admins, or Officers) with optional image upload + AI triage
router.post(
  '/',
  authenticate,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    const title = cleanString(req.body.title, 160);
    const description = cleanString(req.body.description, 2000);
    const location = cleanString(req.body.location, 240);
    const ward = cleanString(req.body.ward, 60) || 'Ward 1';
    const category = cleanString(req.body.category, 40).toUpperCase() || 'OTHER';
    const latitude = req.body.latitude ? Number(req.body.latitude) : null;
    const longitude = req.body.longitude ? Number(req.body.longitude) : null;

    if (!title || title.length < 5) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a descriptive problem title (at least 5 characters).',
      });
    }
    if (!description || description.length < 10) {
      return res.status(400).json({
        success: false,
        message: 'Please describe the problem (at least 10 characters).',
      });
    }
    if (!location) {
      return res.status(400).json({
        success: false,
        message: 'Location is required so the department team can locate the issue.',
      });
    }

    const analysis = analyzeComplaint({ title, description, category, location });
    const count = await complaintsRepo.count();
    const ticketCode = `SC-${new Date().getFullYear()}-${String(1001 + count).padStart(4, '0')}`;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
    const now = new Date().toISOString();

    const complaint = await complaintsRepo.create({
      ticketCode,
      title,
      description,
      category: category === 'OTHER' ? analysis.department : category,
      department: analysis.department,
      assignedDepartment: analysis.department,
      location,
      ward,
      latitude: Number.isFinite(latitude) ? latitude : null,
      longitude: Number.isFinite(longitude) ? longitude : null,
      imageUrl,
      status: COMPLAINT_STATUS.AI_CLASSIFIED,
      priority: analysis.priority,
      severityScore: analysis.severityScore,
      estimatedSlaHours: analysis.estimatedSlaHours,
      citizenId: req.user.id,
      citizenName: req.user.fullName,
      citizenEmail: req.user.email,
      assignedToId: null,
      assignedToName: null,
      aiAnalysis: {
        summary: analysis.summary,
        rootCause: analysis.rootCause,
        recommendations: analysis.recommendations,
        confidence: analysis.confidence,
        detectedKeywords: analysis.detectedKeywords,
        suggestedDepartment: analysis.suggestedDepartment,
        suggestedPriority: analysis.suggestedPriority,
        estimatedBudget: analysis.estimatedBudget,
        publicSafetyImpact: analysis.publicSafetyImpact,
      },
      resolutionNotes: '',
      metrics: {},
      timeline: [
        {
          status: COMPLAINT_STATUS.SUBMITTED,
          message: 'Problem report submitted successfully.',
          actorName: req.user.fullName,
          actorRole: req.user.role,
          timestamp: now,
        },
        {
          status: COMPLAINT_STATUS.AI_CLASSIFIED,
          message: `AI Agent routed to ${DEPARTMENT_LABELS[analysis.department]} with ${analysis.priority} priority (Severity ${analysis.severityScore}/100).`,
          actorName: 'AI Smart City Agent',
          actorRole: 'AI_AGENT',
          timestamp: now,
        },
      ],
    });

    // Notify citizen confirmation
    await notifyUser({
      userId: req.user.id,
      title: `Complaint Registered: ${ticketCode}`,
      message: `AI routed your issue to ${DEPARTMENT_LABELS[analysis.department]} (${analysis.priority} priority, SLA ${analysis.estimatedSlaHours}h).`,
      type: analysis.priority === 'CRITICAL' ? 'ALERT' : 'SUCCESS',
      complaintId: complaint.id,
    });

    // Notify responsible department and municipal officer
    const deptRole = DEPARTMENT_TO_ROLE[analysis.department];
    if (deptRole) {
      await notifyRole(deptRole, {
        title: `New ${analysis.priority} Complaint: ${ticketCode}`,
        message: `${title} at ${location}.`,
        type: analysis.priority === 'CRITICAL' ? 'ALERT' : 'WARNING',
        complaintId: complaint.id,
      });
    }
    await notifyRole(ROLES.MUNICIPAL_OFFICER, {
      title: `New Ticket Routed: ${ticketCode}`,
      message: `Routed to ${DEPARTMENT_LABELS[analysis.department]} (${analysis.priority}).`,
      type: 'INFO',
      complaintId: complaint.id,
    });

    res.status(201).json({
      success: true,
      message: `Complaint ${ticketCode} submitted and classified by AI Agent.`,
      complaint,
    });
  })
);

// Update complaint status (Government / Department users only)
router.patch(
  '/:id/status',
  authenticate,
  asyncHandler(async (req, res) => {
    const complaint = await complaintsRepo.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (!canModifyComplaint(req.user, complaint)) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this complaint.',
      });
    }

    const status = cleanString(req.body.status, 40).toUpperCase();
    const note = cleanString(req.body.note, 600);
    if (!COMPLAINT_STATUS_LIST.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid complaint status.' });
    }

    const now = new Date().toISOString();
    const timeline = Array.isArray(complaint.timeline) ? [...complaint.timeline] : [];
    timeline.push({
      status,
      message: note || `Status changed to ${status.replace(/_/g, ' ')}.`,
      actorName: req.user.fullName,
      actorRole: req.user.role,
      timestamp: now,
    });

    const patch = {
      status,
      timeline,
      resolutionNotes: note || complaint.resolutionNotes || '',
      ...(status === COMPLAINT_STATUS.RESOLVED ? { resolvedAt: now } : {}),
      ...(req.body.metrics && typeof req.body.metrics === 'object'
        ? { metrics: { ...(complaint.metrics || {}), ...req.body.metrics } }
        : {}),
    };

    const updated = await complaintsRepo.updateById(complaint.id, patch);

    // Notify citizen of progress
    await notifyUser({
      userId: complaint.citizenId,
      title: `Status Update: ${complaint.ticketCode}`,
      message: `${ROLE_LABELS[req.user.role]} updated status to ${status.replace(/_/g, ' ')}.${
        note ? ` Note: ${note}` : ''
      }`,
      type: status === COMPLAINT_STATUS.RESOLVED ? 'SUCCESS' : 'INFO',
      complaintId: complaint.id,
    });

    res.json({
      success: true,
      message: 'Complaint status updated successfully.',
      complaint: updated,
    });
  })
);

// Assign complaint to department / officer (Admin, Commissioner, Municipal Officer)
router.patch(
  '/:id/assign',
  authenticate,
  requireRole(ROLES.GOV_ADMIN, ROLES.MUNICIPAL_COMMISSIONER, ROLES.MUNICIPAL_OFFICER),
  asyncHandler(async (req, res) => {
    const complaint = await complaintsRepo.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const department = cleanString(req.body.department, 40).toUpperCase() || complaint.department;
    if (!DEPARTMENT_LIST.includes(department)) {
      return res.status(400).json({ success: false, message: 'Invalid department.' });
    }

    let assignedToId = req.body.assignedToId || complaint.assignedToId;
    let assignedToName = complaint.assignedToName;
    if (assignedToId) {
      const targetUser = await usersRepo.findById(assignedToId);
      if (targetUser) {
        assignedToName = targetUser.fullName;
      } else {
        assignedToId = null;
        assignedToName = null;
      }
    } else {
      // Auto-select department head if available
      const deptRole = DEPARTMENT_TO_ROLE[department];
      const deptUser = await usersRepo.findOne({ role: deptRole, isActive: true });
      if (deptUser) {
        assignedToId = deptUser.id;
        assignedToName = deptUser.fullName;
      }
    }

    const note = cleanString(req.body.note, 400);
    const now = new Date().toISOString();
    const timeline = Array.isArray(complaint.timeline) ? [...complaint.timeline] : [];
    timeline.push({
      status: COMPLAINT_STATUS.ASSIGNED,
      message:
        note ||
        `Assigned to ${DEPARTMENT_LABELS[department]}${
          assignedToName ? ` (${assignedToName})` : ''
        }.`,
      actorName: req.user.fullName,
      actorRole: req.user.role,
      timestamp: now,
    });

    const updated = await complaintsRepo.updateById(complaint.id, {
      department,
      assignedDepartment: department,
      assignedToId,
      assignedToName,
      status:
        complaint.status === COMPLAINT_STATUS.RESOLVED
          ? COMPLAINT_STATUS.RESOLVED
          : COMPLAINT_STATUS.ASSIGNED,
      timeline,
    });

    if (assignedToId) {
      await notifyUser({
        userId: assignedToId,
        title: `Task Assigned: ${complaint.ticketCode}`,
        message: `${req.user.fullName} assigned "${complaint.title}" to your team.`,
        type: 'WARNING',
        complaintId: complaint.id,
      });
    }

    res.json({
      success: true,
      message: `Complaint assigned to ${DEPARTMENT_LABELS[department]}.`,
      complaint: updated,
    });
  })
);

// Add timeline comment / field note
router.post(
  '/:id/comment',
  authenticate,
  asyncHandler(async (req, res) => {
    const complaint = await complaintsRepo.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    if (!canViewComplaint(req.user, complaint)) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }
    const message = cleanString(req.body.message, 600);
    if (!message) {
      return res.status(400).json({ success: false, message: 'Note text is required.' });
    }

    const timeline = Array.isArray(complaint.timeline) ? [...complaint.timeline] : [];
    timeline.push({
      status: complaint.status,
      message,
      actorName: req.user.fullName,
      actorRole: req.user.role,
      timestamp: new Date().toISOString(),
    });

    const updated = await complaintsRepo.updateById(complaint.id, { timeline });
    res.json({ success: true, message: 'Note added.', complaint: updated });
  })
);

// Delete complaint (Government Admin only)
router.delete(
  '/:id',
  authenticate,
  requireRole(ROLES.GOV_ADMIN),
  asyncHandler(async (req, res) => {
    const ok = await complaintsRepo.deleteById(req.params.id);
    if (!ok) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }
    res.json({ success: true, message: 'Complaint deleted.' });
  })
);

export default router;
