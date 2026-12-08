const STYLES = {
  active: 'bg-blue-50 text-[#2563EB] border-blue-200',
  completed: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  issued: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  present: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  approved: 'bg-emerald-50 text-[#16A34A] border-emerald-200',
  onboarding: 'bg-sky-50 text-sky-700 border-sky-200',
  upcoming: 'bg-sky-50 text-sky-700 border-sky-200',
  pending: 'bg-amber-50 text-[#D97706] border-amber-200',
  pending_completion: 'bg-amber-50 text-[#D97706] border-amber-200',
  leave: 'bg-amber-50 text-[#D97706] border-amber-200',
  in_progress: 'bg-blue-50 text-[#2563EB] border-blue-200',
  submitted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  under_review: 'bg-amber-50 text-[#D97706] border-amber-200',
  revision_required: 'bg-red-50 text-[#DC2626] border-red-200',
  absent: 'bg-red-50 text-[#DC2626] border-red-200',
  revoked: 'bg-red-50 text-[#DC2626] border-red-200',
  rejected: 'bg-red-50 text-[#DC2626] border-red-200',
  terminated: 'bg-red-50 text-[#DC2626] border-red-200',
  closed: 'bg-slate-100 text-[#64748B] border-[#E2E8F0]',
  holiday: 'bg-slate-100 text-[#64748B] border-[#E2E8F0]',
  assigned: 'bg-slate-100 text-[#475569] border-[#E2E8F0]',
  high: 'bg-red-50 text-[#DC2626] border-red-200',
  urgent: 'bg-red-100 text-[#DC2626] border-red-300',
  medium: 'bg-amber-50 text-[#D97706] border-amber-200',
  low: 'bg-slate-100 text-[#64748B] border-[#E2E8F0]'
};

export function Badge({ status, label }) {
  const key = String(status || '').toLowerCase();
  const cls = STYLES[key] || 'bg-slate-100 text-[#64748B] border-[#E2E8F0]';
  const text = label || String(status || '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${cls}`}>
      {text}
    </span>
  );
}
