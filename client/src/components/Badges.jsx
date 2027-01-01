import { STATUS_STYLES, FOOD_TYPE_STYLES, capitalize } from '../utils/format';

export function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {capitalize(status)}
    </span>
  );
}

export function FoodTypeBadge({ foodType }) {
  const style = FOOD_TYPE_STYLES[foodType] || 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${style}`}>
      {capitalize(foodType)}
    </span>
  );
}
