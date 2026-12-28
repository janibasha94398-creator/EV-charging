import { Zap } from 'lucide-react';

export default function Logo({ size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-8 w-8 rounded-lg' : 'h-9 w-9 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className={`${iconBox} flex items-center justify-center bg-brand text-white shadow-soft`}>
        <Zap className={`${iconSize} fill-current`} />
      </span>
      <span className={`${textSize} font-heading font-bold tracking-tight text-ink`}>
        Charge<span className="text-brand">Share</span>
      </span>
    </span>
  );
}
