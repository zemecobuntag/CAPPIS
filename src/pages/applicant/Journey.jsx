import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Banner, Notice, PageHeader } from '../../components/ui.jsx';
import { fmtDate } from '../../lib/format.js';
import { useMine, STEPS, stepState, TONE } from './shared.jsx';
import { BOR, DELIB } from '../../data/outcomes.js';

export function Journey() {
  const { state, applicant, p, cleared } = useMine();
  const outcome = state.deliberation[applicant.id]?.outcome;
  const nav = useNavigate();
  const [dlg, setDlg] = useState(null);
  const c = state.cycle;
  const banner =
    p === 0 ? 'Start with your COA. The next stages open one after another.' :
    p === 1 ? 'COA submitted. Continue with your CFP requirements.' :
    p === 2 && !applicant.evaluatorId ? 'CFP requirements submitted. HRMD is assigning an evaluator to evaluate them.' :
    p === 2 && !cleared ? 'Your evaluator is evaluating your CFP requirements. Rank credentials open after a Passed CFP outcome.' :
    p === 2 ? 'Your CFP outcome is Passed. Add your rank credentials next.' :
    p === 3 ? 'All three submissions are in. Your CAPP evaluator will review them.' :
    p === 4 ? 'Your evaluation is complete. The deliberation is next.' :
    p === 5 && outcome === DELIB.REC ? 'The CAPP recommended you for promotion. HRMD records the BOR decision once the resolution reaches the campus.' :
    p === 5 ? 'The deliberation is done. Check your outcome and notices.' :
    `The BOR decision is recorded: ${state.bor[applicant.id]?.decision || BOR.YES}. Your application is complete.`;

  function click(s) {
    const st = stepState(s.n, p, cleared, outcome);
    if (s.route && st !== 'Locked') return nav(s.route);
    if (st === 'Locked' && s.n === 2) return setDlg(['CFP requirements are locked', 'Submit your COA first. This stage opens after your COA is submitted.']);
    if (st === 'Locked' && s.n === 3) return setDlg(['Rank credentials are locked', p < 2 ? 'Submit your CFP requirements first.' : 'Your evaluator must record a Passed CFP outcome first. This stage opens after that.']);
    if (s.n === 4) return setDlg(['Evaluation', `Your CAPP evaluator reviews your documents and records findings. ${applicant.evaluatorId ? 'An evaluator is assigned.' : 'HRMD assigns your evaluator after you submit your CFP requirements.'}`]);
    if (s.n === 5) return setDlg(['Deliberation', `The CAPP deliberates on ${fmtDate(c.deliberation)}. HRMD records the outcome here afterward.`]);
    return setDlg(['Final revisions and BOR resolution', `Revisions are due within 3 to 5 days after the deliberation (last day ${fmtDate(c.revisionDeadline)}). HRMD records the BOR resolution.`]);
  }

  return (
    <>
      <PageHeader title="My Promotion Journey" sub="Six steps from COA to BOR resolution." />
      <Banner>{banner}</Banner>
      <div className="steps">
        {STEPS.map((s) => {
          const st = stepState(s.n, p, cleared, outcome);
          return (
            <button key={s.n} type="button" className={`step${st === 'Submitted' || st === 'Complete' || st === 'Done' ? ' done' : ''}${st === 'Locked' ? ' locked' : ''}`} onClick={() => click(s)}>
              <span className="step-num">{s.n}</span>
              <span className="step-body"><strong>{s.title}</strong>{s.route && st === 'Submitted' && <small>View submission</small>}</span>
              <Badge tone={TONE[st]}>{st}</Badge>
            </button>
          );
        })}
      </div>
      {dlg && <Notice title={dlg[0]} onClose={() => setDlg(null)}>{dlg[1]}</Notice>}
    </>
  );
}
