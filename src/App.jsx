import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Ticket,
  FileText,
  Mail,
  History,
  Upload,
  Settings,
  Send,
  RefreshCw,
  CheckCircle2,
  Search,
  Copy,
  Download,
  Sparkles,
  Plus,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
  Shield,
  Check
} from 'lucide-react';

// ============================================================================
// CONSTANTS & TIMEZONE UTILITIES
// ============================================================================

const TIMEZONES = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'America/Chicago',
  'Europe/London',
  'Africa/Johannesburg',
  'Asia/Singapore'
];

const STORAGE_KEYS = {
  BOLDDESK_CFG: 'support_handover_bolddesk_cfg_v2',
  TEAMS_CFG: 'support_handover_teams_cfg_v2',
  OUTLOOK_CFG: 'support_handover_outlook_cfg_v2',
  SHIFT_META: 'support_handover_shift_meta_v2',
  OUTLOOK_TASKS: 'support_handover_outlook_tasks_v2',
  REPORT_HISTORY: 'support_handover_report_history_v2',
  SYNC_LOGS: 'support_handover_sync_logs_v2'
};

function toDateKeyInTZ(dateInput, timeZone = 'Asia/Kolkata') {
  if (!dateInput) return '';
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(d.getTime())) return '';
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(d);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const day = parts.find((p) => p.type === 'day')?.value;
    return `${y}-${m}-${day}`;
  } catch {
    return new Date(dateInput).toISOString().slice(0, 10);
  }
}

function formatHumanDateInTZ(dateInput, timeZone = 'Asia/Kolkata') {
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(d);
  } catch {
    return new Date().toDateString();
  }
}

function formatDateTimeInTZ(dateInput, timeZone = 'Asia/Kolkata') {
  if (!dateInput) return '—';
  try {
    const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
    if (Number.isNaN(d.getTime())) return String(dateInput);
    return new Intl.DateTimeFormat('en-IN', {
      timeZone,
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).format(d);
  } catch {
    return String(dateInput);
  }
}

function getRelativeDateKey(offsetDays, timeZone = 'Asia/Kolkata') {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return toDateKeyInTZ(d, timeZone);
}

function cleanEmailBodyText(raw) {
  return String(raw || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[a-z]\\:\*\s*\{[^}]*\}/gi, ' ')
    .replace(/\.shape\s*\{[^}]*\}/gi, ' ')
    .replace(
      /External Email Warning\s*This email originated outside the organization\s*\.?\s*Do not click links or open attachments unless you trust the sender\.?/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizePlainText(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2022/g, '-')
    .replace(/\u2192/g, '->')
    .replace(/\u00A0/g, ' ');
}

function copyToClipboard(text) {
  const value = String(text || '');
  let copied = false;

  try {
    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, value.length);
    copied = document.execCommand('copy');
    document.body.removeChild(textarea);
  } catch {
    copied = false;
  }

  if (!copied && navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(value).catch(() => {});
    copied = true;
  }

  return copied;
}

// ============================================================================
// INITIAL SAMPLE DATA (DYNAMICALLY DATED FOR TODAY)
// ============================================================================

function createInitialTickets() {
  const now = new Date();
  const isoToday = (hoursAgo) => new Date(now.getTime() - hoursAgo * 3600 * 1000).toISOString();
  const isoYesterday = new Date(now.getTime() - 26 * 3600 * 1000).toISOString();

  return [
    {
      id: 'BD-47012',
      ticketNumber: '47012',
      subject: 'Personality Assessment - PDF Report Generation Issue',
      organization: 'WFP',
      status: 'Waiting',
      rawStatus: 'Waiting for Customer',
      priority: 'High',
      assignee: 'Suraj Khade',
      requester: 'hr.ops@wfp.org',
      createdAt: isoYesterday,
      updatedAt: isoToday(1.5),
      lastAgentReplyAt: isoToday(1.5),
      resolvedAt: null,
      resolvedBy: null,
      engineeringEscalated: true,
      engineeringStatus: 'Resolved and communicated to the client.',
      needsFollowUp: true,
      description:
        'Client reported being unable to access or download the personality assessment report for Candidate ID 14521351 despite successful assessment completion.',
      l1Investigation: [
        'Verified that the assessment status was marked as Complete and score was available.',
        'Identified that the PDF report had not been generated for Candidate ID 14521351.',
        'Coordinated with Engineering team; PDF generation fixed and requested client to verify accessibility.'
      ],
      nextAction: 'Await client confirmation regarding accessibility of the resolved personality assessment report.',
      statusHistory: [
        {
          fromStatus: 'InProgress with Support',
          toStatus: 'Waiting for Customer',
          changedBy: 'Suraj Khade',
          changedAt: isoToday(1.5),
          note: 'Replied to client after Engineering resolved PDF report generation.'
        }
      ],
      auditTrail: []
    },
    {
      id: 'BD-47018',
      ticketNumber: '47018',
      subject: 'UNICEF - Assessment Access and Score Reports (Programme Associate, G-6)',
      organization: 'UNICEF',
      status: 'Solved',
      rawStatus: 'Solved',
      priority: 'Normal',
      assignee: 'Suraj Khade',
      requester: 'talent.unicef@unicef.org',
      createdAt: isoToday(5),
      updatedAt: isoToday(2),
      lastAgentReplyAt: isoToday(2),
      resolvedAt: isoToday(2),
      resolvedBy: 'Suraj Khade',
      engineeringEscalated: false,
      engineeringStatus: '',
      needsFollowUp: false,
      description:
        'Client requested full access to assessments created by a former employee (Programme Associate, G-6 and Programme Associate, G-6 part two). Shared both assessments with full access and score reports.',
      l1Investigation: [
        'Located both matching assessments and confirmed ownership transfer approval.',
        'Granted full access permissions and verified score report visibility.'
      ],
      nextAction: 'None - Completed and confirmed.',
      statusHistory: [
        {
          fromStatus: 'InProgress with Support',
          toStatus: 'Solved',
          changedBy: 'Suraj Khade',
          changedAt: isoToday(2),
          note: 'Shared full access and score reports for both G-6 assessments.'
        }
      ],
      auditTrail: []
    },
    {
      id: 'BD-46986',
      ticketNumber: '46986',
      subject: 'UNICEF - Assessment Ended 30 Minutes Before Allocated Duration (SBC & Gender, NO-3)',
      organization: 'UNICEF',
      status: 'Open',
      rawStatus: 'InProgress with Support',
      priority: 'High',
      assignee: 'Suraj Khade',
      requester: 'candidate.sbc@unicef.org',
      createdAt: isoYesterday,
      updatedAt: isoToday(1),
      lastAgentReplyAt: isoToday(1),
      resolvedAt: null,
      resolvedBy: null,
      engineeringEscalated: true,
      engineeringStatus: 'Pending from Engineering team.',
      needsFollowUp: true,
      description:
        'Candidate reported assessment session closed at 5:02 PM instead of expected 5:32 PM (configured duration 180 mins, started 2:32 PM), resulting in 30 minutes lost (also reported on #46984).',
      l1Investigation: [
        'Verified assessment was submitted and recorded in the system.',
        'Escalated to Engineering to validate backend session timestamps, timer logs, and auto-submit triggers.',
        'Informed candidate regarding Engineering escalation.'
      ],
      nextAction: 'Follow up with Engineering on backend timer RCA and update candidate.',
      statusHistory: [
        {
          fromStatus: 'Open',
          toStatus: 'InProgress with Support',
          changedBy: 'Suraj Khade',
          changedAt: isoToday(1),
          note: 'Escalated timer discrepancy to Engineering and replied to candidate.'
        }
      ],
      auditTrail: []
    },
    {
      id: 'BD-47025',
      ticketNumber: '47025',
      subject: 'WFP - Reviewer Password Reset (grace.awino@wfp.org)',
      organization: 'WFP',
      status: 'Waiting',
      rawStatus: 'Waiting for Customer',
      priority: 'Normal',
      assignee: 'Suraj Khade',
      requester: 'recruitment.wfp@wfp.org',
      createdAt: isoToday(4),
      updatedAt: isoToday(3),
      lastAgentReplyAt: isoToday(3),
      resolvedAt: null,
      resolvedBy: null,
      engineeringEscalated: false,
      engineeringStatus: '',
      needsFollowUp: false,
      description:
        'Client reported reviewer grace.awino@wfp.org could not reset credentials. Triggered password reset email and asked client to check inbox and spam/junk folder.',
      l1Investigation: ['Triggered password reset email from admin panel and replied to requester.'],
      nextAction: 'Monitor WFP reviewer password reset confirmation.',
      statusHistory: [
        {
          fromStatus: 'InProgress with Support',
          toStatus: 'Waiting for Customer',
          changedBy: 'Suraj Khade',
          changedAt: isoToday(3),
          note: 'Triggered password reset link and notified client.'
        }
      ],
      auditTrail: []
    },
    {
      id: 'BD-47031',
      ticketNumber: '47031',
      subject: 'WFP - Candidate Assessment Reattempt Due to Internet Drop (JR127143)',
      organization: 'WFP',
      status: 'Open',
      rawStatus: 'InProgress with Support',
      priority: 'High',
      assignee: 'Suraj Khade',
      requester: 'assessment.ops@wfp.org',
      createdAt: isoToday(3.5),
      updatedAt: isoToday(0.8),
      lastAgentReplyAt: isoToday(0.8),
      resolvedAt: null,
      resolvedBy: null,
      engineeringEscalated: false,
      engineeringStatus: '',
      needsFollowUp: true,
      description:
        'Candidate lost internet connectivity during assessment and could not resume with the original link. Informed client that a reattempt is required and requested confirmation to enable.',
      l1Investigation: ['Checked session logs; confirmed connection drop prevented resumption on original token.'],
      nextAction: 'Await client approval to enable assessment reattempt.',
      statusHistory: [
        {
          fromStatus: 'Open',
          toStatus: 'InProgress with Support',
          changedBy: 'Suraj Khade',
          changedAt: isoToday(0.8),
          note: 'Replied requesting client confirmation for candidate reattempt.'
        }
      ],
      auditTrail: []
    },
    {
      id: 'BD-47039',
      ticketNumber: '47039',
      subject: 'WFP - Incorrect Assessment Timer Beyond 120 Mins (JR127136 - Ndjamena Chad)',
      organization: 'WFP',
      status: 'Open',
      rawStatus: 'InProgress with Support',
      priority: 'High',
      assignee: 'Suraj Khade',
      requester: 'chad.hr@wfp.org',
      createdAt: isoToday(2.5),
      updatedAt: isoToday(0.5),
      lastAgentReplyAt: isoToday(0.5),
      resolvedAt: null,
      resolvedBy: null,
      engineeringEscalated: false,
      engineeringStatus: '',
      needsFollowUp: true,
      description:
        'Client reported a candidate continued beyond configured 120-minute duration with timer showing ~1h 50m remaining. Requested impacted Candidate IDs to investigate.',
      l1Investigation: ['Reviewed JR127136 configuration (120 mins); requested specific Candidate IDs from client.'],
      nextAction: 'Collect impacted Candidate IDs from client and verify timer logs.',
      statusHistory: [
        {
          fromStatus: 'Open',
          toStatus: 'InProgress with Support',
          changedBy: 'Suraj Khade',
          changedAt: isoToday(0.5),
          note: 'Requested impacted Candidate IDs from client.'
        }
      ],
      auditTrail: []
    },
    {
      id: 'BD-46995',
      ticketNumber: '46995',
      subject: 'Asyad - Clone Assessment Request for Weekend Drive',
      organization: 'Asyad',
      status: 'Open',
      rawStatus: 'InProgress with Support',
      priority: 'Normal',
      assignee: 'Akanksha',
      requester: 'ta@asyad.om',
      createdAt: isoYesterday,
      updatedAt: isoYesterday,
      lastAgentReplyAt: null,
      resolvedAt: null,
      resolvedBy: null,
      engineeringEscalated: false,
      engineeringStatus: '',
      needsFollowUp: false,
      description: 'Customer requested cloning of existing technical assessment into new Business Unit.',
      l1Investigation: [],
      nextAction: 'Complete test clone per Asyad internal support guide.',
      statusHistory: [],
      auditTrail: []
    }
  ];
}

const INITIAL_OUTLOOK_TASKS = [
  {
    id: 'OT-101',
    subject: 'Asyad: Test Clone Request Process (Internal Support Guide)',
    senderName: 'Akanksha (CS Team)',
    organization: 'Asyad',
    receivedAt: new Date().toISOString(),
    assignedAgent: 'Suraj Khade',
    status: 'Completed',
    linkedTicket: '46995',
    taskSummary:
      'Received Asyad Test Clone Request Process guide from Akanksha and circulated within Support team to prevent weekend delays.',
    nextAction: 'Follow defined cloning and BU access-sharing process.',
    includeInHandover: true
  },
  {
    id: 'OT-102',
    subject: 'Review Duplicate Candidate Report Files - WFP',
    senderName: 'WFP Assessment Desk',
    organization: 'WFP',
    receivedAt: new Date().toISOString(),
    assignedAgent: 'Suraj Khade',
    status: 'Pending',
    linkedTicket: '47012',
    taskSummary: 'Review duplicate candidate report files and share corrected PDF reports with client.',
    nextAction: 'Verify deduplicated PDFs and email client.',
    includeInHandover: true
  }
];

