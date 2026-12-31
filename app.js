/* =========================================================
   DIGITAL AMNIK CRM — AGENCY OPERATING SYSTEM & CRM
   Digital Amnik Agency Workspace
   ========================================================= */

// ========================
// DOMAIN ROLES
// ========================
const DOMAIN_ROLES = [
  { label: 'Video Editor', icon: '🎬', isManager: false, desc: 'Reels, YouTube, Long & Short form edits' },
  { label: 'Thumbnail Designer', icon: '🎨', isManager: false, desc: 'High-CTR YouTube & social media thumbnails' },
  { label: 'Social Media Management', icon: '📱', isManager: true, desc: 'Strategy, client campaigns & project delegation' },
  { label: 'Graphic Design', icon: '🖼️', isManager: false, desc: 'Brand assets, banners, carousels' },
  { label: 'Paid Ads Specialist', icon: '💰', isManager: false, desc: 'Meta Ads, Google PPC campaigns, ROAS' },
  { label: 'SEO Specialist', icon: '🔍', isManager: false, desc: 'Search rankings, keywords, audit reports' },
  { label: 'Content Creator / Writer', icon: '✍️', isManager: false, desc: 'Scripts, captions, creative copy' },
  { label: 'Web Developer', icon: '💻', isManager: false, desc: 'Landing pages, web applications, tech' },
];

// ========================
// DELIVERABLES INITIAL SEED
// ========================
const DEFAULT_PROJECTS = [];

// ========================
// ADMIN CLIENTS INITIAL SEED (CLEAN - REAL DATA)
// ========================
const DEFAULT_CLIENTS = [];

// ========================
// ADMIN TEAM & ROSTER INITIAL SEED (REAL FOUNDER ONLY)
// ========================
const DEFAULT_TEAM = [
  {
    id: 'EMP-000',
    name: 'Amaan Khan',
    role: 'Admin',
    shift: '09:30 AM – 07:30 PM',
    password: 'amnik2026',
    isFounder: true,
    addedAt: Date.now(),
  },
];

// ========================
// STATE MANAGEMENT
// ========================
const STATE = window.STATE = {
  employee: {
    name: 'Specialist',
    id: '',
    role: 'Specialist',
    icon: '🎬',
    initials: 'DA',
  },
  attendance: {
    status: 'out', // out | in | lunch | done
    checkInTime: null,
    lunchStartTime: null,
    lunchEndTime: null,
    checkOutTime: null,
    lateLunchReason: null,
    elapsedInterval: null,
    log: [],
  },
  activeProjectTimer: null,
  projects: [],
  calendars: [],
  clients: [],
  team: [],
  timeLogs: [],
  activityLog: [],
  currentFilter: 'all',
  editingProjectId: null,
  viewingProjectId: null,
  audioPlaying: false,
};

let _selectedOnboardRole = 'Video Editor';
let _selectedEditRole = 'Video Editor';
let _audioCtx = null;
let _audioNode = null;

// ========================
// FORMATTERS & UTILITIES
// ========================
var CRM_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parseSafeDate(val) {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  if (typeof val === 'number') {
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return null;
    // 1. Numeric timestamp string
    if (/^\d+$/.test(trimmed)) {
      const d = new Date(Number(trimmed));
      if (!isNaN(d.getTime())) return d;
    }
    // 2. Named month format: e.g. "04 Nov 2026", "4-Nov-2026", "04 November 2026"
    const namedMonthMatch = trimmed.match(/^(\d{1,2})[\s\-\/]+([a-zA-Z]+)[\s\-\/]+(\d{4})/);
    if (namedMonthMatch) {
      const day = parseInt(namedMonthMatch[1], 10);
      const mStr = namedMonthMatch[2].toLowerCase().slice(0, 3);
      const year = parseInt(namedMonthMatch[3], 10);
      const mIdx = CRM_MONTHS.findIndex(m => m.toLowerCase() === mStr);
      if (mIdx !== -1) {
        const d = new Date(year, mIdx, day);
        if (!isNaN(d.getTime())) return d;
      }
    }
    // 3. Indian / European DD/MM/YYYY or DD-MM-YYYY format
    const dmyMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
    if (dmyMatch) {
      const day = parseInt(dmyMatch[1], 10);
      const month = parseInt(dmyMatch[2], 10) - 1;
      const year = parseInt(dmyMatch[3], 10);
      const d = new Date(year, month, day);
      if (!isNaN(d.getTime())) return d;
    }
    // 4. ISO YYYY-MM-DD format
    const ymdMatch = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
    if (ymdMatch) {
      const year = parseInt(ymdMatch[1], 10);
      const month = parseInt(ymdMatch[2], 10) - 1;
      const day = parseInt(ymdMatch[3], 10);
      const d = new Date(year, month, day);
      if (!isNaN(d.getTime())) return d;
    }
    // 5. Fallback standard parse
    const normalized = trimmed.replace(/-/g, ' ');
    const d1 = new Date(normalized);
    if (!isNaN(d1.getTime())) return d1;
    const d2 = new Date(trimmed);
    if (!isNaN(d2.getTime())) return d2;
  }
  return null;
}

