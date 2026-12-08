import { useStore } from '../../store.jsx';
import { Empty, PageHeader } from '../../components/ui.jsx';

export function Security() {
  const { state } = useStore();
  return (
    <>
      <PageHeader title="Security Log" sub="Failed log-ins, blocks and account changes." />
      {state.security.length === 0 ? <Empty title="No security events">Events appear here as they happen.</Empty> : (
        <div className="list">{state.security.map((x) => <div className="item" key={x.id}><div className="item-main"><p>{x.text}</p></div><span className="small muted">{x.at}</span></div>)}</div>
      )}
    </>
  );
}