// ============================================================================
// CORE ANALYTICS & AGENT-MODIFICATION ENGINE
// ============================================================================

function normalizeStatus(raw) {
  const s = String(raw || '').toLowerCase();
  if (s.includes('solv') || s.includes('resolv')) return 'Solved';
  if (s.includes('clos')) return 'Closed';
  if (s.includes('wait') || s.includes('pending customer') || s.includes('customer')) return 'Waiting';
  if (s.includes('hold')) return 'On Hold';
  return 'Open';
}

function getDateRangeBounds(datePreset, customStart, customEnd, timeZone) {
  const todayKey = getRelativeDateKey(0, timeZone);
  const yesterdayKey = getRelativeDateKey(-1, timeZone);
  if (datePreset === 'Yesterday') {
    return { startKey: yesterdayKey, endKey: yesterdayKey, label: `Yesterday (${yesterdayKey})` };
  }
  if (datePreset === 'Custom' && customStart && customEnd) {
    return {
      startKey: customStart <= customEnd ? customStart : customEnd,
      endKey: customStart <= customEnd ? customEnd : customStart,
      label: `${customStart} to ${customEnd}`
    };
  }
  return { startKey: todayKey, endKey: todayKey, label: `Today (${todayKey})` };
}

function isKeyInRange(key, startKey, endKey) {
  if (!key) return false;
  return key >= startKey && key <= endKey;
}

function getAgentModificationDetails(ticket, bounds, timeZone, agentFilter = 'ALL') {
  const actions = [];
  let modifier = ticket.assignee && ticket.assignee !== 'Unassigned' ? ticket.assignee : '';
  let latestNote = '';

  const historyEntries = Array.isArray(ticket.statusHistory) ? ticket.statusHistory : [];
  for (const h of historyEntries) {
    const hKey = toDateKeyInTZ(h.changedAt, timeZone);
    if (!isKeyInRange(hKey, bounds.startKey, bounds.endKey)) continue;
    const actor = h.changedBy || modifier || 'Support Agent';
    if (agentFilter !== 'ALL' && actor !== agentFilter) continue;
    modifier = actor;
    if (h.toStatus && h.fromStatus !== h.toStatus) {
      actions.push(`Status -> ${h.toStatus}`);
    }
    if (h.note) {
      actions.push('Replied');
      latestNote = h.note;
    }
  }

  if (ticket.lastAgentReplyAt) {
    const replyKey = toDateKeyInTZ(ticket.lastAgentReplyAt, timeZone);
    if (isKeyInRange(replyKey, bounds.startKey, bounds.endKey)) {
      if (agentFilter === 'ALL' || ticket.assignee === agentFilter) {
        if (!actions.includes('Replied')) actions.push('Replied');
        if (!modifier) modifier = ticket.assignee || 'Support Agent';
      }
    }
  }

  if (actions.length === 0 && ticket.updatedAt && ticket.createdAt) {
    const updKey = toDateKeyInTZ(ticket.updatedAt, timeZone);
    const createdMs = new Date(ticket.createdAt).getTime();
    const updatedMs = new Date(ticket.updatedAt).getTime();
    const hasAgent = ticket.assignee && ticket.assignee !== 'Unassigned';
    if (
      hasAgent &&
      isKeyInRange(updKey, bounds.startKey, bounds.endKey) &&
      updatedMs - createdMs > 60 * 1000 &&
      (agentFilter === 'ALL' || ticket.assignee === agentFilter)
    ) {
      modifier = ticket.assignee;
      actions.push(`Updated (${ticket.rawStatus || ticket.status})`);
    }
  }

  const uniqueActions = Array.from(new Set(actions));
  return {
    modified: uniqueActions.length > 0,
    actions: uniqueActions,
    modifier: modifier || 'Support Agent',
    latestNote
  };
}

function isInProgressWithSupport(ticket) {
  const raw = String(ticket.rawStatus || ticket.status || '').toLowerCase().trim();
  return raw.includes('inprogress with support') || raw.includes('in progress with support');
}

function isTechBucketTicket(ticket) {
  if (ticket.engineeringEscalated) return true;
  const hay = `${ticket.rawStatus || ''} ${ticket.groupName || ''} ${ticket.tags || ''}`.toLowerCase();
  return (
    hay.includes('tech') ||
    hay.includes('engineering') ||
    hay.includes('escalat') ||
    hay.includes('l2') ||
    hay.includes('l3') ||
    hay.includes('dev')
  );
}

function isImportantWaitingTicket(ticket) {
  if (ticket.status !== 'Waiting') return false;
  if (ticket.needsFollowUp === true) return true;
  const prio = String(ticket.priority || '').toLowerCase();
  return prio === 'high' || prio === 'urgent' || prio === 'critical';
}

function cleanTicketHeadline(ticket) {
  const subj = cleanEmailBodyText(sanitizePlainText(ticket.subject || ''));
  if (subj && !/^ticket\s*#?\d+$/i.test(subj)) {
    return subj;
  }
  const desc = cleanEmailBodyText(sanitizePlainText(ticket.description || ''));
  if (desc && desc !== 'Synced from BoldDesk API') {
    return desc.split('.')[0].slice(0, 110);
  }
  return `Ticket #${ticket.ticketNumber}`;
}

function cleanTechReason(ticket) {
  if (Array.isArray(ticket.l1Investigation) && ticket.l1Investigation.length > 0) {
    return sanitizePlainText(ticket.l1Investigation.join(' '));
  }
  const desc = cleanEmailBodyText(sanitizePlainText(ticket.description || ''));
  if (desc && desc !== 'Synced from BoldDesk API' && desc.toLowerCase() !== String(ticket.subject || '').toLowerCase()) {
    return desc.slice(0, 180);
  }
  const next = sanitizePlainText(ticket.nextAction || '').trim();
  if (next && !next.toLowerCase().startsWith('follow up on #')) {
    return next;
  }
  return `${cleanTicketHeadline(ticket)} - pushed to Tech bucket for backend/engineering investigation.`;
}

function summarizeTicketThemes(modifiedEntries) {
  if (modifiedEntries.length === 0) {
    return [
      'Monitored incoming support queue and reviewed pending client and candidate queries.'
    ];
  }

  const solvedCount = modifiedEntries.filter(
    ({ ticket: t }) => t.status === 'Solved' || t.status === 'Closed'
  ).length;
  const activeCount = modifiedEntries.length - solvedCount;

  const statusSummaryParts = [];
  if (solvedCount > 0) statusSummaryParts.push(`resolved ${solvedCount}`);
  if (activeCount > 0) statusSummaryParts.push(`replied/updated ${activeCount}`);

  const lines = [
    `Worked on ${modifiedEntries.length} support ${
      modifiedEntries.length === 1 ? 'ticket' : 'tickets'
    }${statusSummaryParts.length > 0 ? ` (${statusSummaryParts.join(', ')})` : ''} and addressed customer queries and ongoing issues.`
  ];

  const buckets = {
    access: false,
    technical: false,
    reportsAndReviewers: false,
    configAndLogin: false
  };

  for (const { ticket: t } of modifiedEntries) {
    const text = `${t.subject || ''} ${cleanEmailBodyText(t.description || '')}`.toLowerCase();
    if (
      /(access|publish|invite|link|reattempt|retake|expired|enroll|unable to attend|cannot take)/.test(
        text
      )
    ) {
      buckets.access = true;
    }
    if (
      /(camera|face|photo|timer|duration|shut down|terminated|black screen|disconnect|internet|browser|seb|safe assessment|typing|technical|hitch)/.test(
        text
      )
    ) {
      buckets.technical = true;
    }
    if (
      /(report|pdf|score|reviewer|password|reset|duplicate|assigned reports)/.test(text)
    ) {
      buckets.reportsAndReviewers = true;
    }
    if (
      /(login|slug|domain|sso|auth|notification|email|clone|setting|label)/.test(text)
    ) {
      buckets.configAndLogin = true;
    }
  }

  if (buckets.access) {
    lines.push(
      'Assisted customers and candidates with assessment access, invite publishing, and reattempt/retake requests.'
    );
  }
  if (buckets.technical) {
    lines.push(
      'Investigated assessment technical concerns including camera/face detection, timer discrepancies, Safe Assessment Browser requirements, and session interruptions.'
    );
  }
  if (buckets.reportsAndReviewers) {
    lines.push(
      'Coordinated updates regarding score/PDF report visibility, reviewer access, password resets, and reviewer assignments.'
    );
  }
  if (buckets.configAndLogin) {
    lines.push(
      'Followed up on configuration and account queries related to login access, custom slugs/domains, assessment settings, and email notifications.'
    );
  }

  return lines;
}

function computeAnalytics(tickets, bounds, timeZone, agentFilter = 'ALL') {
  const filtered =
    agentFilter === 'ALL' ? tickets : tickets.filter((t) => t.assignee === agentFilter);

  const inProgressSupportTickets = filtered.filter(isInProgressWithSupport);
  const currentlyOpen = filtered.filter((t) => t.status === 'Open').length;
  const currentlyWaiting = filtered.filter((t) => t.status === 'Waiting').length;
  const currentlyOnHold = filtered.filter((t) => t.status === 'On Hold').length;

  let receivedToday = 0;
  let solvedToday = 0;
  let modifiedTodayCount = 0;

  for (const t of filtered) {
    if (isKeyInRange(toDateKeyInTZ(t.createdAt, timeZone), bounds.startKey, bounds.endKey)) {
      receivedToday += 1;
    }
    if (
      (t.status === 'Solved' || t.status === 'Closed') &&
      isKeyInRange(toDateKeyInTZ(t.resolvedAt || t.updatedAt, timeZone), bounds.startKey, bounds.endKey)
    ) {
      solvedToday += 1;
    }
    if (getAgentModificationDetails(t, bounds, timeZone, agentFilter).modified) {
      modifiedTodayCount += 1;
    }
  }

  return {
    totalTickets: filtered.length,
    inProgressSupportCount: inProgressSupportTickets.length,
    inProgressSupportTickets,
    currentlyOpen,
    currentlyWaiting,
    currentlyOnHold,
    receivedToday,
    solvedToday,
    modifiedTodayCount
  };
}

function buildHandoverReport({
  tickets,
  outlookTasks,
  bounds,
  timeZone,
  scope = 'TEAM',
  selectedAgent = '',
  loginTime = '09:30 AM IST',
  logoutTime = '',
  importantNotes = ''
}) {
  const agentFilter = scope === 'AGENT' && selectedAgent ? selectedAgent : 'ALL';
  const reportDateLabel = formatHumanDateInTZ(
    bounds.startKey ? `${bounds.startKey}T12:00:00Z` : new Date(),
    timeZone
  );

  const modifiedEntries = tickets
    .map((t) => ({
      ticket: t,
      mod: getAgentModificationDetails(t, bounds, timeZone, agentFilter)
    }))
    .filter((entry) => entry.mod.modified);

  const ticketUpdateLines = summarizeTicketThemes(modifiedEntries);

  const activeOutlookTasks = outlookTasks.filter((ot) => {
    if (!ot.includeInHandover) return false;
    if (agentFilter !== 'ALL' && ot.assignedAgent !== agentFilter) return false;
    return true;
  });

  const activityLines = [];
  activeOutlookTasks.forEach((ot) => {
    const summary = cleanEmailBodyText(sanitizePlainText(ot.taskSummary || ot.subject));
    if (summary) activityLines.push(summary);
  });
  if (importantNotes.trim()) {
    importantNotes
      .split('\n')
      .map((l) => l.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean)
      .forEach((l) => activityLines.push(l));
  }
  if (activityLines.length === 0) {
    activityLines.push(
      'Monitored the InProgress with Support queue, coordinated client updates, and ensured timely shift handover documentation.'
    );
  }

  const techTickets = tickets.filter((t) => {
    if (!isTechBucketTicket(t)) return false;
    if (agentFilter !== 'ALL' && t.assignee !== agentFilter) return false;
    return true;
  });

  const importantWaiting = tickets.filter((t) => {
    if (agentFilter !== 'ALL' && t.assignee !== agentFilter) return false;
    return isImportantWaitingTicket(t);
  });

  const pendingTasks = activeOutlookTasks.filter((ot) => ot.status !== 'Completed');
  const headerScopeNote = scope === 'AGENT' && selectedAgent ? ` (${selectedAgent})` : '';

  const sections = [
    'Hi Team,',
    `Please find my daily shift handover update below (${reportDateLabel}${headerScopeNote}):`,
    '',
    `Log in Time: ${loginTime || 'Not specified'}`,
    '',
    '1. Ticket Updates:',
    ...ticketUpdateLines,
    '',
    '2. Important Activities:',
    ...activityLines
  ];

  if (techTickets.length > 0) {
    sections.push(
      '',
      '3. Pushed to Tech / Engineering Bucket:',
      ...techTickets.map((t) => `#${t.ticketNumber} - ${cleanTechReason(t)}`)
    );
  }

  if (importantWaiting.length > 0 || pendingTasks.length > 0) {
    const nextSectionNum = techTickets.length > 0 ? '4' : '3';
    const followUpLines = [
      ...importantWaiting.map((t) => {
        const customNext = sanitizePlainText(t.nextAction || '').trim();
        const note =
          customNext && !customNext.toLowerCase().startsWith('follow up on #')
            ? customNext
            : 'Important follow-up required with client.';
        return `#${t.ticketNumber} (${cleanTicketHeadline(t)}): ${note}`;
      }),
      ...pendingTasks.map((ot) => sanitizePlainText(ot.nextAction || ot.subject))
    ];
    sections.push('', `${nextSectionNum}. Important Follow-ups / Next Shift Action:`, ...followUpLines);
  }

  sections.push('', `Log out: ${logoutTime.trim() || 'In Progress'}`);

  return sanitizePlainText(sections.join('\n'));
}