function fmt(ts) {
  if (!ts) return '--:--';
  const d = parseSafeDate(ts);
  if (!d) return String(ts);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function isSameCalendarDay(t1, t2) {
  if (!t1) return false;
  const d1 = parseSafeDate(t1);
  const d2 = parseSafeDate(t2 || Date.now());
  if (!d1 || !d2) return false;
  return d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();
}

function fmtDate(ts) {
  if (!ts) return '';
  const d = parseSafeDate(ts);
  if (!d) return String(ts);
  const day = String(d.getDate()).padStart(2, '0');
  const month = CRM_MONTHS[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

function fmtDuration(ms) {
  if (!ms || ms < 0) return '0h 0m';
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return `${h}h ${m}m`;
}

function fmtHHMMSS(ms) {
  if (!ms || ms < 0) ms = 0;
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600).toString().padStart(2, '0');
  const m = Math.floor((t % 3600) / 60).toString().padStart(2, '0');
  const s = (t % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function computeInitials(name) {
  if (!name) return 'DA';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function isManagerRole(roleName) {
  const emp = (typeof STATE !== 'undefined' && STATE && STATE.employee) ? STATE.employee : {};
  const normId = String(emp.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (emp.isFounder || normId === 'emp000' || /amaan/i.test(emp.name || '')) return true;
  const r = (roleName || emp.role || '').toLowerCase();
  const domains = Array.isArray(emp.domains)
    ? emp.domains.map(d => String(d).trim().toLowerCase())
    : (emp.role ? String(emp.role).split(',').map(s => s.trim().toLowerCase()) : []);
  const hasSMM = domains.some(d => d.includes('social media'));
  const hasOwnerOrAdmin = domains.some(d => d.includes('admin') || d.includes('founder') || d.includes('owner'));
  return r.includes('social media') || r.includes('admin') || r.includes('founder') || r.includes('owner') || hasSMM || hasOwnerOrAdmin;
}

function toast(msg, type = 'info') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast ${type} show`;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = 'toast'; }, 3200);
}

function addActivity(text, color = 'purple') {
  const now = Date.now();
  const todayDateStr = fmtDate(now);
  const empName = (STATE.employee && STATE.employee.name) ? STATE.employee.name : 'Specialist';

  // Format text with user name for agency-wide clarity if needed
  let fullText = text;
  if (!fullText.toLowerCase().includes(empName.toLowerCase()) && !fullText.startsWith('System') && !fullText.startsWith('Team member')) {
    fullText = `[${empName}] ${text}`;
  }

  const actItem = {
    id: 'act_' + now + '_' + Math.random().toString(36).substr(2, 5),
    text: fullText,
    color: color,
    time: now,
    date: todayDateStr,
    employeeId: STATE.employee?.id || 'emp',
    employeeName: empName
  };

  if (!STATE.activityLog) STATE.activityLog = [];
  STATE.activityLog.unshift(actItem);
  if (STATE.activityLog.length > 50) STATE.activityLog.pop();

  renderActivity();
  save();

  // Sync to Supabase Cloud Backend!
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.logActivity(actItem);
  }
}

// ========================
// PERSISTENCE (LocalStorage)
// ========================
function save() {
  // Strip heavy base64 PDFs & old photoUrls from localStorage cache to prevent QuotaExceededError
  const lightweightCals = (STATE.calendars || []).map(c => {
    if (!c) return c;
    const isHeavyBase64 = typeof c.fileUrl === 'string' && c.fileUrl.startsWith('data:') && c.fileUrl.length > 50000;
    return isHeavyBase64 ? { ...c, fileUrl: '' } : c;
  });
  const lightweightAttLog = (STATE.attendance.log || []).map(l => {
    if (!l) return l;
    const isHeavyPhoto = typeof l.photoUrl === 'string' && l.photoUrl.startsWith('data:') && l.photoUrl.length > 5000;
    return isHeavyPhoto ? { ...l, photoUrl: '' } : l;
  });
  const toSave = {
    employee: STATE.employee,
    projects: STATE.projects,
    calendars: lightweightCals,
    clients: STATE.clients,
    team: STATE.team,
    timeLogs: STATE.timeLogs,
    activityLog: STATE.activityLog,
    activeProjectTimer: STATE.activeProjectTimer ? {
      projectId: STATE.activeProjectTimer.projectId,
      startTime: STATE.activeProjectTimer.startTime,
    } : null,
    attendance: {
      status: STATE.attendance.status,
      checkInTime: STATE.attendance.checkInTime,
      lunchStartTime: STATE.attendance.lunchStartTime,
      lunchEndTime: STATE.attendance.lunchEndTime,
      checkOutTime: STATE.attendance.checkOutTime,
      lateLunchReason: STATE.attendance.lateLunchReason,
      pausedProjectForLunch: STATE.attendance.pausedProjectForLunch || null,
      log: lightweightAttLog,
    },
  };
  try {
    localStorage.setItem('da_crm_state_v3', JSON.stringify(toSave));
  } catch (e) {
    console.warn('localStorage save warning (quota):', e);
  }
  try {
    const curEmpId = String(STATE.employee?.id || 'emp').toLowerCase().replace(/[^a-z0-9]/g, '');
    const curDate = fmtDate(Date.now());
    localStorage.setItem(`da_att_${curEmpId}_${curDate}`, JSON.stringify(toSave.attendance));
    if (STATE.activeProjectTimer && STATE.activeProjectTimer.projectId) {
      localStorage.setItem(`da_active_timer_${curEmpId}`, JSON.stringify(STATE.activeProjectTimer));
    } else {
      localStorage.removeItem(`da_active_timer_${curEmpId}`);
    }
  } catch (e) { }
}

function load() {
  const raw = localStorage.getItem('da_crm_state_v3') || localStorage.getItem('da_crm_state_v2');
  if (!raw) {
    STATE.projects = [];
    STATE.calendars = [];
    STATE.clients = [];
    STATE.team = JSON.parse(JSON.stringify(DEFAULT_TEAM));
    return;
  }
  try {
    const data = JSON.parse(raw);

    // Clean Real Clients (Strip any legacy mock clients)
    if (Array.isArray(data.clients)) {
      STATE.clients = data.clients.filter(c =>
        c && c.id !== 'c-1' && c.id !== 'c-2' && c.id !== 'c-3' && c.id !== 'c-4' &&
        !/nike|luxe living|amnik tech/i.test(c.name || '')
      );
    } else {
      STATE.clients = [];
    }

    // Clean Real Team (Preserve all recruited team members & Founder Amaan Khan)
    if (Array.isArray(data.team)) {
      STATE.team = data.team.filter(m =>
        m && (m.id || m.name) &&
        !/team member|sarah jenkins|rohit sharma|priya patel|kabir verma|neha gupta/i.test(m.name || '')
      );
      if (!STATE.team.some(m => m.id === 'EMP-000')) {
        STATE.team.unshift(DEFAULT_TEAM[0]);
      }
    } else {
      STATE.team = JSON.parse(JSON.stringify(DEFAULT_TEAM));
    }

    // Ensure all team members have password & updated shift timing (10:30 AM - 07:00 PM)
    STATE.team.forEach(m => {
      if (!m.password) {
        m.password = m.isFounder ? 'amnik2026' : '123';
      }
      if (!m.shift || m.shift === '10:00 AM – 07:00 PM') {
        m.shift = m.isFounder ? '09:30 AM – 07:30 PM' : '10:30 AM – 07:00 PM';
      }
    });

    // Check logged in employee session (NEVER fall back to EMP-000 / Amaan Khan!)
    const loggedInId = localStorage.getItem('da_logged_in_emp');
    if (loggedInId) {
      const normLogged = loggedInId.toLowerCase().replace(/[^a-z0-9]/g, '');
      let member = STATE.team.find(m => String(m.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === normLogged);
      if (!member) {
        try {
          const cachedRaw = localStorage.getItem('da_logged_in_emp_data');
          if (cachedRaw) {
            const parsedCached = JSON.parse(cachedRaw);
            if (parsedCached && String(parsedCached.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === normLogged) {
              member = parsedCached;
            }
          }
        } catch (e) {}
      }
      if (member) {
        const empIdNorm = String(member.id || '').trim().toLowerCase();
        const savedAvatar = member.avatar || member.photoUrl || localStorage.getItem('da_emp_avatar_' + empIdNorm);
        const roleObj = DOMAIN_ROLES.find(r => r.label === member.role);
        STATE.employee = {
          name: member.name,
          id: member.id,
          role: member.role,
          icon: roleObj ? roleObj.icon : '🎬',
          initials: computeInitials(member.name),
          avatar: savedAvatar || null,
          photoUrl: savedAvatar || null,
        };
        STATE.team.forEach(m => {
          m.isCurrent = (String(m.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === normLogged);
        });
      }
    }

    if (Array.isArray(data.projects)) {
      // Filter out legacy mock/sample projects
      STATE.projects = data.projects.filter(p =>
        p && p.id !== 'p-1' && p.id !== 'p-2' && p.id !== 'p-3' &&
        p.id !== 'mvm1nuia2euxf' &&
        !/automated growth campaign|growth campaign|techvibe|luxe/i.test((p.name || '') + ' ' + (p.client || ''))
      );
    } else {
      STATE.projects = [];
    }

    // Clean Real Calendars (No fake mock sample PDF)
    if (Array.isArray(data.calendars)) {
      STATE.calendars = data.calendars.filter(c => c && c.id !== 'cal-sample-1');
    } else {
      STATE.calendars = [];
    }

    if (Array.isArray(data.timeLogs)) {
      STATE.timeLogs = data.timeLogs.filter(l => l && l.projectId !== 'p-1' && l.projectId !== 'p-2' && l.projectId !== 'p-3');
    } else {
      STATE.timeLogs = [];
    }

    if (Array.isArray(data.activityLog)) {
      STATE.activityLog = data.activityLog.filter(a => a && !/tech brand|ilhan/i.test(a.text || ''));
    } else {
      STATE.activityLog = [];
    }

    if (data.activeProjectTimer && data.activeProjectTimer.projectId && (Date.now() - (data.activeProjectTimer.startTime || 0) < 24 * 3600 * 1000)) {
      STATE.activeProjectTimer = {
        projectId: data.activeProjectTimer.projectId,
        startTime: data.activeProjectTimer.startTime,
      };
    } else {
      STATE.activeProjectTimer = null;
    }

    // Check dedicated active timer backup key for current employee
    try {
      const activeEmpId = String(localStorage.getItem('da_logged_in_emp') || (STATE.employee && STATE.employee.id) || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      if (activeEmpId) {
        const savedTimer = localStorage.getItem(`da_active_timer_${activeEmpId}`);
        if (savedTimer) {
          const parsed = JSON.parse(savedTimer);
          if (parsed && parsed.projectId && (Date.now() - (Number(parsed.startTime) || 0) < 24 * 3600 * 1000)) {
            STATE.activeProjectTimer = parsed;
          }
        }
      }
    } catch (e) { }

    if (data.attendance) {
      STATE.attendance.status = data.attendance.status || 'out';
      STATE.attendance.checkInTime = data.attendance.checkInTime;
      STATE.attendance.lunchStartTime = data.attendance.lunchStartTime;
      STATE.attendance.lunchEndTime = data.attendance.lunchEndTime;
      STATE.attendance.checkOutTime = data.attendance.checkOutTime;
      STATE.attendance.lateLunchReason = data.attendance.lateLunchReason || null;
      STATE.attendance.pausedProjectForLunch = data.attendance.pausedProjectForLunch || null;
      STATE.attendance.log = data.attendance.log || [];
    }

    // Restore dedicated employee attendance for today if saved
    try {
      const activeEmpId = String(localStorage.getItem('da_logged_in_emp') || STATE.employee?.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const curDateStr = fmtDate(Date.now());
      let savedEmpAtt = localStorage.getItem(`da_att_${activeEmpId}_${curDateStr}`);
      if (!savedEmpAtt && activeEmpId) {
        // Fallback search in local storage keys for this employee today
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith(`da_att_${activeEmpId}_`)) {
            const rawVal = localStorage.getItem(k);
            if (rawVal) {
              try {
                const p = JSON.parse(rawVal);
                if (p && p.checkInTime && isSameCalendarDay(p.checkInTime, Date.now())) {
                  savedEmpAtt = rawVal;
                  break;
                }
              } catch (err) { }
            }
          }
        }
      }
      if (savedEmpAtt) {
        const parsedAtt = JSON.parse(savedEmpAtt);
        if (parsedAtt && (parsedAtt.checkInTime || parsedAtt.status === 'in' || parsedAtt.status === 'lunch')) {
          STATE.attendance.status = parsedAtt.status;
          STATE.attendance.checkInTime = parsedAtt.checkInTime;
          STATE.attendance.lunchStartTime = parsedAtt.lunchStartTime;
          STATE.attendance.lunchEndTime = parsedAtt.lunchEndTime;
          STATE.attendance.checkOutTime = parsedAtt.checkOutTime;
          STATE.attendance.lateLunchReason = parsedAtt.lateLunchReason || null;
          STATE.attendance.pausedProjectForLunch = parsedAtt.pausedProjectForLunch || null;
        }
      }
    } catch (e) { }

    // Verify restored attendance belongs strictly to TODAY
    const todayDateStr = fmtDate(Date.now());
    const isTodaySession = STATE.attendance.checkInTime && isSameCalendarDay(STATE.attendance.checkInTime, Date.now());
    if (STATE.attendance.checkInTime && !isTodaySession) {
      console.log('🌅 New calendar day detected in load()! Archiving past session and resetting active attendance.');
      const prevDateStr = fmtDate(STATE.attendance.checkInTime);
      if (!STATE.attendance.log) STATE.attendance.log = [];
      const alreadyLogged = STATE.attendance.log.some(l => l.date === prevDateStr && (l.employeeId === STATE.employee?.id || l.employee_id === STATE.employee?.id));
      if (!alreadyLogged) {
        STATE.attendance.log.unshift({
          date: prevDateStr,
          employeeId: STATE.employee?.id,
          employeeName: STATE.employee?.name,
          checkIn: fmt(STATE.attendance.checkInTime),
          checkOut: STATE.attendance.checkOutTime ? fmt(STATE.attendance.checkOutTime) : '--:--',
          lunch: 'None',
          workHrs: 'Completed',
          status: 'done'
        });
      }
      STATE.attendance.status = 'out';
      STATE.attendance.checkInTime = null;
      STATE.attendance.lunchStartTime = null;
      STATE.attendance.lunchEndTime = null;
      STATE.attendance.checkOutTime = null;
      STATE.attendance.photoUrl = null;
      STATE.attendance.lateLunchReason = null;
    } else if (!STATE.attendance.checkInTime && STATE.attendance.status && STATE.attendance.status !== 'out') {
      // Stale status (e.g. 'absent' or 'done' from previous day without checkInTime) -> reset for today!
      if (STATE.attendance.date !== todayDateStr) {
        console.log('🌅 Resetting stale non-today attendance status:', STATE.attendance.status);
        STATE.attendance.status = 'out';
        STATE.attendance.lunchStartTime = null;
        STATE.attendance.lunchEndTime = null;
        STATE.attendance.checkOutTime = null;
        STATE.attendance.photoUrl = null;
        STATE.attendance.lateLunchReason = null;
      }
    }
  } catch (e) {
    console.warn('Storage parse error, resetting clean:', e);
    STATE.projects = [];
    STATE.clients = [];
    STATE.calendars = [];
    STATE.team = JSON.parse(JSON.stringify(DEFAULT_TEAM));
  }
  // Safe read complete - DO NOT call save() here so pending cloud hydration is preserved
}

// ========================
// PROFILE & DOMAIN SYNCHRONIZATION
// ========================
function syncProfileUI() {
  const emp = STATE.employee;
  emp.initials = computeInitials(emp.name);

  const domains = Array.isArray(emp.domains) && emp.domains.length > 0
    ? emp.domains
    : (emp.role ? String(emp.role).split(',').map(s => s.trim()).filter(Boolean) : ['Video Editor']);

  const primaryDomain = domains[0] || emp.role || 'Video Editor';
  const roleObj = DOMAIN_ROLES.find(r => r.label.toLowerCase() === primaryDomain.toLowerCase()) || { icon: '🎬' };
  emp.icon = roleObj.icon;

  // Sidebar
  const empIdNorm = String(emp.id || '').trim().toLowerCase();
  const avatarSrc = emp.avatar || emp.photoUrl || localStorage.getItem('da_emp_avatar_' + empIdNorm);
  const avatarEl = document.getElementById('sidebar-avatar');
  if (avatarEl) {
    if (avatarSrc) {
      avatarEl.innerHTML = `<img src="${avatarSrc}" alt="${emp.name}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;" />`;
    } else {
      avatarEl.textContent = emp.initials || computeInitials(emp.name || 'DA');
    }
  }

  const nameEl = document.getElementById('sidebar-name');
  if (nameEl) nameEl.textContent = emp.name;



  const idEl = document.getElementById('sidebar-id');
  if (idEl) idEl.textContent = emp.id;

  const roleIconEl = document.getElementById('sidebar-role-icon');
  const roleLabelEl = document.getElementById('sidebar-role-label');
  const oldTag = document.getElementById('sidebar-role-tag');

  // Render multiple domain pills in sidebar if assigned more than 1 domain
  const roleRow = document.querySelector('.emp-role-row');
  if (roleRow) {
    let wrap = roleRow.querySelector('.emp-roles-wrap');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'emp-roles-wrap';
      roleRow.appendChild(wrap);
    }
    if (domains.length > 1) {
      wrap.innerHTML = domains.map(d => {
        const obj = DOMAIN_ROLES.find(r => r.label.toLowerCase() === d.toLowerCase()) || { icon: '💼' };
        return `<span class="emp-role-tag-pill">${obj.icon} ${d}</span>`;
      }).join('');
      wrap.style.display = 'flex';
      if (oldTag) oldTag.style.display = 'none';
    } else {
      wrap.style.display = 'none';
      if (oldTag) oldTag.style.display = 'inline-flex';
      if (roleIconEl) roleIconEl.textContent = emp.icon || '🎬';
      if (roleLabelEl) roleLabelEl.textContent = domains[0] || emp.role;
    }
  }

  // Welcome banner in Dashboard
  const welcomeName = document.getElementById('welcome-name');
  if (welcomeName) welcomeName.textContent = emp.name;

  const welcomeBadge = document.getElementById('welcome-role-badge');
  if (welcomeBadge) {
    if (domains.length > 1) {
      welcomeBadge.textContent = domains.map(d => {
        const obj = DOMAIN_ROLES.find(r => r.label.toLowerCase() === d.toLowerCase()) || { icon: '💼' };
        return `${obj.icon} ${d}`;
      }).join(' • ');
    } else {
      welcomeBadge.textContent = `${emp.icon || '🎬'} ${emp.role}`;
    }
  }

  // Stat card "My Role"
  const dashRoleVal = document.getElementById('dash-role-val');
  if (dashRoleVal) dashRoleVal.textContent = domains.join(', ') || emp.role;

  const dashRoleBadge = document.getElementById('dash-role-badge');
  if (dashRoleBadge) {
    if (isManagerRole()) {
      dashRoleBadge.textContent = '👑 Manager / Owner Access';
      dashRoleBadge.className = 'stat-badge green';
    } else {
      dashRoleBadge.textContent = `${domains.length} Domain(s)`;
      dashRoleBadge.className = 'stat-badge orange';
    }
  }

  // Role-aware project creation button and header subtitle
  const isMgr = isManagerRole();
  const newDelivBtn = document.querySelector('#section-projects .section-header .btn-primary');
  if (newDelivBtn) {
    newDelivBtn.style.display = 'inline-flex';
    const btnSpan = newDelivBtn.querySelector('span');
    if (btnSpan) {
      btnSpan.textContent = isMgr ? 'Create New Deliverable' : 'Create My Task';
    }
    newDelivBtn.title = isMgr
      ? 'Create agency deliverable and delegate to specialist'
      : 'Create a personal workflow task for yourself';
  }
  const projSub = document.querySelector('#section-projects .section-header .section-sub');
  if (projSub) {
    projSub.textContent = isMgr
      ? 'Manage agency deliverables, campaign assignments, and specialist delegation'
      : 'Your assigned deliverables from Owner / Social Media & personal tasks';
  }

  // Role notice in Projects section
  renderRoleNotice();

  // Sync current member in team roster
  if (Array.isArray(STATE.team)) {
    const curr = STATE.team.find(m => m.id === emp.id || m.isCurrent);
    if (curr) {
      curr.name = emp.name;
      curr.role = emp.role;
      curr.id = emp.id;
      curr.isCurrent = true;
    }
  }
}

// ========================
// EMPLOYEE PROFILE CONTROLLER
// ========================
let _pendingProfilePic = undefined;

function triggerEmployeeProfileUpload() {
  const fileInput = document.getElementById('emp-profile-pic-file');
  if (fileInput) fileInput.click();
}

function handleEmployeeAvatarChange(e) {
  const file = e && e.target && e.target.files && e.target.files[0];
  if (!file) return;

  if (!file.type.startsWith('image/')) {
    toast('Please select an image file (PNG, JPG, WebP)', 'error');
    return;
  }

  const reader = new FileReader();
  reader.onload = function (evt) {
    const rawData = evt.target.result;
    const img = new Image();
    img.onload = function () {
      const maxDim = 220;
      let w = img.width;
      let h = img.height;
      if (w > h) {
        if (w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        }
      } else {
        if (h > maxDim) {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);

      _pendingProfilePic = compressedDataUrl;

      // Update modal preview immediately
      const imgPreview = document.getElementById('emp-profile-img-preview');
      const textPreview = document.getElementById('emp-profile-avatar-preview');
      const removeBtn = document.getElementById('btn-remove-emp-avatar');
      if (imgPreview) {
        imgPreview.src = compressedDataUrl;
        imgPreview.style.display = 'block';
      }
      if (textPreview) textPreview.style.display = 'none';
      if (removeBtn) removeBtn.style.display = 'inline-flex';
    };
    img.src = rawData;
  };
  reader.readAsDataURL(file);
}

function removeEmployeeAvatar() {
  _pendingProfilePic = '';
  const imgPreview = document.getElementById('emp-profile-img-preview');
  const textPreview = document.getElementById('emp-profile-avatar-preview');
  const removeBtn = document.getElementById('btn-remove-emp-avatar');
  const fileInput = document.getElementById('emp-profile-pic-file');

  if (fileInput) fileInput.value = '';
  if (imgPreview) {
    imgPreview.src = '';
    imgPreview.style.display = 'none';
  }
  if (textPreview) {
    textPreview.textContent = computeInitials(STATE.employee.name || 'DA');
    textPreview.style.display = 'inline-block';
  }
  if (removeBtn) removeBtn.style.display = 'none';
}

function openEmployeeProfileModal() {
  const emp = (typeof STATE !== 'undefined' && STATE && STATE.employee)
    ? STATE.employee
    : { id: 'emp001', name: 'Team Member', role: 'Video Editor' };
  const nameInput = document.getElementById('emp-profile-name-input');
  const roleInput = document.getElementById('emp-profile-role-input');
  const previewName = document.getElementById('emp-profile-preview-name');
  const previewId = document.getElementById('emp-profile-preview-id');
  const imgPreview = document.getElementById('emp-profile-img-preview');
  const textPreview = document.getElementById('emp-profile-avatar-preview');
  const removeBtn = document.getElementById('btn-remove-emp-avatar');
  const fileInput = document.getElementById('emp-profile-pic-file');

  if (fileInput) fileInput.value = '';
  _pendingProfilePic = undefined;

  const rawId = String(emp.id || 'emp001').trim();
  const cleanId = rawId.toLowerCase().replace(/[^a-z0-9]/g, '');
  const currentAvatar = emp.avatar || emp.photoUrl || localStorage.getItem('da_emp_avatar_' + cleanId) || localStorage.getItem('da_emp_avatar_' + rawId.toLowerCase());

  if (nameInput) nameInput.value = emp.name || '';
  if (roleInput) {
    const isFounderEmp = Boolean(emp.isFounder || String(emp.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === 'emp000');
    const adminOpt = roleInput.querySelector('option[value="Admin"]');
    if (adminOpt && !isFounderEmp) {
      adminOpt.remove();
    }
    roleInput.value = emp.role || 'Video Editor';
    if (!roleInput.value) {
      for (let i = 0; i < roleInput.options.length; i++) {
        if (roleInput.options[i].value.toLowerCase().includes(String(emp.role || '').toLowerCase())) {
          roleInput.selectedIndex = i;
          break;
        }
      }
    }
  }
  if (previewName) previewName.textContent = emp.name || 'Team Member';
  if (previewId) previewId.textContent = emp.id || 'emp001';

  if (currentAvatar) {
    if (imgPreview) {
      imgPreview.src = currentAvatar;
      imgPreview.style.display = 'block';
    }
    if (textPreview) textPreview.style.display = 'none';
    if (removeBtn) removeBtn.style.display = 'inline-flex';
  } else {
    if (imgPreview) {
      imgPreview.src = '';
      imgPreview.style.display = 'none';
    }
    if (textPreview) {
      textPreview.textContent = computeInitials(emp.name || 'DA');
      textPreview.style.display = 'inline-block';
    }
    if (removeBtn) removeBtn.style.display = 'none';
  }

  openModal('employee-profile-modal');
}

async function saveEmployeeProfile() {
  const nameInput = document.getElementById('emp-profile-name-input');
  const roleInput = document.getElementById('emp-profile-role-input');
  const newName = nameInput ? nameInput.value.trim() : '';
  const newRole = roleInput ? roleInput.value.trim() : '';

  const isFounderEmpSave = Boolean(STATE.employee && (STATE.employee.isFounder || String(STATE.employee.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === 'emp000'));
  if (newRole && newRole.toLowerCase().includes('admin') && !isFounderEmpSave) {
    toast('⛔ Security Alert: Staff members cannot self-assign Admin privileges! Only Founder Amaan Khan has Admin rights.', 'error');
    return;
  }

  if (!newName) {
    toast('Please enter your full name', 'error');
    return;
  }

  if (!STATE.employee) {
    STATE.employee = { id: 'emp001', name: newName, role: newRole || 'Video Editor' };
  }

  const rawId = String(STATE.employee.id || 'emp001').trim();
  const cleanId = rawId.toLowerCase().replace(/[^a-z0-9]/g, '');

  STATE.employee.name = newName;
  if (newRole) {
    STATE.employee.role = newRole;
    STATE.employee.domains = [newRole];
  }
  STATE.employee.initials = computeInitials(newName);

  // Handle avatar update
  if (_pendingProfilePic !== undefined) {
    if (_pendingProfilePic) {
      STATE.employee.avatar = _pendingProfilePic;
      STATE.employee.photoUrl = _pendingProfilePic;
      try {
        localStorage.setItem('da_emp_avatar_' + cleanId, _pendingProfilePic);
        localStorage.setItem('da_emp_avatar_' + rawId.toLowerCase(), _pendingProfilePic);
      } catch (e) {
        console.warn('localStorage avatar save note:', e);
      }
    } else {
      delete STATE.employee.avatar;
      delete STATE.employee.photoUrl;
      try {
        localStorage.removeItem('da_emp_avatar_' + cleanId);
        localStorage.removeItem('da_emp_avatar_' + rawId.toLowerCase());
      } catch (e) { }
    }
  }

  // Update in STATE.team
  let memberObj = null;
  if (Array.isArray(STATE.team)) {
    let member = STATE.team.find(m => {
      const mClean = String(m.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      return mClean === cleanId || m.name === newName || m.isCurrent;
    });
    if (!member && STATE.team.length > 0) member = STATE.team[0];
    if (member) {
      member.name = newName;
      if (newRole) {
        member.role = newRole;
        member.domains = [newRole];
      }
      if (STATE.employee.avatar) member.avatar = STATE.employee.avatar;
      else delete member.avatar;
      memberObj = member;
    }
  }

  save();
  try {
    localStorage.setItem('da_crm_emp_name', newName);
    localStorage.setItem('da_crm_emp_role', newRole);
  } catch (e) { }

  if (typeof saveCRMState === 'function') {
    try { saveCRMState(STATE); } catch (e) { }
  }
  syncProfileUI();
  updateDashCounts();
  closeModal('employee-profile-modal');
  toast('Specialist profile updated! ✨', 'success');
  addActivity(`Updated profile details for ${newName}`, 'purple');

  // Sync to Supabase team_members table using both cleanId (e.g. emp001) and rawId (e.g. EMP-001)
  try {
    if (window.sbClient && typeof window.sbClient.from === 'function') {
      const updateData = { name: newName, role: newRole };
      if (_pendingProfilePic !== undefined) {
        updateData.photo_url = _pendingProfilePic || null;
      }

      // Update by cleanId
      let res = await window.sbClient
        .from('team_members')
        .update(updateData)
        .eq('id', cleanId);

      // If cleanId differed from rawId, also update rawId
      if (rawId.toLowerCase() !== cleanId) {
        await window.sbClient
          .from('team_members')
          .update(updateData)
          .eq('id', rawId);
      }

      // If error (e.g. photo_url column doesn't exist), retry without photo_url
      if (res && res.error) {
        console.warn('Supabase profile update fallback (without photo_url):', res.error);
        delete updateData.photo_url;
        await window.sbClient
          .from('team_members')
          .update(updateData)
          .eq('id', cleanId);
      }

      if (memberObj && typeof SupabaseData !== 'undefined' && SupabaseData.upsertTeamMember) {
        await SupabaseData.upsertTeamMember(memberObj);
      }
    }
  } catch (err) {
    console.warn('Supabase profile sync note:', err);
  }
}

function saveState() {
  save();
}

function renderRoleNotice() {
  const noticeEl = document.getElementById('role-notice');
  const noticeText = document.getElementById('role-notice-text');
  if (!noticeEl || !noticeText) return;

  const isMgr = isManagerRole();
  if (isMgr) {
    noticeEl.className = 'role-notice manager';
    noticeText.innerHTML = `<strong>👑 Delegation Station Active (${STATE.employee.name}):</strong> As Social Media Manager / Agency Owner, you have full delegation rights to assign deliverables across all agency specialists and domain disciplines.`;
  } else {
    noticeEl.className = 'role-notice';
    noticeText.innerHTML = `<strong>Domain: ${STATE.employee.role || 'Specialist'} (${STATE.employee.name}):</strong> You have access strictly to deliverables assigned to you by Owner &amp; Social Media Manager, plus your own personal self-tasks. Deliverables delegation is restricted to Owner &amp; Social Media.`;
  }
}

// ========================
// EMPLOYEE STUDIO AUTHENTICATION GATE
// ========================
// ========================
// ASSIGNMENT MATCHING ENGINE (CASE-INSENSITIVE & ROBUST)
// ========================
function isProjectAssignedTo(p, emp) {
  if (!p) return false;
  if (!emp) emp = STATE.employee;
  if (!emp) return false;

  // Founder/Executive Owner (Amaan Khan) has full visibility & control
  const normId = String(emp.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (emp.isFounder || normId === 'emp000' || /amaan/i.test(emp.name || '')) return true;

  const empId = normId;
  const empName = String(emp.name || '').toLowerCase().trim();

  let assignedArr = [];
  if (Array.isArray(p.assigned)) {
    assignedArr = p.assigned.map(x => String(x || '').toLowerCase().trim());
  } else if (p.assigned) {
    assignedArr = [String(p.assigned).toLowerCase().trim()];
  }
  const assignedToStr = String(p.assignedTo || '').toLowerCase();

  // 1. Direct ID match (e.g. "emp003")
  const matchId = (empId && assignedArr.some(a => a.replace(/[^a-z0-9]/g, '') === empId)) ||
    (empId && assignedToStr.replace(/[^a-z0-9]/g, '').includes(empId));

  // 2. Direct Name match (case-insensitive)
  const matchName = (empName && assignedArr.some(a => a === empName || (a.length > 2 && (empName.includes(a) || a.includes(empName))))) ||
    (empName && (assignedToStr.includes(empName) || (empName.length > 2 && assignedToStr.includes(empName))));

  // 3. Creator of the task
  const isCreator = (p.createdBy && empName && p.createdBy.toLowerCase().trim() === empName) ||
    (p.creatorId && empId && p.creatorId.toLowerCase().replace(/[^a-z0-9]/g, '') === empId);

  return Boolean(matchId || matchName || isCreator);
}
window.isProjectAssignedTo = isProjectAssignedTo;

function checkEmployeeLogin() {
  const overlay = document.getElementById('emp-login-overlay');
  const loggedInId = localStorage.getItem('da_logged_in_emp');

  if (loggedInId) {
    const normId = loggedInId.toLowerCase().replace(/[^a-z0-9]/g, '');

    // 1. Check cached session object in localStorage
    let cachedEmp = null;
    try {
      const raw = localStorage.getItem('da_logged_in_emp_data');
      if (raw) cachedEmp = JSON.parse(raw);
    } catch (e) { }

    const member = (STATE.team || []).find(m => (m.id || '').toLowerCase().replace(/[^a-z0-9]/g, '') === normId);

    // If team has loaded and this employee was deleted from backend records, invalidate session
    if (Array.isArray(STATE.team) && STATE.team.length > 0 && !member && normId !== 'emp000') {
      localStorage.removeItem('da_logged_in_emp');
      localStorage.removeItem('da_logged_in_emp_data');
      if (overlay) {
        overlay.classList.add('show');
        overlay.style.display = 'flex';
      }
      document.body.style.overflow = 'hidden';
      return;
    }

    const activeObj = member || cachedEmp;

    if (activeObj) {
      const empDomains = Array.isArray(activeObj.domains) && activeObj.domains.length > 0
        ? activeObj.domains
        : (activeObj.role ? String(activeObj.role).split(',').map(s => s.trim()).filter(Boolean) : ['Video Editor']);
      const primaryDomain = empDomains[0] || 'Video Editor';
      const roleObj = DOMAIN_ROLES.find(r => r.label.toLowerCase() === primaryDomain.toLowerCase()) || { icon: '🎬' };
      const empAvatar = activeObj.avatar || activeObj.photoUrl || localStorage.getItem('da_emp_avatar_' + String(activeObj.id).toLowerCase().replace(/[^a-z0-9]/g, ''));

      STATE.employee = {
        name: activeObj.name,
        id: activeObj.id,
        role: activeObj.role || empDomains.join(', '),
        domains: empDomains,
        isFounder: Boolean(activeObj.isFounder || (activeObj.id && activeObj.id.toLowerCase().replace(/[^a-z0-9]/g, '') === 'emp000')),
        icon: roleObj ? roleObj.icon : '🎬',
        initials: computeInitials(activeObj.name),
        avatar: empAvatar || null,
        photoUrl: empAvatar || null,
      };

      // Keep cached session data fresh
      localStorage.setItem('da_logged_in_emp_data', JSON.stringify(STATE.employee));

      if (overlay) {
        overlay.classList.remove('show');
        overlay.style.display = 'none';
      }
      document.body.style.overflow = '';
      syncProfileUI();
      renderProjects();
      syncAttendanceUI();
      renderAttLog();
      if (STATE.attendance && (STATE.attendance.status === 'in' || STATE.attendance.status === 'lunch')) {
        startAttElapsed();
      }
      return;
    } else {
      // Logged in ID exists, keep overlay hidden while Supabase hydrates in background!
      if (overlay) {
        overlay.classList.remove('show');
        overlay.style.display = 'none';
      }
      document.body.style.overflow = '';
      return;
    }
  }

  // Strictly only show login gate if user has NO stored session
  if (overlay) {
    overlay.classList.add('show');
    overlay.style.display = 'flex';
  }
  document.body.style.overflow = 'hidden';
}

async function handleEmployeeLogin(e) {
  if (e) e.preventDefault();
  const idInput = document.getElementById('emp-login-id');
  const passInput = document.getElementById('emp-login-pass');
  const id = (idInput?.value || '').trim();
  const pass = (passInput?.value || '').trim();

  if (!id) {
    toast('⚠️ Please enter your Employee ID (e.g. emp001, emp101)', 'error');
    if (idInput) idInput.focus();
    return;
  }
  if (!pass) {
    toast('⚠️ Please enter your password', 'error');
    if (passInput) passInput.focus();
    return;
  }

  let cleanId = id.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (/^\d+$/.test(cleanId)) {
    cleanId = 'emp' + (cleanId.length === 1 ? '00' + cleanId : (cleanId.length === 2 ? '0' + cleanId : cleanId));
  } else if (/^emp\d+$/.test(cleanId)) {
    const numPart = cleanId.replace('emp', '');
    cleanId = 'emp' + (numPart.length === 1 ? '00' + numPart : (numPart.length === 2 ? '0' + numPart : numPart));
  }
  const searchName = id.toLowerCase().trim();

  // 1. Try finding in loaded team state
  let member = (STATE.team || []).find(m => {
    const mId = (m.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const mName = (m.name || '').toLowerCase().trim();
    return mId === cleanId || mName === searchName || mName.startsWith(searchName);
  });

  // 2. Query Supabase directly for real-time authentication (with init + REST fallback for fresh PWAs)
  const submitBtn = document.querySelector('#emp-login-form button[type="submit"]');
  const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>⏳ Signing In...</span>';
  }
  const restoreLoginBtn = () => {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtnHtml;
    }
  };

  if (!window.sbClient && typeof SupabaseConfig !== 'undefined' && typeof SupabaseConfig.initClient === 'function') {
    try { SupabaseConfig.initClient(); } catch (err) {}
  }

  let teamRows = null;
  let sbErrorMsg = '';
  if (window.sbClient) {
    try {
      const { data, error } = await window.sbClient
        .from('team_members')
        .select('*');
      if (!error && Array.isArray(data)) {
        teamRows = data;
      } else if (error) {
        sbErrorMsg = error.message || String(error);
      }
    } catch (err) {
      sbErrorMsg = err && err.message ? err.message : String(err);
      console.warn('Supabase auth fallback:', err);
    }
  }

  // Direct REST fallback if sbClient is not yet initialized or returned error
  if (!teamRows) {
    try {
      const sbUrl = (typeof SupabaseConfig !== 'undefined' && SupabaseConfig.getUrl) ? SupabaseConfig.getUrl() : 'https://rggrpzqexmiptalkgvhp.supabase.co';
      const sbKey = (typeof SupabaseConfig !== 'undefined' && SupabaseConfig.getKey) ? SupabaseConfig.getKey() : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJnZ3JwenFleG1pcHRhbGtndmhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI2NjM0NTgsImV4cCI6MjEwODIzOTQ1OH0.b0MspPWzcLbOqVPimXF6Um0A8l7S37Dpi1KVLSnGMd0';
      const res = await fetch(`${sbUrl}/rest/v1/team_members?select=*`, {
        headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` }
      });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json)) teamRows = json;
      } else {
        const errBody = await res.text().catch(() => '');
        sbErrorMsg = errBody || `HTTP ${res.status}`;
      }
    } catch (restErr) {
      sbErrorMsg = restErr && restErr.message ? restErr.message : String(restErr);
      console.warn('Supabase REST auth fallback:', restErr);
    }
  }

  if (Array.isArray(teamRows)) {
    const matchedDb = teamRows.find(m => {
      const mId = (m.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const mName = (m.name || '').toLowerCase().replace(/\s+/g, ' ').trim();
      const normSearch = searchName.replace(/\s+/g, ' ');
      return mId === cleanId || mName === normSearch || mName.startsWith(normSearch);
    });
    if (matchedDb) {
      if (!member) {
        member = {
          id: matchedDb.id,
          name: matchedDb.name,
          role: matchedDb.role,
          shift: matchedDb.shift,
          password: matchedDb.password,
          isFounder: matchedDb.is_founder,
          email: matchedDb.email,
          phone: matchedDb.phone,
          domains: matchedDb.role ? String(matchedDb.role).split(',').map(s => s.trim()).filter(Boolean) : ['Video Editor'],
        };
        if (!STATE.team) STATE.team = [];
        STATE.team.push(member);
      } else {
        // Keep password synchronized with latest in database
        member.password = matchedDb.password;
      }
    }
  }

  if (!member) {
    restoreLoginBtn();
    if (/exceed_egress_quota|restricted|402/i.test(sbErrorMsg)) {
      toast('⚠️ Cloud Database Quota Reached (Supabase Egress Limit). Please contact Admin Amaan Khan to upgrade/unblock!', 'error');
    } else if (!teamRows && sbErrorMsg) {
      toast('⚠️ Cloud server se connection nahi ho pa raha hai. Internet check karein ya Admin Amaan Khan se contact karein.', 'error');
    } else {
      toast(`❌ Employee ID "${id}" does not exist. Only Admin Amaan Khan can add team members!`, 'error');
    }
    if (idInput) {
      idInput.classList.add('error');
      setTimeout(() => idInput.classList.remove('error'), 600);
    }
    return;
  }

  // Check custom local override if any
  const adminSecret = localStorage.getItem('agency_admin_secret_key');
  const isFounderMatch = (member.isFounder || (member.id && member.id.toLowerCase().replace(/[^a-z0-9]/g, '') === 'emp000')) && adminSecret && pass === adminSecret;

  const expectedPass = member.password || (member.isFounder ? 'amnik2026' : '123');
  if (pass !== expectedPass && !isFounderMatch) {
    restoreLoginBtn();
    toast('❌ Incorrect password! Please request credentials from Admin Amaan Khan.', 'error');
    if (passInput) {
      passInput.classList.add('error');
      setTimeout(() => passInput.classList.remove('error'), 600);
    }
    return;
  }

  // Login successful
  localStorage.setItem('da_logged_in_emp', member.id);
  const empDomains = Array.isArray(member.domains) && member.domains.length > 0
    ? member.domains
    : (member.role ? String(member.role).split(',').map(s => s.trim()).filter(Boolean) : ['Video Editor']);
  const primaryDomain = empDomains[0] || 'Video Editor';
  const roleObj = DOMAIN_ROLES.find(r => r.label.toLowerCase() === primaryDomain.toLowerCase()) || { icon: '🎬' };
  const postAvatar = member.avatar || member.photoUrl || localStorage.getItem('da_emp_avatar_' + String(member.id).toLowerCase().replace(/[^a-z0-9]/g, ''));
  STATE.employee = {
    name: member.name,
    id: member.id,
    role: member.role || empDomains.join(', '),
    domains: empDomains,
    isFounder: Boolean(member.isFounder || (member.id && member.id.toLowerCase().replace(/[^a-z0-9]/g, '') === 'emp000')),
    icon: roleObj ? roleObj.icon : '🎬',
    initials: computeInitials(member.name),
    avatar: postAvatar || null,
    photoUrl: postAvatar || null,
  };
  localStorage.setItem('da_logged_in_emp_data', JSON.stringify(STATE.employee));

  (STATE.team || []).forEach(m => {
    m.isCurrent = (m.id.toLowerCase() === member.id.toLowerCase());
  });

  // Restore newly logged-in employee's today attendance if exists locally
  try {
    const curNorm = String(member.id).toLowerCase().replace(/[^a-z0-9]/g, '');
    const curDateStr = fmtDate(Date.now());
    let savedMemberAtt = localStorage.getItem(`da_att_${curNorm}_${curDateStr}`);
    if (!savedMemberAtt && curNorm) {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(`da_att_${curNorm}_`)) {
          const rawVal = localStorage.getItem(k);
          if (rawVal) {
            try {
              const p = JSON.parse(rawVal);
              if (p && p.checkInTime && isSameCalendarDay(p.checkInTime, Date.now())) {
                savedMemberAtt = rawVal;
                break;
              }
            } catch (err) { }
          }
        }
      }
    }
    if (savedMemberAtt) {
      const parsed = JSON.parse(savedMemberAtt);
      if (parsed && (parsed.checkInTime || parsed.status === 'in' || parsed.status === 'lunch')) {
        STATE.attendance.status = parsed.status;
        STATE.attendance.checkInTime = parsed.checkInTime;
        STATE.attendance.lunchStartTime = parsed.lunchStartTime;
        STATE.attendance.lunchEndTime = parsed.lunchEndTime;
        STATE.attendance.checkOutTime = parsed.checkOutTime;
        STATE.attendance.lateLunchReason = parsed.lateLunchReason || null;
      }
    }
  } catch (e) { }

  save();
  if (!window.sbClient && typeof SupabaseConfig !== 'undefined' && typeof SupabaseConfig.initClient === 'function') {
    try { SupabaseConfig.initClient(); } catch (err) {}
  }

  let cloudSynced = false;
  if (window.SupabaseData && typeof SupabaseData.loadAll === 'function') {
    try {
      cloudSynced = await SupabaseData.loadAll();
    } catch (syncErr) {
      console.warn('Post-login loadAll error:', syncErr);
    }
  }

  // REST fallback to restore today's attendance if sbClient wasn't ready for loadAll()
  if (!cloudSynced) {
    try {
      const sbUrl = (typeof SupabaseConfig !== 'undefined' && SupabaseConfig.getUrl) ? SupabaseConfig.getUrl() : 'https://rggrpzqexmiptalkgvhp.supabase.co';
      const sbKey = (typeof SupabaseConfig !== 'undefined' && SupabaseConfig.getKey) ? SupabaseConfig.getKey() : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJnZ3JwenFleG1pcHRhbGtndmhwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI2NjM0NTgsImV4cCI6MjEwODIzOTQ1OH0.b0MspPWzcLbOqVPimXF6Um0A8l7S37Dpi1KVLSnGMd0';
      const empNorm = String(member.id).toLowerCase().replace(/[^a-z0-9]/g, '');
      const res = await fetch(`${sbUrl}/rest/v1/attendance_logs?select=id,employee_id,employee_name,date,check_in,lunch_start,lunch_end,check_out,effective_hours,late_lunch_reason,status&order=created_at.desc&limit=100`, {
        headers: { apikey: sbKey, Authorization: `Bearer ${sbKey}` }
      });
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          const todayLogs = rows.filter(a => {
            if (!a) return false;
            const aId = String(a.employee_id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            if (aId !== empNorm) return false;
            return Boolean((a.date && isSameCalendarDay(a.date, Date.now())) || (a.check_in && isSameCalendarDay(a.check_in, Date.now())));
          });
          const myToday = todayLogs.find(a => a.status === 'in' || a.status === 'lunch' || a.status === 'done' || (a.check_in && a.status !== 'absent'));
          if (myToday && myToday.status !== 'absent') {
            if (!STATE.attendance) STATE.attendance = {};
            const ci = parseSafeDate(myToday.check_in);
            const ls = parseSafeDate(myToday.lunch_start);
            const le = parseSafeDate(myToday.lunch_end);
            const co = parseSafeDate(myToday.check_out);
            STATE.attendance.checkInTime = ci ? ci.getTime() : (Number(myToday.check_in) || null);
            STATE.attendance.lunchStartTime = ls ? ls.getTime() : (myToday.lunch_start ? Number(myToday.lunch_start) : null);
            STATE.attendance.lunchEndTime = le ? le.getTime() : (myToday.lunch_end ? Number(myToday.lunch_end) : null);
            STATE.attendance.checkOutTime = co ? co.getTime() : (myToday.check_out ? Number(myToday.check_out) : null);
            STATE.attendance.photoUrl = myToday.photo_url || null;
            STATE.attendance.lateLunchReason = myToday.late_lunch_reason || null;
            STATE.attendance.status = (STATE.attendance.checkOutTime || myToday.status === 'done')
              ? 'done'
              : ((STATE.attendance.lunchStartTime && !STATE.attendance.lunchEndTime) || myToday.status === 'lunch')
                ? 'lunch'
                : 'in';
            save();
          }
        }
      }
    } catch (attRestErr) {
      console.warn('Post-login REST attendance fallback error:', attRestErr);
    }
  }

  restoreLoginBtn();
  const overlay = document.getElementById('emp-login-overlay');
  if (overlay) {
    overlay.classList.remove('show');
    overlay.style.display = 'none';
  }
  document.body.style.overflow = '';

  syncProfileUI();
  renderProjects();
  syncAttendanceUI();
  renderAttLog();
  if (typeof triggerAllUIRenders === 'function') triggerAllUIRenders();
  if (STATE.attendance && (STATE.attendance.status === 'in' || STATE.attendance.status === 'lunch')) {
    startAttElapsed();
  }
  addActivity(`Team member logged in: ${member.name} (${member.role})`, 'purple');
  triggerConfetti();
  toast(`Welcome back, ${member.name}! Studio access authorized.`, 'success');
}

function logoutEmployee() {
  if (!confirm(`Sign out from ${STATE.employee.name} (${STATE.employee.id})?`)) return;
  localStorage.removeItem('da_logged_in_emp');
  localStorage.removeItem('da_logged_in_emp_data');
  const overlay = document.getElementById('emp-login-overlay');
  if (overlay) {
    overlay.classList.add('show');
    overlay.style.display = 'flex';
  }
  document.body.style.overflow = 'hidden';
  const idInput = document.getElementById('emp-login-id');
  const passInput = document.getElementById('emp-login-pass');
  if (idInput) idInput.value = '';
  if (passInput) passInput.value = '';
  toast('Signed out of Studio workspace.', 'info');
}

