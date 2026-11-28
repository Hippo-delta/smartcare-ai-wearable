import React from 'react';
import { AlertCircle, ShieldAlert } from 'lucide-react';

export const SyntheticNoticeBanner: React.FC = () => {
  return (
    <div className="bg-[#FAF5EE] border-b border-[#E8DED1] px-4 py-2.5 text-xs text-charcoal-700 flex flex-wrap items-center justify-between gap-2 shadow-xs">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1 font-semibold tracking-wider uppercase text-[11px] bg-clay-500 text-white px-2 py-0.5 rounded">
          <ShieldAlert className="w-3.5 h-3.5" />
          Synthetic Demo Data
        </span>
        <span className="font-medium text-charcoal-800">
          Not real patients or medical records.
        </span>
        <span className="hidden md:inline text-charcoal-500">|</span>
        <span className="hidden md:inline text-charcoal-600">
          Educational prototype only. Not a medical device; not for clinical diagnosis or treatment.
        </span>
      </div>
      <div className="text-[11px] text-charcoal-500 font-mono">
        Fictional Dataset: SC-P001 &amp; SC-P002
      </div>
    </div>
  );
};
