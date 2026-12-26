import { useState } from 'react';

export function Tooltip({ label, children, position = 'top' }) {
  const [visible, setVisible] = useState(false);

  if (!label) return children;

  const posClasses = {
    top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
    bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
    right: 'left-full top-1/2 -translate-y-1/2 ml-2',
  };

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      <div
        role="tooltip"
        className={`pointer-events-none hidden sm:block absolute z-50 whitespace-nowrap rounded-xl border border-[#294635]/10 bg-[#294635]/95 px-2.5 py-1 text-[11px] font-medium text-[#F7F5EF] shadow-lg backdrop-blur-md transition-all duration-150 ${
          posClasses[position] || posClasses.top
        } ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}
      >
        {label}
      </div>
    </div>
  );
}