// ========================
// LUNCH TIME FORMATTING HELPER
// ========================
function formatLunchDurationDisplay(lunchVal, lunchStart, lunchEnd, status) {
  if (lunchStart && lunchEnd) {
    const s = typeof lunchStart === 'number' ? lunchStart : new Date(lunchStart).getTime();
    const e = typeof lunchEnd === 'number' ? lunchEnd : new Date(lunchEnd).getTime();
    if (!isNaN(s) && !isNaN(e) && e >= s) {
      const totalMins = Math.round((e - s) / 60000);
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
    }
  }
  if (status === 'lunch' && lunchStart) {
    const s = typeof lunchStart === 'number' ? lunchStart : new Date(lunchStart).getTime();
    if (!isNaN(s)) {
      const elapsedMins = Math.max(0, Math.round((Date.now() - s) / 60000));
      const hrs = Math.floor(elapsedMins / 60);
      const mins = elapsedMins % 60;
      return hrs > 0 ? `${hrs}h ${mins}m (Live)` : `${mins}m (Live)`;
    }
  }
  if (typeof lunchVal === 'string' && lunchVal.trim()) {
    const cleaned = lunchVal.trim();
    if (cleaned.toLowerCase() === 'none' || cleaned === '--:--' || cleaned === '0m') return 'None';
    if (cleaned.includes('h')) return cleaned;
    const mMatch = cleaned.match(/^(\d+)\s*m$/i);
    if (mMatch) {
      const totalMins = parseInt(mMatch[1], 10);
      const hrs = Math.floor(totalMins / 60);
      const mins = totalMins % 60;
      return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
    }
    return cleaned;
  }
  return 'None';
}

// ========================
// LUNCH PROTOCOL (PRE 2:00 PM / POST 3:00 PM / RESUMPTION)
// ========================
let _lunchModalAction = 'late_end'; // 'early_start' | 'late_start' | 'late_end'

function openLunchProtocolModal(action) {
  _lunchModalAction = action || 'late_end';
  const tagEl = document.getElementById('late-lunch-modal-tag');
  const titleEl = document.getElementById('late-lunch-modal-title');
  const descEl = document.getElementById('late-lunch-modal-desc');
  const timeLabel = document.getElementById('late-lunch-time-label');
  const textarea = document.getElementById('late-lunch-reason-text');
  const submitBtn = document.getElementById('late-lunch-submit-btn');
  const cancelBtn = document.getElementById('late-lunch-cancel-btn');
  const quickBtnsWrap = document.getElementById('late-lunch-quick-buttons');

  const nowTime = fmt(Date.now());
  if (timeLabel) timeLabel.textContent = nowTime;
  if (textarea) {
    textarea.value = '';
    textarea.classList.remove('error');
  }

  if (action === 'early_start') {
    if (tagEl) tagEl.textContent = '⚠️ EARLY LUNCH PROTOCOL (PRE-2:00 PM)';
    if (titleEl) titleEl.textContent = 'Early Lunch Start Justification';
    if (descEl) descEl.innerHTML = `<strong>Attention: Current time is before 2:00 PM (${nowTime}).</strong><br />Official agency lunch break is scheduled strictly between 02:00 PM – 03:00 PM. Please state the operational justification for initiating lunch early. This record will be submitted to Admin <strong>Amaan Khan</strong>.`;
    if (submitBtn) submitBtn.textContent = 'Confirm & Start Early Lunch';
    if (cancelBtn) cancelBtn.textContent = 'Cancel (Stay Working)';
    if (quickBtnsWrap) {
      quickBtnsWrap.innerHTML = `
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🎬 Early Client Shoot / On-Site Recording')">🎬 Early Client Shoot</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🏥 Health / Prescribed Medication Schedule')">🏥 Health / Medication Schedule</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🚗 Studio Field Transit / Client Travel')">🚗 Studio Transit</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('⚡ Shift Schedule Pre-Approval by Admin')">⚡ Shift Pre-Approval</button>
      `;
    }
    if (textarea) textarea.placeholder = 'Explain why you are starting lunch break before 2:00 PM...';
  } else if (action === 'late_start') {
    if (tagEl) tagEl.textContent = '⚠️ LATE LUNCH PROTOCOL (POST-3:00 PM)';
    if (titleEl) titleEl.textContent = 'Late Lunch Start Justification';
    if (descEl) descEl.innerHTML = `<strong>Attention: Current time is past 3:00 PM (${nowTime}).</strong><br />Official agency lunch break is scheduled strictly between 02:00 PM – 03:00 PM. Please state why lunch is starting after the 3:00 PM window. This record will be logged for Admin <strong>Amaan Khan</strong>.`;
    if (submitBtn) submitBtn.textContent = 'Confirm & Start Late Lunch';
    if (cancelBtn) cancelBtn.textContent = 'Cancel (Stay Working)';
    if (quickBtnsWrap) {
      quickBtnsWrap.innerHTML = `
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🎬 Client Shoot / Recording Overrun')">🎬 Shoot Overrun</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('⚡ Urgent Deliverable Client Revision Sprint')">⚡ Urgent Revision Sprint</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('📞 Prolonged Client Strategy Meeting')">📞 Prolonged Client Call</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🚗 Studio Field Delay')">🚗 Studio Field Delay</button>
      `;
    }
    if (textarea) textarea.placeholder = 'Explain why you are starting lunch break after 3:00 PM...';
  } else {
    // late_end (resuming after 3:00 PM)
    if (tagEl) tagEl.textContent = '⚠️ EXTENDED LUNCH PROTOCOL (POST-3:00 PM)';
    if (titleEl) titleEl.textContent = 'Late Lunch Resumption Justification';
    if (descEl) descEl.innerHTML = `<strong>Attention: Current time is past 3:00 PM (${nowTime}).</strong><br />Agency policy mandates all lunch breaks must conclude by 3:00 PM. Please state the operational justification for resuming lunch after 3:00 PM. This record will be logged for Admin <strong>Amaan Khan</strong>.`;
    if (submitBtn) submitBtn.textContent = 'Confirm & Resume Work';
    if (cancelBtn) cancelBtn.textContent = 'Cancel (Stay on Lunch)';
    if (quickBtnsWrap) {
      quickBtnsWrap.innerHTML = `
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🎬 Client Shoot / Recording Overrun')">🎬 Shoot Overrun</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('⚡ Urgent Deliverable Revision Sprint')">⚡ Revision Sprint</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🚗 Transit / Studio Travel Delay')">🚗 Travel Delay</button>
        <button type="button" class="btn-small btn-ghost" onclick="setLateLunchReason('🏥 Personal / Medical Emergency')">🏥 Medical / Emergency</button>
      `;
    }
    if (textarea) textarea.placeholder = 'Explain why lunch concluded after 3:00 PM...';
  }

  openModal('late-lunch-modal');
}

function openLateLunchModal() {
  openLunchProtocolModal('late_end');
}

function setLateLunchReason(val) {
  const textarea = document.getElementById('late-lunch-reason-text');
  if (textarea) {
    textarea.value = val;
    if (window.innerWidth > 768) {
      textarea.focus();
    }
  }
}

async function submitLateLunchReason() {
  const textarea = document.getElementById('late-lunch-reason-text');
  const reason = (textarea?.value || '').trim();
  if (!reason) {
    if (textarea) textarea.classList.add('error');
    toast('⚠️ Mandatory: Please provide an operational reason for the lunch schedule exception.', 'error');
    return;
  }
  const nowMs = Date.now();
  const submitBtn = document.getElementById('late-lunch-submit-btn');
  const origTxt = submitBtn ? submitBtn.textContent : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ Syncing...';
  }
  try {
    closeModal('late-lunch-modal');
    if (_lunchModalAction === 'early_start') {
      await startLunch(nowMs, `Early Start (Pre-2PM): ${reason}`);
    } else if (_lunchModalAction === 'late_start') {
      await startLunch(nowMs, `Late Start (Post-3PM): ${reason}`);
    } else {
      await finishLunch(nowMs, `Late Resume (Post-3PM): ${reason}`);
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = origTxt || 'Confirm & Proceed';
    }
  }
}

async function startLunch(nowMs, protocolReason) {
  STATE.attendance.status = 'lunch';
  STATE.attendance.lunchStartTime = nowMs;
  STATE.attendance.lunchEndTime = null;

  // Auto-pause any active ongoing project timer when lunch starts
  if (STATE.activeProjectTimer && STATE.activeProjectTimer.projectId) {
    STATE.attendance.pausedProjectForLunch = STATE.activeProjectTimer.projectId;
    if (typeof pauseProjectWork === 'function') {
      pauseProjectWork(STATE.activeProjectTimer.projectId);
    }
  } else {
    STATE.attendance.pausedProjectForLunch = null;
  }

  const todayDateStr = fmtDate(nowMs);
  if (!STATE.attendance.log) STATE.attendance.log = [];
  let existingLog = STATE.attendance.log.find(l => l.date === todayDateStr && (l.employeeId === STATE.employee.id || l.employee_id === STATE.employee.id));
  if (!existingLog) {
    existingLog = {
      date: todayDateStr,
      employeeId: STATE.employee.id,
      employee_id: STATE.employee.id,
      employeeName: STATE.employee.name,
      checkIn: STATE.attendance.checkInTime || nowMs,
      lunch: 'Ongoing',
      lunchStart: nowMs,
      lunchEnd: null,
      status: 'in' // Present
    };
    STATE.attendance.log.unshift(existingLog);
  } else {
    existingLog.status = 'in'; // Present
    existingLog.lunch = 'Ongoing';
    existingLog.lunchStart = nowMs;
    existingLog.lunchEnd = null;
  }

  if (protocolReason) {
    existingLog.lateLunchReason = protocolReason;
    STATE.attendance.lateLunchReason = protocolReason;
    addActivity(`Started lunch break at ${fmt(nowMs)} · Justification: "${protocolReason}"`, 'orange');
    toast(`Lunch break logged with protocol justification. Recharge!`, 'info');
  } else {
    addActivity(`Started lunch break at ${fmt(nowMs)}`, 'orange');
    toast('Lunch break logged. Relax and recharge!', 'info');
  }

  syncAttendanceUI();
  renderAttLog();
  save();

  if (typeof SupabaseData !== 'undefined') {
    await SupabaseData.logAttendance({
      date: todayDateStr,
      checkIn: STATE.attendance.checkInTime,
      lunchStart: nowMs,
      lunchEnd: null,
      lateLunchReason: STATE.attendance.lateLunchReason || null,
      status: 'lunch',
      photoUrl: STATE.attendance.photoUrl
    });
  }
}

async function finishLunch(nowMs, reason) {
  STATE.attendance.status = 'in';
  STATE.attendance.lunchEndTime = nowMs;

  const todayDateStr = fmtDate(nowMs);
  let lunchDurationStr = '0m';
  if (STATE.attendance.lunchStartTime) {
    const ms = Math.max(0, nowMs - STATE.attendance.lunchStartTime);
    const totalMins = Math.round(ms / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    lunchDurationStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }

  if (!STATE.attendance.log) STATE.attendance.log = [];
  const existingLog = STATE.attendance.log.find(l => l.date === todayDateStr && (l.employeeId === STATE.employee.id || l.employee_id === STATE.employee.id));
  if (existingLog) {
    existingLog.status = 'in';
    existingLog.lunch = lunchDurationStr;
    existingLog.lunchEnd = nowMs;
    if (reason) {
      existingLog.lateLunchReason = existingLog.lateLunchReason ? `${existingLog.lateLunchReason} | ${reason}` : reason;
    }
  }

  if (reason) {
    const fullReason = STATE.attendance.lateLunchReason ? `${STATE.attendance.lateLunchReason} | ${reason}` : reason;
    STATE.attendance.lateLunchReason = fullReason;
    if (Array.isArray(STATE.team)) {
      const curr = STATE.team.find(m => m.id === STATE.employee.id || m.isCurrent);
      if (curr) {
        curr.lateLunchReason = fullReason;
        curr.lateLunchTime = nowMs;
      }
    }
    addActivity(`Resumed work at ${fmt(nowMs)} · Justification: "${reason}"`, 'orange');
    toast(`Lunch resumption justification logged: "${reason}". Momentum resumed!`, 'info');
  } else {
    addActivity(`Resumed work at ${fmt(nowMs)} (Duration: ${lunchDurationStr})`, 'green');
    toast(`Welcome back! Lunch break (${lunchDurationStr}) concluded.`, 'success');
  }

  syncAttendanceUI();
  renderAttLog();

  // Auto-resume the project timer that was paused when lunch started
  const autoResumeProjId = STATE.attendance.pausedProjectForLunch;
  STATE.attendance.pausedProjectForLunch = null;
  if (autoResumeProjId && typeof startProjectWork === 'function') {
    const targetProj = (STATE.projects || []).find(p => p.id === autoResumeProjId);
    if (targetProj && targetProj.status !== 'Completed' && targetProj.status !== 'Cancelled' && targetProj.status !== 'Delivered') {
      startProjectWork(autoResumeProjId);
    }
  }

  save();
  if (typeof SupabaseData !== 'undefined') {
    await SupabaseData.logAttendance({
      date: todayDateStr,
      checkIn: STATE.attendance.checkInTime,
      lunchStart: STATE.attendance.lunchStartTime,
      lunchEnd: nowMs,
      lateLunchReason: STATE.attendance.lateLunchReason || null,
      status: 'in',
      photoUrl: STATE.attendance.photoUrl
    });
  }
}

// ========================
// LIVE CLOCK & SHIFT PROGRESS
// ========================
function updateClock() {
  const now = new Date();
  const clockEl = document.getElementById('live-clock');
  if (clockEl) clockEl.textContent = now.toLocaleTimeString('en-IN', { hour12: false });

  const dateStr = now.toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
  });

  const liveDate = document.getElementById('live-date');
  if (liveDate) liveDate.textContent = dateStr;

  const attDate = document.getElementById('att-date-label');
  if (attDate) attDate.textContent = dateStr;

  const h = now.getHours();
  let greet = 'Good Morning ☀️';
  if (h >= 12 && h < 17) greet = 'Good Afternoon ⚡';
  else if (h >= 17) greet = 'Good Evening 🌙';

  const greetEl = document.getElementById('greet-text');
  if (greetEl) greetEl.textContent = greet;

  // Calculate Shift Progress (10:30 AM to 07:00 PM - 8.5 hr window)
  const shiftStart = 10.5; // 10:30 AM
  const shiftEnd = 19;     // 07:00 PM
  const curHours = h + now.getMinutes() / 60;
  let pct = 0;
  if (curHours >= shiftEnd) pct = 100;
  else if (curHours > shiftStart) {
    pct = Math.round(((curHours - shiftStart) / (shiftEnd - shiftStart)) * 100);
  }
  const hudFill = document.getElementById('shift-hud-fill');
  if (hudFill) hudFill.style.width = `${pct}%`;
  const hudPct = document.getElementById('shift-hud-pct');
  if (hudPct) hudPct.textContent = `${pct}% of Day Window`;

  if (h >= 19) {
    evaluateAutoAbsent();
  }
}

// ========================
// MOTIVATIONAL SPARK ENGINE (100% EMPLOYEE DISCIPLINE — 30-MIN ROTATION)
// ========================
let _quoteIndex = -1;
let _quote30MinTimer = null;
const QUOTE_INTERVAL_MS = 30 * 60 * 1000; // Half an hour (30 minutes)

function rotateQuote() {
  const quoteTextEl = document.getElementById('hourly-quote-text');
  const quoteAuthorEl = document.getElementById('hourly-quote-author');
  if (!quoteTextEl || !quoteAuthorEl) return;

  const pool = (typeof HOURLY_QUOTES !== 'undefined' && Array.isArray(HOURLY_QUOTES) && HOURLY_QUOTES.length > 0)
    ? HOURLY_QUOTES
    : [
      { t: "Discipline is choosing between what you want now and what you want most.", a: "Discipline Law" },
      { t: "Focus on being productive instead of busy.", a: "Tim Ferriss" },
      { t: "Discipline equals freedom. Own your day before it owns you.", a: "Jocko Willink" },
      { t: "Don't stop when you're tired. Stop when the deliverable is done.", a: "David Goggins" },
      { t: "You do not rise to your goals; you fall to your systems.", a: "James Clear" },
      { t: "Work hard in silence, let your finished projects make the noise.", a: "Workplace Axiom" }
    ];

  if (_quoteIndex === -1) {
    // Pick initial quote based on 30-minute time slice
    const timeSlice = Math.floor(Date.now() / QUOTE_INTERVAL_MS);
    const hash = ((timeSlice ^ 0x5DEECE66D) * 25214903917) >>> 0;
    _quoteIndex = hash % pool.length;
  } else {
    // Progressive cycle through the pool
    _quoteIndex = (_quoteIndex + 1) % pool.length;
  }

  const item = pool[_quoteIndex];

  // Smooth fade transition
  quoteTextEl.classList.add('fade-out');
  quoteAuthorEl.classList.add('fade-out');

  setTimeout(() => {
    quoteTextEl.textContent = item.t;
    quoteAuthorEl.textContent = `— ${item.a}`;
    quoteTextEl.classList.remove('fade-out');
    quoteAuthorEl.classList.remove('fade-out');
  }, 200);
}

// Auto-rotate every half hour (30 minutes)
if (_quote30MinTimer) clearInterval(_quote30MinTimer);
_quote30MinTimer = setInterval(rotateQuote, QUOTE_INTERVAL_MS);

setInterval(updateClock, 1000);
updateClock();

// ========================
// CURSOR SPOTLIGHT TRACKER
// ========================
document.addEventListener('mousemove', (e) => {
  const spot = document.getElementById('cursor-spotlight');
  if (spot) {
    spot.style.left = `${e.clientX}px`;
    spot.style.top = `${e.clientY}px`;
  }
});

// ========================
// SIDEBAR & NAVIGATION
// ========================
function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const mw = document.querySelector('.main-wrap');
  const bd = document.getElementById('sidebar-backdrop');
  if (window.innerWidth <= 992) {
    const isOpen = sb.classList.toggle('open');
    if (bd) bd.classList.toggle('active', isOpen);
  } else {
    sb.classList.toggle('collapsed');
    mw.classList.toggle('full');
  }
}

function showSection(name, el) {
  if (window.innerWidth <= 992) {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sidebar-backdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('active');
  }

  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  const target = document.getElementById('section-' + name);
  if (target) target.classList.add('active');
  if (el) el.classList.add('active');

  const titles = {
    dashboard: 'Executive Dashboard',
    attendance: 'Attendance Tracker',
    projects: 'Deliverables & Project Board',
    calendars: 'Social Media Content Calendars',
  };
  const titleEl = document.getElementById('page-title');
  if (titleEl) titleEl.textContent = titles[name] || name;

  if (name === 'projects') renderProjects();
  if (name === 'attendance') renderAttLog();
  if (name === 'calendars') renderCalendars();
}

// Keyboard shortcuts (⌘1, ⌘2, ⌘3, ⌘4)
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey) {
    if (e.key === '1') { e.preventDefault(); showSection('dashboard', document.querySelector('[data-section=dashboard]')); }
    if (e.key === '2') { e.preventDefault(); showSection('attendance', document.querySelector('[data-section=attendance]')); }
    if (e.key === '3') { e.preventDefault(); showSection('projects', document.querySelector('[data-section=projects]')); }
    if (e.key === '4') { e.preventDefault(); showSection('calendars', document.querySelector('[data-section=calendars]')); }
  }
});

// ========================
// ATTENDANCE LOGIC
// ========================
function updateMilestonesUI() {
  const att = STATE.attendance;
  const s1 = document.getElementById('step-checkin');
  const s2 = document.getElementById('step-lunch-start');
  const s3 = document.getElementById('step-lunch-end');
  const s4 = document.getElementById('step-checkout');
  const l1 = document.getElementById('line-1');
  const l2 = document.getElementById('line-2');
  const l3 = document.getElementById('line-3');

  [s1, s2, s3, s4].forEach(s => s && s.classList.remove('done'));
  [l1, l2, l3].forEach(l => l && l.classList.remove('done'));

  if (att.checkInTime) {
    if (s1) s1.classList.add('done');
    if (l1) l1.classList.add('done');
  }
  if (att.lunchStartTime) {
    if (s2) s2.classList.add('done');
    if (l2) l2.classList.add('done');
  }
  if (att.lunchEndTime) {
    if (s3) s3.classList.add('done');
    if (l3) l3.classList.add('done');
  }
  if (att.checkOutTime) {
    if (s4) s4.classList.add('done');
  }
}

function syncAttendanceUI() {
  const att = STATE.attendance;
  const dot = document.getElementById('att-dot');
  const statusText = document.getElementById('att-status-text');
  const btnIn = document.getElementById('btn-checkin');
  const btnLunch = document.getElementById('btn-lunch');
  const btnOut = document.getElementById('btn-checkout');
  const lunchTxt = document.getElementById('lunch-btn-txt');
  const avatarStatusDot = document.getElementById('avatar-status-dot');
  const sidebarStatusText = document.getElementById('sidebar-status-text');

  document.getElementById('att-checkin-val').textContent = fmt(att.checkInTime);
  document.getElementById('att-lunch-start-val').textContent = fmt(att.lunchStartTime);
  document.getElementById('att-lunch-end-val').textContent = fmt(att.lunchEndTime);
  document.getElementById('att-checkout-val').textContent = fmt(att.checkOutTime);

  updateMilestonesUI();

  dot.className = 'radar-ping-dot';
  const uiAttStatus = (att.status === 'in' && att.lunchStartTime && !att.lunchEndTime) ? 'lunch' : att.status;
  if (uiAttStatus === 'in') {
    dot.classList.add('active');
    statusText.textContent = 'Active In Studio — Working';
    btnIn.disabled = true;
    btnLunch.disabled = false;
    btnOut.disabled = false;
    lunchTxt.textContent = 'Take Lunch Break';

    document.getElementById('dash-status').textContent = 'In Studio';
    const b = document.getElementById('dash-status-badge');
    b.textContent = 'Present';
    b.className = 'stat-badge green';
    document.getElementById('dash-status-sub').textContent = `Checked in at ${fmt(att.checkInTime)}`;

    if (avatarStatusDot) avatarStatusDot.style.background = 'var(--emerald-400)';
    if (sidebarStatusText) sidebarStatusText.textContent = 'In Studio';
  } else if (uiAttStatus === 'lunch') {
    dot.classList.add('lunch');
    statusText.textContent = 'On Lunch Break';
    btnIn.disabled = true;
    btnLunch.disabled = false;
    btnOut.disabled = true;
    lunchTxt.textContent = 'Resume Work';

    document.getElementById('dash-status').textContent = 'Lunch Break';
    const b = document.getElementById('dash-status-badge');
    b.textContent = 'Break';
    b.className = 'stat-badge orange';
    document.getElementById('dash-status-sub').textContent = 'Break in progress';

    if (avatarStatusDot) avatarStatusDot.style.background = 'var(--amber-400)';
    if (sidebarStatusText) sidebarStatusText.textContent = 'Lunch';
  } else if (att.status === 'done') {
    dot.classList.add('out');
    statusText.textContent = 'Checked Out for Today';
    btnIn.disabled = true;
    btnLunch.disabled = true;
    btnOut.disabled = true;

    document.getElementById('dash-status').textContent = 'Checked Out';
    const b = document.getElementById('dash-status-badge');
    b.textContent = 'Done';
    b.className = 'stat-badge purple';
    document.getElementById('dash-status-sub').textContent = `Out at ${fmt(att.checkOutTime)}`;

    if (avatarStatusDot) avatarStatusDot.style.background = 'var(--violet-400)';
    if (sidebarStatusText) sidebarStatusText.textContent = 'Shift Done';

    showAttendanceSummary();
  } else if (att.status === 'absent' || (att.status === 'out' && new Date().getHours() >= 19)) {
    dot.className = 'radar-ping-dot out';
    statusText.textContent = 'Shift Ended - Marked Absent (7:00 PM Deadline Passed)';
    btnIn.disabled = true;
    btnLunch.disabled = true;
    btnOut.disabled = true;

    document.getElementById('dash-status').textContent = 'Marked Absent';
    const b = document.getElementById('dash-status-badge');
    b.textContent = 'Absent';
    b.className = 'stat-badge red';
    b.style.background = 'rgba(239,68,68,0.2)';
    b.style.color = '#fca5a5';
    b.style.border = '1px solid rgba(239,68,68,0.4)';
    document.getElementById('dash-status-sub').textContent = 'Did not punch check-in before 7:00 PM shift deadline';

    if (avatarStatusDot) avatarStatusDot.style.background = '#f87171';
    if (sidebarStatusText) sidebarStatusText.textContent = 'Absent';
  } else {
    dot.className = 'radar-ping-dot';
    statusText.textContent = 'Not Checked In Yet';
    btnIn.disabled = false;
    btnLunch.disabled = true;
    btnOut.disabled = true;

    document.getElementById('dash-status').textContent = 'Pending Punch In';
    const b = document.getElementById('dash-status-badge');
    b.textContent = 'Pending';
    b.className = 'stat-badge orange';
    b.style.background = '';
    b.style.color = '';
    b.style.border = '';
    document.getElementById('dash-status-sub').textContent = 'Shift active: Click to Punch In with photo';

    if (avatarStatusDot) avatarStatusDot.style.background = '#64748b';
    if (sidebarStatusText) sidebarStatusText.textContent = 'Offline';
  }

  const btnReset = document.getElementById('btn-reset-shift');
  if (btnReset) {
    btnReset.style.display = (att.status === 'done' || (STATE.employee && STATE.employee.isFounder)) ? 'inline-flex' : 'none';
  }
}

