import { AnimatedNumber } from './AnimatedNumber';
import { ProgressRing } from './ProgressRing';

export function StatCard({
  title,
  value,
  suffix = '',
  subtitle,
  icon: Icon,
  accent = 'forest',
  progress,
}) {
  const accentMap = {
    forest: 'bg-[#294635]/10 text-[#294635]',
    sage: 'bg-[#547D5C]/15 text-[#547D5C]',
    lavender: 'bg-[#7966A9]/15 text-[#7966A9]',
    cream: 'bg-[#EEE9DD] text-[#294635]',
  };

  const isNumeric = typeof value === 'number' && !Number.isNaN(value);

  return (
    <div className="campus-card campus-card-hover group rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66756B]">
            {title}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-[#1F2A24]">
            {isNumeric ? <AnimatedNumber value={value} suffix={suffix} /> : value}
          </p>
          {subtitle && <p className="mt-1 truncate text-xs text-[#66756B]">{subtitle}</p>}
        </div>

        {typeof progress === 'number' ? (
          <ProgressRing
            percentage={progress}
            size={62}
            strokeWidth={6}
            color="#294635"
            label={`${progress}%`}
          />
        ) : (
          Icon && (
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${
                accentMap[accent] || accentMap.forest
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
          )
        )}
      </div>
    </div>
  );
}
