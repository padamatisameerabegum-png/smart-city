import { DEPARTMENTS, DEPARTMENT_LABELS, PRIORITY_LEVELS } from '../config/constants.js';

const KEYWORD_RULES = [
  {
    department: DEPARTMENTS.TRAFFIC,
    keywords: [
      'traffic', 'jam', 'congestion', 'signal', 'red light', 'accident', 'parking',
      'intersection', 'junction', 'rush hour', 'highway', 'crosswalk', 'speeding', 'bus lane',
      'bottleneck', 'blocked road', 'zebra',
    ],
    rootCause: 'Peak-hour flow imbalance, faulty signal phasing, or illegal encroachment near key corridor.',
    recommendations: [
      'Dispatch traffic patrol unit to manually regulate peak-hour flow.',
      'Recalibrate adaptive signal timing cycle (+15s green wave on primary corridor).',
      'Inspect for illegal roadside parking or lane obstructions.',
      'Publish dynamic rerouting advisory via Smart City VMS boards.',
    ],
    budgetRange: '₹45,000 – ₹1,80,000',
    safetyImpact: 'High (accident & emergency-response delay risk)',
    slaHours: 12,
  },
  {
    department: DEPARTMENTS.SANITATION,
    keywords: [
      'garbage', 'trash', 'waste', 'dump', 'bin', 'sewage', 'smell', 'odor', 'drain',
      'dirty', 'litter', 'cleaning', 'sanitation', 'overflow', 'compost', 'dead animal',
      'plastic', 'sweeping',
    ],
    rootCause: 'Missed collection cycle, undersized bin capacity, or unauthorized open dumping.',
    recommendations: [
      'Assign rapid-response compactor truck for same-day clearance.',
      'Perform anti-microbial sanitization and deodorization after lifting waste.',
      'Deploy extra covered twin-bins and update GPS-tracked collection schedule.',
      'Schedule ward sanitation awareness notice to deter open dumping.',
    ],
    budgetRange: '₹15,000 – ₹65,000',
    safetyImpact: 'High (public health & vector-borne disease risk)',
    slaHours: 18,
  },
  {
    department: DEPARTMENTS.WATER,
    keywords: [
      'water', 'leak', 'leakage', 'pipe', 'burst', 'pipeline', 'supply', 'contamination',
      'dirty water', 'low pressure', 'no water', 'flood', 'waterlogging', 'tank', 'valve',
      'drainage', 'drinking', 'sewer',
    ],
    rootCause: 'Aged distribution pipeline joint failure, valve pressure surge, or blocked storm drain.',
    recommendations: [
      'Isolate affected sector valve immediately to minimize potable water loss.',
      'Dispatch leak-detection crew and mobile repair unit with clamp kit.',
      'Collect water quality samples to rule out cross-contamination.',
      'Arrange temporary water tanker supply for impacted households if outage exceeds 4 hours.',
    ],
    budgetRange: '₹35,000 – ₹2,50,000',
    safetyImpact: 'Critical (water wastage, road undermining & hygiene impact)',
    slaHours: 10,
  },
  {
    department: DEPARTMENTS.ELECTRICITY,
    keywords: [
      'streetlight', 'street light', 'light', 'dark', 'power', 'electricity', 'outage',
      'blackout', 'transformer', 'wire', 'cable', 'sparking', 'pole', 'voltage', 'shock',
      'bulb', 'lamp', 'short circuit', 'grid',
    ],
    rootCause: 'Feeder trip, faulty dusk-to-dawn photocell relay, or damaged overhead conductor.',
    recommendations: [
      'Isolate energized hazard line immediately and barricade perimeter.',
      'Dispatch certified electrical lineman crew with bucket truck and LED spare.',
      'Run thermal/load inspection on the local distribution transformer.',
      'Upgrade faulty fixture to smart dimmable LED with fault telemetry sensor.',
    ],
    budgetRange: '₹25,000 – ₹1,40,000',
    safetyImpact: 'Critical (electrocution & night-time road safety hazard)',
    slaHours: 8,
  },
  {
    department: DEPARTMENTS.PWD,
    keywords: [
      'pothole', 'road', 'crack', 'bridge', 'footpath', 'sidewalk', 'pavement', 'asphalt',
      'crater', 'damage', 'collapsed', 'divider', 'manhole', 'construction', 'speed breaker',
      'culvert', 'sinkhole', 'tar', 'concrete',
    ],
    rootCause: 'Sub-base water ingress, heavy axle-load fatigue, or deferred resurfacing maintenance.',
    recommendations: [
      'Place reflective warning cones and night beacons immediately around hazard zone.',
      'Execute cold-mix emergency patch within 24h; schedule hot-mix resurfacing in next batch.',
      'Inspect adjacent stormwater drainage to prevent recurring base erosion.',
      'Update ward road-condition GIS register with photo-verified completion.',
    ],
    budgetRange: '₹55,000 – ₹4,20,000',
    safetyImpact: 'High (two-wheeler skidding & vehicle suspension damage risk)',
    slaHours: 36,
  },
];

