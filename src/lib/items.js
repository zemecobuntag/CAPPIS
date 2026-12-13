import { CRITERIA } from './points.js';
import { CFP_ITEMS } from './cfp.js';

const label = (key) => CRITERIA.find((c) => c.key === key)?.label ?? key;

// Documents an evaluator reviews for one applicant.
export function submissionItems(applicant, journey) {
  if (journey) {
    const items = [];
    if (journey.coa) items.push({ id: 'coa', group: 'coa', label: 'COA', file: journey.coa.name });
    if (journey.cfp) {
      for (const it of CFP_ITEMS) {
        const e = journey.cfp[it.key];
        if (e) items.push({ id: `cfp-${it.key}`, group: 'cfp', label: `CFP · ${it.title}`, file: it.uses || (e.files || []).filter(Boolean).map((f) => f.name).join(', ') });
      }
    }
    for (const c of journey.credentials) {
      items.push({
        id: `cred-${c.id}`,
        group: 'cred',
        label: `${label(c.criterion)} · ${c.title}`,
        file: c.reused ? 'Reused from a previous promotion' : c.file?.name,
        points: c.points,
        reused: !!c.reused,
        bor: c.reused && journey.borForm ? { file: journey.borForm.file?.name, number: journey.borForm.number, date: journey.borForm.date } : null,
      });
    }
    return items;
  }
  const slug = applicant.id;
  return [
    { id: 'coa', group: 'coa', label: 'COA', file: `${slug}-coa.pdf` },
    { id: 'cfp-ftl', group: 'cfp', label: 'CFP · Faculty teaching load', file: `${slug}-ftl.pdf` },
    { id: 'cred-load', group: 'cred', label: 'Teaching load record', file: `${slug}-teaching-load.pdf`, points: 12 },
    { id: 'cred-f14', group: 'cred', label: 'Form 14 (reused)', file: 'Reused from a previous promotion', points: 10, reused: true, bor: { file: `${slug}-bor-form.pdf`, number: '2024-117', date: '2024-08-14' } },
    { id: 'cred-prod', group: 'cred', label: 'Productivity · Journal article', file: `${slug}-article.pdf`, points: 15 },
  ];
}

export function reviewSummary(items, reviews = {}) {
  const verified = items.filter((i) => reviews[i.id]?.status === 'verified').length;
  const flagged = items.filter((i) => ['revision', 'invalid'].includes(reviews[i.id]?.status)).length;
  return { total: items.length, verified, flagged, pending: items.length - verified - flagged };
}
