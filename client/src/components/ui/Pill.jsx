import { Check } from 'lucide-react';
import { safeColor } from '../../utils/constants';

export const SelectablePill = ({ item, selected, onClick }) => {
  const color = safeColor(item.color);
  return (
    <button
      className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border px-3 py-1.5 text-xs font-medium transition duration-200 hover:-translate-y-px"
      style={
        selected
          ? { backgroundColor: `${color}26`, borderColor: `${color}80`, color: '#fff', boxShadow: `0 0 18px -6px ${color}` }
          : { backgroundColor: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.09)', color: '#bdb6d3' }
      }
      onClick={onClick}
      aria-pressed={selected}
      type="button"
    >
      {selected ? <Check className="h-3 w-3" /> : <span className="h-2 w-2 rounded-full" style={{ background: color }} />}
      <span className="truncate">{item.name}</span>
    </button>
  );
};
