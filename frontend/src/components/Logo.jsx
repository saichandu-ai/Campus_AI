import { Sparkles } from 'lucide-react';

export function Logo({ collapsed = false }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#294635] to-[#547D5C] text-[#F7F5EF] shadow-sm">
        <Sparkles className="h-5 w-5 text-[#E8E3F5]" />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="font-display text-lg font-bold tracking-tight text-[#294635] leading-none">
            CampusAI
          </div>
          <p className="mt-1 truncate text-[11px] font-medium text-[#547D5C]">
            Learning • Goals • Growth
          </p>
        </div>
      )}
    </div>
  );
}
