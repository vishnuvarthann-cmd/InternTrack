export function StatCard({ title, value, subtitle, icon: Icon, trend, accent = 'blue' }) {
  const accentMap = {
    blue: 'bg-blue-50 text-[#2563EB]',
    navy: 'bg-slate-100 text-[#172554]',
    green: 'bg-emerald-50 text-[#16A34A]',
    amber: 'bg-amber-50 text-[#D97706]'
  };

  return (
    <div className="it-card p-4 sm:p-5 flex flex-col justify-between hover:border-slate-300 transition-colors">
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">{title}</span>
        {Icon && (
          <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${accentMap[accent] || accentMap.blue}`}>
            <Icon className="h-4 w-4" />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <span className="text-2xl font-bold tracking-tight text-[#111827]">{value}</span>
        {trend && (
          <span className="text-xs font-medium text-[#16A34A]">{trend}</span>
        )}
      </div>
      {subtitle && <p className="mt-1 text-xs text-[#64748B]">{subtitle}</p>}
    </div>
  );
}
