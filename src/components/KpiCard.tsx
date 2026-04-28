import type { ReactNode } from 'react';

interface Props {
  label: string;
  value: string;
  sub?: string;
  status?: 'verde' | 'amarillo' | 'rojo' | 'neutral';
  icon?: ReactNode;
  trend?: { value: number; label?: string };
}

const dotColor = {
  verde: 'bg-emerald-400',
  amarillo: 'bg-amber-400',
  rojo: 'bg-rose-400',
  neutral: 'bg-brand-400',
};

const ringColor = {
  verde: 'ring-emerald-500/20',
  amarillo: 'ring-amber-500/20',
  rojo: 'ring-rose-500/20',
  neutral: 'ring-white/5',
};

export default function KpiCard({ label, value, sub, status = 'neutral', icon, trend }: Props) {
  return (
    <div className={`kpi-card ring-1 ${ringColor[status]}`}>
      <div className="flex items-start justify-between">
        <div className="kpi-label flex items-center gap-2">
          <span className={`inline-block w-1.5 h-1.5 rounded-full ${dotColor[status]}`} />
          {label}
        </div>
        {icon && <div className="text-brand-400">{icon}</div>}
      </div>
      <div className="kpi-value">{value}</div>
      {sub && <div className="kpi-sub">{sub}</div>}
      {trend && (
        <div
          className={`text-xs font-semibold ${
            trend.value >= 0 ? 'text-emerald-400' : 'text-rose-400'
          }`}
        >
          {trend.value >= 0 ? '▲' : '▼'} {Math.abs(trend.value).toFixed(1)}%{' '}
          <span className="text-brand-400 font-normal">{trend.label}</span>
        </div>
      )}
    </div>
  );
}