function evaluateAutoCheckout() {
  const att = STATE.attendance;
  if (!att || (att.status !== 'in' && att.status !== 'lunch')) return;

  const now = new Date();
  const checkInTime = Number(att.checkInTime) || 0;
  if (!checkInTime) return;

  const isToday = isSameCalendarDay(checkInTime, Date.now());
  const isPastDay = !isToday;

  // Manual Punch-Out Policy: Never auto-checkout today at 7:00 PM (supports overtime).
  // Only conclude & reset an unclosed shift from a previous calendar day.
  if (isPastDay) {
    console.log('🌅 Past calendar day unclosed shift concluded & reset for today');
    clearInterval(att.elapsedInterval);

    const shiftDate = new Date(checkInTime);
    const cutoff7PM = new Date(shiftDate.getFullYear(), shiftDate.getMonth(), shiftDate.getDate(), 19, 0, 0, 0).getTime();
    const effectiveCheckOut = Math.max(checkInTime, cutoff7PM);

    let lunchMs = 0;
    if (att.lunchStartTime && att.lunchEndTime) {
      lunchMs = Number(att.lunchEndTime) - Number(att.lunchStartTime);
    } else if (att.lunchStartTime) {
      lunchMs = Math.min(60 * 60 * 1000, effectiveCheckOut - Number(att.lunchStartTime));
    }
    const totalMs = Math.max(0, effectiveCheckOut - checkInTime - lunchMs);
    const durationStr = fmtDuration(totalMs);
    const shiftDateStr = fmtDate(checkInTime);

    att.status = 'out';
    att.checkInTime = null;
    att.lunchStartTime = null;
    att.lunchEndTime = null;
    att.checkOutTime = null;
    att.photoUrl = null;
    att.lateLunchReason = null;

    if (!att.log) att.log = [];
    const existing = att.log.find(l => l.date === shiftDateStr && (l.employeeId === STATE.employee?.id || l.employee_id === STATE.employee?.id));
    if (existing) {
      existing.checkOut = fmt(effectiveCheckOut);
      existing.status = 'done';
      existing.workHrs = durationStr;
      existing.effectiveHours = durationStr;
    } else {
      att.log.unshift({
        id: 'att-' + uid(),
        employeeId: STATE.employee?.id,
        employeeName: STATE.employee?.name,
        date: shiftDateStr,
        checkIn: fmt(checkInTime),
        lunch: lunchMs > 0 ? `${Math.round(lunchMs / 60000)}m` : 'None',
        checkOut: fmt(effectiveCheckOut),
        workHrs: durationStr,
        status: 'done',
        effectiveHours: durationStr
      });
    }

    save();
    if (typeof SupabaseData !== 'undefined') {
      SupabaseData.logAttendance({
        employeeId: STATE.employee?.id,
        employeeName: STATE.employee?.name,
        date: shiftDateStr,
        checkIn: checkInTime,
        lunchStart: att.lunchStartTime,
        lunchEnd: att.lunchEndTime,
        checkOut: effectiveCheckOut,
        effectiveHours: durationStr,
        status: 'done'
      });
    }
    syncAttendanceUI();
    renderAttLog();
  }
}

function resetTodayShift() {
  if (!confirm('Are you sure you want to reset today\'s attendance shift for testing? This will set state back to ready-to-punch-in.')) return;
  const todayDateStr = fmtDate(Date.now());
  const empId = STATE.employee?.id;
  const normEmpId = String(empId || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  clearInterval(STATE.attendance.elapsedInterval);
  STATE.attendance.status = 'out';
  STATE.attendance.checkInTime = null;
  STATE.attendance.lunchStartTime = null;
  STATE.attendance.lunchEndTime = null;
  STATE.attendance.checkOutTime = null;
  STATE.attendance.photoUrl = null;
  STATE.attendance.lateLunchReason = null;

  try {
    localStorage.removeItem(`da_att_${normEmpId}_${todayDateStr}`);
  } catch (e) { }

  if (Array.isArray(STATE.attendance.log)) {
    STATE.attendance.log = STATE.attendance.log.filter(l => !(l.date === todayDateStr && (l.employeeId === empId || l.employee_id === empId)));
  }

  save();

  if (window.sbClient && normEmpId) {
    const detId = `att_${normEmpId}_${todayDateStr.replace(/[^a-zA-Z0-9]/g, '_')}`;
    window.sbClient.from('attendance_logs').delete().eq('id', detId).then(() => {
      console.log('Today attendance log reset from Supabase');
      if (Array.isArray(window._adminAttLogs)) {
        window._adminAttLogs = window._adminAttLogs.filter(a => a.id !== detId);
      }
      renderAttLog();
      syncAttendanceUI();
      toast('Shift reset to Ready to Punch In!', 'success');
    });
  } else {
    renderAttLog();
    syncAttendanceUI();
    toast('Shift reset to Ready to Punch In!', 'success');
  }
}

function evaluateAutoAbsent() {
  const now = new Date();
  if (now.getDay() === 0 || now.getHours() < 19) return;
  if (!STATE.employee || !STATE.employee.id || !localStorage.getItem('da_logged_in_emp')) return;

  const todayDateStr = fmtDate(Date.now());
  const normEmpId = String(STATE.employee.id).toLowerCase().replace(/[^a-z0-9]/g, '');
  const hasCloudPresentToday = Array.isArray(window._adminAttLogs) && window._adminAttLogs.some(a =>
    a && String(a.employee_id || a.employeeId || '').toLowerCase().replace(/[^a-z0-9]/g, '') === normEmpId &&
    a.date === todayDateStr && (a.check_in || (a.status && a.status !== 'absent'))
  );
  if (hasCloudPresentToday) return;
  const hasCheckedInToday = STATE.attendance.checkInTime && (fmtDate(STATE.attendance.checkInTime) === todayDateStr);
  const hasLogToday = Array.isArray(STATE.attendance.log) && STATE.attendance.log.some(l => l.date === todayDateStr && (l.status === 'in' || l.status === 'lunch' || l.status === 'done' || l.status === 'Completed'));

  if (!hasCheckedInToday && !hasLogToday) {
    if (STATE.attendance.status === 'out' || !STATE.attendance.status || STATE.attendance.status === 'absent') {
      STATE.attendance.status = 'absent';
      if (!STATE.attendance.log) STATE.attendance.log = [];
      const alreadyAbsentLogged = STATE.attendance.log.some(l => l.date === todayDateStr && (l.status === 'Absent' || l.status === 'absent'));
      if (!alreadyAbsentLogged) {
        STATE.attendance.log.unshift({
          id: 'att-absent-' + uid(),
          employeeId: STATE.employee.id,
          employeeName: STATE.employee.name,
          date: todayDateStr,
          checkIn: '--:--',
          lunch: 'None',
          checkOut: '--:--',
          workHrs: '0h 0m',
          status: 'Absent',
          effectiveHours: '0h 0m',
          autoMarked: true,
        });
        save();
        if (typeof SupabaseData !== 'undefined') {
          SupabaseData.logAttendance({
            date: todayDateStr,
            checkIn: null,
            checkOut: null,
            effectiveHours: '0h 0m',
            status: 'absent'
          });
        }
        renderAttLog();
      }
    }
  }
}

function updateHoursRing(totalMs) {
  const targetMs = 8 * 3600 * 1000;
  const pct = Math.min(100, Math.round((totalMs / targetMs) * 100));
  const ring = document.getElementById('hours-ring-fill');
  if (ring) {
    ring.setAttribute('stroke-dasharray', `${pct}, 100`);
  }
  const ringTxt = document.getElementById('ring-center-txt');
  if (ringTxt) ringTxt.textContent = `${pct}%`;
}

function startAttElapsed() {
  clearInterval(STATE.attendance.elapsedInterval);
  const tick = () => {
    if (STATE.attendance.status === 'in' || STATE.attendance.status === 'lunch') {
      const now = Date.now();
      const checkIn = Number(STATE.attendance.checkInTime) || now;
      let total = now - checkIn;
      if (STATE.attendance.lunchStartTime && STATE.attendance.lunchEndTime) {
        total -= (Number(STATE.attendance.lunchEndTime) - Number(STATE.attendance.lunchStartTime));
      } else if (STATE.attendance.lunchStartTime) {
        total -= (now - Number(STATE.attendance.lunchStartTime));
      }
      if (total < 0) total = 0;
      const elText = fmtHHMMSS(total);
      const el1 = document.getElementById('att-elapsed');
      if (el1) el1.textContent = elText;
      const el2 = document.getElementById('dash-workhrs');
      if (el2) el2.textContent = fmtDuration(total);

      updateHoursRing(total);
    }
  };
  tick(); // Execute immediately so there is zero latency
  STATE.attendance.elapsedInterval = setInterval(tick, 1000);
}

// ========================
// CHECK-IN SELFIE & CAMERA VERIFICATION ENGINE (COMPRESSED + 30-DAY RETENTION)
// ========================
function compressImage(fileOrDataUrl, maxWidth = 640, quality = 0.65) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxWidth || height > maxWidth) {
        if (width > height) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        } else {
          width = Math.round((width * maxWidth) / height);
          height = maxWidth;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      // Clean compressed JPEG (average 25-45 KB)
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      resolve(dataUrl);
    };
    img.onerror = reject;

    if (typeof fileOrDataUrl === 'string') {
      img.src = fileOrDataUrl;
    } else {
      const reader = new FileReader();
      reader.onload = (e) => { img.src = e.target.result; };
      reader.onerror = reject;
      reader.readAsDataURL(fileOrDataUrl);
    }
  });
}

let _selfieCameraStream = null;
let _pendingSelfieDataUrl = null;

function openCheckInPhotoModal() {
  if (STATE.attendance && STATE.attendance.status === 'in') {
    toast('⚠️ You are already Checked In for today!', 'info');
    return;
  }
  if (STATE.attendance && STATE.attendance.status === 'done') {
    toast('⚠️ You have already concluded your shift for today!', 'info');
    return;
  }

  _pendingSelfieDataUrl = null;
  resetSelfieCapture();
  openModal('checkin-photo-modal');
  startCameraSelfie();
}

function cancelCheckInPhoto() {
  stopCameraStream();
  closeModal('checkin-photo-modal');
}

function resetSelfieCapture() {
  stopCameraStream();
  _pendingSelfieDataUrl = null;
  const prevBox = document.getElementById('selfie-preview-box');
  const streamBox = document.getElementById('camera-stream-box');
  const phBox = document.getElementById('selfie-placeholder-box');
  const confirmBtn = document.getElementById('btn-confirm-checkin-photo');
  const fileInput = document.getElementById('selfie-file-input');

  if (prevBox) prevBox.style.display = 'none';
  if (streamBox) streamBox.style.display = 'none';
  if (phBox) phBox.style.display = 'block';
  if (confirmBtn) confirmBtn.disabled = true;
  if (fileInput) fileInput.value = '';
}

async function startCameraSelfie() {
  resetSelfieCapture();
  const streamBox = document.getElementById('camera-stream-box');
  const phBox = document.getElementById('selfie-placeholder-box');
  const video = document.getElementById('selfie-video');

  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('📷 Camera not supported on this device. Please upload a picture.', 'error');
      triggerSelfieFileUpload();
      return;
    }

    _selfieCameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false
    });

    if (video) {
      video.srcObject = _selfieCameraStream;
      await video.play();
    }
    if (phBox) phBox.style.display = 'none';
    if (streamBox) streamBox.style.display = 'block';
  } catch (err) {
    console.warn('Camera access denied or unavailable:', err);
    toast('📷 Camera access denied or unavailable. Please upload a picture instead.', 'info');
    stopCameraStream();
    triggerSelfieFileUpload();
  }
}

function stopCameraStream() {
  if (_selfieCameraStream) {
    _selfieCameraStream.getTracks().forEach(t => t.stop());
    _selfieCameraStream = null;
  }
  const video = document.getElementById('selfie-video');
  if (video) video.srcObject = null;
  const streamBox = document.getElementById('camera-stream-box');
  if (streamBox) streamBox.style.display = 'none';
}

async function snapCameraPhoto() {
  const video = document.getElementById('selfie-video');
  if (!video || !video.videoWidth) {
    toast('⚠️ Camera stream not ready yet. Please wait a second.', 'error');
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const rawData = canvas.toDataURL('image/jpeg', 0.9);

  try {
    const compressed = await compressImage(rawData, 480, 0.55);
    _pendingSelfieDataUrl = compressed;
    stopCameraStream();
    displaySelfiePreview(compressed);
  } catch (err) {
    console.error('Photo compression error:', err);
    toast('Error processing photo', 'error');
  }
}

function triggerSelfieFileUpload() {
  stopCameraStream();
  const fileInput = document.getElementById('selfie-file-input');
  if (fileInput) fileInput.click();
}

async function handleSelfieFileInput(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;

  try {
    toast('⚡ Compressing image for Supabase storage...', 'info');
    const compressed = await compressImage(file, 640, 0.65);
    _pendingSelfieDataUrl = compressed;
    displaySelfiePreview(compressed);
  } catch (err) {
    console.error('File compression error:', err);
    toast('❌ Error compressing photo. Try another image.', 'error');
  }
}

function displaySelfiePreview(dataUrl) {
  const phBox = document.getElementById('selfie-placeholder-box');
  const streamBox = document.getElementById('camera-stream-box');
  const prevBox = document.getElementById('selfie-preview-box');
  const prevImg = document.getElementById('selfie-preview-img');
  const sizePill = document.getElementById('selfie-size-pill');
  const confirmBtn = document.getElementById('btn-confirm-checkin-photo');

  if (phBox) phBox.style.display = 'none';
  if (streamBox) streamBox.style.display = 'none';
  if (prevImg) prevImg.src = dataUrl;
  if (prevBox) prevBox.style.display = 'block';

  const kb = Math.round((dataUrl.length * 0.75) / 1024);
  if (sizePill) sizePill.textContent = `(~${kb} KB)`;
  if (confirmBtn) confirmBtn.disabled = false;
  toast('✅ Photo verified & ready for Check In!', 'success');
}

async function confirmCheckInWithPhoto() {
  if (!_pendingSelfieDataUrl) {
    toast('⚠️ Please take a selfie or upload a photo to verify your check-in!', 'error');
    return;
  }
  const photo = _pendingSelfieDataUrl;
  const confirmBtn = document.getElementById('btn-confirm-checkin-photo');
  if (confirmBtn) {
    confirmBtn.disabled = true;
    confirmBtn.textContent = '⏳ Syncing to Cloud...';
  }
  try {
    await doCheckIn(photo);
  } finally {
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = '✓ Confirm & Punch In';
    }
    cancelCheckInPhoto();
  }
}

async function doCheckIn(photoUrl) {
  const now = Date.now();
  STATE.attendance.status = 'in';
  STATE.attendance.checkInTime = now;
  STATE.attendance.lunchStartTime = null;
  STATE.attendance.lunchEndTime = null;
  STATE.attendance.checkOutTime = null;
  STATE.attendance.photoUrl = photoUrl || null;

  const todayDateStr = fmtDate(now);
  if (!STATE.attendance.log) STATE.attendance.log = [];
  const existingLog = (STATE.attendance.log || []).find(l => l.date === todayDateStr && (l.employeeId === STATE.employee.id || l.employee_id === STATE.employee.id));
  if (existingLog) {
    existingLog.checkIn = now;
    existingLog.status = 'in';
    existingLog.lunch = existingLog.lunch || 'None';
    existingLog.checkOut = existingLog.checkOut || '--:--';
    existingLog.workHrs = existingLog.workHrs || 'Working live';
    if (photoUrl) existingLog.photoUrl = photoUrl;
  } else {
    STATE.attendance.log.unshift({
      id: 'att-' + uid(),
      employeeId: STATE.employee.id,
      employeeName: STATE.employee.name,
      date: todayDateStr,
      checkIn: now,
      lunch: 'None',
      checkOut: '--:--',
      workHrs: 'Working live',
      status: 'in',
      photoUrl: photoUrl || null,
      effectiveHours: '0h 0m'
    });
  }

  syncAttendanceUI();
  startAttElapsed();
  const dNow = new Date(now);
  const isLateCheckIn = (dNow.getHours() + dNow.getMinutes() / 60) > 10.5;
  if (isLateCheckIn) {
    addActivity(`Checked In (Late: after 10:30 AM) with verified photo at ${fmt(now)}`, 'orange');
  } else {
    addActivity(`Checked In on-time with verified photo at ${fmt(now)}`, 'green');
  }
  triggerConfetti();
  save();

  if (typeof SupabaseData !== 'undefined') {
    const synced = await SupabaseData.logAttendance({
      employeeId: STATE.employee.id,
      employee_id: STATE.employee.id,
      employeeName: STATE.employee.name,
      employee_name: STATE.employee.name,
      date: todayDateStr,
      checkIn: now,
      status: 'in',
      photoUrl: photoUrl || null
    });
    if (synced) {
      toast('📸 Check-In Verified & Cloud Synced! Have a powerhouse session.', 'success');
    }
  } else {
    toast('📸 Check-In Verified with Photo! Have a powerhouse session.', 'success');
  }
}

function doLunch() {
  const now = new Date();
  const nowMs = now.getTime();
  const currentHour = now.getHours();
  const currentMinsOfDay = currentHour * 60 + now.getMinutes();
  const isPost301PM = currentMinsOfDay >= (15 * 60 + 1); // 3:01 PM onwards
  const isCurrentlyOnLunch = STATE.attendance.status === 'lunch' || Boolean(STATE.attendance.lunchStartTime && !STATE.attendance.lunchEndTime);

  if (!isCurrentlyOnLunch && STATE.attendance.status === 'in') {
    // 1. Before 2:00 PM (14:00) -> Prompt Early Lunch Protocol Modal
    if (currentHour < 14) {
      openLunchProtocolModal('early_start');
      return;
    }
    // 2. At or after 3:01 PM (15:01) -> Prompt Late Lunch Protocol Modal
    if (isPost301PM) {
      openLunchProtocolModal('late_start');
      return;
    }
    // 3. Normal Window (2:00 PM - 3:00 PM) -> Start Lunch directly
    startLunch(nowMs, null);
  } else if (isCurrentlyOnLunch) {
    // If lunch ends at or after 3:01 PM (15:01), prompt Late Resumption Protocol Modal
    if (isPost301PM) {
      openLunchProtocolModal('late_end');
      return;
    }
    // Concluded by 3:00 PM -> Finish Lunch directly
    finishLunch(nowMs, null);
  }
}

function doCheckOut() {
  if (!confirm('Are you ready to Punch Out and conclude today’s session?')) return;
  const now = Date.now();
  STATE.attendance.status = 'done';
  STATE.attendance.checkOutTime = now;
  clearInterval(STATE.attendance.elapsedInterval);

  let totalMs = now - STATE.attendance.checkInTime;
  let lunchMs = 0;
  if (STATE.attendance.lunchStartTime) {
    const lend = STATE.attendance.lunchEndTime || now;
    lunchMs = Math.max(0, lend - STATE.attendance.lunchStartTime);
    totalMs -= lunchMs;
  }
  if (totalMs < 0) totalMs = 0;

  let lunchDurationStr = 'None';
  if (lunchMs > 0) {
    const totalMins = Math.round(lunchMs / 60000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    lunchDurationStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }

  STATE.attendance.log.unshift({
    date: fmtDate(now),
    checkIn: fmt(STATE.attendance.checkInTime),
    lunch: lunchDurationStr,
    lunchStart: STATE.attendance.lunchStartTime,
    lunchEnd: STATE.attendance.lunchEndTime || now,
    lateLunchReason: STATE.attendance.lateLunchReason || null,
    checkOut: fmt(now),
    workHrs: fmtDuration(totalMs),
    status: 'done', // Rendered as Present
  });

  syncAttendanceUI();
  renderAttLog();
  updateHoursRing(totalMs);
  triggerConfetti();
  addActivity(`Checked Out at ${fmt(now)} — Completed ${fmtDuration(totalMs)}`, 'purple');
  toast(`Checked Out! Outstanding work: ${fmtDuration(totalMs)} total.`, 'success');
  save();
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.logAttendance({
      employeeId: STATE.employee.id,
      employee_id: STATE.employee.id,
      employeeName: STATE.employee.name,
      employee_name: STATE.employee.name,
      date: fmtDate(now),
      checkIn: STATE.attendance.checkInTime,
      lunchStart: STATE.attendance.lunchStartTime,
      lunchEnd: STATE.attendance.lunchEndTime || now,
      checkOut: now,
      effectiveHours: fmtDuration(totalMs),
      lateLunchReason: STATE.attendance.lateLunchReason,
      status: 'done'
    });
  }
}

