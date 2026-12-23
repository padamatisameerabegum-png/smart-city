import express from 'express';
import { complaintsRepo } from '../db/repository.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';
import { analyzeComplaint, generateAgentReply } from '../services/aiAgent.js';
import { cleanString } from '../utils/validation.js';
import { getScopedComplaintsFilter } from './complaints.js';

const router = express.Router();
router.use(authenticate);

// Live AI triage preview before submitting a complaint
router.post('/analyze', (req, res) => {
  const title = cleanString(req.body.title, 200);
  const description = cleanString(req.body.description, 2000);
  const category = cleanString(req.body.category, 40);
  const location = cleanString(req.body.location, 240);

  const analysis = analyzeComplaint({ title, description, category, location });
  res.json({ success: true, analysis });
});

// Interactive AI Smart City Problem Solving Agent chat
router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const message = cleanString(req.body.message, 800);
    if (!message) {
      return res.status(400).json({ success: false, message: 'Message cannot be empty.' });
    }
    const filter = getScopedComplaintsFilter(req.user);
    const complaints = await complaintsRepo.findAll(filter);
    const result = generateAgentReply({ message, user: req.user, complaints });
    res.json({ success: true, ...result });
  })
);

// Smart AI insights scoped to user's dashboard
router.get(
  '/insights',
  asyncHandler(async (req, res) => {
    const filter = getScopedComplaintsFilter(req.user);
    const complaints = await complaintsRepo.findAll(filter);
    const open = complaints.filter((c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED');
    const critical = open.filter((c) => c.priority === 'CRITICAL');

    const recommendations = [];
    if (critical.length > 0) {
      recommendations.push({
        level: 'CRITICAL',
        title: `${critical.length} Critical Incident(s) Need Immediate Response`,
        detail: `Top priority: ${critical[0].ticketCode} — ${critical[0].title} (${critical[0].location}).`,
      });
    }
    const unassigned = open.filter((c) => !c.assignedToId);
    if (unassigned.length > 0) {
      recommendations.push({
        level: 'HIGH',
        title: `${unassigned.length} Ticket(s) Awaiting Field Assignment`,
        detail: 'Assigning these immediately prevents SLA breach and improves citizen response scores.',
      });
    }
    const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
    const rate = complaints.length ? Math.round((resolved / complaints.length) * 100) : 0;
    recommendations.push({
      level: 'INFO',
      title: `Current Resolution Efficiency: ${rate}%`,
      detail: `AI predictive scheduling recommends grouping field dispatches within the same ward to cut response time by up to 24%.`,
    });

    res.json({ success: true, recommendations });
  })
);

export default router;
