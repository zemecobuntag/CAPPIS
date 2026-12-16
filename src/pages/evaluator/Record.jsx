import { useState } from 'react';
import { BackLink, Badge, Banner, Button, Card, KV, Modal, PageHeader, Textarea } from '../../components/ui.jsx';
import { statusOf, cfpCleared } from '../../data/mock.js';
import { reviewSummary } from '../../lib/items.js';
import { useTarget, statusTone, NotFoundApplicant } from './shared.jsx';

export function Record() {
  const t = useTarget();
  const [view, setView] = useState(null);
  const [comment, setComment] = useState(null);
  const [saved, setSaved] = useState(false);
  if (!t.applicant || t.applicant.progress < 2) return <NotFoundApplicant />;
  const a = t.applicant;
  const sum = reviewSummary(t.items, t.reviews);
  const text = comment ?? t.state.comments[a.id] ?? '';
  return (
    <>
      <BackLink to="/evaluator/assigned">Assigned Applicants</BackLink>
      <PageHeader title={a.name} sub={a.college} actions={<Badge tone={statusTone(a)}>{statusOf(a, t.state)}</Badge>} />
      {!t.isMine && <Banner tone="warn" title="View only">You are viewing another evaluator's applicant. Only the assigned evaluator can record findings.</Banner>}
      {t.isMine && t.evaluation?.confirmed && <Banner tone="success" title="Evaluation confirmed">Only HRMD can change the outcome now.</Banner>}
      <Card title="Applicant record">
        <KV items={[['Current rank', a.rank], ['Rank applied for', a.appliedRank], ['Applicant type', a.type === 'new_recruit' ? 'New recruit' : 'Regular'], ['Email', a.email], ['Documents verified', `${sum.verified} of ${sum.total}`], ['Flagged', String(sum.flagged)]]} />
      </Card>
      <Card title="Documents">
        <div className="list">
          {t.items.map((i) => (
            <div className="row-between" key={i.id}>
              <span><strong>{i.label}</strong><br /><span className="small muted">{i.file}</span></span>
              <span className="row">
                <Badge tone={t.reviews[i.id]?.status === 'verified' ? 'green' : t.reviews[i.id] ? 'red' : 'gray'}>{t.reviews[i.id]?.status === 'verified' ? 'Verified' : t.reviews[i.id]?.status === 'revision' ? 'Revision requested' : t.reviews[i.id]?.status === 'invalid' ? 'Not Verified' : 'Not reviewed'}</Badge>
                <Button size="sm" variant="secondary" onClick={() => setView(i)}>View</Button>
              </span>
            </div>
          ))}
        </div>
      </Card>
      <Card title="Comment">
        <Textarea label="Comment for this applicant" value={text} disabled={t.locked} onChange={(e) => { setComment(e.target.value); setSaved(false); }} hint="Visible to you and HRMD." />
        {!t.locked && <div className="row"><Button variant="secondary" onClick={() => { t.actions.setComment(a.id, text); setSaved(true); }}>Save comment</Button>{saved && <span className="small muted">Comment saved.</span>}</div>}
      </Card>
      {t.isMine && a.progress === 2 && !cfpCleared(a) && <Banner title="CFP outcome needed" action={<Button size="sm" to={`/evaluator/coa-cfp/${a.id}`}>Evaluate COA & CFP</Button>}>The applicant cannot add credentials until you record a Passed CFP outcome.</Banner>}
      {t.isMine && (
        <div className="row">
          <Button to={`/evaluator/coa-cfp/${a.id}`}>Evaluate COA & CFP</Button>
          <Button to={`/evaluator/credentials/${a.id}`}>Evaluate credentials</Button>
          <Button variant="secondary" to={`/evaluator/outcome/${a.id}`}>Points & outcome</Button>
        </div>
      )}
      {view && (
        <Modal title="Document view" onClose={() => setView(null)} actions={<Button onClick={() => setView(null)}>Close</Button>}>
          <strong>{view.label}</strong>
          <p>File: {view.file}</p>
          <p className="small">Preview is not available in this demo. A real deployment would show the uploaded file here.</p>
        </Modal>
      )}
    </>
  );
}