function showAttendanceSummary() {
  const sumEl = document.getElementById('att-summary');
  if (!sumEl) return;
  sumEl.style.display = 'flex';

  const inTime = STATE.attendance.checkInTime;
  const outTime = STATE.attendance.checkOutTime || Date.now();
  let total = outTime - inTime;
  let lunch = 0;
  if (STATE.attendance.lunchStartTime) {
    const lend = STATE.attendance.lunchEndTime || outTime;
    lunch = Math.max(0, lend - STATE.attendance.lunchStartTime);
    total -= lunch;
  }
  const totalMins = Math.round(lunch / 60000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  const lunchStr = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;

  document.getElementById('att-total-work').textContent = fmtDuration(total);
  document.getElementById('att-lunch-dur').textContent = lunchStr;
}

function renderAttLog() {
  const tbody = document.getElementById('att-log-body');
  if (!tbody) return;

  const currentEmpId = String(STATE.employee?.id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const currentEmpName = String(STATE.employee?.name || '').toLowerCase().trim();
  const allLogs = Array.isArray(STATE.attendance.log) ? STATE.attendance.log : [];

  // Filter for current employee so records are personal & accurate
  const myLogs = currentEmpId
    ? allLogs.filter(r => {
      const rId = String(r.employeeId || r.employee_id || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const rName = String(r.employeeName || r.employee_name || '').toLowerCase().trim();
      return !rId || rId === currentEmpId || (currentEmpName && rName === currentEmpName);
    })
    : allLogs;

  // Clean attendance register for THIS MONTH (Day 1 to today)
  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const currentDate = today.getDate(); // e.g. 5 on Nov 5
  const historyList = [];
  let presentDaysCount = 0;
  let absentDaysCount = 0;

  for (let day = currentDate; day >= 1; day--) {
    const d = new Date(currentYear, currentMonth, day);
    const dayTs = d.getTime();
    const dateStr = fmtDate(dayTs);
    const dayOfWeek = d.getDay(); // 0 is Sunday
    const isToday = (day === currentDate);

    // Look for logged entry
    const matchedLog = myLogs.find(l => {
      if (l.date && l.date === dateStr) return true;
      if (l.date && isSameCalendarDay(l.date, dayTs)) return true;
      const lTime = Number(l.checkIn || l.check_in) || (l.created_at ? new Date(l.created_at).getTime() : 0);
      if (lTime > 0 && isSameCalendarDay(lTime, dayTs)) return true;
      return false;
    });

    if (isToday) {
      const liveCheckIn = STATE.attendance?.checkInTime || (matchedLog && (matchedLog.checkIn || matchedLog.check_in));
      const liveStatus = STATE.attendance?.status || (matchedLog && matchedLog.status);
      const isLiveActive = (liveStatus === 'in' || liveStatus === 'lunch' || liveStatus === 'done' || (liveCheckIn && liveStatus !== 'absent'));

      if (isLiveActive) {
        presentDaysCount++;
        historyList.push({
          id: matchedLog?.id || ('att-today-' + (STATE.employee?.id || 'emp')),
          date: dateStr,
          employeeId: STATE.employee?.id || matchedLog?.employeeId,
          employeeName: STATE.employee?.name || matchedLog?.employeeName,
          checkIn: liveCheckIn || dayTs,
          lunch: (liveStatus === 'lunch') ? 'Ongoing' : (matchedLog?.lunch || (STATE.attendance?.lunchStartTime ? 'Taken' : 'None')),
          lunchDuration: matchedLog?.lunchDuration || matchedLog?.lunch_duration || '0m',
          lunchStart: STATE.attendance?.lunchStartTime || matchedLog?.lunchStart,
          lunchEnd: STATE.attendance?.lunchEndTime || matchedLog?.lunchEnd,
          projectsWorked: matchedLog?.projectsWorked || matchedLog?.projects_worked || [],
          checkOut: (liveStatus === 'done') ? (STATE.attendance?.checkOutTime || matchedLog?.checkOut || '--:--') : '--:--',
          workHrs: (liveStatus === 'done') ? (STATE.attendance?.effectiveHours || matchedLog?.effectiveHours || 'Done') : 'Working live',
          effectiveHours: (liveStatus === 'done') ? (STATE.attendance?.effectiveHours || matchedLog?.effectiveHours || 'Done') : 'Working live',
          status: liveStatus === 'done' ? 'done' : 'in',
          photoUrl: STATE.attendance?.photoUrl || matchedLog?.photoUrl || matchedLog?.photo_url || null,
          isLate: matchedLog?.isLate || matchedLog?.is_late,
          lateLunchReason: STATE.attendance?.lateLunchReason || matchedLog?.lateLunchReason || matchedLog?.late_lunch_reason || null
        });
        continue;
      } else if (new Date().getHours() >= 19) {
        // Shift deadline (7:00 PM) passed without punch in -> Marked Absent!
        absentDaysCount++;
        historyList.push({
          date: dateStr,
          employeeId: STATE.employee?.id,
          employeeName: STATE.employee?.name,
          checkIn: '--:--',
          lunch: 'None',
          lunchDuration: '0m',
          projectsWorked: [],
          checkOut: '--:--',
          workHrs: '0h 0m',
          effectiveHours: '0h 0m',
          status: 'absent'
        });
        continue;
      } else {
        // Shift ongoing today, pending punch-in
        historyList.push({
          date: dateStr,
          employeeId: STATE.employee?.id,
          employeeName: STATE.employee?.name,
          checkIn: '--:--',
          lunch: 'None',
          lunchDuration: '0m',
          projectsWorked: [],
          checkOut: '--:--',
          workHrs: 'Pending',
          effectiveHours: 'Pending',
          status: 'pending'
        });
        continue;
      }
    }

    if (matchedLog) {
      const rawSt = String(matchedLog.status || '').toLowerCase();
      if (rawSt === 'absent') {
        absentDaysCount++;
      } else if (rawSt !== 'off') {
        presentDaysCount++;
      }
      historyList.push(matchedLog);
    } else {
      // Past day without logged attendance (only auto-absent from Monday, 07 Dec 2026 live launch onwards)
      const crmLiveStartTs = new Date(2026, 11, 7).getTime();
      if (dayOfWeek === 0) {
        // Sunday: Weekly Off
        historyList.push({
          date: dateStr,
          employeeId: STATE.employee?.id,
          employeeName: STATE.employee?.name,
          checkIn: '--:--',
          lunch: 'None',
          lunchDuration: '0m',
          projectsWorked: [],
          checkOut: '--:--',
          workHrs: 'Off',
          effectiveHours: 'Off',
          status: 'off'
        });
      } else if (dayTs >= crmLiveStartTs) {
        // Past working day without punch in -> ABSENT!
        absentDaysCount++;
        historyList.push({
          date: dateStr,
          employeeId: STATE.employee?.id,
          employeeName: STATE.employee?.name,
          checkIn: '--:--',
          lunch: 'None',
          lunchDuration: '0m',
          projectsWorked: [],
          checkOut: '--:--',
          workHrs: '0h 0m',
          effectiveHours: '0h 0m',
          status: 'absent'
        });
      }
    }
  }

  // Update summary pill badges in UI if elements exist
  const presPill = document.getElementById('att-pill-present-count');
  if (presPill) presPill.textContent = "Present: " + presentDaysCount + " Days";
  const absPill = document.getElementById('att-pill-absent-count');
  if (absPill) absPill.textContent = "Absent: " + absentDaysCount + " Days";

  tbody.innerHTML = historyList.map(r => {
    const rawCI = r.checkIn || r.check_in;
    let checkInStr = "--:--";
    if (rawCI) {
      if (typeof rawCI === "number") {
        checkInStr = fmt(rawCI);
      } else if (typeof rawCI === "string") {
        if (/^\d+$/.test(rawCI.trim())) {
          checkInStr = fmt(Number(rawCI.trim()));
        } else {
          checkInStr = rawCI;
        }
      }
    }

    let lateCheckInBadge = "";
    const ciVal = (typeof rawCI === "string" && /^\d+$/.test(rawCI.trim())) ? Number(rawCI.trim()) : rawCI;
    const isLateFlag = r.isLate || r.is_late;
    if (typeof ciVal === "number" && ciVal > 0) {
      const ciD = new Date(ciVal);
      if (!isNaN(ciD.getTime()) && (ciD.getHours() + ciD.getMinutes() / 60) > 10.5) {
        const mins = Math.round(((ciD.getHours() + ciD.getMinutes() / 60) - 10.5) * 60);
        lateCheckInBadge = '<span style="font-size:10px;color:#f59e0b;font-weight:700;margin-left:4px;background:rgba(245,158,11,0.15);padding:2px 6px;border-radius:4px" title="Check-in after 10:30 AM official shift start">&#9200; Late (+' + mins + 'm)</span>';
      }
    } else if (isLateFlag) {
      lateCheckInBadge = '<span style="font-size:10px;color:#f59e0b;font-weight:700;margin-left:4px;background:rgba(245,158,11,0.15);padding:2px 6px;border-radius:4px" title="Late Check-In">&#9200; Late</span>';
    }

    const rawCO = r.checkOut || r.check_out;
    let checkOutStr = "--:--";
    if (rawCO) {
      if (typeof rawCO === "number") {
        checkOutStr = fmt(rawCO);
      } else if (typeof rawCO === "string") {
        if (/^\d+$/.test(rawCO.trim())) {
          checkOutStr = fmt(Number(rawCO.trim()));
        } else {
          checkOutStr = rawCO;
        }
      }
    }

    // Format lunch duration in hours and minutes
    const lunchDurFormatted = formatLunchDurationDisplay(r.lunch || r.lunchDuration, r.lunchStart || r.lunchStartTime, r.lunchEnd || r.lunchEndTime, r.status);
    const reasonText = r.lateLunchReason || r.late_lunch_reason || '';
    const isLunchLateFlag = r.isLunchLate || r.is_lunch_late;

    // Projects worked summary on this day
    let projectsHtml = '<span style="color:#64748b">—</span>';
    const projList = Array.isArray(r.projectsWorked) && r.projectsWorked.length > 0
      ? r.projectsWorked
      : (Array.isArray(r.projects_worked) && r.projects_worked.length > 0 ? r.projects_worked : null);

    if (projList && projList.length > 0) {
      projectsHtml = '<div style="font-size:11.5px">' +
        '<strong style="color:#a78bfa">' + projList.length + ' Project' + (projList.length > 1 ? 's' : '') + ':</strong> ' +
        '<span style="color:#cbd5e1">' + projList.map(p => (typeof p === 'object' ? (p.name + ' (' + (p.durationStr || 'tracked') + ')') : p)).join(', ') + '</span>' +
        '</div>';
    } else if (r.tasksSummary || r.tasks_summary) {
      projectsHtml = '<span style="font-size:11.5px;color:#cbd5e1">' + (r.tasksSummary || r.tasks_summary) + '</span>';
    }

    const rawStatus = String(r.status || '').toLowerCase();
    let statusBadge = '';
    let workHrsBadge = '';

    if (rawStatus === 'absent') {
      statusBadge = '<span class="stat-badge red" style="background:rgba(239,68,68,0.2);color:#fca5a5;border:1px solid rgba(239,68,68,0.4);font-weight:700">Absent</span>';
      workHrsBadge = '<span class="stat-badge red" style="background:rgba(239,68,68,0.15);color:#fca5a5">0h 0m</span>';
    } else if (rawStatus === 'off') {
      statusBadge = '<span class="stat-badge" style="background:rgba(59,130,246,0.15);color:#93c5fd;border:1px solid rgba(59,130,246,0.3)">Weekly Off</span>';
      workHrsBadge = '<span class="stat-badge" style="background:rgba(255,255,255,0.05);color:#94a3b8">Sunday Off</span>';
    } else if (rawStatus === 'pending') {
      statusBadge = '<span class="stat-badge orange" style="background:rgba(245,158,11,0.15);color:#fcd34d;border:1px solid rgba(245,158,11,0.3)">Shift In Progress</span>';
      workHrsBadge = '<span class="stat-badge orange">Pending</span>';
    } else {
      statusBadge = '<span class="stat-badge green" style="background:rgba(16,185,129,0.15);color:#6ee7b7;border:1px solid rgba(16,185,129,0.3);font-weight:700">Present</span>';
      const workHrsStr = (r.workHrs && r.workHrs !== 'undefined') ? r.workHrs : (r.effectiveHours && r.effectiveHours !== 'undefined' ? r.effectiveHours : (r.status === 'in' ? 'Working live' : '0h 0m'));
      workHrsBadge = '<span class="stat-badge purple">' + workHrsStr + '</span>';
    }

    return '<tr>' +
      '<td data-label="Date"><strong>' + (r.date || fmtDate(Date.now())) + '</strong></td>' +
      '<td data-label="Check In">' +
      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">' +
      '<strong>' + checkInStr + '</strong>' + lateCheckInBadge +
      (r.photoUrl ? ' <span title="Selfie photo verified" style="cursor:pointer;font-size:12px">📷</span>' : '') +
      '</div>' +
      '</td>' +
      '<td data-label="Lunch Time">' +
      '<div style="display:inline-flex;align-items:center;gap:4px">' +
      '<strong style="color:#fcd34d">' + lunchDurFormatted + '</strong>' +
      (isLunchLateFlag ? ' <span style="font-size:9.5px;color:#f59e0b;font-weight:700;background:rgba(245,158,11,0.15);padding:1px 5px;border-radius:4px" title="Exceeded 60m or outside schedule">&#9200; Late Lunch</span>' : '') +
      '</div>' +
      (reasonText ? '<div style="font-size:10px;color:var(--amber-400);margin-top:2px" title="Protocol Justification: ' + reasonText + '">&#9200; ' + reasonText + '</div>' : '') +
      '</td>' +
      '<td data-label="Projects Worked">' + projectsHtml + '</td>' +
      '<td data-label="Check Out"><span>' + checkOutStr + '</span></td>' +
      '<td data-label="Effective Hours">' + workHrsBadge + '</td>' +
      '<td data-label="Status">' + statusBadge + '</td>' +
      '</tr>';
  }).join('');
}
function clearAttLog() {
  toast('Attendance records are permanent agency logs. Only Admin can clear attendance history.', 'warning');
}

// ========================
// PROJECTS & ROLE DELEGATION
// ========================
function renderProjectAssignOptions(existingAssigned = []) {
  const container = document.getElementById('assign-options');
  if (!container) return;

  const isMgr = isManagerRole();

  // If NOT a manager / owner (e.g. Video Editor, Graphic Designer, SEO, etc.)
  // Strictly hide all team member names and lock assignment to SELF!
  if (!isMgr) {
    const currentName = STATE.employee?.name || 'Specialist';
    const currentRole = STATE.employee?.role || 'Specialist';
    const currentId = STATE.employee?.id || 'emp001';

    container.innerHTML = `
      <div style="background:rgba(59,130,246,0.12);border:1px solid rgba(59,130,246,0.3);border-radius:10px;padding:12px 14px;display:flex;align-items:flex-start;gap:10px">
        <span style="font-size:18px;line-height:1">🔒</span>
        <div>
          <div style="font-weight:700;color:#fff;font-size:13px;margin-bottom:3px">
            Assigned strictly to: ${currentName} (${currentRole})
          </div>
          <div style="font-size:11.5px;color:#94a3b8;line-height:1.4">
            Personal workflow task. Deliverables delegation across other team specialists is reserved exclusively for Agency Owner &amp; Social Media Manager.
          </div>
        </div>
      </div>
      <div id="assign-chips-wrap" style="display:none">
        <button type="button" class="assign-chip selected" data-name="${currentName}" data-id="${currentId}"></button>
      </div>
    `;
    return;
  }

  // MANAGER / OWNER VIEW: Full agency delegation roster with single-specialist selection
  const staff = (STATE.team || []);

  // Single selected assignee resolution
  let currentTarget = '';
  if (Array.isArray(existingAssigned) && existingAssigned.length > 0) {
    currentTarget = existingAssigned[0];
  } else if (typeof existingAssigned === 'string' && existingAssigned) {
    currentTarget = existingAssigned;
  }

  // All team members as selectable employee options
  const employeeOptions = [];

  // Current user option
  employeeOptions.push({
    id: STATE.employee?.id || 'emp000',
    name: STATE.employee?.name || 'Amaan Khan',
    role: STATE.employee?.role || 'Admin',
    label: `👑 ${STATE.employee?.name || 'Amaan Khan'} (You • ${STATE.employee?.id || 'emp000'})`
  });

  // Other team members
  staff.forEach(t => {
    const isSame = (t.name === STATE.employee?.name || (t.id && STATE.employee?.id && t.id.toLowerCase() === STATE.employee.id.toLowerCase()));
    if (!isSame) {
      const roleText = t.role || (Array.isArray(t.domains) ? t.domains.join(', ') : 'Staff Specialist');
      employeeOptions.push({
        id: t.id || 'staff',
        name: t.name,
        role: roleText,
        label: `👤 ${t.name} (${t.id || 'staff'} • ${roleText})`
      });
    }
  });

  // Match existing or default to first/specified
  let matchedEmp = employeeOptions.find(opt =>
    currentTarget && (
      opt.name.toLowerCase() === currentTarget.toLowerCase() ||
      opt.id.toLowerCase() === currentTarget.toLowerCase() ||
      currentTarget.toLowerCase().includes(opt.name.toLowerCase())
    )
  );

  if (!matchedEmp && employeeOptions.length > 0) {
    matchedEmp = employeeOptions[0];
  }

  const selectedName = matchedEmp ? matchedEmp.name : '';

  container.innerHTML = `
    <div style="width:100%;margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px">
      <span class="assign-manager-badge" style="background:rgba(139,92,246,0.15);color:#c4b5fd;border:1px solid rgba(139,92,246,0.3);padding:6px 10px;border-radius:6px;font-size:11.5px;font-weight:600">
        👑 Agency Delegation Active: Select 1 Specialist to assign this Deliverable
      </span>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:8px" id="assign-chips-wrap">
      ${employeeOptions.map(opt => {
    const isSelected = (opt.name === selectedName);
    return `
          <button type="button" class="assign-chip ${isSelected ? 'selected' : ''}" data-name="${opt.name}" data-id="${opt.id}" onclick="selectSingleProjectAssignee(this)">
            <span class="assign-radio-dot" style="display:inline-block;width:10px;height:10px;border-radius:50%;border:2px solid ${isSelected ? '#c084fc' : '#64748b'};background:${isSelected ? '#a855f7' : 'transparent'};margin-right:6px;flex-shrink:0"></span>
            <span>${opt.label}</span>
          </button>
        `;
  }).join('')}
    </div>
  `;
}

function selectSingleProjectAssignee(btn) {
  if (!btn) return;
  const wrap = document.getElementById('assign-chips-wrap');
  if (wrap) {
    wrap.querySelectorAll('.assign-chip').forEach(b => {
      b.classList.remove('selected');
      const dot = b.querySelector('.assign-radio-dot');
      if (dot) {
        dot.style.borderColor = '#64748b';
        dot.style.background = 'transparent';
      }
    });
  }
  btn.classList.add('selected');
  const dot = btn.querySelector('.assign-radio-dot');
  if (dot) {
    dot.style.borderColor = '#c084fc';
    dot.style.background = '#a855f7';
  }
}

function openProjectModal(id) {
  STATE.editingProjectId = id || null;
  const isMgr = isManagerRole();
  const title = document.getElementById('proj-modal-title');
  const tag = document.querySelector('#project-modal .modal-tag');
  const saveBtn = document.querySelector('#project-modal .modal-footer .btn-primary');

  if (title) {
    if (id) {
      title.textContent = isMgr ? 'Edit Deliverable' : 'Edit Self-Task';
    } else {
      title.textContent = isMgr ? 'Create New Deliverable' : 'Create Self-Task';
    }
  }
  if (tag) {
    tag.textContent = isMgr ? 'DELIVERABLE' : 'SELF TASK';
  }
  if (saveBtn) {
    saveBtn.textContent = isMgr ? (id ? 'Update Deliverable' : 'Save & Assign Deliverable') : (id ? 'Update Task' : 'Save My Task');
  }

  if (id) {
    const p = STATE.projects.find(x => x.id === id);
    if (p) {
      document.getElementById('proj-name').value = p.name || '';
      document.getElementById('proj-client').value = p.client || '';
      document.getElementById('proj-priority').value = p.priority || 'Medium';
      document.getElementById('proj-service').value = p.service || 'Video Editing';
      document.getElementById('proj-deadline').value = p.deadline || '';
      document.getElementById('proj-desc').value = p.desc || '';
      renderProjectAssignOptions(p.assigned || []);
    }
  } else {
    document.getElementById('proj-name').value = '';
    document.getElementById('proj-client').value = '';
    document.getElementById('proj-priority').value = 'Medium';
    document.getElementById('proj-service').value = STATE.employee?.role || 'Video Editing';
    document.getElementById('proj-deadline').value = '';
    document.getElementById('proj-desc').value = '';
    renderProjectAssignOptions([STATE.employee?.name || 'Amaan Khan']);
  }
  openModal('project-modal');
}

function saveProject() {
  const isMgr = isManagerRole();
  const name = (document.getElementById('proj-name')?.value || '').trim();
  if (!name) { toast('⚠️ Project / Task title is required', 'error'); return; }

  // Assignee resolution
  let assignedName = STATE.employee ? STATE.employee.name : 'Amaan Khan';
  let assignedId = STATE.employee ? STATE.employee.id : 'emp000';

  if (isMgr) {
    const activeChip = document.querySelector('#assign-chips-wrap .assign-chip.selected') || document.querySelector('#assign-options .assign-chip.selected');
    if (activeChip) {
      assignedName = activeChip.getAttribute('data-name') || assignedName;
      assignedId = activeChip.getAttribute('data-id') || assignedId;
    }
  } else {
    // Non-managers are strictly self-assigned
    assignedName = STATE.employee ? STATE.employee.name : 'Specialist';
    assignedId = STATE.employee ? STATE.employee.id : 'emp001';
  }

  const assigned = [assignedName];
  if (assignedId && !assigned.includes(assignedId)) {
    assigned.push(assignedId);
  }

  const client = (document.getElementById('proj-client')?.value || '').trim() || 'Internal Agency';
  const service = document.getElementById('proj-service')?.value || (STATE.employee?.role || 'Video Editing');
  const priority = document.getElementById('proj-priority')?.value || 'Medium';
  const deadline = (document.getElementById('proj-deadline')?.value || '').trim();
  if (!deadline) {
    toast('⚠️ Delivery Deadline Date is compulsory! Please select a project delivery deadline.', 'error');
    document.getElementById('proj-deadline')?.focus();
    return;
  }
  const desc = (document.getElementById('proj-desc')?.value || '').trim();

  // If created as a self-task by specialist, status starts as 'In Progress' ready to execute; if delegated by manager, 'Assigned'
  const initialStatus = isMgr ? 'Assigned' : 'In Progress';

  const project = {
    id: STATE.editingProjectId || ('p-' + uid()),
    name,
    client,
    priority,
    service,
    serviceDomain: service,
    deadline,
    desc,
    assigned,
    assignedTo: assigned.join(', '),
    status: initialStatus,
    progress: isMgr ? 0 : 25,
    totalTimeSpent: 0,
    sessions: [],
    createdBy: STATE.employee?.name || 'Amaan Khan',
    creatorId: STATE.employee?.id || 'emp000',
    createdAt: Date.now(),
  };

  if (STATE.editingProjectId) {
    const idx = STATE.projects.findIndex(x => x.id === STATE.editingProjectId);
    if (idx !== -1) {
      project.status = STATE.projects[idx].status;
      project.progress = STATE.projects[idx].progress || 50;
      project.createdAt = STATE.projects[idx].createdAt;
      project.totalTimeSpent = STATE.projects[idx].totalTimeSpent || 0;
      project.sessions = STATE.projects[idx].sessions || [];
      project.createdBy = STATE.projects[idx].createdBy || project.createdBy;
      project.creatorId = STATE.projects[idx].creatorId || project.creatorId;
      STATE.projects[idx] = project;
    }
    toast(isMgr ? 'Deliverable updated!' : 'Task updated!', 'success');
  } else {
    STATE.projects.unshift(project);
    addActivity(`Project created: "${name}" (${isMgr ? 'Delegated to ' + assigned.join(', ') : 'Self-task by ' + (STATE.employee?.name || 'Specialist')})`, 'blue');
    triggerConfetti();
    toast(isMgr ? `Deliverable assigned to ${assigned.join(', ')}! 🚀` : `Self-task "${name}" created! Ready to execute. 🚀`, 'success');
  }

  updateDashCounts();
  renderProjects();
  populateTimerSelect();
  closeModal('project-modal');
  save();
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.upsertProject(project);
  }
}

function isProjectOverdue(p) {
  if (!p || !p.deadline) return false;
  const s = String(p.status || '').toLowerCase();
  if (s === 'completed' || s === 'delivered' || s === 'done' || s === 'cancelled') {
    return false;
  }
  const dlStr = String(p.deadline).trim();
  if (!dlStr) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let dlDate = null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dlStr)) {
    const parts = dlStr.split('-');
    dlDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  } else {
    dlDate = new Date(dlStr);
  }
  if (!dlDate || isNaN(dlDate.getTime())) return false;
  dlDate.setHours(0, 0, 0, 0);

  // Overdue strictly if the deadline day has PASSED (< today's date)
  return dlDate.getTime() < today.getTime();
}
window.isProjectOverdue = isProjectOverdue;

let _activeFilter = 'all';
function filterProjects(filter, el) {
  _activeFilter = filter;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  renderProjects();
}

function renderProjects() {
  const grid = document.getElementById('projects-grid');
  if (!grid) return;

  const search = (document.getElementById('proj-search')?.value || '').toLowerCase();
  const isMgr = isManagerRole();

  let list = STATE.projects || [];

  if (_activeFilter === 'my') {
    list = list.filter(p => isProjectAssignedTo(p, STATE.employee));
  } else if (_activeFilter !== 'all') {
    list = list.filter(p => {
      const s = p.status || '';
      if (_activeFilter === 'Assigned') return s === 'Assigned';
      if (_activeFilter === 'In Progress') return s === 'In Progress';
      if (_activeFilter === 'Completed') return s === 'Completed' || s === 'Delivered';
      if (_activeFilter === 'Review') return s === 'Review' || s === 'In Review';
      if (_activeFilter === 'Cancelled') return s === 'Cancelled';
      return true;
    });
  }

  if (search) {
    list = list.filter(p =>
      p.name.toLowerCase().includes(search) ||
      (p.client || '').toLowerCase().includes(search) ||
      (p.service || '').toLowerCase().includes(search) ||
      (p.assignedTo || '').toLowerCase().includes(search) ||
      (Array.isArray(p.assigned) && p.assigned.some(a => a.toLowerCase().includes(search)))
    );
  }

  if (list.length === 0) {
    grid.innerHTML = `<div class="projects-empty">
      <svg viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/></svg>
      <p>${isMgr ? 'No agency deliverables match your search. Click "+ Create New Deliverable" to delegate work!' : 'No tasks or deliverables assigned to you currently. Click "+ Create My Task" to create your workflow!'}</p>
    </div>`;
    return;
  }

  const deadlineWarning = (dl, status) => {
    if (!dl) return '<span class="proj-deadline">📅 Ongoing</span>';
    const isCompleted = status === 'Completed' || status === 'Cancelled' || status === 'Delivered';
    if (!isCompleted && isProjectOverdue({ deadline: dl, status })) {
      return `<span class="proj-deadline overdue" style="background:rgba(239,68,68,0.22);color:#ef4444;border:1px solid rgba(239,68,68,0.5);font-weight:700">⚠️ Overdue (Due: ${dl})</span>`;
    }
    const d = new Date(dl);
    const diff = d - Date.now();
    const near = diff < 3 * 24 * 3600000 && diff > 0;
    return `<span class="proj-deadline ${near ? 'near' : ''}">📅 ${dl}</span>`;
  };

  const statusClass = (s) => (s === 'Delivered' || s === 'Completed') ? 'Completed' : (s ? s.replace(/\s+/g, '-') : 'Assigned');

  grid.className = 'projects-list-wrap';
  grid.innerHTML = list.map(p => {
    const isActive = STATE.activeProjectTimer && STATE.activeProjectTimer.projectId === p.id;
    const liveElapsed = isActive ? (Date.now() - STATE.activeProjectTimer.startTime) : 0;
    const timeDisplay = isActive ? fmtHHMMSS(liveElapsed) : (p.totalTimeSpent ? fmtDuration(p.totalTimeSpent) : '0h 0m');
    const isPending = isProjectOverdue(p);
    const isOriginalWorker = (p.acceptedBy && p.acceptedBy === STATE.employee.name) || (p.completedBy && p.completedBy === STATE.employee.name);

    return `
      <div class="proj-list-row ${p.priority} ${isActive ? 'is-active' : ''} ${isPending ? 'is-pending-overdue' : ''}" 
           style="${isPending ? 'border:1px solid rgba(239,68,68,0.55);box-shadow:0 0 16px rgba(239,68,68,0.18);background:linear-gradient(90deg,rgba(239,68,68,0.06),transparent);' : ''}"
           onclick="openProjectDetail('${p.id}')" title="Click to open assignment details and logs">
        <div class="proj-row-left">
          <span class="proj-priority-dot ${p.priority}" title="${p.priority} Priority"></span>
          <div class="proj-row-title-box">
            <span class="proj-row-name">${p.name}</span>
            <span class="proj-row-client">🏢 ${p.client || 'Client'}</span>
            ${isPending ? `<span style="background:rgba(239,68,68,0.2);color:#ef4444;border:1px solid rgba(239,68,68,0.4);border-radius:4px;font-size:10px;font-weight:800;padding:2px 6px;margin-top:3px;display:inline-block;width:fit-content;letter-spacing:0.5px">⚠️ OVERDUE DEADLINE</span>` : ''}
          </div>
        </div>

        <div class="proj-row-center">
          <span class="stat-badge cyan" style="font-size:11.5px">🔧 ${p.service}</span>
          <div class="proj-row-assigned">
            ${(p.assigned || []).map(a => `<span class="proj-assign-pill">👤 ${a}</span>`).join('')}
          </div>
        </div>

        <div class="proj-row-right">
          ${deadlineWarning(p.deadline, p.status)}
          <span class="proj-status-pill ${statusClass(p.status)}">${(p.status === 'Completed' || p.status === 'Delivered') ? 'Delivered' : (p.status || 'Assigned')}</span>

          ${(p.status === 'Assigned' && (isProjectAssignedTo(p, STATE.employee) || isMgr)) ? `
            <button class="btn-small" onclick="acceptDeliverable('${p.id}', event)" style="font-size:11px;padding:4px 10px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:none;border-radius:6px;font-weight:600;display:inline-flex;align-items:center;gap:4px;box-shadow:0 0 10px rgba(16,185,129,0.35);cursor:pointer;white-space:nowrap" title="Accept deliverable and start working">
              ✓ Accept
            </button>
          ` : ''}

          <div class="proj-timer-compact" onclick="event.stopPropagation()">
            <span class="proj-timer-time" id="proj-clock-${p.id}">${timeDisplay}</span>
            ${(p.status === 'Completed' || p.status === 'Delivered') ? `
              <div style="display:inline-flex;align-items:center;gap:4px">
                <span class="btn-timer-icon done-pill" style="background:rgba(16,185,129,0.15);color:#34d399;border:1px solid rgba(16,185,129,0.35);font-weight:700;padding:4px 8px;border-radius:6px;font-size:11px;display:inline-flex;align-items:center;gap:3px" title="Deliverable Delivered">
                  ✓ Delivered
                </span>
                ${((isProjectAssignedTo(p, STATE.employee) || isOriginalWorker || isMgr)) ? `
                  <button class="btn-timer-icon changes" onclick="startProjectChanges('${p.id}', event)" title="Client requested changes: Start tracking revision work on this project">
                    <span>✏️ Changes</span>
                  </button>
                ` : ''}
              </div>
            ` : (p.status === 'Cancelled' ? `
              <span class="btn-timer-icon cancelled-pill" style="background:rgba(100,116,139,0.15);color:#94a3b8;border:1px solid rgba(100,116,139,0.35);font-weight:600;padding:4px 10px;border-radius:6px;font-size:11px">
                Cancelled
              </span>
            ` : (isActive ? `
              <div style="display:inline-flex;align-items:center;gap:4px">
                <button class="btn-timer-icon pause" onclick="pauseProjectWork('${p.id}', event)" title="Pause Timer (Bich me koi kaam aa gaya to pause karein)">
                  <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
                  <span>Pause</span>
                </button>
                <button class="btn-timer-icon deliver" onclick="quickCompleteProject('${p.id}', event)" title="Deliver Project (Overdue se hatayein aur deliver mark karein)" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:none;border-radius:6px;padding:3px 8px;font-weight:700;font-size:11px;display:inline-flex;align-items:center;gap:3px;cursor:pointer">
                  <span>🚀 Deliver</span>
                </button>
              </div>
            ` : ((isProjectAssignedTo(p, STATE.employee) || isOriginalWorker || isMgr) ? `
              <div style="display:inline-flex;align-items:center;gap:4px">
                <button class="btn-timer-icon ${(p.isPaused || p.totalTimeSpent > 0 || (p.sessions && p.sessions.length > 0)) ? 'resume' : 'start'}" onclick="startProjectWork('${p.id}')" title="${(p.isPaused || p.totalTimeSpent > 0 || (p.sessions && p.sessions.length > 0)) ? 'Resume Timer' : 'Start Timer'}">
                  <svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                  <span>${p.isPaused ? 'Resume' : ((p.totalTimeSpent > 0 || (p.sessions && p.sessions.length > 0)) ? 'Resume' : (p.status === 'Assigned' ? 'Accept & Start' : 'Start'))}</span>
                </button>
                <button class="btn-timer-icon deliver" onclick="quickCompleteProject('${p.id}', event)" title="Deliver Project (Overdue se hatayein aur deliver mark karein)" style="background:rgba(16,185,129,0.18);border:1px solid rgba(16,185,129,0.45);color:#34d399;border-radius:6px;padding:3px 8px;font-weight:700;font-size:11px;display:inline-flex;align-items:center;gap:3px;cursor:pointer">
                  <span>🚀 Deliver</span>
                </button>
              </div>
            ` : `
              <span style="font-size:11px;color:#94a3b8;padding:4px 8px;background:rgba(255,255,255,0.04);border-radius:6px;border:1px solid rgba(255,255,255,0.08)" title="Assigned to ${p.assignedTo || 'Specialist'}">
                🔒 Assigned
              </span>
            `)))}
          </div>

          ${((isProjectAssignedTo(p, STATE.employee) || isMgr) && p.status !== 'Completed' && p.status !== 'Cancelled' && p.status !== 'Delivered') ? `
            <button class="btn-small btn-complete-task" onclick="quickCompleteProject('${p.id}', event)" style="font-size:11px;padding:4px 10px;background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:none;border-radius:6px;font-weight:700;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:4px;box-shadow:0 0 10px rgba(16,185,129,0.3)" title="Deliver deliverable & remove from Overdue">
              🚀 Deliver
            </button>
          ` : ''}

          <span class="proj-row-chevron" title="Click to open deliverable details">›</span>
        </div>
      </div>

          <span class="proj-row-chevron" title="Click to open deliverable details">›</span>
        </div>
      </div>
    `;
  }).join('');
}