const CRITICAL_TERMS = [
  'emergency', 'urgent', 'danger', 'dangerous', 'hazard', 'hospital', 'school', 'sparking',
  'electrocution', 'collapsed', 'sinkhole', 'burst', 'flood', 'accident', 'fire', 'live wire',
  'open manhole', 'toxic', 'contamination', 'severe', 'major', 'critical',
];

const HIGH_TERMS = [
  'broken', 'blocked', 'overflow', 'huge', 'big', 'multiple', 'days', 'week', 'no water',
  'outage', 'blackout', 'jam', 'heavy', 'stuck', 'dark', 'deep',
];

export function analyzeComplaint({ title = '', description = '', category = '', location = '' }) {
  const text = `${title} ${description} ${category} ${location}`.toLowerCase();

  let bestRule = KEYWORD_RULES[4]; // default PWD
  let bestScore = -1;
  let matchedKeywords = [];

  for (const rule of KEYWORD_RULES) {
    const matches = rule.keywords.filter((kw) => text.includes(kw));
    let score = matches.length * 2;
    if (category && category.toUpperCase() === rule.department) {
      score += 5;
    }
    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
      matchedKeywords = matches;
    }
  }

  const criticalHits = CRITICAL_TERMS.filter((kw) => text.includes(kw));
  const highHits = HIGH_TERMS.filter((kw) => text.includes(kw));

  let severityScore = 42 + Math.min(matchedKeywords.length * 6, 18);
  severityScore += criticalHits.length * 16 + highHits.length * 8;
  severityScore = Math.max(25, Math.min(98, severityScore));

  let priority = PRIORITY_LEVELS.MEDIUM;
  let slaHours = bestRule.slaHours;
  if (severityScore >= 80 || criticalHits.length >= 1) {
    priority = PRIORITY_LEVELS.CRITICAL;
    slaHours = Math.max(4, Math.round(bestRule.slaHours * 0.4));
  } else if (severityScore >= 65 || highHits.length >= 2) {
    priority = PRIORITY_LEVELS.HIGH;
    slaHours = Math.max(8, Math.round(bestRule.slaHours * 0.7));
  } else if (severityScore < 42) {
    priority = PRIORITY_LEVELS.LOW;
    slaHours = Math.round(bestRule.slaHours * 1.5);
  }

  const confidence = Number(Math.min(0.97, 0.72 + Math.min(matchedKeywords.length, 4) * 0.06).toFixed(2));
  const deptLabel = DEPARTMENT_LABELS[bestRule.department];

  const summary = `Classified under ${deptLabel} with ${priority} priority (severity ${severityScore}/100). Estimated target resolution SLA: ${slaHours} hours.`;

  return {
    department: bestRule.department,
    suggestedDepartment: bestRule.department,
    priority,
    suggestedPriority: priority,
    severityScore,
    estimatedSlaHours: slaHours,
    summary,
    rootCause: bestRule.rootCause,
    recommendations: bestRule.recommendations,
    confidence,
    detectedKeywords: [...new Set([...matchedKeywords, ...criticalHits, ...highHits])].slice(0, 8),
    estimatedBudget: bestRule.budgetRange,
    publicSafetyImpact: bestRule.safetyImpact,
  };
}

