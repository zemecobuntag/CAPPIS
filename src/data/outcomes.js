// Outcome labels, worded as in the manuscript's functional requirements.
export const EVAL = { PASS: 'Passed', REV: 'For Revision', FAIL: 'Not Passed' };
export const DELIB = { REC: 'Recommended for Promotion', CORR: 'For Correction', NOT: 'Not Recommended' };
export const BOR = { YES: 'Approved', NO: 'Not Approved' };
export const OUTCOME_TONE = {
  [EVAL.PASS]: 'green', [EVAL.REV]: 'yellow', [EVAL.FAIL]: 'red',
  [DELIB.REC]: 'green', [DELIB.CORR]: 'yellow', [DELIB.NOT]: 'red',
  [BOR.YES]: 'green', [BOR.NO]: 'red',
};