function acceptDeliverable(id, e) {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  const p = STATE.projects.find(x => x.id === id);
  if (!p) return;
  p.status = 'In Progress';
  p.acceptedBy = STATE.employee.name;
  p.acceptedAt = Date.now();
  if (!p.assigned || !p.assigned.includes(STATE.employee.name)) {
    if (!Array.isArray(p.assigned)) p.assigned = [];
    p.assigned.push(STATE.employee.name);
  }
  p.assignedTo = p.assigned.join(', ');
  toast(`✓ Deliverable "${p.name}" accepted! You can now start tracking work. 🚀`, 'success');
  triggerConfetti();
  addActivity(`Accepted deliverable: ${p.name}`, 'green');
  save();
  renderProjects();
  if (STATE.viewingProjectId === id) {
    openProjectDetail(id);
  }
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.upsertProject(p);
  }
}

function openProjectDetail(id) {
  const p = STATE.projects.find(x => x.id === id);
  if (!p) return;
  STATE.viewingProjectId = id;

  document.getElementById('proj-detail-title').textContent = p.name;
  document.getElementById('proj-status-change').value = p.status || 'Assigned';

  const isActive = STATE.activeProjectTimer && STATE.activeProjectTimer.projectId === id;
  const liveElapsed = isActive ? (Date.now() - STATE.activeProjectTimer.startTime) : 0;
  const timeDisplay = isActive ? fmtHHMMSS(liveElapsed) : (p.totalTimeSpent ? fmtDuration(p.totalTimeSpent) : '0h 0m');

  const sessionsHtml = (p.sessions && p.sessions.length) ? `
    <div class="proj-session-history">
      <div class="proj-session-title">⏱ Work Sessions Log (${p.sessions.length})</div>
      <div class="session-chips-wrap">
        ${p.sessions.map(s => `
          <div class="session-chip">
            <strong>${s.date}</strong>: ${s.start} - ${s.end} (${s.durationStr})
          </div>
        `).join('')}
      </div>
    </div>
  ` : `
    <div class="proj-session-history">
      <div class="proj-session-title">⏱ Work Sessions Log</div>
      <div style="font-size:12px;color:var(--text-muted)">No recorded work sessions yet. Click "Start Work" to track billable time.</div>
    </div>
  `;

  document.getElementById('proj-detail-body').innerHTML = `
    <div class="detail-grid">
      <div class="detail-item">
        <span class="detail-label">Client Account</span>
        <span class="detail-val">${p.client || '—'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Service Domain</span>
        <span class="detail-val">${p.service}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Priority Level</span>
        <span class="detail-val proj-priority-badge ${p.priority}">● ${p.priority}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Target Deadline</span>
        <span class="detail-val">${p.deadline || 'Flexible'}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Assigned Specialists</span>
        <span class="detail-val">${(p.assigned || ['Me']).join(', ')}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Total Time Tracked</span>
        <span class="detail-val" style="color:#34d399;font-weight:700" id="modal-proj-clock">${timeDisplay}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Date Created</span>
        <span class="detail-val">${fmtDate(p.createdAt)}</span>
      </div>
      ${p.desc ? `<div class="detail-desc">${p.desc}</div>` : ''}
    </div>
    ${sessionsHtml}
  `;

  const btnWrap = document.getElementById('proj-detail-timer-btn-wrap');
  if (btnWrap) {
    const isCompleted = p.status === 'Completed';
    const isCancelled = p.status === 'Cancelled';
    const isAssigned = isProjectAssignedTo(p, STATE.employee);
    const isMgr = isManagerRole();
    const canIWork = isAssigned || isMgr;

    if (isCompleted || p.status === 'Delivered') {
      btnWrap.innerHTML = `
        <span class="stat-badge green" style="padding:6px 14px;font-size:12px;font-weight:700">✓ Deliverable Delivered</span>
        ${canIWork ? `
          <button class="btn-small" onclick="startProjectChanges('${p.id}');openProjectDetail('${p.id}')" style="font-size:11.5px;padding:6px 12px;background:rgba(245,158,11,0.2);border:1px solid rgba(245,158,11,0.45);color:#fbbf24;border-radius:6px;cursor:pointer;font-weight:700;display:inline-flex;align-items:center;gap:4px">
            ✏️ Start Changes / Resume Work
          </button>
          <button class="btn-small" onclick="reopenProject('${p.id}')" style="font-size:11.5px;padding:5px 10px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.15);color:#cbd5e1;border-radius:6px;cursor:pointer">
            ↺ Reopen Deliverable
          </button>
        ` : ''}
      `;
    } else if (isCancelled) {
      btnWrap.innerHTML = `
        <span class="stat-badge" style="padding:6px 14px;font-size:12px;font-weight:600;background:rgba(100,116,139,0.15);color:#94a3b8">Cancelled</span>
      `;
    } else if (!canIWork) {
      btnWrap.innerHTML = `
        <span style="font-size:12px;color:var(--text-muted);padding:6px 14px;background:rgba(255,255,255,0.04);border-radius:6px;border:1px solid rgba(255,255,255,0.08)">
          🔒 Assigned to ${p.assignedTo || 'Specialist'}
        </span>
      `;
    } else if (isActive) {
      btnWrap.innerHTML = `
        <button class="proj-timer-btn" onclick="pauseProjectWork('${p.id}');openProjectDetail('${p.id}')" style="background:rgba(245,158,11,0.2);border:1px solid rgba(245,158,11,0.5);color:#fbbf24">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
          <span>Pause Work</span>
        </button>
        <button class="proj-timer-btn btn-green" onclick="quickCompleteProject('${p.id}');openProjectDetail('${p.id}')" style="background:linear-gradient(135deg,#10b981,#059669);border-color:#10b981;box-shadow:0 0 12px rgba(16,185,129,0.4)">
          <span>🚀 Deliver Project</span>
        </button>
      `;
    } else {
      btnWrap.innerHTML = `
        ${(p.status === 'Assigned') ? `
          <button class="proj-timer-btn" onclick="acceptDeliverable('${p.id}');openProjectDetail('${p.id}')" style="background:linear-gradient(135deg,#10b981,#059669);border-color:#10b981;color:#fff;box-shadow:0 0 12px rgba(16,185,129,0.35)">
            <span>✓ Accept Deliverable</span>
          </button>
        ` : ''}
        <button class="proj-timer-btn btn-green" onclick="startProjectWork('${p.id}');openProjectDetail('${p.id}')">
          <svg viewBox="0 0 24 24" width="13" height="13"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>
          <span>${p.isPaused ? '▶ Resume Work' : ((p.totalTimeSpent > 0 || (p.sessions && p.sessions.length > 0)) ? '▶ Resume Work' : (p.status === 'Assigned' ? 'Accept & Start Work' : 'Start Work'))}</span>
        </button>
        <button class="proj-timer-btn" onclick="quickCompleteProject('${p.id}');openProjectDetail('${p.id}')" style="background:linear-gradient(135deg,#10b981,#059669);color:#fff;border:none;box-shadow:0 0 10px rgba(16,185,129,0.3)">
          <span>🚀 Deliver Project</span>
        </button>
      `;
    }
  }

  openModal('proj-detail-modal');
}

function changeProjectStatus() {
  const id = STATE.viewingProjectId;
  const p = STATE.projects.find(x => x.id === id);
  if (!p) return;
  const newStatus = document.getElementById('proj-status-change').value;
  p.status = newStatus;
  if (newStatus === 'Completed') {
    p.completedAt = Date.now();
    p.completedDate = fmtDate(Date.now());
    p.completedBy = STATE.employee.name;
    if (Array.isArray(p.sessions)) {
      p.sessions = p.sessions.filter(s => !(s && s.isActive));
    }
    triggerConfetti();
  }
  renderProjects();
  addActivity(`Project "${p.name}" → ${newStatus}`, 'purple');
  toast(`Status updated: ${newStatus}`, 'success');
  save();
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.upsertProject(p);
  }
}

function deleteProject() {
  const id = STATE.viewingProjectId;
  if (!id) return;
  if (!confirm('Are you sure you want to delete this deliverable?')) return;
  if (STATE.activeProjectTimer && STATE.activeProjectTimer.projectId === id) {
    stopProjectWork(id, true);
  }
  STATE.projects = STATE.projects.filter(x => x.id !== id);
  renderProjects();
  updateDashCounts();
  closeModal('proj-detail-modal');
  toast('Deliverable deleted', 'info');
  save();
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.deleteProject(id);
  }
}

function clearAllProjects() {
  if (!confirm('Are you sure you want to remove all deliverables from your workspace?')) return;
  // Periodic check for 7:00 PM auto check-out
  setInterval(() => {
    evaluateAutoCheckout();
  }, 30000);

  if (STATE.activeProjectTimer) {
    stopProjectWork(STATE.activeProjectTimer.projectId, true);
  }
  STATE.projects = [];
  updateDashCounts();
  renderProjects();
  save();
  toast('All deliverables cleared!', 'info');
}

function populateTimerSelect() { }

// ========================
// INLINE PROJECT WORK TIMER (GREEN START / RED STOP)
// ========================
let _projectTimerInterval = null;

function quickCompleteProject(id, e) {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  const p = STATE.projects.find(x => x.id === id);
  if (!p) return;

  const isAssigned = isProjectAssignedTo(p, STATE.employee);
  const isOriginalWorker = (p.acceptedBy && p.acceptedBy === STATE.employee.name) ||
    (p.completedBy && p.completedBy === STATE.employee.name);
  const isMgr = isManagerRole();
  if (!isAssigned && !isOriginalWorker && !isMgr) {
    const assignedWho = p.assignedTo || (Array.isArray(p.assigned) ? p.assigned.join(', ') : 'another specialist');
    toast(`⚠️ Access Denied: This deliverable is assigned to ${assignedWho}.`, 'error');
    return;
  }

  if (STATE.activeProjectTimer && STATE.activeProjectTimer.projectId === id) {
    stopProjectWork(id, true);
  }

  p.status = 'Completed';
  p.completedAt = Date.now();
  p.completedDate = fmtDate(Date.now());
  p.completedBy = STATE.employee.name;
  p.isPaused = false;
  p.isChanges = false;
  if (Array.isArray(p.sessions)) {
    p.sessions = p.sessions.filter(s => !(s && s.isActive));
  }

  triggerConfetti();
  renderProjects();
  updateDashCounts();
  addActivity(`Delivered deliverable: "${p.name}"`, 'green');
  toast(`🚀 Deliverable "${p.name}" successfully Delivered & Completed! Removed from Overdue.`, 'success');
  save();

  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.upsertProject(p);
  }
  if (STATE.viewingProjectId === id) {
    openProjectDetail(id);
  }
}
window.quickCompleteProject = quickCompleteProject;

function deliverActiveProjectWork() {
  if (STATE.activeProjectTimer) {
    quickCompleteProject(STATE.activeProjectTimer.projectId);
  }
}
window.deliverActiveProjectWork = deliverActiveProjectWork;

function reopenProject(id) {
  const p = STATE.projects.find(x => x.id === id);
  if (!p) return;
  const isMgr = isManagerRole();
  const isOriginalWorker = (p.acceptedBy && p.acceptedBy === STATE.employee.name) ||
    (p.completedBy && p.completedBy === STATE.employee.name);
  if (!isMgr && !isProjectAssignedTo(p, STATE.employee) && !isOriginalWorker) {
    toast('⚠️ Access Denied: Only assigned specialist or Founder can reopen this deliverable.', 'error');
    return;
  }
  p.status = 'In Progress';
  p.isChanges = true;
  p.isPaused = true;
  p.completedAt = null;
  p.completedDate = null;
  p.completedBy = null;
  toast(`Deliverable "${p.name}" reopened for revisions/changes. Click "Resume" whenever you are ready!`, 'info');
  save();
  renderProjects();
  if (STATE.viewingProjectId === id) openProjectDetail(id);
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.upsertProject(p);
  }
}
window.reopenProject = reopenProject;

function startProjectChanges(id, e) {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();

  if (STATE.attendance.status !== 'in') {
    toast('⚠️ Please Punch Check-In in Attendance before starting work on changes', 'error');
    return;
  }

  const p = STATE.projects.find(x => x.id === id);
  if (!p) return;

  const isAssigned = isProjectAssignedTo(p, STATE.employee);
  const isOriginalWorker = (p.acceptedBy && p.acceptedBy === STATE.employee.name) ||
    (p.completedBy && p.completedBy === STATE.employee.name);
  const isMgr = isManagerRole();

  if (!isAssigned && !isOriginalWorker && !isMgr) {
    const workerName = p.completedBy || p.acceptedBy || p.assignedTo || 'Assigned Specialist';
    toast(`⚠️ Access Denied: This deliverable belongs to ${workerName}. Only they (or Founder) can start revisions/changes!`, 'error');
    return;
  }

  // If another project is running, pause it first so time is safely logged
  if (STATE.activeProjectTimer && STATE.activeProjectTimer.projectId !== id) {
    pauseProjectWork(STATE.activeProjectTimer.projectId);
  }

  // Reopen project for revisions/changes - all prior time & sessions preserved
  p.status = 'In Progress';
  p.isChanges = true;
  p.isPaused = false;
  p.completedAt = null;
  p.completedDate = null;
  p.completedBy = null;

  const now = Date.now();
  STATE.activeProjectTimer = {
    projectId: id,
    startTime: now,
  };

  if (!Array.isArray(p.sessions)) p.sessions = [];
  p.sessions = p.sessions.filter(s => !(s && s.isActive && (s.userId === STATE.employee.id || s.user === STATE.employee.name)));
  p.sessions.unshift({
    id: 'act_' + uid(),
    isActive: true,
    isChanges: true,
    userId: STATE.employee.id,
    userName: STATE.employee.name,
    userRole: STATE.employee.role,
    projectId: p.id,
    projectName: p.name,
    date: fmtDate(now),
    start: fmt(now),
    startTime: now
  });

  updateProjectTimerTicker();
  renderProjects();
  syncActiveTaskTopbar();
  updateAdminKpis();
  renderAdminProjectsTime();
  renderAdminEmployees();
  addActivity(`Resumed work for client changes on: "${p.name}"`, 'orange');
  toast(`✏️ Changes started for "${p.name}". Previous work preserved, timer now ticking! ⏱️`, 'success');
  save();

  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.upsertProject(p);
  }
  if (STATE.viewingProjectId === id) {
    openProjectDetail(id);
  }
}
window.startProjectChanges = startProjectChanges;

function pauseProjectWork(id, e) {
  if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
  if (!STATE.activeProjectTimer || STATE.activeProjectTimer.projectId !== id) return;

  const duration = Math.max(0, Date.now() - STATE.activeProjectTimer.startTime);
  const proj = STATE.projects.find(p => p.id === id);

  if (proj) {
    proj.totalTimeSpent = (proj.totalTimeSpent || 0) + duration;
    proj.isPaused = true;
    if (!proj.sessions) proj.sessions = [];
    // Clear out active live session marker
    proj.sessions = proj.sessions.filter(s => !(s && s.isActive && (s.userId === STATE.employee.id || s.user === STATE.employee.name)));

    const session = {
      id: uid(),
      projectId: proj.id,
      projectName: proj.name,
      date: fmtDate(Date.now()),
      start: fmt(STATE.activeProjectTimer.startTime),
      end: fmt(Date.now()),
      durationMs: duration,
      durationStr: fmtDuration(duration),
      user: STATE.employee.name,
      userId: STATE.employee.id,
      isPausedSession: true,
      completedToday: true,
      completedAt: Date.now()
    };
    proj.sessions.unshift(session);
    if (!STATE.timeLogs) STATE.timeLogs = [];
    STATE.timeLogs.unshift(session);

    if (typeof SupabaseData !== 'undefined') {
      SupabaseData.logTime(session);
    }

    toast(`⏸️ Work paused on "${proj.name}" (${fmtDuration(duration)} logged). Click "Resume" whenever you are ready!`, 'info');
    addActivity(`Paused work on "${proj.name}" (${fmtDuration(duration)})`, 'orange');
  }

  clearInterval(_projectTimerInterval);
  _projectTimerInterval = null;
  STATE.activeProjectTimer = null;

  renderProjects();
  syncActiveTaskTopbar();
  updateAdminKpis();
  renderAdminProjectsTime();
  renderAdminEmployees();
  if (STATE.viewingProjectId === id) {
    openProjectDetail(id);
  }
  save();
  if (typeof SupabaseData !== 'undefined' && proj) {
    SupabaseData.upsertProject(proj);
  }
}
window.pauseProjectWork = pauseProjectWork;

function pauseActiveProjectWork() {
  if (STATE.activeProjectTimer) {
    pauseProjectWork(STATE.activeProjectTimer.projectId);
  }
}
window.pauseActiveProjectWork = pauseActiveProjectWork;

function startProjectWork(id) {
  if (STATE.attendance.status !== 'in') {
    toast('⚠️ Please Punch Check-In in Attendance before starting work', 'error');
    return;
  }

  const proj = STATE.projects.find(p => p.id === id);
  if (!proj) return;

  // 1. Guard: Completed deliverable routes to changes workflow
  if (proj.status === 'Completed') {
    startProjectChanges(id);
    return;
  }
  if (proj.status === 'Cancelled') {
    toast('⚠️ This deliverable has been cancelled.', 'error');
    return;
  }

  // 2. Strict Security: Specialists cannot start other specialists' deliverables
  const isAssigned = isProjectAssignedTo(proj, STATE.employee);
  const isOriginalWorker = (proj.acceptedBy && proj.acceptedBy === STATE.employee.name) ||
    (proj.completedBy && proj.completedBy === STATE.employee.name);
  const isMgr = isManagerRole();
  if (!isAssigned && !isOriginalWorker && !isMgr) {
    const assignedWho = proj.assignedTo || (Array.isArray(proj.assigned) ? proj.assigned.join(', ') : 'another specialist');
    toast(`⚠️ Access Denied: This deliverable is assigned to ${assignedWho}. You cannot start someone else's project!`, 'error');
    return;
  }

  // If another project is running, pause it first so time is safely logged
  if (STATE.activeProjectTimer && STATE.activeProjectTimer.projectId !== id) {
    pauseProjectWork(STATE.activeProjectTimer.projectId);
  }

  const now = Date.now();
  STATE.activeProjectTimer = {
    projectId: id,
    startTime: now,
  };

  const wasPaused = !!proj.isPaused;
  const hadPreviousTime = (proj.totalTimeSpent || 0) > 0 || (proj.sessions && proj.sessions.length > 0);

  if (proj.status === 'Assigned') {
    proj.status = 'In Progress';
    proj.acceptedBy = STATE.employee.name;
    proj.acceptedAt = now;
  }
  proj.isPaused = false;

  // Active work indicator in sessions array for real-time executive admin pulse
  if (!Array.isArray(proj.sessions)) proj.sessions = [];
  proj.sessions = proj.sessions.filter(s => !(s && s.isActive && (s.userId === STATE.employee.id || s.user === STATE.employee.name)));
  proj.sessions.unshift({
    id: 'act_' + uid(),
    isActive: true,
    userId: STATE.employee.id,
    userName: STATE.employee.name,
    userRole: STATE.employee.role,
    projectId: proj.id,
    projectName: proj.name,
    date: fmtDate(now),
    start: fmt(now),
    startTime: now
  });

  updateProjectTimerTicker();
  renderProjects();
  syncActiveTaskTopbar();
  updateAdminKpis();
  renderAdminProjectsTime();
  renderAdminEmployees();

  if (wasPaused || hadPreviousTime) {
    addActivity(`Resumed work on: "${proj.name}"`, 'green');
    toast(`▶ Work session resumed on: ${proj.name} (Continuing tracked time)`, 'success');
  } else {
    addActivity(`Started work on: "${proj.name}"`, 'green');
    toast(`▶ Work session active on: ${proj.name}`, 'success');
  }
  save();

  // Instant broadcast to Supabase Cloud so Admin immediately sees live work
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.upsertProject(proj);
  }
  if (STATE.viewingProjectId === id) {
    openProjectDetail(id);
  }
}

function stopProjectWork(id, isSwitching = false) {
  if (!STATE.activeProjectTimer || STATE.activeProjectTimer.projectId !== id) return;

  const duration = Math.max(0, Date.now() - STATE.activeProjectTimer.startTime);
  const proj = STATE.projects.find(p => p.id === id);

  if (proj) {
    proj.totalTimeSpent = (proj.totalTimeSpent || 0) + duration;
    proj.isPaused = false;
    if (!proj.sessions) proj.sessions = [];
    // Clear out active live session marker
    proj.sessions = proj.sessions.filter(s => !(s && s.isActive && (s.userId === STATE.employee.id || s.user === STATE.employee.name)));

    const session = {
      id: uid(),
      projectId: proj.id,
      projectName: proj.name,
      date: fmtDate(Date.now()),
      start: fmt(STATE.activeProjectTimer.startTime),
      end: fmt(Date.now()),
      durationMs: duration,
      durationStr: fmtDuration(duration),
      user: STATE.employee.name,
      userId: STATE.employee.id,
      completedToday: true,
      completedAt: Date.now()
    };
    proj.sessions.unshift(session);
    if (!STATE.timeLogs) STATE.timeLogs = [];
    STATE.timeLogs.unshift(session);

    if (typeof SupabaseData !== 'undefined') {
      SupabaseData.logTime(session);
    }

    if (!isSwitching) {
      toast(`⏹ Session logged: ${fmtDuration(duration)} on "${proj.name}"`, 'info');
      addActivity(`Logged ${fmtDuration(duration)} on "${proj.name}"`, 'purple');
    }
  }

  clearInterval(_projectTimerInterval);
  _projectTimerInterval = null;
  STATE.activeProjectTimer = null;

  renderProjects();
  syncActiveTaskTopbar();
  updateAdminKpis();
  renderAdminProjectsTime();
  renderAdminEmployees();
  if (STATE.viewingProjectId === id) {
    openProjectDetail(id);
  }
  save();
  if (typeof SupabaseData !== 'undefined' && proj) {
    SupabaseData.upsertProject(proj);
  }
}

function stopActiveProjectWork() {
  // Periodic check for 7:00 PM auto check-out
  setInterval(() => {
    evaluateAutoCheckout();
  }, 30000);

  if (STATE.activeProjectTimer) {
    stopProjectWork(STATE.activeProjectTimer.projectId);
  }
}

function syncActiveTaskTopbar() {
  const bar = document.getElementById('topbar-active-task');
  const nameEl = document.getElementById('topbar-active-task-name');
  const timeEl = document.getElementById('topbar-active-task-timer');
  if (!bar) return;

  // Periodic check for 7:00 PM auto check-out
  setInterval(() => {
    evaluateAutoCheckout();
  }, 30000);

  if (STATE.activeProjectTimer) {
    const proj = STATE.projects.find(p => p.id === STATE.activeProjectTimer.projectId);
    bar.style.display = 'flex';
    if (nameEl) nameEl.textContent = proj ? proj.name : 'Active Deliverable';
    const elapsed = Date.now() - STATE.activeProjectTimer.startTime;
    if (timeEl) timeEl.textContent = fmtHHMMSS(elapsed);
  } else {
    bar.style.display = 'none';
  }
}

function updateProjectTimerTicker() {
  clearInterval(_projectTimerInterval);
  if (!STATE.activeProjectTimer) return;

  _projectTimerInterval = setInterval(() => {
    if (!STATE.activeProjectTimer) {
      clearInterval(_projectTimerInterval);
      return;
    }
    const elapsed = Date.now() - STATE.activeProjectTimer.startTime;
    const digits = fmtHHMMSS(elapsed);

    // Update card timer clock if element exists
    const cardClock = document.getElementById(`proj-clock-${STATE.activeProjectTimer.projectId}`);
    if (cardClock) cardClock.textContent = digits;

    // Update topbar timer clock
    const topClock = document.getElementById('topbar-active-task-timer');
    if (topClock) topClock.textContent = digits;

    // Update modal timer clock if open
    const modalClock = document.getElementById('modal-proj-clock');
    if (modalClock) modalClock.textContent = digits;

    // Update admin timesheet clock if visible
    const adminClock = document.getElementById(`admin-timesheet-clock-${STATE.activeProjectTimer.projectId}`);
    if (adminClock) adminClock.textContent = digits;
  }, 1000);
}

// ========================
// SOCIAL MEDIA CALENDARS SYSTEM
// ========================
let _selectedCalendarFile = null;
let _calActiveFilter = 'all';

function formatMonthLabel(val) {
  if (!val) return 'Ongoing';
  if (val.includes('-')) {
    const parts = val.split('-');
    const y = parseInt(parts[0]);
    const m = parseInt(parts[1]);
    const date = new Date(y, m - 1, 1);
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }
  return val;
}

function openCalendarUploadModal() {
  document.getElementById('cal-client-input').value = '';
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  document.getElementById('cal-month-input').value = ym;
  document.getElementById('cal-title-input').value = '';
  document.getElementById('cal-notes-input').value = '';

  _selectedCalendarFile = null;
  const dropText = document.getElementById('cal-dropzone-text');
  const dropPill = document.getElementById('cal-dropzone-pill');
  if (dropText) dropText.style.display = 'flex';
  if (dropPill) {
    dropPill.style.display = 'none';
    dropPill.textContent = '';
  }
  const fileInput = document.getElementById('cal-pdf-file');
  if (fileInput) fileInput.value = '';

  openModal('calendar-upload-modal');
}

function handleCalendarFileSelect(input) {
  const file = input.files && input.files[0];
  if (!file) return;

  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    toast('Please select a valid PDF file (.pdf)', 'error');
    input.value = '';
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    _selectedCalendarFile = {
      name: file.name,
      sizeStr: Math.round(file.size / 1024) + ' KB',
      dataUrl: e.target.result,
    };
    const dropText = document.getElementById('cal-dropzone-text');
    const dropPill = document.getElementById('cal-dropzone-pill');
    if (dropText) dropText.style.display = 'none';
    if (dropPill) {
      dropPill.style.display = 'inline-block';
      dropPill.textContent = `✓ Selected: ${file.name} (${_selectedCalendarFile.sizeStr})`;
    }
    toast(`Loaded PDF: ${file.name}`, 'info');
  };
  reader.readAsDataURL(file);
}

