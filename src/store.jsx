import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { initialState, RESTRICTED_MSG, WRONG_MSG } from './data/mock.js';
import { CRITERIA, computePoints, sumRaw, round3 } from './lib/points.js';
import { stamp, uid, fmtDate, fmtTime } from './lib/format.js';
import { isEmail } from './lib/format.js';
import { submissionItems } from './lib/items.js';
import { nextQuarter, periodLabel, quarterOf } from './data/archive.js';
import { EVAL, DELIB, BOR } from './data/outcomes.js';

const KEY = 'cappis-demo-state';
const VERSION = initialState().version;

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === VERSION) return liftExpired(parsed);
    }
  } catch {
    /* storage unavailable, use fresh data */
  }
  return initialState();
}

// Manuscript A.1: a restriction lasts 1 hour and lifts on its own.
const HOUR = 60 * 60 * 1000;
function liftExpired(d) {
  for (const u of d.users) {
    if (u.status === 'restricted' && !(Date.now() < u.restrictedUntil)) {
      u.status = 'active';
      u.failed = 0;
      delete u.restrictedUntil;
      secLog(d, `${u.name}'s 1-hour restriction ended.`);
    }
  }
  return d;
}
const restrictedMsg = (u) =>
  `${RESTRICTED_MSG} You can log in again at ${new Date(u.restrictedUntil).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}, or ask the system administrator to reactivate it.`;

const DEACT_MSG = 'This account is deactivated. Ask the system administrator to reactivate it.';
const ROLE_WORD = { admin: 'System Admin', hrmd: 'HRMD', evaluator: 'CAPP Evaluator', applicant: 'Faculty Applicant' };
const newJourney = () => ({ coa: null, cfp: null, credentials: [], credsSubmitted: false, draftSaved: false, revisionFile: null, coaDraft: null, cfpDraft: null, borForm: null });
// Setup changes go to both logs (SRS: Retire/Edit are recorded in the System/Security Log and the Process Activity Log).
const setupLog = (d, text, detail) => {
  d.activity.unshift({ id: uid(), at: stamp(), text, ay: d.cycle.ay, ...(detail ? { detail } : {}) });
  d.activity = d.activity.slice(0, 100);
  d.security.unshift({ id: uid(), at: stamp(), text, ...(detail ? { detail } : {}) });
  d.security = d.security.slice(0, 100);
};

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

// Send the flagged item results of a submitted evaluation to the applicant as corrections.
const sendFlagged = (d, applicantId, items, from) => {
  for (const it of items) {
    addFeedback(d, applicantId, { itemId: it.id, label: it.label, note: it.note, from, kind: it.status });
    if (d.reviews[applicantId]?.[it.id]) d.reviews[applicantId][it.id].sent = true;
  }
};
const log = (d, text) => {
  d.activity.unshift({ id: uid(), at: stamp(), text, ay: d.cycle.ay });
  d.activity = d.activity.slice(0, 100);
};
const secLog = (d, text) => {
  d.security.unshift({ id: uid(), at: stamp(), text });
  d.security = d.security.slice(0, 100);
};
const notify = (d, applicantId, text) => {
  if (!d.notifications[applicantId]) d.notifications[applicantId] = [];
  d.notifications[applicantId].unshift({ id: uid(), text, at: stamp(), read: false });
};
const findApplicant = (d, id) => d.applicants.find((a) => a.id === id);
const raise = (a, n) => {
  if (a.progress < n) a.progress = n;
};
function resolveFeedback(d, applicantId, prefix) {
  for (const f of d.feedback[applicantId] || []) {
    if (!f.resolved && f.itemId.startsWith(prefix)) {
      f.resolved = true;
      if (d.reviews[applicantId]) delete d.reviews[applicantId][f.itemId];
    }
  }
}
const addFeedback = (d, applicantId, item) => {
  if (!d.feedback[applicantId]) d.feedback[applicantId] = [];
  d.feedback[applicantId].unshift({ id: uid(), resolved: false, at: stamp(), ...item });
};

