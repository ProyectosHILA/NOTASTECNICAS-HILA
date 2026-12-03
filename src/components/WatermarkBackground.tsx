import React from 'react';

const SurgicalForcepsSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 180 180"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Hemostat / Surgical Forceps */}
    <g stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      {/* Finger rings */}
      <circle cx="42" cy="138" r="16" />
      <circle cx="76" cy="146" r="16" />
      {/* Shanks */}
      <path d="M52 125 L98 68 L142 22" />
      <path d="M68 131 L98 68 L152 28" />
      {/* Ratchet lock */}
      <path d="M58 118 L68 122" strokeWidth="2.6" />
      {/* Box lock pivot */}
      <circle cx="98" cy="68" r="4.5" fill="currentColor" />
      {/* Serrated jaws */}
      <path d="M132 33 L137 37 M137 28 L142 32" strokeWidth="2" />
    </g>
  </svg>
);

const VirusSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 140 140"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <g stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="70" cy="70" r="30" />
      <circle cx="62" cy="63" r="6" />
      <circle cx="78" cy="76" r="4.5" />
      <circle cx="75" cy="57" r="3.5" />
      {/* Spikes */}
      <path d="M70 40 V22" />
      <circle cx="70" cy="18" r="4" fill="currentColor" />
      <path d="M70 100 V118" />
      <circle cx="70" cy="122" r="4" fill="currentColor" />
      <path d="M40 70 H22" />
      <circle cx="18" cy="70" r="4" fill="currentColor" />
      <path d="M100 70 H118" />
      <circle cx="122" cy="70" r="4" fill="currentColor" />
      <path d="M49 49 L35 35" />
      <circle cx="32" cy="32" r="4" fill="currentColor" />
      <path d="M91 91 L105 105" />
      <circle cx="108" cy="108" r="4" fill="currentColor" />
      <path d="M91 49 L105 35" />
      <circle cx="108" cy="32" r="4" fill="currentColor" />
      <path d="M49 91 L35 105" />
      <circle cx="32" cy="108" r="4" fill="currentColor" />
    </g>
  </svg>
);

export const WatermarkBackground: React.FC = () => {
  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {/* Surgical Forceps Watermarks */}
      <div className="absolute top-[8%] left-[12%] text-sky-700/[0.06] watermark-float-a">
        <SurgicalForcepsSvg className="w-56 h-56" />
      </div>
      <div className="absolute bottom-[10%] right-[8%] text-blue-700/[0.06] watermark-float-b">
        <SurgicalForcepsSvg className="w-64 h-64 rotate-45" />
      </div>
      <div className="hidden lg:block absolute top-[46%] left-[52%] text-sky-800/[0.045] watermark-float-a">
        <SurgicalForcepsSvg className="w-48 h-48 -rotate-12" />
      </div>

      {/* Stylized Virus Watermarks */}
      <div className="absolute top-[16%] right-[14%] text-sky-700/[0.06] watermark-float-b">
        <VirusSvg className="w-40 h-40" />
      </div>
      <div className="absolute bottom-[18%] left-[22%] text-blue-700/[0.055] watermark-float-a">
        <VirusSvg className="w-44 h-44" />
      </div>
      <div className="hidden md:block absolute top-[58%] right-[28%] text-sky-600/[0.05] watermark-float-b">
        <VirusSvg className="w-32 h-32" />
      </div>
    </div>
  );
};
