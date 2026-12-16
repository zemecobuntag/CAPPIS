import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

export function Button({ variant = 'primary', size, to, className = '', children, ...rest }) {
  const cls = `btn btn-${variant}${size === 'sm' ? ' btn-sm' : ''} ${className}`.trim();
  if (to) {
    return (
      <Link className={cls} to={to} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  );
}

export function Badge({ tone = 'gray', children }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function Card({ title, action, children, className = '' }) {
  return (
    <section className={`card ${className}`.trim()}>
      {(title || action) && (
        <div className="card-head">
          {title && <h2>{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({ title, sub, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Banner({ tone = 'info', title, children, action }) {
  return (
    <div className={`banner banner-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <div>
        {title && <strong>{title}</strong>}
        {children && <p>{children}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      </div>
      <h3>{title}</h3>
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}

export function Skeleton({ rows = 3 }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  );
}

export function useLoading(ms = 450) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}

export function Field({ label, error, hint, children, htmlFor }) {
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      {label && <label htmlFor={htmlFor}>{label}</label>}
      {children}
      {hint && !error && <p className="hint">{hint}</p>}
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ label, error, hint, ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={id}>
      <input id={id} aria-invalid={!!error} {...rest} />
    </Field>
  );
}

export function Select({ label, error, hint, options, onChange, onBlur, ...rest }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <Field label={label} error={error} hint={hint} htmlFor={id}>
      <select
        id={id}
        aria-invalid={!!error}
        data-open={open || undefined}
        onMouseDown={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key === 'ArrowDown')) setOpen(true);
          if (e.key === 'Escape' || e.key === 'Tab') setOpen(false);
        }}
        onChange={(e) => { setOpen(false); onChange?.(e); }}
        onBlur={(e) => { setOpen(false); onBlur?.(e); }}
        {...rest}
      >
        {options.map((o) => {
          const v = typeof o === 'string' ? { value: o, label: o } : o;
          return (
            <option key={v.value} value={v.value}>
              {v.label}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

export function Textarea({ label, error, hint, ...rest }) {
  const id = useId();
  return (
    <Field label={label} error={error} hint={hint} htmlFor={id}>
      <textarea id={id} rows={4} aria-invalid={!!error} {...rest} />
    </Field>
  );
}

export function Modal({ title, children, actions, onClose }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Focus the dialog once when it opens. Callers pass a new onClose every render, so it must not
  // be a dependency, or every keystroke would move focus out of the field being typed in.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && close.current?.();
    document.addEventListener('keydown', onKey);
    ref.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  return (
    <div className="modal-root">
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <h2>{title}</h2>
        <div className="modal-body">{children}</div>
        {actions && <div className="modal-actions">{actions}</div>}
      </div>
    </div>
  );
}

// Simple confirm dialog: title, body, Cancel + confirm.
export function Confirm({ title, children, confirmLabel = 'Confirm', onConfirm, onCancel, cancelLabel = 'Cancel' }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      actions={
        <>
          <Button variant="secondary" onClick={onCancel}>{cancelLabel}</Button>
          <Button onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}

export function Notice({ title, children, onClose, label = 'OK' }) {
  return (
    <Modal title={title} onClose={onClose} actions={<Button onClick={onClose}>{label}</Button>}>
      {children}
    </Modal>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          className={value === t.value ? 'tab active' : 'tab'}
          onClick={() => onChange(t.value)}
        >
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

const MAX_BYTES = 10 * 1024 * 1024;
const OK_EXT = ['pdf', 'jpg', 'jpeg', 'png'];

export function validateFile(file) {
  if (!file) return 'Choose a file to continue.';
  const ext = file.name.split('.').pop().toLowerCase();
  if (!OK_EXT.includes(ext)) return 'Unsupported file type. Upload a PDF, JPG or PNG file.';
  if (file.size > MAX_BYTES) return 'File is too large. The maximum size is 10 MB.';
  return '';
}

const kb = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

// value: {name,size} | null. onChange receives {name,size} or null plus error text.
export function FilePicker({ label, value, onChange, error, hint = 'PDF, JPG or PNG. Up to 10 MB.', disabled }) {
  const id = useId();
  const [localError, setLocalError] = useState('');
  const shown = error || localError;
  function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    const msg = validateFile(f);
    setLocalError(msg);
    onChange(msg ? null : { name: f.name, size: f.size });
  }
  return (
    <Field label={label} error={shown} hint={hint} htmlFor={id}>
      <div className={`filepick${shown ? ' has-error' : ''}`}>
        <input id={id} type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pick} disabled={disabled} aria-label={label} />
        {value && (
          <div className="file-chip">
            <span>{value.name}</span>
            <small>{kb(value.size)}</small>
          </div>
        )}
      </div>
    </Field>
  );
}

export function Stat({ label, value, tone }) {
  return (
    <div className={`stat${tone ? ` stat-${tone}` : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

export function KV({ items }) {
  return (
    <dl className="kv">
      {items.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function BackLink({ to, children = 'Back' }) {
  return (
    <Link to={to} className="back">
      {'‹ '}
      {children}
    </Link>
  );
}

export function Check({ checked, onChange, children }) {
  return (
    <label className="cb">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="box"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.6 2.6L10 3.4" /></svg></span>
      <span>{children}</span>
    </label>
  );
}