async function saveCalendarUpload() {
  const client = (document.getElementById('cal-client-input')?.value || '').trim();
  const monthVal = (document.getElementById('cal-month-input')?.value || '').trim();
  const title = (document.getElementById('cal-title-input')?.value || '').trim();
  const notes = (document.getElementById('cal-notes-input')?.value || '').trim();

  if (!client) {
    toast('Client name is required', 'error');
    return;
  }
  if (!monthVal) {
    toast('Please select month and year', 'error');
    return;
  }
  if (!title) {
    toast('Calendar title is required', 'error');
    return;
  }

  let fileName = 'Agency CRM.pdf';
  let fileUrl = 'Agency CRM.pdf';
  let fileSize = '62 KB';

  if (_selectedCalendarFile) {
    fileName = _selectedCalendarFile.name;
    fileUrl = _selectedCalendarFile.dataUrl;
    fileSize = _selectedCalendarFile.sizeStr;
  }

  const newCal = {
    id: uid(),
    client,
    month: monthVal,
    monthLabel: formatMonthLabel(monthVal),
    title,
    notes,
    fileName,
    fileUrl,
    fileSize,
    uploadedBy: (STATE.employee && STATE.employee.name) || 'Specialist',
    uploadedAt: Date.now(),
  };

  const saveBtn = document.querySelector('#calendar-upload-modal .btn-primary');
  const origBtnHtml = saveBtn ? saveBtn.innerHTML : '';
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = '⏳ Uploading to Cloud...';
  }

  try {
    if (typeof SupabaseData !== 'undefined') {
      const res = await SupabaseData.upsertCalendar(newCal);
      if (res && !res.ok) {
        toast(`⚠️ Cloud upload failed: ${res.error || 'Please check internet / PDF size'}`, 'error');
        return;
      }
    }

    if (!Array.isArray(STATE.calendars)) STATE.calendars = [];
    STATE.calendars.unshift(newCal);

    updateCalendarCounts();
    renderCalendars();
    closeModal('calendar-upload-modal');
    triggerConfetti();
    addActivity(`Uploaded social media calendar for ${client} (${newCal.monthLabel})`, 'blue');
    toast(`✅ Social media calendar for ${client} uploaded & synced to Cloud!`, 'success');
    save();
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = origBtnHtml;
    }
  }
}

function deleteCalendar(id) {
  const cal = (STATE.calendars || []).find(c => c.id === id);
  if (!cal) return;
  if (!confirm(`Are you sure you want to remove the calendar "${cal.title}" for ${cal.client}?`)) return;

  STATE.calendars = STATE.calendars.filter(c => c.id !== id);
  updateCalendarCounts();
  renderCalendars();
  addActivity(`Removed calendar: ${cal.title}`, 'orange');
  toast('Calendar PDF removed', 'info');
  save();
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.deleteCalendar(id);
  }
}

let _calSelectedClient = 'all';

function filterCalendarsByClient(client) {
  _calSelectedClient = client;
  renderCalendars();
}

function populateCalendarClientDropdown() {
  const select = document.getElementById('cal-client-select');
  if (!select) return;

  const currentVal = _calSelectedClient || 'all';
  const clientNames = new Set();
  (STATE.clients || []).forEach(c => c && c.name && clientNames.add(c.name.trim()));
  (STATE.calendars || []).forEach(c => c && c.client && clientNames.add(c.client.trim()));

  const sortedClients = Array.from(clientNames).sort();
  let html = `<option value="all" ${currentVal === 'all' ? 'selected' : ''}>🏢 All Client Calendars (${(STATE.calendars || []).length})</option>`;
  sortedClients.forEach(name => {
    const count = (STATE.calendars || []).filter(c => (c.client || '').toLowerCase() === name.toLowerCase()).length;
    html += `<option value="${name}" ${currentVal.toLowerCase() === name.toLowerCase() ? 'selected' : ''}>🏢 ${name} (${count})</option>`;
  });
  select.innerHTML = html;
}

function viewCalendarPDF(id) {
  const cal = (STATE.calendars || []).find(c => c.id === id);
  if (!cal) return;

  const modalTitle = document.getElementById('pdf-viewer-title');
  if (modalTitle) modalTitle.textContent = `${cal.client} — ${cal.title} (${cal.monthLabel || ''})`;

  const frame = document.getElementById('pdf-viewer-frame');
  const extLink = document.getElementById('pdf-viewer-external-link');
  const dloadLink = document.getElementById('pdf-viewer-download-link');

  if (frame) frame.src = cal.fileUrl;
  if (extLink) extLink.href = cal.fileUrl;
  if (dloadLink) {
    dloadLink.href = cal.fileUrl;
    dloadLink.download = cal.fileName || `${cal.client}-calendar.pdf`;
  }

  openModal('pdf-viewer-modal');
}

function filterCalendars(filter, el) {
  _calActiveFilter = filter;
  document.querySelectorAll('#cal-filter-chips .filter-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');
  renderCalendars();
}

function updateCalendarCounts() {
  const count = (STATE.calendars || []).length;
  const badge = document.getElementById('nav-cal-badge');
  if (badge) badge.textContent = count;
}

function renderCalendars() {
  const grid = document.getElementById('calendars-grid');
  if (!grid) return;

  populateCalendarClientDropdown();

  const search = (document.getElementById('cal-search')?.value || '').toLowerCase();
  let list = STATE.calendars || [];

  const now = new Date();
  const currentYM = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  if (_calActiveFilter === 'current') {
    list = list.filter(c => c.month === currentYM || (c.monthLabel && c.monthLabel.toLowerCase().includes('october 2026')));
  }

  if (_calSelectedClient && _calSelectedClient !== 'all') {
    list = list.filter(c => (c.client || '').toLowerCase() === _calSelectedClient.toLowerCase());
  }

  if (search) {
    list = list.filter(c =>
      (c.client || '').toLowerCase().includes(search) ||
      (c.title || '').toLowerCase().includes(search) ||
      (c.monthLabel || '').toLowerCase().includes(search) ||
      (c.fileName || '').toLowerCase().includes(search)
    );
  }

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="projects-empty" style="grid-column: 1 / -1; padding: 50px 20px;">
        <svg viewBox="0 0 24 24" style="width:48px;height:48px;margin:0 auto 12px;opacity:0.35;"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2zm-7 5h5v5h-5z"/></svg>
        <h4 style="color:#fff;margin-bottom:6px;font-size:16px;">No Content Calendars Found</h4>
        <p style="color:var(--text-muted);font-size:13px;margin-bottom:18px;">${_calSelectedClient !== 'all' ? `No calendar uploaded yet for "${_calSelectedClient}".` : 'Upload monthly client content calendar PDFs to keep the entire agency aligned.'}</p>
        <button class="btn-primary btn-glow" onclick="openCalendarUploadModal()" style="display:inline-flex;margin:0 auto;">
          <span>+ Upload Client Calendar</span>
        </button>
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(c => `
    <div class="cal-card">
      <div>
        <div class="cal-card-top">
          <span class="cal-client-badge">🏢 ${c.client}</span>
          <span class="cal-month-tag">🗓️ ${c.monthLabel || c.month}</span>
        </div>

        <div class="cal-card-body">
          <div class="cal-pdf-icon-box">
            <svg viewBox="0 0 24 24"><path d="M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-8.5 7.5c0 .83-.67 1.5-1.5 1.5H9v2H7.5V7H10c.83 0 1.5.67 1.5 1.5v1zm5 2c0 .83-.67 1.5-1.5 1.5h-2.5V7H15c.83 0 1.5.67 1.5 1.5v3zm4-3H19v1h1.5V11H19v2h-1.5V7h3v1.5zM9 9.5h1v-1H9v1zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm10 5.5h1v-3h-1v3z"/></svg>
            <span>PDF</span>
          </div>
          <div class="cal-info">
            <h4 class="cal-title">${c.title}</h4>
            <div class="cal-filename" title="${c.fileName}">${c.fileName}</div>
            <div class="cal-meta-row">
              <span>📦 ${c.fileSize || 'PDF'}</span>
              <span>•</span>
              <span>👤 ${c.uploadedBy || 'Team'}</span>
              <span>•</span>
              <span>🕒 ${fmtDate(c.uploadedAt)}</span>
            </div>
          </div>
        </div>

        ${c.notes ? `<div class="cal-notes">📝 ${c.notes}</div>` : ''}
      </div>

      <div class="cal-card-footer">
        <div class="cal-actions" style="flex-wrap:wrap;gap:6px">
          <button class="btn-cal-action view" onclick="viewCalendarPDF('${c.id}')" title="Preview PDF Inside Website">
            <svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z"/></svg>
            <span>Website View</span>
          </button>
          <a class="btn-cal-action" href="${c.fileUrl}" target="_blank" title="Open PDF in New Browser Tab" style="display:inline-flex;align-items:center;gap:4px">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z"/></svg>
            <span>New Tab</span>
          </a>
          <a class="btn-cal-action download" href="${c.fileUrl}" download="${c.fileName}" title="Download PDF to Device">
            <svg viewBox="0 0 24 24" width="13" height="13"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
            <span>Download</span>
          </a>
        </div>
        <button class="btn-cal-action delete" onclick="deleteCalendar('${c.id}')" title="Remove Calendar">
          <svg viewBox="0 0 24 24" width="13" height="13"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
        </button>
      </div>
    </div>
  `).join('');
}

// ========================
// AGENCY ADMIN COMMAND CENTER
// ========================

function renderAdminPanel() {
  updateAdminKpis();
  renderAdminClients();
  renderAdminEmployees();
  renderAdminProjectsTime();
  syncClientsDatalist();
}

function updateAdminKpis() {
  // 1. Client count
  const clientsCount = (STATE.clients || []).length;
  const kpiClients = document.getElementById('admin-kpi-clients');
  if (kpiClients) kpiClients.textContent = clientsCount;

  const tabClientCount = document.getElementById('admin-tab-client-count');
  if (tabClientCount) tabClientCount.textContent = clientsCount;

  // 2. Team roster & active checked-in count
  const teamList = STATE.team || [];
  const kpiTeam = document.getElementById('admin-kpi-team');
  if (kpiTeam) kpiTeam.textContent = teamList.length;

  const tabEmpCount = document.getElementById('admin-tab-emp-count');
  if (tabEmpCount) tabEmpCount.textContent = teamList.length;

  let activeCount = 0;
  teamList.forEach(m => {
    if (m.id === STATE.employee.id || m.isCurrent) {
      if (STATE.attendance.status === 'in') activeCount++;
    } else {
      if (m.id !== 'EMP-004' && m.id !== 'EMP-006') activeCount++;
    }
  });
  const kpiTeamActive = document.getElementById('admin-kpi-team-active');
  if (kpiTeamActive) kpiTeamActive.textContent = `${activeCount} in studio`;

  // 3. Content Calendars
  const calCount = (STATE.calendars || []).length;
  const kpiCals = document.getElementById('admin-kpi-cals');
  if (kpiCals) kpiCals.textContent = calCount;

  // 4. Active deliverables
  const activeProjects = (STATE.projects || []).filter(p => p.status !== 'Completed' && p.status !== 'Cancelled').length;
  const kpiProjects = document.getElementById('admin-kpi-projects');
  if (kpiProjects) kpiProjects.textContent = activeProjects;

  const tabProjCount = document.getElementById('admin-tab-proj-count');
  if (tabProjCount) tabProjCount.textContent = (STATE.projects || []).length;
}

function switchAdminTab(tabName, el) {
  document.querySelectorAll('.admin-tab-btn').forEach(b => b.classList.remove('active'));
  if (el) el.classList.add('active');

  const panes = {
    clients: document.getElementById('admin-pane-clients'),
    employees: document.getElementById('admin-pane-employees'),
    timesheets: document.getElementById('admin-pane-timesheets'),
  };

  Object.keys(panes).forEach(k => {
    if (panes[k]) panes[k].style.display = (k === tabName) ? 'block' : 'none';
  });

  if (tabName === 'clients') renderAdminClients();
  if (tabName === 'employees') renderAdminEmployees();
  if (tabName === 'timesheets') renderAdminProjectsTime();
}

function syncClientsDatalist() {
  const dl = document.getElementById('clients-datalist');
  if (!dl) return;

  const clientNames = new Set();
  (STATE.clients || []).forEach(c => c.name && clientNames.add(c.name.trim()));
  (STATE.projects || []).forEach(p => p.client && clientNames.add(p.client.trim()));
  (STATE.calendars || []).forEach(cal => cal.client && clientNames.add(cal.client.trim()));

  dl.innerHTML = Array.from(clientNames).map(name => `<option value="${name}">`).join('');
}

function renderAdminClients() {
  const tbody = document.getElementById('admin-clients-tbody');
  if (!tbody) return;

  const search = (document.getElementById('admin-client-search')?.value || '').toLowerCase();
  let list = STATE.clients || [];

  if (search) {
    list = list.filter(c =>
      (c.name || '').toLowerCase().includes(search) ||
      (c.industry || '').toLowerCase().includes(search) ||
      (c.lead || '').toLowerCase().includes(search) ||
      (c.status || '').toLowerCase().includes(search)
    );
  }

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align:center;padding:40px 20px;color:var(--text-muted)">
          <div style="font-size:32px;margin-bottom:8px">🏢</div>
          <strong style="color:#fff;display:block;margin-bottom:6px">No Clients Found</strong>
          <p style="font-size:12.5px;margin-bottom:14px">No client account matches your search criteria.</p>
          <button class="btn-primary btn-small" onclick="openAddClientModal()">+ Add Client Account</button>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(c => {
    const clientProjects = (STATE.projects || []).filter(p => (p.client || '').toLowerCase() === (c.name || '').toLowerCase());
    const clientCals = (STATE.calendars || []).filter(cal => (cal.client || '').toLowerCase() === (c.name || '').toLowerCase());
    const statusBadgeClass = c.status === 'Active' ? 'green' : (c.status === 'On Hold' ? 'orange' : 'purple');

    return `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:36px;height:36px;border-radius:8px;background:rgba(124,58,237,0.15);border:1px solid rgba(124,58,237,0.3);display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:var(--violet-400)">
              ${c.name ? c.name.charAt(0).toUpperCase() : 'C'}
            </div>
            <div>
              <strong style="color:#fff;font-size:14px;display:block">${c.name}</strong>
              <span style="color:var(--text-muted);font-size:11.5px">${c.lead ? 'Lead: ' + c.lead : 'Client Account'}</span>
            </div>
          </div>
        </td>
        <td>
          <span style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:#cbd5e1">
            <span>🏷️</span> ${c.industry || 'General Digital'}
          </span>
        </td>
        <td>
          <span class="stat-badge cyan" style="font-size:11.5px;padding:3px 9px;">
            📁 ${clientProjects.length} ${clientProjects.length === 1 ? 'Project' : 'Projects'}
          </span>
        </td>
        <td>
          <span class="stat-badge purple" style="font-size:11.5px;padding:3px 9px;">
            🗓️ ${clientCals.length} ${clientCals.length === 1 ? 'Calendar' : 'Calendars'}
          </span>
        </td>
        <td>
          <span class="stat-badge ${statusBadgeClass}" style="font-size:11.5px;padding:3px 9px;">
            ${c.status || 'Active'}
          </span>
        </td>
        <td style="text-align:right">
          <button class="btn-icon danger" onclick="deleteClient('${c.id}')" title="Delete Client Account" style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:var(--rose-400);width:32px;height:32px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
          </button>
        </td>
      </tr>
    `;
  }).join('');
}

function openAddClientModal() {
  document.getElementById('new-client-name').value = '';
  document.getElementById('new-client-industry').value = '';
  document.getElementById('new-client-status').value = 'Active';
  document.getElementById('new-client-lead').value = STATE.employee.name ? `${STATE.employee.name} (${STATE.employee.role})` : '';
  document.getElementById('new-client-notes').value = '';
  openModal('client-add-modal');
}

function saveNewClient() {
  const name = (document.getElementById('new-client-name')?.value || '').trim();
  if (!name) {
    toast('⚠️ Please enter a client or brand name', 'error');
    return;
  }

  const exists = (STATE.clients || []).some(c => c.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    toast('⚠️ A client with this name already exists in the directory', 'error');
    return;
  }

  const industry = (document.getElementById('new-client-industry')?.value || '').trim() || 'Digital Marketing & Media';
  const status = document.getElementById('new-client-status')?.value || 'Active';
  const lead = (document.getElementById('new-client-lead')?.value || '').trim() || 'Amaan Khan (Owner)';
  const notes = (document.getElementById('new-client-notes')?.value || '').trim();

  const newClient = {
    id: 'c-' + uid(),
    name,
    industry,
    status,
    lead,
    notes,
    createdAt: Date.now(),
  };

  if (!STATE.clients) STATE.clients = [];
  STATE.clients.unshift(newClient);

  save();
  closeModal('client-add-modal');
  renderAdminPanel();
  addActivity(`Admin added new client: "${name}"`, 'purple');
  toast(`Client "${name}" added to Admin Directory! 🎉`, 'success');
}

function deleteClient(id) {
  const client = (STATE.clients || []).find(c => c.id === id);
  if (!client) return;

  if (!confirm(`Are you sure you want to remove client "${client.name}" from the admin directory?`)) {
    return;
  }

  STATE.clients = STATE.clients.filter(c => c.id !== id);
  save();
  renderAdminPanel();
  addActivity(`Admin removed client: "${client.name}"`, 'orange');
  toast(`Client "${client.name}" removed`, 'info');
}

function renderAdminEmployees() {
  const grid = document.getElementById('admin-roster-grid');
  if (!grid) return;

  const search = (document.getElementById('admin-emp-search')?.value || '').toLowerCase();

  // Only display HIRED STAFF in roster (Founder Amaan Khan is Executive Owner)
  let list = (STATE.team || []).filter(m => !m.isFounder && m.id !== 'EMP-000');

  if (search) {
    list = list.filter(m =>
      (m.name || '').toLowerCase().includes(search) ||
      (m.role || '').toLowerCase().includes(search) ||
      (m.id || '').toLowerCase().includes(search)
    );
  }

  if (list.length === 0) {
    grid.innerHTML = `
      <div class="projects-empty" style="grid-column: 1 / -1; padding: 45px 20px; text-align: center;">
        <div style="font-size:38px;margin-bottom:10px">👥</div>
        <h4 style="color:#fff;margin-bottom:6px;font-size:16px">${search ? 'No Staff Matches Found' : 'No Staff Members Added Yet'}</h4>
        <p style="color:var(--text-muted);font-size:12.5px;margin-bottom:16px;max-width:440px;margin-left:auto;margin-right:auto">
          ${search ? 'No hired staff member matched your search query.' : 'Amaan Khan is the Agency Owner. Recruited employees (video editors, designers, thumbnail artists) will appear here.'}
        </p>
        <button class="btn-primary btn-small" onclick="openAddEmployeeModal()">+ Add Team Member</button>
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(m => {
    const isCurrent = (m.id === STATE.employee.id || m.isCurrent);
    const roleObj = DOMAIN_ROLES.find(r => r.label === m.role) || { icon: '💼' };
    const initials = computeInitials(m.name);

    let statusDotColor = 'var(--emerald-400)';
    let statusLabel = 'In Studio';

    if (isCurrent) {
      if (STATE.attendance.status === 'in') {
        statusDotColor = 'var(--emerald-400)';
        statusLabel = 'In Studio';
      } else if (STATE.attendance.status === 'lunch') {
        statusDotColor = 'var(--amber-400)';
        statusLabel = 'Lunch Break';
      } else if (STATE.attendance.status === 'done') {
        statusDotColor = 'var(--violet-400)';
        statusLabel = 'Shift Done';
      } else {
        statusDotColor = 'var(--slate-500)';
        statusLabel = 'Offline';
      }
    } else {
      if (m.id === 'EMP-004') {
        statusDotColor = 'var(--amber-400)';
        statusLabel = 'Lunch Break';
      } else if (m.id === 'EMP-006') {
        statusDotColor = 'var(--slate-500)';
        statusLabel = 'Offline';
      } else {
        statusDotColor = 'var(--emerald-400)';
        statusLabel = 'In Studio';
      }
    }

    let activeTaskHtml = '';
    if (isCurrent && STATE.activeProjectTimer) {
      const activeProj = (STATE.projects || []).find(p => p.id === STATE.activeProjectTimer.projectId);
      const pName = activeProj ? activeProj.name : 'Active Deliverable';
      activeTaskHtml = `
        <div class="admin-emp-active-task running">
          <span class="timer-pulse-circle"></span>
          <span>Live: <strong>${pName}</strong></span>
        </div>
      `;
    } else if (isCurrent) {
      const assignedProj = (STATE.projects || []).find(p => (p.assignedTo || '').includes(m.name) && p.status !== 'Completed');
      if (assignedProj) {
        activeTaskHtml = `
          <div class="admin-emp-active-task">
            <span>🎯 Assigned: <strong>${assignedProj.name}</strong></span>
          </div>
        `;
      } else {
        activeTaskHtml = `
          <div class="admin-emp-active-task">
            <span>✨ Available for new deliverables</span>
          </div>
        `;
      }
    } else {
      const assignedProj = (STATE.projects || []).find(p => (p.assignedTo || '').includes(m.name) || (p.serviceDomain === m.role));
      if (assignedProj) {
        activeTaskHtml = `
          <div class="admin-emp-active-task">
            <span>🎯 Assigned: <strong>${assignedProj.name}</strong></span>
          </div>
        `;
      } else {
        activeTaskHtml = `
          <div class="admin-emp-active-task">
            <span>✨ Active in studio</span>
          </div>
        `;
      }
    }

    let hoursStr = '0h 0m';
    if (isCurrent) {
      if (STATE.attendance.checkInTime) {
        const elapsed = (STATE.attendance.status === 'done' && STATE.attendance.checkOutTime)
          ? (STATE.attendance.checkOutTime - STATE.attendance.checkInTime)
          : (Date.now() - STATE.attendance.checkInTime);
        hoursStr = fmtDuration(elapsed);
      }
    } else {
      hoursStr = m.isFounder ? '7h 15m' : (m.id === 'EMP-006' ? '0h 0m' : '5h 40m');
    }

    const empDomains = Array.isArray(m.domains) && m.domains.length > 0
      ? m.domains
      : (m.role ? String(m.role).split(',').map(s => s.trim()) : ['Video Editor']);
    const domainBadges = empDomains.map(d => `<span class="domain-badge" style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;background:rgba(124,58,237,0.15);border:1px solid rgba(124,58,237,0.3);color:#c4b5fd;border-radius:12px;font-size:11px;font-weight:600;margin:2px 3px 2px 0">${d}</span>`).join('');

    return `
      <div class="proj-list-row clickable-row" onclick="typeof openAdminEmpDetail === 'function' ? openAdminEmpDetail('${m.id}') : null" title="Click to view specialist details">
        <div class="proj-row-left">
          <div style="position:relative;width:36px;height:36px;border-radius:8px;background:linear-gradient(135deg,rgba(124,58,237,0.3),rgba(6,182,212,0.2));border:1px solid rgba(124,58,237,0.4);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:700;color:#fff">
            ${initials}
            <span style="position:absolute;bottom:-2px;right:-2px;width:10px;height:10px;border-radius:50%;background:${statusDotColor};border:2px solid #0f172a"></span>
          </div>
          <div class="proj-row-title-box">
            <span class="proj-row-name">${m.name} ${m.isFounder ? '👑 Founder' : (isCurrent ? '✨ You' : '')}</span>
            <span class="proj-row-client">${m.id} • ${m.shift === '10:00 AM – 07:00 PM' ? '10:30 AM – 07:00 PM' : (m.shift || '10:30 AM – 07:00 PM')}</span>
          </div>
        </div>

        <div class="proj-row-center">
          <div style="display:flex;flex-wrap:wrap;gap:4px">
            ${domainBadges}
          </div>
        </div>

        <div class="proj-row-right">
          <span class="stat-badge green" style="font-size:11px;padding:2px 8px">● ${statusLabel}</span>
          <span style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">${hoursStr}</span>
          ${m.isFounder ? '' : `
            <button class="btn-icon danger" onclick="event.stopPropagation(); deleteEmployee('${m.id}')" title="Remove Member" style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);color:var(--rose-400);width:28px;height:28px;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            </button>
          `}
          <span class="proj-row-chevron" title="Click to view">›</span>
        </div>
      </div>
    `;
  }).join('');
}

function openAddEmployeeModal() {
  document.getElementById('new-emp-name').value = '';
  const hired = (STATE.team || []).filter(m => !m.isFounder && m.id !== 'EMP-000');
  const nextNum = hired.length + 1;
  const formattedNum = nextNum < 10 ? `00${nextNum}` : (nextNum < 100 ? `0${nextNum}` : nextNum);
  document.getElementById('new-emp-id').value = `EMP-${formattedNum}`;
  document.getElementById('new-emp-role').value = 'Video Editor';
  document.getElementById('new-emp-shift').value = '10:30 AM – 07:00 PM';
  const passInput = document.getElementById('new-emp-pass');
  if (passInput) passInput.value = '123';
  openModal('employee-add-modal');
}

function saveNewEmployee() {
  const name = (document.getElementById('new-emp-name')?.value || '').trim();
  const id = (document.getElementById('new-emp-id')?.value || '').trim();
  const role = document.getElementById('new-emp-role')?.value || 'Video Editor';
  const shift = (document.getElementById('new-emp-shift')?.value || '').trim() || '10:30 AM – 07:00 PM';
  const password = (document.getElementById('new-emp-pass')?.value || '').trim() || '123';

  if (!name) {
    toast('⚠️ Please enter team member full name', 'error');
    return;
  }
  if (!id) {
    toast('⚠️ Please enter an employee ID', 'error');
    return;
  }

  if ((STATE.team || []).some(m => m.id.toLowerCase() === id.toLowerCase())) {
    toast(`⚠️ Employee ID "${id}" is already assigned to a team member`, 'error');
    return;
  }

  const newEmp = {
    id,
    name,
    role,
    shift,
    password,
    addedAt: Date.now(),
  };

  if (!STATE.team) STATE.team = [];
  STATE.team.push(newEmp);

  save();
  closeModal('employee-add-modal');
  renderAdminPanel();
  addActivity(`Admin added team member: ${name} (${role}) with password`, 'purple');
  toast(`Team member ${name} (${id}) added to Roster! 🎉`, 'success');
}

function deleteEmployee(id) {
  if (id === 'EMP-000') {
    toast('❌ Cannot remove Agency Founder Amaan Khan', 'error');
    return;
  }

  const emp = (STATE.team || []).find(m => m.id === id);
  if (!emp) return;

  if (!confirm(`Are you sure you want to remove ${emp.name} (${emp.id} - ${emp.role}) from the team roster?`)) {
    return;
  }

  STATE.team = STATE.team.filter(m => m.id !== id);
  save();
  renderAdminPanel();
  addActivity(`Admin removed team member: ${emp.name}`, 'orange');
  toast(`Team member ${emp.name} removed from roster`, 'info');
}

