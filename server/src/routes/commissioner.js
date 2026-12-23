import express from 'express';
import {
  ACTION_APPROVAL_STATUS,
  COMPLAINT_STATUS,
  DEPARTMENT_LIST,
  ROLES,
} from '../config/constants.js';
import { approvalsRepo, complaintsRepo } from '../db/repository.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { buildExecutiveReport } from '../services/aiAgent.js';
import { notifyRole, notifyUser } from '../services/notify.js';
import { cleanString } from '../utils/validation.js';
import { computeDepartmentStats } from './admin.js';

const router = express.Router();
router.use(authenticate);

// Executive overview for Municipal Commissioner (and Admin)
router.get(
  '/overview',
  requireRole(ROLES.MUNICIPAL_COMMISSIONER, ROLES.GOV_ADMIN),
  asyncHandler(async (_req, res) => {
    const [complaints, departments, approvals] = await Promise.all([
      complaintsRepo.findAll(),
      computeDepartmentStats(),
      approvalsRepo.findAll(),
    ]);

    const aiReport = buildExecutiveReport(complaints, departments);
    const pendingApprovals = approvals.filter(
      (a) => a.status === ACTION_APPROVAL_STATUS.PENDING
    );

    res.json({
      success: true,
      departments,
      aiReport,
      approvals,
      pendingApprovalsCount: pendingApprovals.length,
    });
  })
);

// List action approvals
router.get(
  '/approvals',
  requireRole(ROLES.MUNICIPAL_COMMISSIONER, ROLES.GOV_ADMIN, ROLES.MUNICIPAL_OFFICER),
  asyncHandler(async (_req, res) => {
    const approvals = await approvalsRepo.findAll();
    res.json({ success: true, approvals });
  })
);

// Submit an approval request (Department heads, Officers, Admin)
router.post(
  '/approvals',
  requireRole(
    ROLES.GOV_ADMIN,
    ROLES.MUNICIPAL_OFFICER,
    ROLES.TRAFFIC_DEPT,
    ROLES.SANITATION_DEPT,
    ROLES.WATER_DEPT,
    ROLES.ELECTRICITY_DEPT,
    ROLES.PWD_DEPT
  ),
  asyncHandler(async (req, res) => {
    const title = cleanString(req.body.title, 180);
    const description = cleanString(req.body.description, 800);
    const actionType = cleanString(req.body.actionType, 60) || 'MAJOR_REPAIR';
    const estimatedCost = cleanString(req.body.estimatedCost, 60) || 'TBD';
    const priority = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(req.body.priority)
      ? req.body.priority
      : 'HIGH';
    const complaintId = req.body.complaintId || null;
    const department =
      req.user.department ||
      (DEPARTMENT_LIST.includes(req.body.department) ? req.body.department : 'PWD');

    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required for an approval request.',
      });
    }

    const approval = await approvalsRepo.create({
      title,
      description,
      actionType,
      department,
      estimatedCost,
      priority,
      complaintId,
      requestedById: req.user.id,
      requestedByName: req.user.fullName,
      requestedByRole: req.user.role,
      status: ACTION_APPROVAL_STATUS.PENDING,
    });

    if (complaintId) {
      const cmp = await complaintsRepo.findById(complaintId);
      if (cmp) {
        const timeline = Array.isArray(cmp.timeline) ? [...cmp.timeline] : [];
        timeline.push({
          status: COMPLAINT_STATUS.AWAITING_APPROVAL,
          message: `Escalated to Municipal Commissioner for approval: ${title}`,
          actorName: req.user.fullName,
          actorRole: req.user.role,
          timestamp: new Date().toISOString(),
        });
        await complaintsRepo.updateById(complaintId, {
          status: COMPLAINT_STATUS.AWAITING_APPROVAL,
          timeline,
        });
      }
    }

    await notifyRole(ROLES.MUNICIPAL_COMMISSIONER, {
      title: `Approval Required: ${title}`,
      message: `${req.user.fullName} requested approval (${estimatedCost}).`,
      type: priority === 'CRITICAL' ? 'ALERT' : 'WARNING',
      complaintId,
    });

    res.status(201).json({
      success: true,
      message: 'Approval request submitted to Municipal Commissioner.',
      approval,
    });
  })
);

// Commissioner approves or rejects important action
router.patch(
  '/approvals/:id',
  requireRole(ROLES.MUNICIPAL_COMMISSIONER, ROLES.GOV_ADMIN),
  asyncHandler(async (req, res) => {
    const approval = await approvalsRepo.findById(req.params.id);
    if (!approval) {
      return res.status(404).json({ success: false, message: 'Approval request not found.' });
    }

    const decision = cleanString(req.body.decision, 20).toUpperCase();
    const decisionNote = cleanString(req.body.decisionNote, 500);
    if (![ACTION_APPROVAL_STATUS.APPROVED, ACTION_APPROVAL_STATUS.REJECTED].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be APPROVED or REJECTED.',
      });
    }

    const updated = await approvalsRepo.updateById(approval.id, {
      status: decision,
      decisionNote,
      decidedByName: req.user.fullName,
      decidedAt: new Date().toISOString(),
    });

    if (approval.complaintId) {
      const cmp = await complaintsRepo.findById(approval.complaintId);
      if (cmp) {
        const timeline = Array.isArray(cmp.timeline) ? [...cmp.timeline] : [];
        timeline.push({
          status:
            decision === ACTION_APPROVAL_STATUS.APPROVED
              ? COMPLAINT_STATUS.IN_PROGRESS
              : COMPLAINT_STATUS.ASSIGNED,
          message: `Commissioner ${decision.toLowerCase()}: ${approval.title}.${
            decisionNote ? ` Note: ${decisionNote}` : ''
          }`,
          actorName: req.user.fullName,
          actorRole: req.user.role,
          timestamp: new Date().toISOString(),
        });
        await complaintsRepo.updateById(approval.complaintId, {
          status:
            decision === ACTION_APPROVAL_STATUS.APPROVED
              ? COMPLAINT_STATUS.IN_PROGRESS
              : COMPLAINT_STATUS.ASSIGNED,
          timeline,
        });
      }
    }

    await notifyUser({
      userId: approval.requestedById,
      title: `Action ${decision}: ${approval.title}`,
      message: `${req.user.fullName} ${decision.toLowerCase()} your request.${
        decisionNote ? ` Note: ${decisionNote}` : ''
      }`,
      type: decision === ACTION_APPROVAL_STATUS.APPROVED ? 'SUCCESS' : 'ALERT',
      complaintId: approval.complaintId,
    });

    res.json({
      success: true,
      message: `Action ${decision.toLowerCase()} successfully.`,
      approval: updated,
    });
  })
);

// AI Executive Report endpoint
router.get(
  '/ai-report',
  requireRole(ROLES.MUNICIPAL_COMMISSIONER, ROLES.GOV_ADMIN),
  asyncHandler(async (_req, res) => {
    const [complaints, departments] = await Promise.all([
      complaintsRepo.findAll(),
      computeDepartmentStats(),
    ]);
    const report = buildExecutiveReport(complaints, departments);
    res.json({ success: true, report });
  })
);

export default router;
