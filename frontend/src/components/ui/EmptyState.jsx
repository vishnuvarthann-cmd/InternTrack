export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="it-card py-12 px-6 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="h-11 w-11 rounded-xl bg-[#F1F5F9] text-[#64748B] flex items-center justify-center mb-3">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#111827]">{title}</h3>
      {description && <p className="mt-1 text-xs text-[#64748B] max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