// ============================================================================
// CSV PARSER & BOLDDESK API NORMALIZER
// ============================================================================

function parseCSV(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const next = text[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || (ch === '\r' && next === '\n')) {
      if (ch === '\r') i += 1;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== '')) rows.push(row);
  }
  return rows;
}

function mapBoldDeskApiTicket(raw) {
  const ticketNum = String(raw.ticketId || raw.id || raw.ticketNumber || Math.floor(10000 + Math.random() * 90000));
  const rawStatus =
    raw.status?.name ||
    raw.statusName ||
    (typeof raw.status === 'string' ? raw.status : 'InProgress with Support');
  const normStatus = normalizeStatus(rawStatus);
  const groupName =
    raw.group?.name ||
    raw.groupName ||
    raw.department?.name ||
    raw.category?.name ||
    '';
  const tagsText = Array.isArray(raw.tags)
    ? raw.tags.map((tg) => (typeof tg === 'string' ? tg : tg?.name || '')).join(', ')
    : String(raw.tags || '');
  const assignee =
    raw.agent?.name ||
    raw.assignee?.name ||
    raw.assignedAgentName ||
    raw.agentName ||
    'Unassigned';
  const org =
    raw.contactGroup?.name ||
    raw.brand?.name ||
    raw.company?.name ||
    raw.organization ||
    'Client';
  const createdAt = raw.createdOn || raw.createdAt || raw.created_at || new Date().toISOString();
  const updatedAt = raw.lastUpdatedOn || raw.updatedOn || raw.updatedAt || createdAt;
  const lastReplyAt = raw.lastRepliedOn || raw.lastAgentReplyOn || raw.lastReplyAt || null;
  const priority = raw.priority?.name || raw.priorityName || (typeof raw.priority === 'string' ? raw.priority : 'Normal');
  const cleanSubject = cleanEmailBodyText(raw.subject || raw.title || raw.ticketSubject || `Ticket #${ticketNum}`);
  const plainDesc = cleanEmailBodyText(
    raw.description || raw.plainTextDescription || raw.shortDescription || raw.lastMessage?.description || ''
  ).slice(0, 320);

  const inferredHistory = [];
  if (new Date(updatedAt).getTime() - new Date(createdAt).getTime() > 60 * 1000 && assignee !== 'Unassigned') {
    inferredHistory.push({
      fromStatus: 'Open',
      toStatus: rawStatus,
      changedBy: assignee,
      changedAt: updatedAt,
      note: lastReplyAt ? 'Agent replied and updated ticket' : `Status updated to ${rawStatus}`
    });
  }

  const techDetected =
    `${rawStatus} ${groupName} ${tagsText}`.toLowerCase().includes('tech') ||
    `${rawStatus} ${groupName} ${tagsText}`.toLowerCase().includes('engineering') ||
    `${rawStatus} ${groupName} ${tagsText}`.toLowerCase().includes('escalat');

  const prioLower = String(priority).toLowerCase();
  const highPriority = prioLower === 'high' || prioLower === 'urgent' || prioLower === 'critical';

  return {
    id: `BD-${ticketNum}`,
    ticketNumber: ticketNum,
    subject: cleanSubject,
    organization: org,
    groupName,
    tags: tagsText,
    status: normStatus,
    rawStatus,
    priority,
    assignee,
    requester: raw.requester?.email || raw.requesterEmail || 'client@imocha.io',
    createdAt,
    updatedAt,
    lastAgentReplyAt: lastReplyAt || (inferredHistory.length > 0 ? updatedAt : null),
    resolvedAt: normStatus === 'Solved' || normStatus === 'Closed' ? updatedAt : null,
    resolvedBy: normStatus === 'Solved' || normStatus === 'Closed' ? assignee : null,
    engineeringEscalated: techDetected,
    engineeringStatus: techDetected ? 'Pending from Tech / Engineering team.' : '',
    needsFollowUp: highPriority,
    description: plainDesc,
    l1Investigation: [],
    nextAction:
      normStatus === 'Solved' || normStatus === 'Closed'
        ? 'Completed'
        : `Follow up on #${ticketNum} (${rawStatus})`,
    statusHistory: inferredHistory,
    auditTrail: []
  };
}