export function buildExecutiveReport(complaints = [], departments = []) {
  const total = complaints.length;
  const resolved = complaints.filter((c) => c.status === 'RESOLVED').length;
  const critical = complaints.filter((c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED').length;
  const inProgress = complaints.filter((c) => c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED').length;
  const awaitingApproval = complaints.filter((c) => c.status === 'AWAITING_APPROVAL').length;
  const resolutionRate = total ? Math.round((resolved / total) * 100) : 0;

  const sortedDepts = [...departments].sort((a, b) => b.open - a.open);
  const topBottleneck = sortedDepts[0] || null;
  const bestPerformer = [...departments].sort((a, b) => b.resolutionRate - a.resolutionRate)[0] || null;

  const avgSeverity = total
    ? Math.round(complaints.reduce((sum, c) => sum + (Number(c.severityScore) || 50), 0) / total)
    : 0;

  const strategicActions = [];
  if (critical > 0) {
    strategicActions.push(
      `Prioritize ${critical} open critical-severity incident(s) with 24×7 rapid-response field teams.`
    );
  }
  if (topBottleneck && topBottleneck.open > 0) {
    strategicActions.push(
      `Reallocate overflow contractors to ${topBottleneck.label} (${topBottleneck.open} open tickets).`
    );
  }
  if (awaitingApproval > 0) {
    strategicActions.push(
      `Review ${awaitingApproval} escalated action(s) currently awaiting Commissioner approval.`
    );
  }
  strategicActions.push(
    'Deploy predictive maintenance checks in wards showing recurring pothole, water-leak, or streetlight clusters.'
  );
  strategicActions.push(
    'Maintain automated citizen SMS/in-app milestone updates to improve transparency and satisfaction scores.'
  );

  return {
    generatedAt: new Date().toISOString(),
    healthIndex: Math.max(40, Math.min(98, Math.round(resolutionRate * 0.6 + (100 - avgSeverity) * 0.4 + 12))),
    summary: `City-wide resolution rate stands at ${resolutionRate}% (${resolved}/${total} tickets resolved). There are ${critical} open critical hazards and ${inProgress} active field dispatches.`,
    metrics: { total, resolved, inProgress, critical, awaitingApproval, resolutionRate, avgSeverity },
    topBottleneck: topBottleneck ? { department: topBottleneck.label, open: topBottleneck.open } : null,
    bestPerformer: bestPerformer
      ? { department: bestPerformer.label, resolutionRate: bestPerformer.resolutionRate }
      : null,
    strategicActions,
  };
}

export function generateAgentReply({ message = '', user, complaints = [] }) {
  const q = message.toLowerCase();
  const total = complaints.length;
  const open = complaints.filter((c) => c.status !== 'RESOLVED' && c.status !== 'REJECTED');
  const critical = open.filter((c) => c.priority === 'CRITICAL');
  const resolved = complaints.filter((c) => c.status === 'RESOLVED');

  const byDept = {};
  for (const c of open) {
    byDept[c.department] = (byDept[c.department] || 0) + 1;
  }

  if (q.includes('critical') || q.includes('urgent') || q.includes('priority') || q.includes('emergency')) {
    if (critical.length === 0) {
      return {
        reply: 'Good news — there are currently zero unresolved critical-priority incidents within your authorized scope.',
        suggestions: ['Show department breakdown', 'Generate AI action plan', 'Check resolved complaints'],
      };
    }
    const list = critical
      .slice(0, 4)
      .map((c) => `• ${c.ticketCode}: ${c.title} (${c.location})`)
      .join('\n');
    return {
      reply: `I found ${critical.length} open critical incident(s) requiring immediate action:\n${list}\n\nRecommendation: Dispatch rapid-response teams and verify safety barricades within 4 hours.`,
      suggestions: ['Analyze root causes', 'Estimate SLA risk', 'Show resolution summary'],
    };
  }

  if (q.includes('summary') || q.includes('status') || q.includes('overview') || q.includes('report')) {
    const rate = total ? Math.round((resolved.length / total) * 100) : 0;
    const deptText = Object.entries(byDept)
      .map(([d, count]) => `${DEPARTMENT_LABELS[d] || d}: ${count} open`)
      .join(', ');
    return {
      reply: `Live Smart City Brief for ${user.fullName}:\n• Total visible tickets: ${total}\n• Open: ${open.length} (${critical.length} critical)\n• Resolved: ${resolved.length} (${rate}% rate)\n${deptText ? `• Open by department: ${deptText}` : ''}`,
      suggestions: ['List critical incidents', 'Recommend next actions', 'How to improve SLA?'],
    };
  }

  if (q.includes('sla') || q.includes('improve') || q.includes('recommend') || q.includes('plan')) {
    const topDept = Object.entries(byDept).sort((a, b) => b[1] - a[1])[0];
    return {
      reply: `AI Problem-Solving Action Plan:\n1. Triage ${critical.length} critical ticket(s) before routine queues.\n2. ${
        topDept
          ? `Add field capacity to ${DEPARTMENT_LABELS[topDept[0]] || topDept[0]} (${topDept[1]} active issues).`
          : 'Maintain balanced field team allocation across all zones.'
      }\n3. Attach photo verification upon completion to auto-notify citizens and raise trust scores.\n4. Escalate high-budget repairs (> ₹1L) directly to the Municipal Commissioner for fast-track approval.`,
      suggestions: ['Show critical incidents', 'Show live status brief'],
    };
  }

  // Fallback: classify the message as a potential problem description!
  if (message.trim().length > 15) {
    const analysis = analyzeComplaint({ title: message, description: message });
    return {
      reply: `Based on your description, my AI triage recommends routing to **${
        DEPARTMENT_LABELS[analysis.department]
      }** with **${analysis.priority}** priority (Severity ${analysis.severityScore}/100, SLA ${
        analysis.estimatedSlaHours
      }h).\n\nRoot Cause Hypothesis: ${analysis.rootCause}\nFirst Step: ${analysis.recommendations[0]}`,
      suggestions: ['Show live status brief', 'List critical incidents', 'Generate AI action plan'],
    };
  }

  return {
    reply: `Hello ${user.fullName}! I am the AI Smart City Problem Solving Agent. I can triage complaints, flag critical risks, summarize your authorized dashboard queue (${open.length} open / ${total} total), or recommend SLA action plans. What would you like to analyze?`,
    suggestions: ['Show live status brief', 'List critical incidents', 'Generate AI action plan'],
  };
}
