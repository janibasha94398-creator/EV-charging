import { STATUS_STYLES } from '../../utils/constants';
import { formatLabel } from '../../utils/format';

export default function StatusBadge({ status, label, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border border-slate-200';
  return (
    <span className={`badge ${style} ${className}`}>
      {label || formatLabel(status)}
    </span>
  );
}