// ============================================================================
// MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  const [activeTab, setActiveTab] = useState('handover');
  const [userRole, setUserRole] = useState('Administrator');
  const [timeZone, setTimeZone] = useState('Asia/Kolkata');
  const [toast, setToast] = useState(null);

  const [tickets, setTickets] = useState(() => createInitialTickets());
  const [selectedTicket, setSelectedTicket] = useState(null);

  const [apiConfig, setApiConfig] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.BOLDDESK_CFG) || '{}');
      return {
        baseUrl: saved.baseUrl || 'https://help.imocha.io/',
        apiKey: saved.apiKey || '',
        proxyUrl: saved.proxyUrl || '',
        minTickets: Math.max(200, Number(saved.minTickets) || 200),
        syncFrequency: saved.syncFrequency || 'Manual Only',
        connected: Boolean(saved.connected),
        lastSyncAt: saved.lastSyncAt || null,
        lastError: ''
      };
    } catch {
      return {
        baseUrl: 'https://help.imocha.io/',
        apiKey: '',
        proxyUrl: '',
        minTickets: 200,
        syncFrequency: 'Manual Only',
        connected: false,
        lastSyncAt: null,
        lastError: ''
      };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOLDDESK_CFG, JSON.stringify(apiConfig));
    } catch {
      // ignore
    }
  }, [apiConfig]);

  const [teamsConfig, setTeamsConfig] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.TEAMS_CFG) || '{}');
      const mode =
        !saved.connectionMode || saved.connectionMode === 'webhook'
          ? 'graph'
          : saved.connectionMode;
      return {
        connectionMode: mode,
        targetGroupName: saved.targetGroupName || 'Testing',
        outlookBridgeEmail: saved.outlookBridgeEmail || 'suraj.khade@imocha.co',
        outlookBridgeSubjectTag: saved.outlookBridgeSubjectTag || '[HANDOVER]',
        outlookClientMode: saved.outlookClientMode || 'web',
        webhookUrl: saved.webhookUrl || '',
        messageFormat: saved.messageFormat || 'Adaptive Card (Teams Workflows)',
        graphToken: saved.graphToken || '',
        graphTargetType: saved.graphTargetType || 'chat',
        graphChatId: saved.graphChatId || '',
        entraClientId: saved.entraClientId || '',
        entraTenantId: saved.entraTenantId || '',
        entraAuthenticated: Boolean(saved.entraAuthenticated),
        entraUserEmail: saved.entraUserEmail || '',
        railwayRedirectUri:
          saved.railwayRedirectUri ||
          (typeof window !== 'undefined' && window.location.origin.includes('railway.app')
            ? `${window.location.origin}/auth/callback`
            : 'https://support-handover-hub.up.railway.app/auth/callback'),
        simulationMode: false
      };
    } catch {
      return {
        connectionMode: 'graph',
        targetGroupName: 'Testing',
        outlookBridgeEmail: 'suraj.khade@imocha.co',
        outlookBridgeSubjectTag: '[HANDOVER]',
        outlookClientMode: 'web',
        webhookUrl: '',
        messageFormat: 'Adaptive Card (Teams Workflows)',
        graphToken: '',
        graphTargetType: 'chat',
        graphChatId: '',
        entraClientId: '',
        entraTenantId: '',
        entraAuthenticated: false,
        entraUserEmail: '',
        railwayRedirectUri: 'https://support-handover-hub.up.railway.app/auth/callback',
        simulationMode: false
      };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TEAMS_CFG, JSON.stringify(teamsConfig));
    } catch {
      // ignore
    }
  }, [teamsConfig]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const authResult = params.get('auth');
    const authUser = params.get('user');
    const authError = params.get('auth_error');

    if (authResult === 'success') {
      setTeamsConfig((prev) => ({
        ...prev,
        connectionMode: 'graph',
        entraAuthenticated: true,
        entraUserEmail: authUser || prev.entraUserEmail || 'suraj.khade@imocha.co'
      }));
      window.history.replaceState({}, document.title, window.location.pathname);
      setToast({
        msg: `Connected to Microsoft Teams via Entra ID (${authUser || 'SSO Active'})`,
        type: 'success'
      });
      setTimeout(() => setToast(null), 4000);
      return;
    }

    if (authError) {
      window.history.replaceState({}, document.title, window.location.pathname);
      setToast({ msg: `Entra ID Sign-In Notice: ${authError}`, type: 'error' });
      setTimeout(() => setToast(null), 5000);
    }

    fetch('/api/auth/status', { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.authenticated) {
          setTeamsConfig((prev) => ({
            ...prev,
            entraAuthenticated: true,
            entraUserEmail: data.user || prev.entraUserEmail,
            graphChatId: data.defaultChatId || prev.graphChatId
          }));
        }
      })
      .catch(() => {});
  }, []);

  const [outlookConfig, setOutlookConfig] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.OUTLOOK_CFG) || '{}');
      return {
        folderName: saved.folderName || 'Customer Tasks',
        connectionMode: saved.connectionMode || 'manual',
        graphToken: saved.graphToken || '',
        lastSyncAt: saved.lastSyncAt || null
      };
    } catch {
      return {
        folderName: 'Customer Tasks',
        connectionMode: 'manual',
        graphToken: '',
        lastSyncAt: null
      };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.OUTLOOK_CFG, JSON.stringify(outlookConfig));
    } catch {
      // ignore
    }
  }, [outlookConfig]);

  const [outlookTasks, setOutlookTasks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.OUTLOOK_TASKS) || 'null');
      return Array.isArray(saved) && saved.length > 0 ? saved : INITIAL_OUTLOOK_TASKS;
    } catch {
      return INITIAL_OUTLOOK_TASKS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.OUTLOOK_TASKS, JSON.stringify(outlookTasks));
    } catch {
      // ignore
    }
  }, [outlookTasks]);

  const [shiftMeta, setShiftMeta] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.SHIFT_META) || '{}');
      return {
        loginTime: saved.loginTime || '09:30 AM IST',
        logoutTime: saved.logoutTime || '',
        importantNotes: saved.importantNotes || '',
        geminiApiKey: saved.geminiApiKey || ''
      };
    } catch {
      return {
        loginTime: '09:30 AM IST',
        logoutTime: '',
        importantNotes: '',
        geminiApiKey: ''
      };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SHIFT_META, JSON.stringify(shiftMeta));
    } catch {
      // ignore
    }
  }, [shiftMeta]);

  const [reportHistory, setReportHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.REPORT_HISTORY) || '[]');
    } catch {
      return [];
    }
  });

  const [syncLogs, setSyncLogs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SYNC_LOGS) || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.REPORT_HISTORY, JSON.stringify(reportHistory));
    } catch {
      // ignore
    }
  }, [reportHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SYNC_LOGS, JSON.stringify(syncLogs));
    } catch {
      // ignore
    }
  }, [syncLogs]);

  const [datePreset, setDatePreset] = useState('Today');
  const [customStart, setCustomStart] = useState(() => getRelativeDateKey(-1, 'Asia/Kolkata'));
  const [customEnd, setCustomEnd] = useState(() => getRelativeDateKey(0, 'Asia/Kolkata'));
  const [handoverScope, setHandoverScope] = useState('TEAM');
  const [selectedAgent, setSelectedAgent] = useState('Suraj Khade');
  const [reportDraft, setReportDraft] = useState('');
  const [reportStatus, setReportStatus] = useState('Draft');
  const [showTeamsModal, setShowTeamsModal] = useState(false);

  const bounds = useMemo(
    () => getDateRangeBounds(datePreset, customStart, customEnd, timeZone),
    [datePreset, customStart, customEnd, timeZone]
  );

  const allAgents = useMemo(() => {
    const set = new Set(['Suraj Khade']);
    tickets.forEach((t) => {
      if (t.assignee && t.assignee !== 'Unassigned') set.add(t.assignee);
    });
    outlookTasks.forEach((ot) => {
      if (ot.assignedAgent && ot.assignedAgent !== 'Unassigned') set.add(ot.assignedAgent);
    });
    return Array.from(set);
  }, [tickets, outlookTasks]);

  const analytics = useMemo(
    () => computeAnalytics(tickets, bounds, timeZone, 'ALL'),
    [tickets, bounds, timeZone]
  );

  useEffect(() => {
    setReportDraft(
      buildHandoverReport({
        tickets,
        outlookTasks,
        bounds,
        timeZone,
        scope: handoverScope,
        selectedAgent,
        loginTime: shiftMeta.loginTime,
        logoutTime: shiftMeta.logoutTime,
        importantNotes: shiftMeta.importantNotes
      })
    );
  }, [tickets, outlookTasks, bounds, timeZone, handoverScope, selectedAgent, shiftMeta]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3800);
  };

  const launchOutlookTeamsBridge = (textToSend, scopeLabel = 'TEAM') => {
    const tag = (teamsConfig.outlookBridgeSubjectTag || '[HANDOVER]').trim();
    const subject = sanitizePlainText(`${tag} Daily Shift Handover - ${bounds.label}`);
    const cleanBody = sanitizePlainText(textToSend || reportDraft);
    const recipient = (teamsConfig.outlookBridgeEmail || 'suraj.khade@imocha.co').trim();

    copyToClipboard(cleanBody);

    let bodyForUrl = cleanBody;
    if (encodeURIComponent(bodyForUrl).length > 6500) {
      const lines = cleanBody.split('\n');
      const kept = [];
      for (const line of lines) {
        const candidate = [...kept, line].join('\n');
        if (encodeURIComponent(candidate).length > 6200) break;
        kept.push(line);
      }
      kept.push('', '[Note: Full report also copied to clipboard]');
      bodyForUrl = kept.join('\n');
    }

    const encodedTo = encodeURIComponent(recipient);
    const encodedSubject = encodeURIComponent(subject);
    const encodedBody = encodeURIComponent(bodyForUrl);

    const composeUrl =
      teamsConfig.outlookClientMode === 'desktop'
        ? `mailto:${encodedTo}?subject=${encodedSubject}&body=${encodedBody}`
        : `https://outlook.office.com/mail/deeplink/compose?to=${encodedTo}&subject=${encodedSubject}&body=${encodedBody}`;

    window.open(composeUrl, '_blank', 'noopener,noreferrer');

    const timestamp = new Date().toISOString();
    const logEntry = {
      id: `LOG-${Date.now()}`,
      timestamp,
      channel: 'Outlook -> Teams Bridge',
      target: `${teamsConfig.targetGroupName || 'Testing'} (${recipient || 'Manual To'})`,
      status: 'Opened in Outlook',
      detail: `Subject: ${subject}`
    };
    setSyncLogs((prev) => [logEntry, ...prev.slice(0, 29)]);

    const archiveEntry = {
      id: `RPT-${Date.now()}`,
      createdAt: timestamp,
      dateLabel: bounds.label,
      scope: scopeLabel,
      agentName: scopeLabel === 'AGENT' ? selectedAgent : 'All Agents',
      deliveryMethod: 'Sent via Outlook -> Teams',
      targetGroup: teamsConfig.targetGroupName || 'Testing',
      content: cleanBody
    };
    setReportHistory((prev) => [archiveEntry, ...prev]);

    return {
      ok: true,
      detail: `Opened Outlook compose with "${subject}" -> Power Automate will post to "${teamsConfig.targetGroupName || 'Testing'}".`
    };
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'tickets', label: 'Tickets', icon: Ticket, badge: tickets.length },
    { id: 'handover', label: 'Daily Handover', icon: FileText },
    { id: 'outlook', label: 'Outlook Tasks', icon: Mail, badge: outlookTasks.filter((t) => t.status !== 'Completed').length },
    { id: 'history', label: 'Report History', icon: History, badge: reportHistory.length },
    { id: 'import', label: 'Import Data', icon: Upload },
    { id: 'integrations', label: 'Integrations', icon: Settings }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col md:flex-row">
      <aside className="w-full md:w-64 bg-slate-900 text-slate-100 flex-shrink-0 flex flex-col justify-between">
        <div>
          <div className="p-5 border-b border-slate-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow">
              SH
            </div>
            <div>
              <div className="font-bold text-sm tracking-tight">Support Handover Hub</div>
              <div className="text-[11px] text-slate-400">iMocha L1 Shift Operations</div>
            </div>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] ${
                        active ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-2.5 text-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span>BoldDesk Sync</span>
            <span className={apiConfig.connected ? 'text-emerald-400 font-semibold' : 'text-amber-400'}>
              {apiConfig.connected ? 'Connected' : 'Sample / CSV'}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-400">
            <span>Teams Target</span>
            <span className="text-sky-400 font-semibold truncate max-w-[120px]">
              {teamsConfig.targetGroupName || 'Testing'}
            </span>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-semibold">
              {['Today', 'Yesterday', 'Custom'].map((preset) => (
                <button
                  key={preset}
                  onClick={() => setDatePreset(preset)}
                  className={`px-3 py-1.5 rounded-md transition ${
                    datePreset === preset
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            {datePreset === 'Custom' && (
              <div className="flex items-center gap-1.5 text-xs">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
                <span className="text-slate-400">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="border border-slate-300 rounded-lg px-2 py-1 text-xs"
                />
              </div>
            )}

            <select
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium bg-slate-50 text-slate-700"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={userRole}
              onChange={(e) => setUserRole(e.target.value)}
              className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-white text-slate-700"
            >
              <option value="Administrator">Role: Administrator</option>
              <option value="Support Agent">Role: Support Agent</option>
            </select>

            <button
              onClick={() => setShowTeamsModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              Trigger Teams Handover
            </button>
          </div>
        </header>

        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-lg">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toast.msg}</span>
          </div>
        )}

        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              analytics={analytics}
              tickets={tickets}
              bounds={bounds}
              timeZone={timeZone}
              onSelectTicket={setSelectedTicket}
              onGoHandover={() => setActiveTab('handover')}
              onTriggerTeams={() => setShowTeamsModal(true)}
            />
          )}

          {activeTab === 'tickets' && (
            <TicketsView
              tickets={tickets}
              bounds={bounds}
              timeZone={timeZone}
              onSelectTicket={setSelectedTicket}
            />
          )}

          {activeTab === 'handover' && (
            <DailyHandoverView
              tickets={tickets}
              outlookTasks={outlookTasks}
              bounds={bounds}
              timeZone={timeZone}
              handoverScope={handoverScope}
              setHandoverScope={setHandoverScope}
              selectedAgent={selectedAgent}
              setSelectedAgent={setSelectedAgent}
              allAgents={allAgents}
              shiftMeta={shiftMeta}
              setShiftMeta={setShiftMeta}
              reportDraft={reportDraft}
              setReportDraft={setReportDraft}
              reportStatus={reportStatus}
              setReportStatus={setReportStatus}
              teamsConfig={teamsConfig}
              onSendOutlookBridge={launchOutlookTeamsBridge}
              onOpenTeamsModal={() => setShowTeamsModal(true)}
              onSaveHistory={(entry) => {
                setReportHistory((prev) => [entry, ...prev]);
                showToast('Handover report archived in Report History');
              }}
              showToast={showToast}
            />
          )}

          {activeTab === 'outlook' && (
            <OutlookTasksView
              outlookTasks={outlookTasks}
              setOutlookTasks={setOutlookTasks}
              allAgents={allAgents}
              outlookConfig={outlookConfig}
              setOutlookConfig={setOutlookConfig}
              showToast={showToast}
            />
          )}

          {activeTab === 'history' && (
            <ReportHistoryView
              reportHistory={reportHistory}
              setReportHistory={setReportHistory}
              syncLogs={syncLogs}
              showToast={showToast}
            />
          )}

          {activeTab === 'import' && (
            <ImportDataView
              setTickets={setTickets}
              showToast={showToast}
              onComplete={() => setActiveTab('handover')}
            />
          )}

          {activeTab === 'integrations' && (
            <IntegrationsView
              userRole={userRole}
              timeZone={timeZone}
              setTimeZone={setTimeZone}
              apiConfig={apiConfig}
              setApiConfig={setApiConfig}
              setTickets={setTickets}
              teamsConfig={teamsConfig}
              setTeamsConfig={setTeamsConfig}
              outlookConfig={outlookConfig}
              setOutlookConfig={setOutlookConfig}
              setOutlookTasks={setOutlookTasks}
              onTestOutlookBridge={() =>
                launchOutlookTeamsBridge(
                  `Daily Shift Handover - Connection Test\nTarget Group: ${teamsConfig.targetGroupName || 'Testing'}\nStatus: Outlook -> Teams Bridge is working!`,
                  'TEST'
                )
              }
              showToast={showToast}
            />
          )}
        </main>
      </div>

      {selectedTicket && (
        <TicketDetailDrawer
          ticket={selectedTicket}
          timeZone={timeZone}
          onClose={() => setSelectedTicket(null)}
          onSave={(updated) => {
            setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
            setSelectedTicket(updated);
            showToast(`Updated ticket #${updated.ticketNumber}`);
          }}
        />
      )}

      {showTeamsModal && (
        <TeamsTriggerModal
          reportText={reportDraft}
          scope={handoverScope}
          bounds={bounds}
          analytics={analytics}
          teamsConfig={teamsConfig}
          setTeamsConfig={setTeamsConfig}
          onSendOutlookBridge={launchOutlookTeamsBridge}
          onClose={() => setShowTeamsModal(false)}
          showToast={showToast}
        />
      )}
    </div>
  );
}

// ============================================================================
// DASHBOARD VIEW
// ============================================================================

