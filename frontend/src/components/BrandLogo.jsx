import { Lock, Shield } from 'lucide-react';

export default function BrandLogo({ darkText = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className={`${iconSize} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-glow`}
      >
        <Shield className="h-5 w-5 stroke-[2.2]" />
        <Lock className="absolute h-2.5 w-2.5 translate-y-[0.5px] stroke-[2.6]" />
      </div>
      <div className="flex flex-col leading-tight">
        <span
          className={`${textSize} font-bold tracking-tight ${
            darkText ? 'text-navy-900' : 'text-white'
          }`}
        >
          Trust<span className="text-blue-500">Vault</span>
        </span>
      </div>
    </div>
  );
}