function renderAdminProjectsTime() {
  const tbody = document.getElementById('admin-timesheets-tbody');
  if (!tbody) return;

  const search = (document.getElementById('admin-timesheet-search')?.value || '').toLowerCase();
  let list = STATE.projects || [];

  if (search) {
    list = list.filter(p =>
      (p.name || '').toLowerCase().includes(search) ||
      (p.client || '').toLowerCase().includes(search) ||
      (p.serviceDomain || '').toLowerCase().includes(search) ||
      (p.status || '').toLowerCase().includes(search) ||
      (p.assignedTo || '').toLowerCase().includes(search)
    );
  }

  if (list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center;padding:40px 20px;color:var(--text-muted)">
          <div style="font-size:32px;margin-bottom:8px">⏱️</div>
          <strong style="color:#fff;display:block;margin-bottom:6px">No Deliverables or Timesheets Found</strong>
          <p style="font-size:12.5px;margin-bottom:14px">Projects created with start/stop timers will show their accumulated tracked hours here.</p>
          <button class="btn-primary btn-small" onclick="openNewProjectModal()">+ Create Deliverable</button>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = list.map(p => {
    const isLive = STATE.activeProjectTimer && STATE.activeProjectTimer.projectId === p.id;
    let liveElapsed = 0;
    if (isLive) {
      liveElapsed = Math.max(0, Date.now() - STATE.activeProjectTimer.startTime);
    }
    const totalMs = (p.totalTimeSpent || 0) + liveElapsed;
    const sessionCount = p.sessions ? p.sessions.length : 0;

    let liveStateBadge = '';
    if (isLive) {
      liveStateBadge = `
        <span class="timer-live-badge">
          <span class="timer-pulse-circle"></span> RUNNING NOW
        </span>
        <span id="admin-timesheet-clock-${p.id}" class="timesheet-clock" style="font-family:var(--font-mono);font-size:11.5px;color:#34d399;font-weight:700;margin-left:6px">
          ${fmtHHMMSS(liveElapsed)}
        </span>
      `;
    } else if (p.status === 'Completed') {
      liveStateBadge = `<span class="stat-badge green" style="font-size:11px;padding:3px 8px">✅ Completed</span>`;
    } else {
      liveStateBadge = `<span class="stat-badge purple" style="font-size:11px;padding:3px 8px">⏸️ Standby</span>`;
    }

    return `
      <tr>
        <td>
          <strong style="color:#fff;font-size:13.5px;display:block">${p.name}</strong>
          <span style="font-size:11px;color:var(--text-muted)">Assigned to: ${p.assignedTo || 'Unassigned'}</span>
        </td>
        <td>
          <span class="stat-badge cyan" style="font-size:11.5px;padding:3px 8px">🏢 ${p.client || 'Internal'}</span>
        </td>
        <td>
          <span style="font-size:12px;color:#cbd5e1">🎨 ${p.serviceDomain || 'Video Editing'}</span>
        </td>
        <td>
          <span class="stat-badge ${p.status === 'Completed' ? 'green' : (p.status === 'In Progress' ? 'cyan' : 'orange')}" style="font-size:11px;padding:3px 8px">
            ${p.status}
          </span>
        </td>
        <td>
          <strong style="color:var(--emerald-400);font-size:13.5px;font-family:var(--font-mono)">${fmtDuration(totalMs)}</strong>
        </td>
        <td>
          <span style="font-size:12px;color:var(--text-muted)">${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}</span>
        </td>
        <td>
          <div style="display:flex;align-items:center">
            ${liveStateBadge}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// ========================
// AMBIENT FOCUS AUDIO STUDIO (10 PROCEDURAL SOUNDSCAPES)
// ========================
let _audioMasterGain = null;
let _activeSoundNodes = [];
let _activeSoundIntervals = [];
let _currentSoundId = 'rain';

const FOCUS_SOUND_NAMES = {
  rain: '🌧️ Gentle Studio Rain',
  waves: '🌊 Deep Ocean Surf',
  cafe: '☕ Cozy Creative Cafe',
  alpha: '🧠 Alpha Waves (10Hz)',
  theta: '🧘 Theta Meditation (6Hz)',
  forest: '🌲 Forest Breeze & Pines',
  space: '🌌 Deep Space Drone',
  fire: '🔥 Fireplace Crackle',
  white: '💨 Studio White Noise',
  lofi: '🪟 Lo-Fi Vinyl Night Rain'
};

function initAudioContext() {
  if (!_audioCtx || _audioCtx.state === 'closed') {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    _audioCtx = new AudioContextClass();
    _audioMasterGain = _audioCtx.createGain();
    _audioMasterGain.gain.value = 1.0;
    _audioMasterGain.connect(_audioCtx.destination);
  }
  if (_audioCtx.state === 'suspended') {
    try {
      _audioCtx.resume();
    } catch (e) {
      console.warn('AudioContext resume error:', e);
    }
  }
  return _audioCtx;
}

function stopCurrentSound() {
  _activeSoundIntervals.forEach(id => clearInterval(id));
  _activeSoundIntervals = [];

  _activeSoundNodes.forEach(node => {
    try {
      if (node.stop) node.stop();
      if (node.disconnect) node.disconnect();
    } catch (e) { }
  });
  _activeSoundNodes = [];
}

function getNoiseBuffer(ctx, seconds, type) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  if (type === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.35;
      b6 = white * 0.115926;
    }
  } else if (type === 'brown') {
    let lastOut = 0.0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = data[i];
      data[i] *= 1.2;
    }
  } else {
    // white
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
  }
  return buffer;
}

function startSoundEngine(type) {
  stopCurrentSound();
  const ctx = initAudioContext();
  const now = ctx.currentTime;

  const soundGain = ctx.createGain();
  soundGain.gain.value = 0.95;
  soundGain.connect(_audioMasterGain);
  _activeSoundNodes.push(soundGain);

  if (type === 'rain') {
    // 1. 🌧️ Gentle Studio Rain (Crisp, audible raindrops & ambient shower)
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx, 3, 'pink');
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(0.7, now);

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.85;

    noise.connect(filter);
    filter.connect(rainGain);
    rainGain.connect(soundGain);
    noise.start();
    _activeSoundNodes.push(noise, filter, rainGain);

    // Droplet impacts
    const dropTimer = setInterval(() => {
      if (!STATE.audioPlaying) return;
      try {
        const drop = ctx.createOscillator();
        drop.type = 'sine';
        const startFreq = 1400 + Math.random() * 800;
        drop.frequency.setValueAtTime(startFreq, ctx.currentTime);
        drop.frequency.exponentialRampToValueAtTime(startFreq * 0.45, ctx.currentTime + 0.08);

        const dGain = ctx.createGain();
        dGain.gain.setValueAtTime(0.12, ctx.currentTime);
        dGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);

        drop.connect(dGain);
        dGain.connect(soundGain);
        drop.start();
        drop.stop(ctx.currentTime + 0.1);
      } catch (e) { }
    }, 240);
    _activeSoundIntervals.push(dropTimer);

  } else if (type === 'waves') {
    // 2. 🌊 Deep Ocean Surf (Resonant surging ocean waves)
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx, 4, 'pink');
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, now);

    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, now);
    const lfoFilterGain = ctx.createGain();
    lfoFilterGain.gain.setValueAtTime(650, now);
    lfo.connect(lfoFilterGain);
    lfoFilterGain.connect(filter.frequency);

    const waveGain = ctx.createGain();
    waveGain.gain.setValueAtTime(0.55, now);
    const lfoVolGain = ctx.createGain();
    lfoVolGain.gain.setValueAtTime(0.35, now);
    lfo.connect(lfoVolGain);
    lfoVolGain.connect(waveGain.gain);

    noise.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(soundGain);

    lfo.start();
    noise.start();
    _activeSoundNodes.push(noise, filter, waveGain, lfo, lfoFilterGain, lfoVolGain);

  } else if (type === 'cafe') {
    // 3. ☕ Cozy Creative Cafe (Warm study atmosphere + Rhodes piano notes + chimes)
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx, 3, 'pink');
    noise.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(1200, now);
    band.Q.setValueAtTime(0.9, now);

    const cafeGain = ctx.createGain();
    cafeGain.gain.value = 0.55;

    noise.connect(band);
    band.connect(cafeGain);
    cafeGain.connect(soundGain);
    noise.start();
    _activeSoundNodes.push(noise, band, cafeGain);

    // Warm Rhodes electric piano notes (E major pentatonic chords)
    const notes = [329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    const pianoTimer = setInterval(() => {
      if (!STATE.audioPlaying) return;
      try {
        const noteFreq = notes[Math.floor(Math.random() * notes.length)];
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(noteFreq, ctx.currentTime);

        const pGain = ctx.createGain();
        pGain.gain.setValueAtTime(0.08, ctx.currentTime);
        pGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.8);

        osc.connect(pGain);
        pGain.connect(soundGain);
        osc.start();
        osc.stop(ctx.currentTime + 1.9);
      } catch (e) { }
    }, 3200);
    _activeSoundIntervals.push(pianoTimer);

    // Ceramic cup chime
    const chimeTimer = setInterval(() => {
      if (!STATE.audioPlaying) return;
      try {
        const chime = ctx.createOscillator();
        chime.type = 'sine';
        chime.frequency.setValueAtTime(2200 + Math.random() * 400, ctx.currentTime);
        const cGain = ctx.createGain();
        cGain.gain.setValueAtTime(0.06, ctx.currentTime);
        cGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
        chime.connect(cGain);
        cGain.connect(soundGain);
        chime.start();
        chime.stop(ctx.currentTime + 0.4);
      } catch (e) { }
    }, 4800);
    _activeSoundIntervals.push(chimeTimer);

  } else if (type === 'alpha') {
    // 4. 🧠 Alpha Waves (10 Hz Binaural Beat - 432Hz / 442Hz + Warm Harmonic Pad)
    const oscL = ctx.createOscillator();
    oscL.type = 'sine';
    oscL.frequency.setValueAtTime(432, now);

    const oscR = ctx.createOscillator();
    oscR.type = 'sine';
    oscR.frequency.setValueAtTime(442, now);

    const merger = ctx.createChannelMerger(2);
    oscL.connect(merger, 0, 0);
    oscR.connect(merger, 0, 1);

    const binauralGain = ctx.createGain();
    binauralGain.gain.value = 0.45;
    merger.connect(binauralGain);
    binauralGain.connect(soundGain);

    // Ambient warm harmonic pad
    const pad = ctx.createOscillator();
    pad.type = 'triangle';
    pad.frequency.setValueAtTime(216, now);
    const padGain = ctx.createGain();
    padGain.gain.value = 0.20;
    pad.connect(padGain);
    padGain.connect(soundGain);

    oscL.start();
    oscR.start();
    pad.start();
    _activeSoundNodes.push(oscL, oscR, merger, binauralGain, pad, padGain);

  } else if (type === 'theta') {
    // 5. 🧘 Theta Meditation (6 Hz Binaural - 320Hz / 326Hz + Singing Bowl Resonance)
    const oscL = ctx.createOscillator();
    oscL.type = 'sine';
    oscL.frequency.setValueAtTime(320, now);

    const oscR = ctx.createOscillator();
    oscR.type = 'sine';
    oscR.frequency.setValueAtTime(326, now);

    const merger = ctx.createChannelMerger(2);
    oscL.connect(merger, 0, 0);
    oscR.connect(merger, 0, 1);

    const thetaGain = ctx.createGain();
    thetaGain.gain.value = 0.50;
    merger.connect(thetaGain);
    thetaGain.connect(soundGain);

    // 528Hz singing bowl tone
    const bowl = ctx.createOscillator();
    bowl.type = 'sine';
    bowl.frequency.setValueAtTime(528, now);
    const bowlGain = ctx.createGain();
    bowlGain.gain.value = 0.18;
    bowl.connect(bowlGain);
    bowlGain.connect(soundGain);

    oscL.start();
    oscR.start();
    bowl.start();
    _activeSoundNodes.push(oscL, oscR, merger, thetaGain, bowl, bowlGain);

  } else if (type === 'forest') {
    // 6. 🌲 Forest Breeze & Pines (Wind through pine needles + chirping birds)
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx, 3, 'pink');
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.5, now);

    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.18, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(450, now);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const forestGain = ctx.createGain();
    forestGain.gain.value = 0.65;

    noise.connect(filter);
    filter.connect(forestGain);
    forestGain.connect(soundGain);

    lfo.start();
    noise.start();
    _activeSoundNodes.push(noise, filter, lfo, lfoGain, forestGain);

    // Singing bird chirps
    const birdTimer = setInterval(() => {
      if (!STATE.audioPlaying) return;
      try {
        const bird = ctx.createOscillator();
        bird.type = 'sine';
        bird.frequency.setValueAtTime(2800 + Math.random() * 400, ctx.currentTime);
        bird.frequency.exponentialRampToValueAtTime(3400 + Math.random() * 400, ctx.currentTime + 0.12);
        const bGain = ctx.createGain();
        bGain.gain.setValueAtTime(0.08, ctx.currentTime);
        bGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
        bird.connect(bGain);
        bGain.connect(soundGain);
        bird.start();
        bird.stop(ctx.currentTime + 0.2);
      } catch (e) { }
    }, 4200);
    _activeSoundIntervals.push(birdTimer);

  } else if (type === 'space') {
    // 7. 🌌 Deep Space Drone (Inspiring celestial synthesizer chords)
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.setValueAtTime(220, now);
    const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.setValueAtTime(277.18, now);
    const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.setValueAtTime(329.63, now);
    const o4 = ctx.createOscillator(); o4.type = 'sine'; o4.frequency.setValueAtTime(440, now);

    const spaceFilter = ctx.createBiquadFilter();
    spaceFilter.type = 'lowpass';
    spaceFilter.frequency.setValueAtTime(850, now);
    spaceFilter.Q.setValueAtTime(2.5, now);

    const synthGain = ctx.createGain();
    synthGain.gain.value = 0.40;

    o1.connect(spaceFilter);
    o2.connect(spaceFilter);
    o3.connect(spaceFilter);
    o4.connect(spaceFilter);
    spaceFilter.connect(synthGain);
    synthGain.connect(soundGain);

    o1.start(); o2.start(); o3.start(); o4.start();
    _activeSoundNodes.push(o1, o2, o3, o4, spaceFilter, synthGain);

  } else if (type === 'fire') {
    // 8. 🔥 Fireplace Crackle (Warm hearth rumble + crisp wood crackling snaps)
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx, 2, 'pink');
    noise.loop = true;

    const rumble = ctx.createBiquadFilter();
    rumble.type = 'lowpass';
    rumble.frequency.setValueAtTime(500, now);

    const fireRumbleGain = ctx.createGain();
    fireRumbleGain.gain.value = 0.70;

    noise.connect(rumble);
    rumble.connect(fireRumbleGain);
    fireRumbleGain.connect(soundGain);
    noise.start();
    _activeSoundNodes.push(noise, rumble, fireRumbleGain);

    // Realistic wood snap and pop crackles
    const crackleTimer = setInterval(() => {
      if (!STATE.audioPlaying) return;
      try {
        const count = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
          const delay = Math.random() * 0.12;
          const pop = ctx.createBufferSource();
          const popBuf = ctx.createBuffer(1, 400, ctx.sampleRate);
          const popData = popBuf.getChannelData(0);
          for (let s = 0; s < 400; s++) popData[s] = (Math.random() * 2 - 1) * Math.exp(-s / 35);
          pop.buffer = popBuf;

          const pFilter = ctx.createBiquadFilter();
          pFilter.type = 'highpass';
          pFilter.frequency.setValueAtTime(1800 + Math.random() * 2000, ctx.currentTime + delay);

          const pGain = ctx.createGain();
          pGain.gain.setValueAtTime(0.18 + Math.random() * 0.12, ctx.currentTime + delay);

          pop.connect(pFilter);
          pFilter.connect(pGain);
          pGain.connect(soundGain);
          pop.start(ctx.currentTime + delay);
        }
      } catch (e) { }
    }, 180);
    _activeSoundIntervals.push(crackleTimer);

  } else if (type === 'white') {
    // 9. 💨 Studio White Noise (Full-spectrum focus noise)
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx, 2, 'white');
    noise.loop = true;

    const smoothFilter = ctx.createBiquadFilter();
    smoothFilter.type = 'lowpass';
    smoothFilter.frequency.setValueAtTime(5500, now);

    const wGain = ctx.createGain();
    wGain.gain.value = 0.75;

    noise.connect(smoothFilter);
    smoothFilter.connect(wGain);
    wGain.connect(soundGain);
    noise.start();
    _activeSoundNodes.push(noise, smoothFilter, wGain);

  } else if (type === 'lofi') {
    // 10. 🪟 Lo-Fi Vinyl Night Rain (Rain + vinyl needle crackle + warm chords)
    const rain = ctx.createBufferSource();
    rain.buffer = getNoiseBuffer(ctx, 2, 'pink');
    rain.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.setValueAtTime(1600, now);
    rainFilter.Q.setValueAtTime(0.8, now);
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0.65;

    const vinylNoise = ctx.createBufferSource();
    vinylNoise.buffer = getNoiseBuffer(ctx, 1, 'white');
    vinylNoise.loop = true;
    const vinylFilter = ctx.createBiquadFilter();
    vinylFilter.type = 'highpass';
    vinylFilter.frequency.setValueAtTime(2600, now);
    const vinylGain = ctx.createGain();
    vinylGain.gain.value = 0.18;

    const pad = ctx.createOscillator();
    pad.type = 'triangle';
    pad.frequency.setValueAtTime(392, now); // G4
    const padGain = ctx.createGain();
    padGain.gain.value = 0.14;

    rain.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(soundGain);

    vinylNoise.connect(vinylFilter);
    vinylFilter.connect(vinylGain);
    vinylGain.connect(soundGain);

    pad.connect(padGain);
    padGain.connect(soundGain);

    rain.start();
    vinylNoise.start();
    pad.start();
    _activeSoundNodes.push(rain, rainFilter, rainGain, vinylNoise, vinylFilter, vinylGain, pad, padGain);
  }
}

function toggleAmbientAudio() {
  const btn = document.getElementById('ambient-audio-btn');
  const txt = document.getElementById('audio-btn-txt');
  const capsule = document.getElementById('focus-audio-capsule');
  const select = document.getElementById('focus-sound-select');

  // Clear any legacy volume constraints
  try { localStorage.removeItem('da_focus_vol'); } catch (e) { }

  if (!STATE.audioPlaying) {
    try {
      const selected = select ? select.value : (_currentSoundId || 'rain');
      _currentSoundId = selected;
      startSoundEngine(_currentSoundId);
      STATE.audioPlaying = true;
      if (btn) btn.classList.add('active');
      if (capsule) capsule.classList.add('active');
      if (txt) txt.textContent = 'Playing 🎧';
      toast(`Playing ${FOCUS_SOUND_NAMES[_currentSoundId] || 'Focus Sound'}`, 'info');
    } catch (e) {
      console.warn('Audio start error:', e);
      toast('Could not start audio context in this browser', 'error');
    }
  } else {
    stopCurrentSound();
    STATE.audioPlaying = false;
    if (btn) btn.classList.remove('active');
    if (capsule) capsule.classList.remove('active');
    if (txt) txt.textContent = 'Focus Audio';
    toast('Focus Sound paused', 'info');
  }
}

function changeFocusSound(newSoundId) {
  _currentSoundId = newSoundId;
  const btn = document.getElementById('ambient-audio-btn');
  const txt = document.getElementById('audio-btn-txt');
  const capsule = document.getElementById('focus-audio-capsule');

  if (STATE.audioPlaying) {
    try {
      startSoundEngine(_currentSoundId);
      toast(`Switched to ${FOCUS_SOUND_NAMES[_currentSoundId]}`, 'info');
    } catch (e) {
      console.warn('Sound switch error:', e);
    }
  } else {
    // Auto-start playing selected sound
    try {
      startSoundEngine(_currentSoundId);
      STATE.audioPlaying = true;
      if (btn) btn.classList.add('active');
      if (capsule) capsule.classList.add('active');
      if (txt) txt.textContent = 'Playing 🎧';
      toast(`Started ${FOCUS_SOUND_NAMES[_currentSoundId]}`, 'info');
    } catch (e) {
      console.warn('Sound auto-start error:', e);
    }
  }
}

// ========================
// CELEBRATION CONFETTI ENGINE
// ========================
function triggerConfetti() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const colors = ['#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#fb7185', '#ffffff'];

  for (let i = 0; i < 90; i++) {
    particles.push({
      x: canvas.width / 2 + (Math.random() * 200 - 100),
      y: canvas.height / 3 + (Math.random() * 100 - 50),
      vx: (Math.random() - 0.5) * 16,
      vy: (Math.random() - 0.7) * 16,
      size: Math.random() * 7 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      rotation: Math.random() * 360,
      vRot: (Math.random() - 0.5) * 10,
    });
  }

  function frame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.35; // gravity
      p.alpha -= 0.015;
      p.rotation += p.vRot;

      if (p.alpha > 0) {
        active = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    });

    if (active) requestAnimationFrame(frame);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  requestAnimationFrame(frame);
}

// ========================
// DASHBOARD STATS & ACTIVITY
// ========================
function updateDashCounts() {
  const empDomains = Array.isArray(STATE.employee.domains) && STATE.employee.domains.length > 0
    ? STATE.employee.domains
    : [STATE.employee.role].filter(Boolean);

  const myProjects = (STATE.projects || []).filter(p => {
    if (p.status === 'Completed' || p.status === 'Cancelled') return false;
    return isProjectAssignedTo(p, STATE.employee);
  });

  const pendingProjects = myProjects.filter(p => isProjectOverdue(p));

  const countEl = document.getElementById('dash-proj-count');
  if (countEl) countEl.textContent = myProjects.length;

  const pendingCountEl = document.getElementById('dash-pending-count');
  if (pendingCountEl) {
    pendingCountEl.textContent = pendingProjects.length;
    pendingCountEl.style.color = pendingProjects.length > 0 ? '#ef4444' : '#10b981';
  }

  const pendingBadgeEl = document.getElementById('dash-pending-badge');
  if (pendingBadgeEl) {
    if (pendingProjects.length > 0) {
      pendingBadgeEl.textContent = `⚠️ ${pendingProjects.length} Overdue`;
      pendingBadgeEl.style.background = 'rgba(239,68,68,0.2)';
      pendingBadgeEl.style.color = '#ef4444';
      pendingBadgeEl.style.borderColor = 'rgba(239,68,68,0.4)';
    } else {
      pendingBadgeEl.textContent = '✓ On Track';
      pendingBadgeEl.style.background = 'rgba(16,185,129,0.15)';
      pendingBadgeEl.style.color = '#34d399';
      pendingBadgeEl.style.borderColor = 'rgba(16,185,129,0.3)';
    }
  }

  const navBadge = document.getElementById('nav-proj-badge');
  if (navBadge) navBadge.textContent = myProjects.length;
}

function renderActivity() {
  const tl = document.getElementById('activity-timeline');
  if (!tl) return;

  const todayDateStr = fmtDate(Date.now());
  const curEmpName = (STATE.employee && STATE.employee.name) ? STATE.employee.name.trim().toLowerCase() : '';
  const isMgr = isManagerRole();

  // DAILY REFRESH: Only display activities that occurred TODAY and relevant to this user
  const todayActivities = (STATE.activityLog || []).filter(a => {
    if (!a.time && !a.date) return false;
    const aDateStr = a.date || fmtDate(a.time);
    if (aDateStr !== todayDateStr) return false;
    if (isMgr) return true; // Founder/Manager sees entire audit log

    // Regular specialists only see their own activities or general system notes
    const txt = (a.text || '').toLowerCase();
    const otherMembers = (STATE.team || []).filter(m => m.name && m.name.trim().toLowerCase() !== curEmpName);
    const mentionsOther = otherMembers.some(m => txt.includes(m.name.trim().toLowerCase()));
    const mentionsMe = curEmpName && txt.includes(curEmpName);
    if (mentionsOther && !mentionsMe) return false;
    return true;
  });

  if (todayActivities.length === 0) {
    tl.innerHTML = `<div class="timeline-empty">
      <svg viewBox="0 0 24 24" width="40" height="40"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67V7z"/></svg>
      <p>No activity yet today. Check in to initiate your session!</p>
    </div>`;
    return;
  }

  tl.innerHTML = todayActivities.slice(0, 10).map(a => `
    <div class="timeline-item">
      <div class="timeline-dot ${a.color || 'purple'}"></div>
      <div class="timeline-body">
        <strong>${a.text}</strong>
        <span>Today · ${fmt(a.time)}</span>
      </div>
    </div>
  `).join('');
}

// ========================
// MODAL CONTROLS
// ========================
function openModal(id) {
  const m = document.getElementById(id);
  if (m) {
    m.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (m) {
    m.classList.remove('open');
    document.body.style.overflow = '';
  }
}

function closeModalOutside(e, id) {
  if (e.target.id === id) closeModal(id);
}

// ========================
// INITIALIZATION
// ========================
function init() {
  checkEmployeeLogin();
  load();
  evaluateAutoCheckout();
  evaluateAutoAbsent();
  syncProfileUI();
  syncAttendanceUI();
  renderAttLog();
  renderProjects();
  renderCalendars();
  updateDashCounts();
  updateCalendarCounts();
  renderActivity();
  renderAdminClients();
  renderAdminEmployees();
  renderAdminProjectsTime();
  syncClientsDatalist();
  updateAdminKpis();

  if (STATE.attendance.status === 'in' || STATE.attendance.status === 'lunch') {
    startAttElapsed();
  }

  // Restore active project timer ticker if one was saved as active
  // Periodic check for 7:00 PM auto check-out
  setInterval(() => {
    evaluateAutoCheckout();
  }, 30000);

  // Background cloud polling every 6 seconds so assignments & live changes arrive immediately
  if (!_specialistCloudPollInterval) {
    _specialistCloudPollInterval = setInterval(() => {
      if (!document.hidden && typeof SupabaseData !== 'undefined') {
        SupabaseData.loadAll();
      }
    }, 6000);
  }

  if (STATE.activeProjectTimer) {
    updateProjectTimerTicker();
    syncActiveTaskTopbar();
  }

  // Clear any legacy focus volume restrictions
  try { localStorage.removeItem('da_focus_vol'); } catch (e) { }

  Bhai
  rotateQuote(false);

  console.log('%c DIGITAL AMNIK OS v2.5 ', 'background:#7c3aed;color:#fff;padding:6px 14px;border-radius:4px;font-weight:900;letter-spacing:1px');
  console.log('Digital Amnik Agency Operating System Ready');
}

let _specialistCloudPollInterval = null;

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && typeof SupabaseData !== 'undefined') {
    SupabaseData.loadAll();
  }
});

window.addEventListener('online', () => {
  if (typeof SupabaseData !== 'undefined') {
    SupabaseData.loadAll();
    if (typeof syncPendingAttendanceQueue === 'function') {
      syncPendingAttendanceQueue();
    }
  }
});

document.addEventListener('DOMContentLoaded', init);
if (document.readyState === 'interactive' || document.readyState === 'complete') {
  init();
}
