export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#344E41]/15 bg-[#F7F5EF]/60 px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEE9DD] text-[#344E41]">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#1F2A24]">{title}</h3>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#66756B]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