function makeActions(mutate) {
  return {
    login(email, password) {
      return mutate((d) => {
        const u = d.users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
        liftExpired(d);
        if (!u) return { ok: false, error: WRONG_MSG };
        if (u.status === 'deactivated') return { ok: false, error: DEACT_MSG };
        if (u.status === 'restricted') return { ok: false, restricted: true, error: restrictedMsg(u) };
        if (u.password !== password) {
          u.failed = (u.failed || 0) + 1;
          if (u.failed >= 5) {
            u.status = 'restricted';
            u.restrictedUntil = Date.now() + HOUR;
            secLog(d, `${u.name} was restricted for 1 hour after 5 failed attempts.`);
            return { ok: false, restricted: true, error: restrictedMsg(u) };
          }
          secLog(d, `${u.name} had a failed log-in attempt (${u.failed} of 5).`);
          return { ok: false, error: WRONG_MSG };
        }
        u.failed = 0;
        d.session = { userId: u.id };
        return { ok: true, user: u };
      });
    },
    logout() {
      mutate((d) => {
        d.session = null;
      });
    },
    register(f) {
      return mutate((d) => {
        const email = f.email.trim().toLowerCase();
        if (d.users.some((u) => u.email.toLowerCase() === email)) {
          return { ok: false, error: 'An account with this email already exists. Log in instead.' };
        }
        const name = `${f.firstName.trim()[0].toUpperCase()}. ${f.lastName.trim()}`;
        const id = `ap-${uid()}`;
        const existing = d.applicants.find((a) => a.email.toLowerCase() === email);
        const applicantId = existing ? existing.id : id;
        if (!existing) {
          d.applicants.push({
            id: applicantId, name, email, college: f.college.trim(), rank: f.rank, appliedRank: 'Associate Professor',
            type: 'regular', evaluatorId: null, progress: 0, points: 0, orientationSent: false, activated: true,
            employeeId: f.employeeId.trim(),
          });
        } else {
          existing.activated = true;
        }
        if (!d.journeys[applicantId]) {
          d.journeys[applicantId] = newJourney();
        }
        d.users.push({ id: `u-${id}`, name, email: f.email.trim(), password: f.password, role: 'applicant', status: 'active', failed: 0, applicantId });
        notify(d, applicantId, 'Your account is ready. Start with your COA.');
        log(d, `${name} registered as a faculty applicant.`);
        return { ok: true };
      });
    },
    resetPassword(email) {
      return mutate((d) => {
        const u = d.users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
        if (u) secLog(d, `A password reset link was sent to ${u.name}.`);
        return { ok: true };
      });
    },
    setNewPassword(email, password) {
      return mutate((d) => {
        const u = d.users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
        if (u) {
          u.password = password;
          u.failed = 0;
          secLog(d, `${u.name} set a new password.`);
        }
        return { ok: true };
      });
    },
    changePassword(userId, current, next) {
      return mutate((d) => {
        const u = d.users.find((x) => x.id === userId);
        if (!u || u.password !== current) return { ok: false, error: 'Current password is incorrect.' };
        u.password = next;
        secLog(d, `${u.name} changed their password.`);
        return { ok: true };
      });
    },

    // ---- applicant
    submitCoa(applicantId, file) {
      mutate((d) => {
        d.journeys[applicantId].coa = file;
        d.journeys[applicantId].coaDraft = null;
        const a = findApplicant(d, applicantId);
        raise(a, 1);
        resolveFeedback(d, applicantId, 'coa');
        log(d, `${a.name} submitted the COA.`);
      });
    },
    submitCfp(applicantId, files) {
      mutate((d) => {
        d.journeys[applicantId].cfp = files;
        d.journeys[applicantId].cfpDraft = null;
        const a = findApplicant(d, applicantId);
        if (a.progress < 3) a.cfpCleared = false;
        raise(a, 2);
        a.cfpAt = new Date().toISOString().slice(0, 10);
        resolveFeedback(d, applicantId, 'cfp');
        log(d, `${a.name} submitted the CFP requirements.`);
      });
    },
    saveCoaDraft(applicantId, file) {
      mutate((d) => {
        d.journeys[applicantId].coaDraft = file;
        d.journeys[applicantId].coaSavedAt = stamp();
      });
    },

    saveCfpDraft(applicantId, files) {
      mutate((d) => {
        d.journeys[applicantId].cfpDraft = files;
        d.journeys[applicantId].cfpSavedAt = stamp();
      });
    },
    addCredential(applicantId, cred) {
      mutate((d) => {
        d.journeys[applicantId].credentials.push({ id: uid(), ...cred });
      });
    },
    removeCredential(applicantId, credId) {
      mutate((d) => {
        const j = d.journeys[applicantId];
        j.credentials = j.credentials.filter((c) => c.id !== credId);
        if (!j.credentials.some((c) => c.reused)) j.borForm = null;
      });
    },
    
    replaceCredentialFile(applicantId, credId, file) {
      mutate((d) => {
        const c = d.journeys[applicantId].credentials.find((x) => x.id === credId);
        if (c) c.file = file;
      });
    },

    reuseCredentials(applicantId, list, borForm) {
      mutate((d) => {
        const j = d.journeys[applicantId];
        j.borForm = borForm;
        log(d, `${findApplicant(d, applicantId).name} attached the BOR-approved form (resolution ${borForm.number}) for reused credentials.`);
        for (const c of list) {
          if (!j.credentials.some((x) => x.reuseId === c.reuseId)) j.credentials.push({ id: uid(), reused: true, ...c });
        }
      });
    },
    // A13: one reused credential at a time; the BOR-approved form is uploaded once, separately.
    reuseCredential(applicantId, item) {
      mutate((d) => {
        const j = d.journeys[applicantId];
        if (!j.credentials.some((x) => x.reuseId === item.reuseId)) j.credentials.push({ id: uid(), reused: true, ...item });
      });
    },
    setBorForm(applicantId, borForm) {
      mutate((d) => {
        d.journeys[applicantId].borForm = borForm;
        log(d, `${findApplicant(d, applicantId).name} attached the BOR-approved form (resolution ${borForm.number}) for reused credentials.`);
      });
    },
    saveDraft(applicantId) {
      mutate((d) => {
        d.journeys[applicantId].draftSaved = true;
      });
    },
    submitCredentials(applicantId) {
      mutate((d) => {
        const j = d.journeys[applicantId];
        const a = findApplicant(d, applicantId);
        j.credsSubmitted = true;
        raise(a, 3);
        a.points = round3(computePoints(sumRaw(j.credentials), a.appliedRank, d.setup).total);
        resolveFeedback(d, applicantId, 'cred');
        log(d, `${a.name} submitted rank credentials.`);
      });
    },
    saveRevision(applicantId, files, note, submit) {
      mutate((d) => {
        d.journeys[applicantId].revision = { files, note, submitted: submit };
        log(d, `${findApplicant(d, applicantId).name} ${submit ? 'submitted final revisions' : 'saved a draft of the final revisions'}.`);
      });
    },
    markRead(applicantId) {
      mutate((d) => {
        for (const n of d.notifications[applicantId] || []) n.read = true;
      });
    },

    // ---- evaluator
    setReview(applicantId, itemId, review, evaluatorName, label) {
      mutate((d) => {
        if (!d.reviews[applicantId]) d.reviews[applicantId] = {};
        d.reviews[applicantId][itemId] = review;
        // COA results reach the applicant at once; CFP and credential results go out when the evaluation is submitted.
        if (itemId.startsWith('coa') && ['revision', 'invalid'].includes(review.status)) {
          addFeedback(d, applicantId, { itemId, label, note: review.note, from: evaluatorName, kind: review.status });
          notify(d, applicantId, `${evaluatorName} asked for a correction on ${label}.`);
          const a = findApplicant(d, applicantId);
          log(d, `${evaluatorName} ${review.status === 'invalid' ? 'marked as not verified' : 'requested a revision on'} ${label} for ${a.name}.`);
        }
      });
    },
    screenCfp(applicantId, r, evaluatorName, flagged = []) {
      mutate((d) => {
        const a = findApplicant(d, applicantId);
        if (!d.cfpScreening) d.cfpScreening = {};
        d.cfpScreening[applicantId] = { outcome: r.outcome, note: r.note, at: stamp() };
        if (r.outcome === EVAL.PASS) {
          a.cfpCleared = true;
          notify(d, applicantId, `CFP outcome: ${EVAL.PASS}. ${evaluatorName} passed your CFP requirements. Rank credentials are now open.`);
          log(d, `${evaluatorName} recorded the CFP outcome of ${a.name} (${EVAL.PASS}).`);
        } else if (r.outcome === EVAL.FAIL) {
          a.cfpCleared = false;
          notify(d, applicantId, `CFP outcome: ${EVAL.FAIL}. ${r.note}`);
          log(d, `${evaluatorName} recorded the CFP outcome of ${a.name} (${EVAL.FAIL}).`);
        } else {
          a.cfpCleared = false;
          if (flagged.length) sendFlagged(d, applicantId, flagged, evaluatorName);
          else addFeedback(d, applicantId, { itemId: 'cfp-screening', label: 'CFP requirements', note: r.note, from: evaluatorName, kind: 'revision' });
          if (r.updateCoa) addFeedback(d, applicantId, { itemId: 'coa-screening', label: 'COA', note: r.note, from: evaluatorName, kind: 'revision' });
          notify(d, applicantId, `CFP outcome: ${EVAL.REV}. ${evaluatorName} asked for a correction on your CFP requirements${r.updateCoa ? ' and COA' : ''}.`);
          log(d, `${evaluatorName} requested a CFP revision from ${a.name}${r.updateCoa ? ' (COA flagged for update)' : ''}.`);
        }
      });
    },
    // Figma "Submit credentials evaluation": item results are already saved; this emails the applicant once.
    sendCredentialEvaluation(applicantId, evaluatorName, items, coaNote) {
      mutate((d) => {
        const a = findApplicant(d, applicantId);
        const flagged = items.length;
        sendFlagged(d, applicantId, items, evaluatorName);
        if (coaNote) addFeedback(d, applicantId, { itemId: 'coa-screening', label: 'COA', note: coaNote, from: evaluatorName, kind: 'revision' });
        notify(d, applicantId, flagged ? `${evaluatorName} sent your credentials evaluation: ${flagged} item${flagged > 1 ? 's need' : ' needs'} correction${coaNote ? ', and your COA needs updating' : ''}.` : `${evaluatorName} sent your credentials evaluation: every credential is satisfied.`);
        log(d, `${evaluatorName} sent the credentials evaluation of ${a.name} (${flagged} item${flagged === 1 ? '' : 's'} to correct).`);
      });
    },
    setComment(applicantId, text) {
      mutate((d) => {
        d.comments[applicantId] = text;
      });
    },
    saveEvaluation(applicantId, ev) {
      mutate((d) => {
        d.evaluations[applicantId] = { ...(d.evaluations[applicantId] || {}), ...ev, confirmed: false };
      });
    },
    confirmEvaluation(applicantId, ev, evaluatorName) {
      mutate((d) => {
        d.evaluations[applicantId] = { ...ev, confirmed: true, at: stamp() };
        const a = findApplicant(d, applicantId);
        raise(a, 4);
        notify(d, applicantId, `Your evaluation is complete (${ev.outcome}).`);
        log(d, `${evaluatorName} confirmed the evaluation for ${a.name} (${ev.outcome}).`);
      });
    },

    // ---- HRMD
    recordApplicant(f) {
      return mutate((d) => {
        const email = f.email.trim().toLowerCase();
        if (d.applicants.some((a) => a.email.toLowerCase() === email)) {
          return { ok: false, field: 'email', error: 'This email is already recorded as an applicant.' };
        }
        if (d.applicants.some((a) => a.employeeId === f.employeeId.trim())) {
          return { ok: false, field: 'employeeId', error: 'This employee ID is already recorded.' };
        }
        const parts = f.name.trim().split(/\s+/);
        const short = parts.length > 1 ? `${parts[0][0].toUpperCase()}. ${parts[parts.length - 1]}` : parts[0];
        d.applicants.push({
          id: `ap-${uid()}`, name: short, fullName: f.name.trim(), employeeId: f.employeeId.trim(), email: f.email.trim(), college: f.college.trim(),
          rank: f.rank, appliedRank: f.appliedRank, type: 'regular', evaluatorId: null, progress: 0, points: 0,
          orientationSent: false, activated: false,
        });
        log(d, `HRMD recorded ${short} as an applicant.`);
        return { ok: true, name: short };
      });
    },
    sendOrientation(ids) {
      return mutate((d) => {
        const pending = d.applicants.filter((a) => !a.orientationSent && (!ids || ids.includes(a.id)));
        const today = new Date().toISOString().slice(0, 10);
        pending.forEach((a) => {
          a.orientationSent = true;
          a.orientationAt = today;
        });
        if (pending.length) log(d, `Orientation sent to ${pending.length} applicant${pending.length > 1 ? 's' : ''}.`);
        return pending.length;
      });
    },
    resendLink(applicantId) {
      mutate((d) => {
        log(d, `Activation link resent to ${findApplicant(d, applicantId).name}.`);
      });
    },
    setCycle(cycle) {
      mutate((d) => {
        const label = { ay: 'Academic year', orientation: 'Orientation', deadline: 'Submission deadline', deadlineTime: 'Submission time', resubmissionDeadline: 'Resubmission deadline', resubmissionTime: 'Resubmission time', deliberation: 'Deliberation', revisionDeadline: 'Revision deadline', revisionTime: 'Revision time' };
        const show = (k, v) => (!v ? '—' : /Time$/.test(k) ? fmtTime(v) : k === 'ay' ? v : fmtDate(v));
        const was = { deadlineTime: '17:00', revisionTime: '17:00', ...d.cycle };
        const changes = Object.keys(label).filter((k) => was[k] !== cycle[k]).map((k) => `${label[k]}: ${show(k, was[k])} → ${show(k, cycle[k])}`);
        d.cycle = cycle;
        d.cycleClosed = false;
        log(d, `HRMD updated the promotion cycle dates${changes.length ? ` (${changes.join('; ')})` : ''}.`);
      });
    },
    markExported(applicantId) {
      mutate((d) => {
        const a = findApplicant(d, applicantId);
        a.summaryExportedAt = new Date().toISOString().slice(0, 10);
        log(d, `HRMD exported the evaluation summary of ${a.name}.`);
      });
    },
    viewDocument(applicantId, label) {
      mutate((d) => {
        log(d, `HRMD opened ${label} of ${findApplicant(d, applicantId).name}.`);
      });
    },
    assign(ids, evaluatorId, reassign, reason = '') {
      mutate((d) => {
        const ev = d.users.find((u) => u.id === evaluatorId);
        for (const id of ids) {
          const a = findApplicant(d, id);
          a.evaluatorId = evaluatorId;
          a.assignedAt = new Date().toISOString().slice(0, 10);
          notify(d, id, `${ev.name} is now your evaluator.`);
        }
        log(d, `HRMD ${reassign ? 'reassigned' : 'assigned'} ${ev.name} to ${ids.length} applicant${ids.length > 1 ? 's' : ''}.${reason ? ` Reason: ${reason}` : ''}`);
      });
    },
    recordDeliberation(applicantId, data) {
      mutate((d) => {
        d.deliberation[applicantId] = { ...data, at: stamp() };
        const a = findApplicant(d, applicantId);
        raise(a, 5);
        notify(d, applicantId, `Deliberation outcome recorded: ${data.outcome}.${data.corrections ? ` Corrections are required by ${fmtDate(data.revisionDeadline)}.` : ''}`);
        log(d, `HRMD recorded the deliberation outcome for ${a.name} (${data.outcome}).`);
      });
    },
    recordBor(applicantId, data) {
      mutate((d) => {
        d.bor[applicantId] = { ...data, at: stamp() };
        const a = findApplicant(d, applicantId);
        raise(a, 6);
        notify(d, applicantId, `BOR decision: ${data.decision} (${data.number}).`);
        log(d, `HRMD recorded the BOR decision for ${a.name}: ${data.decision} (${data.number}).`);
      });
    },

    // Close the promotion cycle: deliberated applications move to the Records Archive
    // under the cycle's year and quarter; For Correction applicants roll over to the next quarter.
    closeCycle() {
      return mutate((d) => {
        const period = quarterOf(d.cycle.deadline);
        const next = nextQuarter(period);
        if (!d.archive) d.archive = [];
        const ready = d.applicants.filter((a) => !a.archived && d.deliberation[a.id] && (d.deliberation[a.id].outcome !== DELIB.REC || d.bor[a.id]));
        const at = stamp();
        let rolled = 0;
        for (const a of ready) {
          const delib = d.deliberation[a.id];
          const ev = d.evaluations[a.id] || {};
          const reviews = d.reviews[a.id] || {};
          const status = { verified: 'Verified', revision: 'Revision requested', invalid: 'Not Verified' };
          const docs = submissionItems(a, d.journeys[a.id]).map((i) => ({ label: i.label, file: i.file, status: status[reviews[i.id]?.status] || 'Verified' }));
          const deferred = delib.outcome === DELIB.CORR;
          d.archive.push({
            id: `arc-${uid()}`, year: period.year, quarter: period.quarter, applicantId: a.id,
            name: a.name, college: a.college, appliedRank: a.appliedRank,
            evaluator: d.users.find((u) => u.id === a.evaluatorId)?.name || 'Not assigned',
            points: a.points, evalOutcome: ev.outcome || EVAL.PASS, outcome: delib.outcome,
            bor: d.bor[a.id] ? { decision: d.bor[a.id].decision || BOR.YES, number: d.bor[a.id].number, date: d.bor[a.id].date } : null,
            nextStep: deferred ? `Rolled over to ${periodLabel(next)}` : '',
            closedAt: new Date().toISOString().slice(0, 10), docs,
          });
          if (deferred) {
            // stays in the next cycle: evaluation reopens with the same credentials
            rolled += 1;
            delete d.deliberation[a.id];
            delete d.evaluations[a.id];
            a.progress = 3;
            notify(d, a.id, `Your application is For Correction and rolls over to ${periodLabel(next)}. Your evaluator reviews it again.`);
          } else {
            a.archived = true;
            notify(d, a.id, `Your completed application is now kept in the Records Archive under ${periodLabel(period)}.`);
          }
        }
        log(d, `HRMD closed the ${periodLabel(period)} cycle: ${ready.length} application${ready.length === 1 ? '' : 's'} archived${rolled ? `, ${rolled} rolled over to ${periodLabel(next)}` : ''}.`);
        d.lastClosed = { ...period, at, count: ready.length, rolled };
        d.cycleClosed = true;
        return { count: ready.length, rolled, period, next };
      });
    },

    // ---- admin
    createUser(f) {
      return mutate((d) => {
        const email = f.email.trim().toLowerCase();
        if (d.users.some((u) => u.email.toLowerCase() === email)) return { ok: false, error: 'An account with this email already exists.' };
        const user = { id: `u-${uid()}`, name: f.name.trim(), email: f.email.trim(), password: `Temp${Math.floor(1000 + Math.random() * 9000)}`, role: f.role, status: 'active', failed: 0 };
        if (f.role === 'applicant') {
          const ap = d.applicants.find((a) => a.email.toLowerCase() === email);
          if (!ap) return { ok: false, error: 'Record this applicant under HRMD first, then create the account.' };
          ap.activated = true;
          user.applicantId = ap.id;
          if (!d.journeys[ap.id]) d.journeys[ap.id] = newJourney();
        }
        d.users.push(user);
        secLog(d, `The system administrator created a ${ROLE_WORD[f.role]} account for ${user.name}.`);
        return { ok: true, name: user.name, temp: user.password };
      });
    },
    updateUser(userId, f) {
      return mutate((d) => {
        const u = d.users.find((x) => x.id === userId);
        const oldRole = u.role;
        // Figma A7: an admin can't change the email of an active account, so the email is left as it is.
        u.name = f.name.trim();
        if (u.role !== 'applicant' && f.role) u.role = f.role;
        const text = `The system administrator updated the account of ${u.name}${oldRole !== u.role ? ` (role changed from ${ROLE_WORD[oldRole]} to ${ROLE_WORD[u.role]})` : ''}.`;
        secLog(d, f.reason ? `${text} Reason: ${f.reason}` : text);
        return { ok: true, name: u.name };
      });
    },
    setUserStatus(userId, status, reason = '') {
      mutate((d) => {
        const u = d.users.find((x) => x.id === userId);
        // Figma A1: accounts can't be deactivated while a promotion cycle is in progress.
        if (status === 'deactivated' && d.cycleClosed !== true) return;
        const was = u.status;
        u.status = status;
        if (status === 'deactivated') {
          // Shown on the Deactivated list (Figma A2).
          u.deactivatedAt = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          u.deactivatedBy = 'System Admin';
          u.deactivatedReason = reason;
        }
        if (status === 'active') {
          u.failed = 0;
          delete u.restrictedUntil;
          if (was === 'deactivated') {
            delete u.deactivatedAt;
            delete u.deactivatedBy;
            delete u.deactivatedReason;
          }
        }
        const text = status === 'deactivated' ? `${u.name} was deactivated by the system administrator.`
          : was === 'restricted' ? `The restriction on ${u.name} was lifted by the system administrator.`
          : `${u.name} was reactivated by the system administrator. A new password setup link was emailed to their campus address.`;
        secLog(d, reason ? `${text} Reason: ${reason}` : text);
      });
    },
    
    // Figma C8: a new credential category with its weight for each rank. It starts in a later cycle,
    // so applications in the current cycle keep the seven ISRP criteria.
    addCategory({ label, code, weights }, meta) {
      mutate((d) => {
        const key = `cat-${uid()}`;
        d.setup.categories = [...(d.setup.categories || []), { key, label, code, from: meta.from }];
        d.setup.types[key] = [];
        for (const [r, w] of Object.entries(weights)) d.setup.weights[r] = { ...d.setup.weights[r], [key]: Number(w) || 0 };
        const shown = Object.entries(weights).map(([r, w]) => `${r} ${Number(w) || 0}`).join(' · ');
        setupLog(d, `Category "${label}" (${code}) was added.`, { event: 'Category added', target: `${code} · ${label}`, after: `Weights: ${shown} · ${label}`, ...meta });
      });
    },
    saveSetup(setup) {
      mutate((d) => {
        d.setup = { ...d.setup, ...setup };
        setupLog(d, 'The system administrator updated the rank and points setup.');
      });
    },
    // Rank tables: kind is 'weights' | 'base' | 'levels'. Every save makes the next setup version.
    saveRankTable(kind, values, meta) {
      mutate((d) => {
        const before = d.setup[kind];
        const changes = [];
        const fmtV = (v) => (v === null || v === undefined || (kind === 'weights' && Number(v) === 0) ? '–' : String(v));
        if (kind === 'weights') {
          for (const r of Object.keys(values)) for (const k of Object.keys(values[r])) {
            if (Number(before[r][k]) !== Number(values[r][k])) changes.push(`${r} ${CRITERIA.find((c) => c.key === k).label} ${fmtV(before[r][k])} → ${fmtV(values[r][k])}`);
          }
          d.setup.weights = { ...before, ...Object.fromEntries(Object.keys(values).map((r) => [r, { ...before[r], ...values[r] }])) };
        } else if (kind === 'base') {
          for (const r of Object.keys(values)) if (Number(before[r]) !== Number(values[r])) changes.push(`${r} ${before[r]} → ${values[r]}`);
          d.setup.base = { ...before, ...values };
        } else {
          for (const r of Object.keys(values)) values[r].forEach((v, i) => {
            if ((before[r][i] ?? null) !== (v ?? null)) changes.push(`${r} Level ${['I', 'II', 'III', 'IV', 'V', 'VI'][i]} ${fmtV(before[r][i])} → ${fmtV(v)}`);
          });
          d.setup.levels = values;
        }
        const from = d.setup.version;
        d.setup.version = from + 1;
        d.setup.takesEffect = meta.takesEffect;
        const name = { weights: 'Weights', base: 'Base points', levels: 'Points needed for each rank' }[kind];
        setupLog(d, `${name} edited. Setup v${from} → v${from + 1}, takes effect from the ${meta.takesEffect}. Reason: ${meta.reason}${meta.reference ? ` Reference: ${meta.reference}.` : ''} Before and after: ${changes.length ? changes.join('; ') : 'no values changed'}.`);
      });
    },
    // meta: { reason, from, ref } from the Figma "Save this change" panel; kept in the Security Log entry.
    saveRequirement(criterion, req, meta = {}) {
      mutate((d) => {
        if (!d.setup.types[criterion]) d.setup.types[criterion] = [];
        const list = d.setup.types[criterion];
        const cat = [...CRITERIA, ...(d.setup.categories || [])].find((c) => c.key === criterion)?.label;
        if (req.id) {
          const t = list.find((x) => x.id === req.id);
          setupLog(d, `Requirement "${t.label}" (${t.points} points) was edited to "${req.label}" (${req.points} points).`, { event: 'Point values edited', target: `${cat} › ${req.label}`, before: `${t.label} · ${t.points} points`, after: `${req.label} · ${req.points} points`, ...meta });
          t.label = req.label;
          t.points = req.points;
          t.docs = req.docs || [];
        } else {
          list.push({ id: `${criterion}-${uid()}`, label: req.label, points: req.points, docs: req.docs || [], retired: false });
          setupLog(d, `Requirement "${req.label}" (${req.points} points) was added.`, { event: 'Requirement added', target: `${cat} › ${req.label}`, after: `${req.label} · ${req.points} points`, ...meta });
        }
      });
    },
    setRequirementRetired(criterion, id, retired, meta = {}) {
      mutate((d) => {
        const t = d.setup.types[criterion].find((x) => x.id === id);
        t.retired = retired;
        t.retiredInfo = retired ? { at: new Date().toISOString().slice(0, 10), ...meta } : null;
        const cat = [...CRITERIA, ...(d.setup.categories || [])].find((c) => c.key === criterion)?.label;
        setupLog(d, `Requirement "${t.label}" was ${retired ? 'retired' : 'restored'}.`, { event: retired ? 'Requirement retired' : 'Requirement restored', target: `${cat} › ${t.label}`, ...meta });
      });
    },
    // Eligibility requirements (Figma 01–11). kind: 'considerations' | 'entry'; list replaces the saved list.
    saveEligibility(kind, list, text, meta = {}) {
      mutate((d) => {
        d.setup[kind] = list;
        setupLog(d, text, { event: kind === 'entry' ? 'Entry requirement saved' : 'Consideration saved', target: text, ...meta });
      });
    },
  };
}

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);
  const ref = useRef(state);
  const mutate = useCallback((fn) => {
    const d = structuredClone(ref.current);
    const result = fn(d);
    ref.current = d;
    setState(d);
    try {
      localStorage.setItem(KEY, JSON.stringify(d));
    } catch {
      /* ignore */
    }
    return result;
  }, []);
  const actions = useMemo(() => makeActions(mutate), [mutate]);
  const value = useMemo(() => ({ state, actions }), [state, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const { state } = useStore();
  const user = state.session ? state.users.find((u) => u.id === state.session.userId) : null;
  const applicant = user?.applicantId ? state.applicants.find((a) => a.id === user.applicantId) : null;
  return { user, applicant };
}

export { isEmail };