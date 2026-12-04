import { Search, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { useTaskStore } from '../store/useTaskStore';
import { PRIORITIES } from '../utils/constants';

const FilterSelect = ({ label, value, onChange, children }) => (
  <label className="relative block">
    <span className="sr-only">{label}</span>
    <select className="field cursor-pointer appearance-none rounded-full py-2 pr-9" value={value} onChange={(event) => onChange(event.target.value)}>
      {children}
    </select>
    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-mist-400">▾</span>
  </label>
);

export const FiltersBar = () => {
  const teamMembers = useTaskStore((state) => state.teamMembers);
  const labels = useTaskStore((state) => state.labels);
  const filters = useTaskStore((state) => state.filters);
  const setFilters = useTaskStore((state) => state.setFilters);
  const clearFilters = useTaskStore((state) => state.clearFilters);
  const [searchDraft, setSearchDraft] = useState(filters.search);
  const debouncedSearch = useDebounce(searchDraft, 200);

  useEffect(() => {
    setFilters({ search: debouncedSearch });
  }, [debouncedSearch, setFilters]);

  const active = filters.search || filters.priority !== 'all' || filters.assignee !== 'all' || filters.label !== 'all';

  return (
    <section className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mist-500" />
        <label htmlFor="board-search" className="sr-only">Search tasks</label>
        <input
          id="board-search"
          className="field rounded-full py-2.5 pl-11"
          placeholder="Search titles, notes and labels…"
          maxLength={100}
          value={searchDraft}
          onChange={(event) => setSearchDraft(event.target.value)}
        />
      </div>

      <div className="grid grid-cols-3 gap-2.5 lg:w-[540px]">
        <FilterSelect label="Filter by priority" value={filters.priority} onChange={(priority) => setFilters({ priority })}>
          <option value="all">Priority</option>
          {PRIORITIES.map((priority) => (
            <option key={priority.id} value={priority.id}>{priority.title}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by assignee" value={filters.assignee} onChange={(assignee) => setFilters({ assignee })}>
          <option value="all">Anyone</option>
          {teamMembers.map((member) => (
            <option key={member.id} value={member.id}>{member.name}</option>
          ))}
        </FilterSelect>
        <FilterSelect label="Filter by label" value={filters.label} onChange={(label) => setFilters({ label })}>
          <option value="all">Label</option>
          {labels.map((label) => (
            <option key={label.id} value={label.id}>{label.name}</option>
          ))}
        </FilterSelect>
      </div>

      {active ? (
        <button
          className="btn-ghost shrink-0 py-2"
          onClick={() => {
            setSearchDraft('');
            clearFilters();
          }}
          type="button"
        >
          <X className="h-4 w-4" /> Clear
        </button>
      ) : null}
    </section>
  );
};
