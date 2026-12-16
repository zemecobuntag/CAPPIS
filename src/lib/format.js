export function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function stamp() {
  const d = new Date();
  return (
    d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' ' +
    d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  );
}
// Whole days until the end of the given date (YYYY-MM-DD), never below 0.
export const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(`${iso}T17:00:00`) - new Date()) / 86400000));

// True once the whole of the given date (YYYY-MM-DD) has passed.
// Deadlines close at 5:00 PM local time, as every deadline on screen says.
export const isPast = (iso) => !!iso && new Date() > new Date(`${iso}T17:00:00`);

export const uid = () => Math.random().toString(36).slice(2, 10);

export const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || '').trim());

export function downloadCsv(filename, rows) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = rows.map((r) => r.map(esc).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}