function DashboardView({
  analytics,
  tickets,
  bounds,
  timeZone,
  onSelectTicket,
  onGoHandover,
  onTriggerTeams
}) {
  const modifiedTodayList = useMemo(
    () =>
      tickets
        .map((t) => ({ ticket: t, mod: getAgentModificationDetails(t, bounds, timeZone, 'ALL') }))
        .filter((x) => x.mod.modified),
    [tickets, bounds, timeZone]
  );

  const cards = [
    {
      label: 'InProgress with Support',
      value: analytics.inProgressSupportCount,
      sub: 'Pending Ticket bucket count',
      accent: 'text-indigo-600 bg-indigo-50 border-indigo-200'
    },
    {
      label: 'Modified by Agents Today',
      value: analytics.modifiedTodayCount,
      sub: 'Replied or status changed',
      accent: 'text-emerald-600 bg-emerald-50 border-emerald-200'
    },
    {
      label: 'Waiting for Customer',
      value: analytics.currentlyWaiting,
      sub: 'Awaiting client response',
      accent: 'text-amber-600 bg-amber-50 border-amber-200'
    },
    {
      label: 'Total Synced Tickets',
      value: analytics.totalTickets,
      sub: 'Loaded in workspace',
      accent: 'text-slate-700 bg-slate-100 border-slate-200'
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Shift Operations Dashboard</h1>
          <p className="text-xs text-slate-500">
            Reporting window: <span className="font-semibold text-slate-700">{bounds.label}</span> ({timeZone})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onGoHandover}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            Open Daily Handover Report
          </button>
          <button
            onClick={onTriggerTeams}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            Trigger Teams Handover
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="text-xs font-semibold text-slate-500">{c.label}</div>
            <div className={`text-2xl font-extrabold mt-1.5 inline-block px-2.5 py-0.5 rounded-lg border ${c.accent}`}>
              {c.value}
            </div>
            <div className="text-[11px] text-slate-400 mt-1.5">{c.sub}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Tickets Modified Today (Reply / Status Change)
            </h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {modifiedTodayList.length} Included in Handover
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {modifiedTodayList.map(({ ticket: t, mod }) => (
              <button
                key={t.id}
                onClick={() => onSelectTicket(t)}
                className="w-full text-left py-2.5 hover:bg-slate-50 px-2 rounded-lg transition flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    #{t.ticketNumber} — {t.subject}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {mod.modifier} · {mod.actions.join(' & ')}
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 shrink-0">
                  {t.rawStatus || t.status}
                </span>
              </button>
            ))}
            {modifiedTodayList.length === 0 && (
              <p className="text-xs text-slate-500 py-4">
                No tickets have agent replies or status changes recorded for {bounds.label}.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              Pending Ticket Bucket (InProgress with Support)
            </h2>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              {analytics.inProgressSupportCount} Pending
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {analytics.inProgressSupportTickets.map((t) => (
              <button
                key={t.id}
                onClick={() => onSelectTicket(t)}
                className="w-full text-left py-2.5 hover:bg-slate-50 px-2 rounded-lg transition flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    #{t.ticketNumber} — {t.subject}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    Next: {t.nextAction || 'Follow up required'}
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-700 shrink-0">
                  {t.assignee || 'Unassigned'}
                </span>
              </button>
            ))}
            {analytics.inProgressSupportTickets.length === 0 && (
              <p className="text-xs text-slate-500 py-4">No tickets in InProgress with Support bucket.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// TICKETS VIEW
// ============================================================================

function TicketsView({ tickets, bounds, timeZone, onSelectTicket }) {
  const PAGE_SIZE = 20;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyModifiedToday, setOnlyModifiedToday] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (statusFilter === 'IN_PROGRESS_SUPPORT' && !isInProgressWithSupport(t)) return false;
      if (
        statusFilter !== 'ALL' &&
        statusFilter !== 'IN_PROGRESS_SUPPORT' &&
        t.status !== statusFilter
      ) {
        return false;
      }
      if (onlyModifiedToday && !getAgentModificationDetails(t, bounds, timeZone, 'ALL').modified) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${t.ticketNumber} ${t.subject} ${t.organization} ${t.assignee} ${t.rawStatus}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, search, statusFilter, onlyModifiedToday, bounds, timeZone]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, onlyModifiedToday, tickets.length]);

  const totalFiltered = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedTickets = filtered.slice(startIndex, startIndex + PAGE_SIZE);
  const rangeStart = totalFiltered === 0 ? 0 : startIndex + 1;
  const rangeEnd = Math.min(startIndex + PAGE_SIZE, totalFiltered);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const pages = new Set([1, totalPages, safePage - 1, safePage, safePage + 1]);
    return Array.from(pages)
      .filter((p) => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);
  }, [totalPages, safePage]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Synced Support Tickets ({tickets.length})</h1>
          <p className="text-xs text-slate-500">
            Showing 20 tickets per page ({totalPages} {totalPages === 1 ? 'page' : 'pages'}). Click any ticket to inspect or update its summary.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket #, subject, client, or agent..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-xl text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold bg-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="IN_PROGRESS_SUPPORT">InProgress with Support</option>
          <option value="Open">Open</option>
          <option value="Waiting">Waiting for Customer</option>
          <option value="On Hold">On Hold</option>
          <option value="Solved">Solved / Closed</option>
        </select>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={onlyModifiedToday}
            onChange={(e) => setOnlyModifiedToday(e.target.checked)}
            className="rounded border-slate-300"
          />
          Only Modified Today (Reply / Status Change)
        </label>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase">
                <th className="py-3 px-4">Ticket</th>
                <th className="py-3 px-4">Subject &amp; Client</th>
                <th className="py-3 px-4">Bucket / Status</th>
                <th className="py-3 px-4">Agent</th>
                <th className="py-3 px-4">Today Activity</th>
                <th className="py-3 px-4">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {paginatedTickets.map((t) => {
                const mod = getAgentModificationDetails(t, bounds, timeZone, 'ALL');
                return (
                  <tr
                    key={t.id}
                    onClick={() => onSelectTicket(t)}
                    className="hover:bg-indigo-50/40 cursor-pointer transition"
                  >
                    <td className="py-3 px-4 font-bold text-indigo-600">#{t.ticketNumber}</td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 line-clamp-1">{t.subject}</div>
                      <div className="text-[11px] text-slate-500">{t.organization}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                        {t.rawStatus || t.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700">{t.assignee}</td>
                    <td className="py-3 px-4">
                      {mod.modified ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {mod.actions.join(' & ')}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">No change today</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[11px] text-slate-500">
                      {formatDateTimeInTZ(t.updatedAt, timeZone)}
                    </td>
                  </tr>
                );
              })}
              {paginatedTickets.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-xs text-slate-500">
                    No tickets match the current search or filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 font-medium">
            Page <span className="font-bold text-slate-800">{safePage}</span> of{' '}
            <span className="font-bold text-slate-800">{totalPages}</span>
            <span className="text-slate-400 ml-2">({PAGE_SIZE} per page)</span>
          </div>

          <div className="flex items-center gap-3">
            {totalPages > 1 && (
              <div className="hidden sm:flex items-center gap-1">
                {pageNumbers.map((pageNum, idx) => {
                  const prevNum = pageNumbers[idx - 1];
                  const showEllipsis = prevNum && pageNum - prevNum > 1;
                  return (
                    <React.Fragment key={pageNum}>
                      {showEllipsis && <span className="px-1 text-slate-400">...</span>}
                      <button
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
                        className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-semibold transition ${
                          safePage === pageNum
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {pageNum}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            <div className="flex items-center gap-2 text-slate-600 font-semibold">
              <span>
                {rangeStart} - {rangeEnd} of {totalFiltered}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  title="Previous Page"
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  title="Next Page"
                  className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// DAILY HANDOVER VIEW
// ============================================================================

function DailyHandoverView({
  tickets,
  outlookTasks,
  bounds,
  timeZone,
  handoverScope,
  setHandoverScope,
  selectedAgent,
  setSelectedAgent,
  allAgents,
  shiftMeta,
  setShiftMeta,
  reportDraft,
  setReportDraft,
  reportStatus,
  setReportStatus,
  teamsConfig,
  onSendOutlookBridge,
  onOpenTeamsModal,
  onSaveHistory,
  showToast
}) {
  const SUMMARY_PAGE_SIZE = 20;
  const [polishing, setPolishing] = useState(false);
  const [copiedState, setCopiedState] = useState(false);
  const [summaryPage, setSummaryPage] = useState(1);

  const agentFilter = handoverScope === 'AGENT' ? selectedAgent : 'ALL';
  const modifiedEntries = useMemo(
    () =>
      tickets
        .map((t) => ({
          ticket: t,
          mod: getAgentModificationDetails(t, bounds, timeZone, agentFilter)
        }))
        .filter((entry) => entry.mod.modified),
    [tickets, bounds, timeZone, agentFilter]
  );
  const modifiedCount = modifiedEntries.length;

  useEffect(() => {
    setSummaryPage(1);
  }, [handoverScope, selectedAgent, bounds.startKey, bounds.endKey, modifiedCount]);

  const summaryTotalPages = Math.max(1, Math.ceil(modifiedCount / SUMMARY_PAGE_SIZE));
  const safeSummaryPage = Math.min(summaryPage, summaryTotalPages);
  const summaryStartIndex = (safeSummaryPage - 1) * SUMMARY_PAGE_SIZE;
  const paginatedSummaryEntries = modifiedEntries.slice(
    summaryStartIndex,
    summaryStartIndex + SUMMARY_PAGE_SIZE
  );
  const summaryRangeStart = modifiedCount === 0 ? 0 : summaryStartIndex + 1;
  const summaryRangeEnd = Math.min(summaryStartIndex + SUMMARY_PAGE_SIZE, modifiedCount);

  const regenerateReport = () => {
    const fresh = buildHandoverReport({
      tickets,
      outlookTasks,
      bounds,
      timeZone,
      scope: handoverScope,
      selectedAgent,
      loginTime: shiftMeta.loginTime,
      logoutTime: shiftMeta.logoutTime,
      importantNotes: shiftMeta.importantNotes
    });
    setReportDraft(fresh);
    showToast('Regenerated handover summary from agent-modified tickets');
  };

  const handleAISummarize = async () => {
    setPolishing(true);
    try {
      if (shiftMeta.geminiApiKey.trim()) {
        const prompt = `Rewrite this daily customer support shift handover into concise, executive prose sentences grouped under "1. Ticket Updates:" and "2. Important Activities:" (no raw email text, no HTML, no dumping every individual ticket number unless escalated to Tech). Keep all numbers accurate:\n\n${reportDraft}`;
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
            shiftMeta.geminiApiKey.trim()
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }]
            })
          }
        );
        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            setReportDraft(sanitizePlainText(text));
            showToast('AI summarized handover report');
            return;
          }
        }
      }

      const condensed = buildHandoverReport({
        tickets,
        outlookTasks,
        bounds,
        timeZone,
        scope: handoverScope,
        selectedAgent,
        loginTime: shiftMeta.loginTime,
        logoutTime: shiftMeta.logoutTime,
        importantNotes: shiftMeta.importantNotes
      });
      setReportDraft(condensed);
      showToast('Condensed summary into executive shift handover format');
    } finally {
      setPolishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900">Daily Work Report / Shift Handover</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Total Synced: {tickets.length} · Modified Today: {modifiedCount}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Includes only tickets where an agent <strong>replied</strong> or <strong>changed status</strong> on {bounds.label}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenTeamsModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm"
          >
            <Send className="w-3.5 h-3.5" />
            Post Directly to Teams
          </button>
          <button
            onClick={() => {
              const res = onSendOutlookBridge(reportDraft, handoverScope);
              showToast(res.detail);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Mail className="w-3.5 h-3.5" />
            Outlook → Teams Fallback
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Report Scope</label>
          <select
            value={handoverScope}
            onChange={(e) => setHandoverScope(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white font-medium"
          >
            <option value="TEAM">All Agents (Team Handover)</option>
            <option value="AGENT">Individual Agent</option>
          </select>
        </div>

        {handoverScope === 'AGENT' ? (
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Select Agent</label>
            <select
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white font-medium"
            >
              {allAgents.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Teams Target Group</label>
            <input
              type="text"
              readOnly
              value={`${teamsConfig.targetGroupName || 'Testing'} (Entra ID / Graph API)`}
              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-slate-50 text-slate-600"
            />
          </div>
        )}

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">Log in Time</label>
          <input
            type="text"
            value={shiftMeta.loginTime}
            onChange={(e) => setShiftMeta((p) => ({ ...p, loginTime: e.target.value }))}
            placeholder="e.g. 09:30 AM IST"
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
            Log out Time (Manual Input)
          </label>
          <input
            type="text"
            value={shiftMeta.logoutTime}
            onChange={(e) => setShiftMeta((p) => ({ ...p, logoutTime: e.target.value }))}
            placeholder="e.g. 06:30 PM IST"
            className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
          />
        </div>

        <div className="flex items-end gap-2">
          <button
            onClick={regenerateReport}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Generate
          </button>
          <button
            onClick={handleAISummarize}
            disabled={polishing}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {polishing ? 'Working...' : 'AI Summarize'}
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
        <label className="block text-xs font-bold text-slate-700 mb-1">
          Additional Important Activities / Team Notes (Optional — appended to Section 2)
        </label>
        <input
          type="text"
          value={shiftMeta.importantNotes}
          onChange={(e) => setShiftMeta((p) => ({ ...p, importantNotes: e.target.value }))}
          placeholder="e.g. Circulated Asyad test clone guide to weekend shift; shared L1 auth troubleshooting clarification..."
          className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-800">Editable Handover Summary</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                reportStatus === 'Finalized'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {reportStatus}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                copyToClipboard(reportDraft);
                setCopiedState(true);
                setTimeout(() => setCopiedState(false), 2000);
                showToast('Copied handover summary to clipboard');
              }}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                copiedState
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {copiedState ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedState ? 'Copied!' : 'Copy'}
            </button>
            <button
              onClick={() => {
                const blob = new Blob([reportDraft], { type: 'text/plain;charset=utf-8' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `Shift-Handover-${bounds.startKey}.txt`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" /> Download TXT
            </button>
            <button
              onClick={() => {
                setReportStatus((s) => (s === 'Finalized' ? 'Draft' : 'Finalized'));
                onSaveHistory({
                  id: `RPT-${Date.now()}`,
                  createdAt: new Date().toISOString(),
                  dateLabel: bounds.label,
                  scope: handoverScope,
                  agentName: handoverScope === 'AGENT' ? selectedAgent : 'All Agents',
                  deliveryMethod: 'Saved Snapshot',
                  targetGroup: teamsConfig.targetGroupName || 'Testing',
                  content: reportDraft
                });
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Check className="w-3.5 h-3.5" />
              {reportStatus === 'Finalized' ? 'Reopen Draft' : 'Finalize & Save'}
            </button>
          </div>
        </div>

        <textarea
          rows={24}
          value={reportDraft}
          onChange={(e) => setReportDraft(e.target.value)}
          className="w-full p-5 font-mono text-xs leading-relaxed text-slate-800 focus:outline-none resize-y"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-bold text-slate-800">
              Ticket Summary Breakdown Included in Handover ({modifiedCount} Tickets)
            </h2>
            <p className="text-[11px] text-slate-500">
              Paginated at {SUMMARY_PAGE_SIZE} tickets per page ({summaryTotalPages}{' '}
              {summaryTotalPages === 1 ? 'page' : 'pages'})
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-600">
            {summaryRangeStart} - {summaryRangeEnd} of {modifiedCount}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {paginatedSummaryEntries.map(({ ticket: t, mod }) => (
            <div key={t.id} className="p-4 hover:bg-slate-50/70 transition space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900">
                  <span className="text-indigo-600 mr-1.5">#{t.ticketNumber}</span>
                  {t.subject}
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {mod.modifier}: {mod.actions.join(' & ')}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                    {t.rawStatus || t.status}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {sanitizePlainText(t.description || t.subject)}
              </p>
            </div>
          ))}
          {paginatedSummaryEntries.length === 0 && (
            <div className="p-6 text-center text-xs text-slate-500">
              No tickets were modified (replied or status changed) during {bounds.label}.
            </div>
          )}
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <span className="text-slate-500 font-medium">
            Page <span className="font-bold text-slate-800">{safeSummaryPage}</span> of{' '}
            <span className="font-bold text-slate-800">{summaryTotalPages}</span>
          </span>
          <div className="flex items-center gap-2 text-slate-600 font-semibold">
            <span>
              {summaryRangeStart} - {summaryRangeEnd} of {modifiedCount}
            </span>
            <button
              type="button"
              onClick={() => setSummaryPage((p) => Math.max(1, p - 1))}
              disabled={safeSummaryPage <= 1}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSummaryPage((p) => Math.min(summaryTotalPages, p + 1))}
              disabled={safeSummaryPage >= summaryTotalPages}
              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// TICKET DETAIL DRAWER
// ============================================================================

function TicketDetailDrawer({ ticket, timeZone, onClose, onSave }) {
  const [status, setStatus] = useState(ticket.status);
  const [rawStatus, setRawStatus] = useState(ticket.rawStatus || ticket.status);
  const [assignee, setAssignee] = useState(ticket.assignee);
  const [description, setDescription] = useState(ticket.description || '');
  const [nextAction, setNextAction] = useState(ticket.nextAction || '');
  const [engEscalated, setEngEscalated] = useState(Boolean(ticket.engineeringEscalated));
  const [engStatus, setEngStatus] = useState(ticket.engineeringStatus || '');
  const [needsFollowUp, setNeedsFollowUp] = useState(Boolean(ticket.needsFollowUp));
  const [replyNote, setReplyNote] = useState('');

  const handleSave = () => {
    const nowIso = new Date().toISOString();
    const newHistory = [...(ticket.statusHistory || [])];
    if (replyNote.trim() || rawStatus !== ticket.rawStatus) {
      newHistory.push({
        fromStatus: ticket.rawStatus || ticket.status,
        toStatus: rawStatus,
        changedBy: assignee || 'Suraj Khade',
        changedAt: nowIso,
        note: replyNote.trim() || `Status changed to ${rawStatus}`
      });
    }

    onSave({
      ...ticket,
      status: normalizeStatus(rawStatus),
      rawStatus,
      assignee,
      description,
      nextAction,
      engineeringEscalated: engEscalated,
      engineeringStatus: engStatus,
      needsFollowUp,
      updatedAt: nowIso,
      lastAgentReplyAt: replyNote.trim() ? nowIso : ticket.lastAgentReplyAt,
      statusHistory: newHistory
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 flex justify-end">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-y-auto">
        <div className="p-5 space-y-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-xs font-bold text-indigo-600">#{ticket.ticketNumber}</span>
              <h3 className="text-base font-bold text-slate-900 mt-0.5">{ticket.subject}</h3>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {ticket.organization} · Updated {formatDateTimeInTZ(ticket.updatedAt, timeZone)}
              </div>
            </div>
            <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Ticket Summary / Issue Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs leading-relaxed text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Bucket / Raw Status
              </label>
              <select
                value={rawStatus}
                onChange={(e) => {
                  setRawStatus(e.target.value);
                  setStatus(normalizeStatus(e.target.value));
                }}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs bg-white font-semibold"
              >
                <option value="InProgress with Support">InProgress with Support</option>
                <option value="Waiting for Customer">Waiting for Customer</option>
                <option value="On Hold">On Hold</option>
                <option value="Solved">Solved</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Assignee</label>
              <input
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Log Agent Reply / Update Note (Marks ticket as Modified Today)
            </label>
            <textarea
              rows={2}
              value={replyNote}
              onChange={(e) => setReplyNote(e.target.value)}
              placeholder="e.g. Replied to client with assessment log findings..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Next Action Required
            </label>
            <input
              type="text"
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-900 cursor-pointer">
              <input
                type="checkbox"
                checked={needsFollowUp}
                onChange={(e) => setNeedsFollowUp(e.target.checked)}
                className="rounded border-amber-300"
              />
              Important / Needs Follow-up in Handover
            </label>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={engEscalated}
                onChange={(e) => setEngEscalated(e.target.checked)}
                className="rounded border-slate-300"
              />
              Pushed to Tech / Engineering Bucket
            </label>
            {engEscalated && (
              <input
                type="text"
                value={engStatus}
                onChange={(e) => setEngStatus(e.target.value)}
                placeholder="Reason pushed / Tech status"
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              />
            )}
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
          >
            Save Ticket Update
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// TEAMS HANDOVER TRIGGER MODAL
// ============================================================================

function TeamsTriggerModal({
  reportText,
  scope,
  bounds,
  analytics,
  teamsConfig,
  setTeamsConfig,
  onSendOutlookBridge,
  onClose,
  showToast
}) {
  const [sentInfo, setSentInfo] = useState('');
  const [sendError, setSendError] = useState(null);
  const [sendingGraph, setSendingGraph] = useState(false);

  const handleDirectGraphSend = async () => {
    const chatId = (teamsConfig.graphChatId || '').trim();
    if (!chatId) {
      setSendError('Enter your Target Teams Group Chat ID (19:...@thread.v2) first.');
      return;
    }

    setSendingGraph(true);
    setSendError(null);
    try {
      if (!teamsConfig.graphToken.trim()) {
        const backendRes = await fetch('/api/teams/send', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chatId,
            message: reportText
          })
        });

        if (backendRes.ok) {
          setSentInfo(
            `Posted directly to Teams Group Chat "${teamsConfig.targetGroupName || 'Testing'}" via Entra ID SSO!`
          );
          showToast('Posted handover directly to Microsoft Teams!');
          return;
        }

        const errData = await backendRes.json().catch(() => ({}));
        if (backendRes.status === 401 && errData?.loginUrl) {
          throw new Error(
            'Not signed in to Microsoft Entra ID yet. Click "Sign in with Microsoft" in Integrations (or use the Outlook Bridge below).'
          );
        }
        throw new Error(
          errData?.error ||
            'Railway backend /api/teams/send not reachable yet. Deploy to Railway with AZURE_CLIENT_SECRET or use Outlook Bridge below.'
        );
      }

      const url = `https://graph.microsoft.com/v1.0/chats/${encodeURIComponent(chatId)}/messages`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${teamsConfig.graphToken.trim()}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          body: {
            contentType: 'text',
            content: reportText
          }
        })
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        throw new Error(`Graph HTTP ${res.status}: ${txt.slice(0, 160)}`);
      }
      setSentInfo(`Posted directly to Teams Group Chat "${teamsConfig.targetGroupName}" via Graph API!`);
      showToast('Posted handover directly to Microsoft Teams!');
    } catch (err) {
      setSendError(err?.message || 'Graph API send failed');
    } finally {
      setSendingGraph(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Trigger Daily Shift Handover to Teams
            </h3>
            <p className="text-xs text-slate-500">
              Target Group: <strong>{teamsConfig.targetGroupName || 'Testing'}</strong> · {bounds.label}
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-100">
              <div className="text-lg font-extrabold text-indigo-700">
                {analytics.inProgressSupportCount}
              </div>
              <div className="text-[11px] font-semibold text-indigo-900">Pending Support</div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
              <div className="text-lg font-extrabold text-emerald-700">
                {analytics.modifiedTodayCount}
              </div>
              <div className="text-[11px] font-semibold text-emerald-900">Modified Today</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-100 border border-slate-200">
              <div className="text-lg font-extrabold text-slate-800">{analytics.totalTickets}</div>
              <div className="text-[11px] font-semibold text-slate-600">Total Synced</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Delivery Channel
              </label>
              <select
                value={teamsConfig.connectionMode}
                onChange={(e) => setTeamsConfig((p) => ({ ...p, connectionMode: e.target.value }))}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white font-semibold"
              >
                <option value="graph">Microsoft Graph API (Entra ID SSO)</option>
                <option value="outlook_bridge">Outlook → Teams Bridge (Fallback)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {teamsConfig.connectionMode === 'outlook_bridge'
                  ? 'Trigger Recipient Email'
                  : 'Group Chat ID'}
              </label>
              {teamsConfig.connectionMode === 'outlook_bridge' ? (
                <input
                  type="email"
                  value={teamsConfig.outlookBridgeEmail}
                  onChange={(e) =>
                    setTeamsConfig((p) => ({ ...p, outlookBridgeEmail: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              ) : (
                <input
                  type="text"
                  value={teamsConfig.graphChatId}
                  onChange={(e) => setTeamsConfig((p) => ({ ...p, graphChatId: e.target.value }))}
                  placeholder="19:...@thread.v2"
                  className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs"
                />
              )}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="text-[11px] font-bold text-slate-600 mb-1">
              Message Preview (Exact Plain Text)
            </div>
            <pre className="whitespace-pre-wrap font-mono text-[11px] text-slate-800 max-h-56 overflow-y-auto">
              {reportText}
            </pre>
          </div>

          {sentInfo && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
              {sentInfo}
            </div>
          )}

          {sendError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2">
              <div className="font-bold">{sendError}</div>
              <button
                type="button"
                onClick={() => {
                  const res = onSendOutlookBridge(reportText, scope);
                  setSendError(null);
                  setSentInfo(res.detail);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
              >
                <Mail className="w-3.5 h-3.5" /> Fallback to Working Outlook → Teams Bridge
              </button>
            </div>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              copyToClipboard(reportText);
              showToast('Copied handover text to clipboard');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Summary
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700"
            >
              Close
            </button>
            {teamsConfig.connectionMode === 'outlook_bridge' ? (
              <button
                onClick={() => {
                  const res = onSendOutlookBridge(reportText, scope);
                  setSentInfo(res.detail);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-sm"
              >
                <Mail className="w-3.5 h-3.5" /> Send via Outlook → Teams
              </button>
            ) : (
              <button
                onClick={handleDirectGraphSend}
                disabled={sendingGraph}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                {sendingGraph ? 'Posting...' : 'Post Directly via Graph API'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// OUTLOOK CUSTOMER TASKS VIEW
// ============================================================================

function OutlookTasksView({
  outlookTasks,
  setOutlookTasks,
  allAgents,
  outlookConfig,
  showToast
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    subject: '',
    senderName: '',
    organization: '',
    assignedAgent: allAgents[0] || 'Suraj Khade',
    status: 'Pending',
    linkedTicket: '',
    taskSummary: '',
    nextAction: '',
    includeInHandover: true
  });

  const fileInputRef = useRef(null);

  const filteredTasks = useMemo(() => {
    if (!search.trim()) return outlookTasks;
    const q = search.toLowerCase();
    return outlookTasks.filter((t) =>
      `${t.subject} ${t.senderName} ${t.organization} ${t.assignedAgent} ${t.linkedTicket} ${t.taskSummary}`
        .toLowerCase()
        .includes(q)
    );
  }, [outlookTasks, search]);

  const handleAddTask = (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    const newTask = {
      id: `OT-${Date.now()}`,
      ...form,
      receivedAt: new Date().toISOString()
    };
    setOutlookTasks((prev) => [newTask, ...prev]);
    setForm({
      subject: '',
      senderName: '',
      organization: '',
      assignedAgent: allAgents[0] || 'Suraj Khade',
      status: 'Pending',
      linkedTicket: '',
      taskSummary: '',
      nextAction: '',
      includeInHandover: true
    });
    setShowAddForm(false);
    showToast('Added customer task');
  };

  const handleOutlookCsvImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const rows = parseCSV(text);
      if (rows.length < 2) {
        showToast('CSV file had no data rows', 'error');
        return;
      }
      const headers = rows[0].map((h) => h.toLowerCase());
      const subjIdx = headers.findIndex((h) => h.includes('subject'));
      const fromIdx = headers.findIndex((h) => h.includes('from') || h.includes('sender'));
      const bodyIdx = headers.findIndex((h) => h.includes('body') || h.includes('summary'));

      const imported = rows.slice(1).map((r, idx) => ({
        id: `OT-CSV-${Date.now()}-${idx}`,
        subject: r[subjIdx >= 0 ? subjIdx : 0] || `Email Task #${idx + 1}`,
        senderName: r[fromIdx >= 0 ? fromIdx : 1] || 'Sender',
        organization: 'Client',
        receivedAt: new Date().toISOString(),
        assignedAgent: allAgents[0] || 'Suraj Khade',
        status: 'Pending',
        linkedTicket: '',
        taskSummary: (r[bodyIdx >= 0 ? bodyIdx : 0] || r[0] || '').slice(0, 240),
        nextAction: 'Review and follow up on customer email',
        includeInHandover: true
      }));

      setOutlookTasks((prev) => [...imported, ...prev]);
      showToast(`Imported ${imported.length} tasks from CSV`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Customer Tasks ({outlookConfig.folderName || 'Customer Tasks'})
          </h1>
          <p className="text-xs text-slate-500">
            Checked items are automatically included in Section 2 (Important Activities) of your Daily Handover.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleOutlookCsvImport}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            <Upload className="w-3.5 h-3.5" /> Import CSV
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Add Customer Task
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddTask}
          className="bg-white rounded-2xl border border-indigo-200 p-5 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">New Customer Task</h2>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Task / Email Subject *"
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Sender Name / Email"
              value={form.senderName}
              onChange={(e) => setForm((p) => ({ ...p, senderName: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Client / Organization"
              value={form.organization}
              onChange={(e) => setForm((p) => ({ ...p, organization: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={form.assignedAgent}
              onChange={(e) => setForm((p) => ({ ...p, assignedAgent: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            >
              {allAgents.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <select
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
            >
              <option value="Pending">Pending</option>
              <option value="In Progress">In Progress</option>
              <option value="Completed">Completed</option>
            </select>
            <input
              type="text"
              placeholder="Linked BoldDesk Ticket # (Optional)"
              value={form.linkedTicket}
              onChange={(e) => setForm((p) => ({ ...p, linkedTicket: e.target.value }))}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>
          <textarea
            rows={2}
            placeholder="Task summary (appears in Important Activities)..."
            value={form.taskSummary}
            onChange={(e) => setForm((p) => ({ ...p, taskSummary: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Next Action Required..."
            value={form.nextAction}
            onChange={(e) => setForm((p) => ({ ...p, nextAction: e.target.value }))}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks by subject, sender, organization, or agent..."
          className="w-full text-xs focus:outline-none"
        />
      </div>

      <div className="space-y-3">
        {filteredTasks.map((task) => (
          <div
            key={task.id}
            className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row sm:items-start justify-between gap-4"
          >
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(task.includeInHandover)}
                    onChange={(e) =>
                      setOutlookTasks((prev) =>
                        prev.map((item) =>
                          item.id === task.id
                            ? { ...item, includeInHandover: e.target.checked }
                            : item
                        )
                      )
                    }
                    className="rounded border-slate-300"
                  />
                  Include in Handover
                </label>
                {task.linkedTicket && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                    Ticket #{task.linkedTicket}
                  </span>
                )}
                <span className="text-[11px] text-slate-400">
                  From: {task.senderName} ({task.organization})
                </span>
              </div>

              <div className="text-sm font-bold text-slate-900">{task.subject}</div>
              <p className="text-xs text-slate-600">{task.taskSummary}</p>
              {task.nextAction && (
                <div className="text-[11px] text-amber-700 font-medium">
                  Next Action: {task.nextAction}
                </div>
              )}
            </div>

            <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
              <select
                value={task.status}
                onChange={(e) =>
                  setOutlookTasks((prev) =>
                    prev.map((item) =>
                      item.id === task.id ? { ...item, status: e.target.value } : item
                    )
                  )
                }
                className={`border rounded-lg px-2.5 py-1 text-xs font-bold ${
                  task.status === 'Completed'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-amber-50 border-amber-200 text-amber-700'
                }`}
              >
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>

              <select
                value={task.assignedAgent}
                onChange={(e) =>
                  setOutlookTasks((prev) =>
                    prev.map((item) =>
                      item.id === task.id ? { ...item, assignedAgent: e.target.value } : item
                    )
                  )
                }
                className="border border-slate-200 rounded-lg px-2.5 py-1 text-xs bg-slate-50 text-slate-700"
              >
                {allAgents.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  setOutlookTasks((prev) => prev.filter((item) => item.id !== task.id));
                  showToast('Removed task');
                }}
                className="text-slate-400 hover:text-rose-600 p-1"
                title="Delete Task"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
        {filteredTasks.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No customer tasks found. Add one manually or import from CSV.
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// REPORT HISTORY & TEAMS DISPATCH LOG VIEW
// ============================================================================

function ReportHistoryView({ reportHistory, setReportHistory, syncLogs, showToast }) {
  const [selectedId, setSelectedId] = useState(reportHistory[0]?.id || null);

  const selectedReport = useMemo(
    () => reportHistory.find((r) => r.id === selectedId) || reportHistory[0] || null,
    [reportHistory, selectedId]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Report History &amp; Teams Dispatch Logs</h1>
        <p className="text-xs text-slate-500">
          Archived daily shift handovers and recent Microsoft Teams trigger activity.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2">
          <div className="text-xs font-bold text-slate-700 px-1">
            Saved &amp; Sent Handovers ({reportHistory.length})
          </div>
          {reportHistory.length === 0 ? (
            <p className="text-xs text-slate-500 p-3">
              No archived handover reports yet. Click <strong>Finalize &amp; Save</strong> in Daily Handover.
            </p>
          ) : (
            <div className="space-y-2 max-h-[460px] overflow-y-auto">
              {reportHistory.map((rpt) => {
                const active = selectedReport?.id === rpt.id;
                return (
                  <button
                    key={rpt.id}
                    type="button"
                    onClick={() => setSelectedId(rpt.id)}
                    className={`w-full text-left p-3 rounded-xl border transition ${
                      active
                        ? 'bg-indigo-50 border-indigo-300'
                        : 'bg-white border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{rpt.dateLabel}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {rpt.deliveryMethod}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Scope: {rpt.agentName} · Group: {rpt.targetGroup}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
          {selectedReport ? (
            <>
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {selectedReport.dateLabel} — {selectedReport.agentName}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {selectedReport.deliveryMethod} · Target: {selectedReport.targetGroup}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      copyToClipboard(selectedReport.content);
                      showToast('Copied archived handover to clipboard');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportHistory((prev) => prev.filter((r) => r.id !== selectedReport.id));
                      showToast('Deleted archived report');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </div>
              <pre className="p-5 whitespace-pre-wrap font-mono text-xs text-slate-800 overflow-y-auto max-h-[420px]">
                {selectedReport.content}
              </pre>
            </>
          ) : (
            <div className="p-10 text-center text-xs text-slate-500">
              Select an archived handover report on the left to inspect or copy it.
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Recent Teams &amp; Sync Dispatch Log</h2>
        {syncLogs.length === 0 ? (
          <p className="text-xs text-slate-500">No dispatch events logged yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {syncLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900">{log.channel}</span>
                  <span className="text-slate-500 ml-2">→ {log.target}</span>
                  <div className="text-[11px] text-slate-500">{log.detail}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {log.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// IMPORT DATA VIEW
// ============================================================================

function ImportDataView({ setTickets, showToast, onComplete }) {
  const [previewRows, setPreviewRows] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [mergeMode, setMergeMode] = useState('merge');

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = String(ev.target?.result || '');
      const rows = parseCSV(text);
      if (rows.length < 2) {
        showToast('Uploaded file does not contain ticket rows', 'error');
        return;
      }
      setHeaders(rows[0]);
      setPreviewRows(rows.slice(1));
      showToast(`Parsed ${rows.length - 1} rows from ${file.name}`);
    };
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    if (previewRows.length === 0) return;
    const lowerHeaders = headers.map((h) => h.toLowerCase());
    const findCol = (keywords, fallback) => {
      const idx = lowerHeaders.findIndex((h) => keywords.some((k) => h.includes(k)));
      return idx >= 0 ? idx : fallback;
    };

    const idIdx = findCol(['ticket id', 'ticket #', 'id', 'number'], 0);
    const subjIdx = findCol(['subject', 'title', 'summary'], 1);
    const orgIdx = findCol(['organization', 'client', 'company', 'brand'], 2);
    const statusIdx = findCol(['status', 'bucket'], 3);
    const agentIdx = findCol(['agent', 'assignee', 'owner'], 4);
    const updatedIdx = findCol(['updated', 'modified', 'last'], 5);
    const descIdx = findCol(['description', 'note', 'detail'], 1);

    const nowIso = new Date().toISOString();
    const mapped = previewRows.map((row, idx) => {
      const num = String(row[idIdx] || 50000 + idx).replace(/[^0-9A-Za-z-]/g, '');
      const rawStatus = row[statusIdx] || 'InProgress with Support';
      const normStatus = normalizeStatus(rawStatus);
      const assignee = row[agentIdx] || 'Suraj Khade';
      const updatedAt = row[updatedIdx] ? new Date(row[updatedIdx]).toISOString() : nowIso;

      return {
        id: `BD-${num}`,
        ticketNumber: num,
        subject: row[subjIdx] || `Imported Ticket #${num}`,
        organization: row[orgIdx] || 'Client',
        status: normStatus,
        rawStatus,
        priority: 'Normal',
        assignee,
        requester: 'client@imocha.io',
        createdAt: updatedAt,
        updatedAt,
        lastAgentReplyAt: updatedAt,
        resolvedAt: normStatus === 'Solved' || normStatus === 'Closed' ? updatedAt : null,
        resolvedBy: normStatus === 'Solved' || normStatus === 'Closed' ? assignee : null,
        engineeringEscalated: String(rawStatus).toLowerCase().includes('eng'),
        engineeringStatus: 'Pending from Engineering team.',
        description: row[descIdx] || row[subjIdx] || 'Imported from BoldDesk CSV',
        l1Investigation: [],
        nextAction:
          normStatus === 'Solved' || normStatus === 'Closed'
            ? 'Completed'
            : `Follow up on #${num} (${rawStatus})`,
        statusHistory: [
          {
            fromStatus: 'Open',
            toStatus: rawStatus,
            changedBy: assignee,
            changedAt: updatedAt,
            note: 'Imported ticket activity'
          }
        ],
        auditTrail: []
      };
    });

    setTickets((prev) => {
      if (mergeMode === 'replace') return mapped;
      const byNum = new Map(prev.map((t) => [t.ticketNumber, t]));
      mapped.forEach((m) => byNum.set(m.ticketNumber, m));
      return Array.from(byNum.values());
    });

    showToast(`Imported ${mapped.length} tickets into workspace`);
    onComplete();
  };

  const downloadTemplate = () => {
    const csv = [
      'Ticket ID,Subject,Organization,Status,Assignee,Updated At,Description',
      '47101,Assessment Access Issue - UNICEF,UNICEF,InProgress with Support,Suraj Khade,2026-12-11T11:30:00Z,Granted assessment access and verified score report visibility.'
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bolddesk-handover-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Import BoldDesk CSV Data</h1>
          <p className="text-xs text-slate-500">
            Upload a BoldDesk CSV export to merge or replace tickets in your handover workspace.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadTemplate}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Download className="w-3.5 h-3.5" /> Download Sample CSV
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center space-y-3">
        <Upload className="w-8 h-8 text-indigo-600 mx-auto" />
        <div className="text-sm font-bold text-slate-900">Select BoldDesk Ticket Export (.csv)</div>
        <input
          type="file"
          accept=".csv"
          onChange={handleFileUpload}
          className="text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700"
        />
      </div>

      {previewRows.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-bold text-slate-800">
              Previewing {previewRows.length} rows ({headers.join(', ')})
            </div>
            <div className="flex items-center gap-2">
              <select
                value={mergeMode}
                onChange={(e) => setMergeMode(e.target.value)}
                className="border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs bg-white"
              >
                <option value="merge">Merge / Update Existing Tickets</option>
                <option value="replace">Replace Current Workspace Tickets</option>
              </select>
              <button
                type="button"
                onClick={handleConfirmImport}
                className="px-4 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
              >
                Import {previewRows.length} Tickets
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// INTEGRATIONS VIEW
// ============================================================================

function IntegrationsView({
  timeZone,
  setTimeZone,
  apiConfig,
  setApiConfig,
  setTickets,
  teamsConfig,
  setTeamsConfig,
  outlookConfig,
  setOutlookConfig,
  onTestOutlookBridge,
  showToast
}) {
  const [syncingBoldDesk, setSyncingBoldDesk] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [corsNotice, setCorsNotice] = useState(false);
  const [loadingGroups, setLoadingGroups] = useState(false);
  const [graphChats, setGraphChats] = useState([]);

  const executeBoldDeskFetch = async (testOnly = false) => {
    const cleanBase = (apiConfig.baseUrl || '').trim().replace(/\/+$/, '');
    const key = (apiConfig.apiKey || '').trim();
    if (!cleanBase || !key) {
      showToast('Enter both BoldDesk Instance URL and API Key first', 'error');
      return;
    }

    setSyncingBoldDesk(true);
    setCorsNotice(false);
    setApiConfig((p) => ({ ...p, lastError: '' }));

    try {
      const targetMin = testOnly ? 20 : Math.max(200, Number(apiConfig.minTickets) || 200);
      const perPage = 100;
      const maxPages = testOnly ? 1 : Math.ceil(targetMin / perPage);
      const collected = new Map();

      for (let page = 1; page <= maxPages; page += 1) {
        const directEndpoint = `${cleanBase}/api/v1/tickets?page=${page}&perPage=${perPage}`;
        const proxyPrefix = (apiConfig.proxyUrl || '').trim().replace(/\/+$/, '');
        const fetchUrl = proxyPrefix
          ? `${proxyPrefix}/proxy?url=${encodeURIComponent(directEndpoint)}`
          : directEndpoint;

        const res = await fetch(fetchUrl, {
          method: 'GET',
          headers: {
            'x-api-key': key,
            Accept: 'application/json'
          }
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          throw new Error(`BoldDesk HTTP ${res.status}: ${errText.slice(0, 140)}`);
        }

        const data = await res.json();
        const rawList = Array.isArray(data?.result)
          ? data.result
          : Array.isArray(data?.tickets)
          ? data.tickets
          : Array.isArray(data)
          ? data
          : [];

        rawList.forEach((raw) => {
          const mapped = mapBoldDeskApiTicket(raw);
          collected.set(mapped.ticketNumber, mapped);
        });

        if (rawList.length < perPage || collected.size >= targetMin) {
          break;
        }
      }

      const nowIso = new Date().toISOString();
      setApiConfig((p) => ({
        ...p,
        connected: true,
        lastSyncAt: nowIso,
        lastError: ''
      }));

      if (testOnly) {
        showToast('BoldDesk API connection verified!');
      } else {
        const allSynced = Array.from(collected.values());
        if (allSynced.length > 0) {
          setTickets(allSynced);
        }
        showToast(`Synced ${allSynced.length} tickets from BoldDesk (${Math.ceil(allSynced.length / 20)} pages of 20)`);
      }
    } catch (err) {
      const msg = err?.message || 'Failed to connect to BoldDesk API';
      if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
        setCorsNotice(true);
      }
      setApiConfig((p) => ({ ...p, lastError: msg }));
      showToast(msg, 'error');
    } finally {
      setSyncingBoldDesk(false);
    }
  };

  const handleLoadGraphChats = async () => {
    if (!teamsConfig.graphToken.trim()) {
      showToast('Paste a Microsoft Graph Bearer token first', 'error');
      return;
    }
    setLoadingGroups(true);
    try {
      const res = await fetch('https://graph.microsoft.com/v1.0/me/chats?$top=30', {
        headers: { Authorization: `Bearer ${teamsConfig.graphToken.trim()}` }
      });
      if (!res.ok) throw new Error(`Graph HTTP ${res.status}`);
      const data = await res.json();
      const chats = Array.isArray(data?.value) ? data.value : [];
      setGraphChats(chats);
      if (chats[0]?.id && !teamsConfig.graphChatId) {
        setTeamsConfig((p) => ({
          ...p,
          graphChatId: chats[0].id,
          targetGroupName: chats[0].topic || p.targetGroupName
        }));
      }
      showToast(`Loaded ${chats.length} Teams chats`);
    } catch (err) {
      showToast(err?.message || 'Could not load Teams chats', 'error');
    } finally {
      setLoadingGroups(false);
    }
  };

  const proxySnippet = `const http=require('http'),https=require('https');http.createServer((req,res)=>{res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','*');if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}const target=new URL(req.url,'http://localhost').searchParams.get('url');if(!target){res.writeHead(400);return res.end('Missing url');}https.get(target,{headers:{'x-api-key':req.headers['x-api-key']||''}},r=>{res.writeHead(r.statusCode,{'Content-Type':'application/json','Access-Control-Allow-Origin':'*'});r.pipe(res);});}).listen(4000,()=>console.log('CORS Proxy on http://localhost:4000'));`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Integrations &amp; Live Connections</h1>
        <p className="text-xs text-slate-500">
          All credentials and settings persist automatically in your browser across tab switches and reloads.
        </p>
      </div>

      {/* 1. Direct BoldDesk API */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Direct BoldDesk API</h2>
            <p className="text-xs text-slate-500">
              Syncs a minimum of 200 tickets automatically across paginated API calls.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold ${
              apiConfig.connected
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
            }`}
          >
            {apiConfig.connected ? 'CONNECTED' : 'CONFIGURED'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              BoldDesk Instance / API Base URL
            </label>
            <input
              type="text"
              value={apiConfig.baseUrl}
              onChange={(e) => setApiConfig((p) => ({ ...p, baseUrl: e.target.value }))}
              placeholder="https://help.imocha.io/"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              API Key
            </label>
            <div className="flex gap-2">
              <input
                type={showApiKey ? 'text' : 'password'}
                value={apiConfig.apiKey}
                onChange={(e) => setApiConfig((p) => ({ ...p, apiKey: e.target.value }))}
                placeholder="Enter BoldDesk API Key..."
                className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowApiKey((s) => !s)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600"
              >
                {showApiKey ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Minimum Tickets to Sync (20 per page in Tickets tab)
            </label>
            <select
              value={apiConfig.minTickets}
              onChange={(e) =>
                setApiConfig((p) => ({ ...p, minTickets: Math.max(200, Number(e.target.value)) }))
              }
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white font-semibold"
            >
              <option value={200}>Minimum 200 Tickets (10 pages)</option>
              <option value={300}>Minimum 300 Tickets (15 pages)</option>
              <option value={500}>Minimum 500 Tickets (25 pages)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              CORS / Railway Proxy URL (Optional — use your Railway URL if CORS blocks)
            </label>
            <input
              type="text"
              value={apiConfig.proxyUrl}
              onChange={(e) => setApiConfig((p) => ({ ...p, proxyUrl: e.target.value }))}
              placeholder="Leave blank or https://<your-domain>.up.railway.app"
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>
        </div>

        {apiConfig.lastError && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
            <div className="font-bold">Connection Notice: {apiConfig.lastError}</div>
            {corsNotice && (
              <div className="flex flex-wrap items-center gap-2">
                <span>Browser blocked direct cross-origin request. Use your Railway URL as proxy or run local proxy:</span>
                <button
                  type="button"
                  onClick={() => {
                    copyToClipboard(proxySnippet);
                    showToast('Copied local proxy.js code to clipboard');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  Copy proxy.js
                </button>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => executeBoldDeskFetch(false)}
            disabled={syncingBoldDesk}
            className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 disabled:opacity-50"
          >
            {syncingBoldDesk ? 'Syncing Tickets...' : `Sync Now (${apiConfig.minTickets}+ Tickets)`}
          </button>
          <button
            type="button"
            onClick={() => executeBoldDeskFetch(true)}
            disabled={syncingBoldDesk}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            Test Connection
          </button>
          <button
            type="button"
            onClick={() => {
              setApiConfig((p) => ({ ...p, apiKey: '', connected: false, lastError: '' }));
              showToast('Disconnected BoldDesk API key');
            }}
            className="px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-100"
          >
            Disconnect
          </button>
          {apiConfig.lastSyncAt && (
            <span className="text-[11px] text-slate-500 ml-auto">
              Last synced: {formatDateTimeInTZ(apiConfig.lastSyncAt, timeZone)}
            </span>
          )}
        </div>
      </div>

      {/* 2. Microsoft Teams — Live Group Integration */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Microsoft Teams — Live Group Integration
            </h2>
            <p className="text-xs text-slate-500">
              Post daily handover summaries directly into your Teams group chat ({teamsConfig.targetGroupName || 'Testing'}).
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            {teamsConfig.connectionMode === 'outlook_bridge'
              ? 'OUTLOOK BRIDGE ACTIVE'
              : teamsConfig.entraAuthenticated
              ? `ENTRA SSO: ${teamsConfig.entraUserEmail || 'CONNECTED'}`
              : 'ENTRA ID CONFIGURED'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Target Group / Channel Display Name
            </label>
            <input
              type="text"
              value={teamsConfig.targetGroupName}
              onChange={(e) => setTeamsConfig((p) => ({ ...p, targetGroupName: e.target.value }))}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Connection Method
            </label>
            <select
              value={teamsConfig.connectionMode}
              onChange={(e) => setTeamsConfig((p) => ({ ...p, connectionMode: e.target.value }))}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white font-semibold"
            >
              <option value="graph">
                Microsoft Entra ID SSO / Graph API (Client ID + Tenant ID + Chat ID)
              </option>
              <option value="outlook_bridge">Outlook → Teams Bridge (Fallback)</option>
            </select>
          </div>

          {teamsConfig.connectionMode === 'outlook_bridge' ? (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Trigger Recipient Email (Your Work Email)
                </label>
                <input
                  type="email"
                  value={teamsConfig.outlookBridgeEmail}
                  onChange={(e) =>
                    setTeamsConfig((p) => ({ ...p, outlookBridgeEmail: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Subject Filter Tag
                </label>
                <input
                  type="text"
                  value={teamsConfig.outlookBridgeSubjectTag}
                  onChange={(e) =>
                    setTeamsConfig((p) => ({ ...p, outlookBridgeSubjectTag: e.target.value }))
                  }
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>
            </>
          ) : (
            <>
              <div className="md:col-span-2 p-4 rounded-xl bg-indigo-50/80 border border-indigo-200 text-xs text-indigo-950 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold">
                    Microsoft Entra ID Single-Tenant App (User.Read + ChatMessage.Send)
                  </div>
                  <span className="px-2 py-0.5 rounded bg-white border border-indigo-200 text-[11px] font-semibold text-indigo-700">
                    Client Secret stored safely in Railway Env Vars
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                      Application (Client) ID *
                    </label>
                    <input
                      type="text"
                      value={teamsConfig.entraClientId}
                      onChange={(e) =>
                        setTeamsConfig((p) => ({ ...p, entraClientId: e.target.value }))
                      }
                      placeholder="Paste Client ID from IT..."
                      className="w-full border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                      Directory (Tenant) ID *
                    </label>
                    <input
                      type="text"
                      value={teamsConfig.entraTenantId}
                      onChange={(e) =>
                        setTeamsConfig((p) => ({ ...p, entraTenantId: e.target.value }))
                      }
                      placeholder="Paste Tenant ID from IT..."
                      className="w-full border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs bg-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-indigo-900 mb-1">
                      Railway Redirect URI (Verify with IT)
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={teamsConfig.railwayRedirectUri}
                        onChange={(e) =>
                          setTeamsConfig((p) => ({ ...p, railwayRedirectUri: e.target.value }))
                        }
                        className="flex-1 border border-indigo-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          copyToClipboard(teamsConfig.railwayRedirectUri);
                          showToast('Copied Railway Redirect URI');
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Target Teams Group Chat ID *
                </label>
                {graphChats.length > 0 ? (
                  <select
                    value={teamsConfig.graphChatId}
                    onChange={(e) => {
                      const chosen = graphChats.find((c) => c.id === e.target.value);
                      setTeamsConfig((p) => ({
                        ...p,
                        graphChatId: e.target.value,
                        targetGroupName: chosen?.topic || p.targetGroupName
                      }));
                    }}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
                  >
                    {graphChats.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.topic || c.id}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={teamsConfig.graphChatId}
                    onChange={(e) => setTeamsConfig((p) => ({ ...p, graphChatId: e.target.value }))}
                    placeholder="19:xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx@thread.v2"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Optional Direct Bearer Token (Only for Local Testing)
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={teamsConfig.graphToken}
                    onChange={(e) => setTeamsConfig((p) => ({ ...p, graphToken: e.target.value }))}
                    placeholder="Leave blank when using Railway Entra ID SSO..."
                    className="flex-1 border border-slate-300 rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleLoadGraphChats}
                    disabled={loadingGroups}
                    className="px-3 py-2 rounded-xl border border-slate-300 bg-slate-50 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                  >
                    {loadingGroups ? 'Loading...' : 'Lookup ID'}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => showToast('Teams integration settings saved')}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
          >
            Save Teams Settings
          </button>
          {teamsConfig.connectionMode === 'graph' && (
            <button
              type="button"
              onClick={() => {
                const cid = (teamsConfig.entraClientId || '').trim();
                const tid = (teamsConfig.entraTenantId || '').trim();
                if (!cid || !tid) {
                  showToast('Enter both Client ID and Tenant ID first', 'error');
                  return;
                }
                const loginUrl = `/auth/login?client_id=${encodeURIComponent(
                  cid
                )}&tenant_id=${encodeURIComponent(tid)}&redirect_uri=${encodeURIComponent(
                  teamsConfig.railwayRedirectUri
                )}`;
                window.location.href = loginUrl;
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 shadow-sm"
            >
              <Shield className="w-3.5 h-3.5" />
              {teamsConfig.entraAuthenticated
                ? `Re-authenticate Microsoft SSO (${teamsConfig.entraUserEmail})`
                : 'Sign in with Microsoft (Entra ID)'}
            </button>
          )}
          <button
            type="button"
            onClick={onTestOutlookBridge}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
          >
            <Send className="w-3.5 h-3.5" /> Test Outlook → Teams Fallback
          </button>
        </div>
      </div>

      {/* 3. Customer Tasks Configuration */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Customer Tasks &amp; Side Activities
            </h2>
            <p className="text-xs text-slate-500">
              Track customer tasks in BoldDesk or add them in the Outlook Tasks tab (no Mail.Read permission needed).
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
            NO MAIL.READ REQUIRED
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reference Category Label
            </label>
            <input
              type="text"
              value={outlookConfig.folderName}
              onChange={(e) => setOutlookConfig((p) => ({ ...p, folderName: e.target.value }))}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reporting Timezone
            </label>
            <select
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs bg-white"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}