import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce';
import { useTaskStore } from '../store/useTaskStore';

export const FiltersBar = () => {
  const teamMembers = useTaskStore((state) => state.teamMembers);
  const labels = useTaskStore((state) => state.labels);
  const filters = useTaskStore((state) => state.filters);
  const setFilters = useTaskStore((state) => state.setFilters);
  const [searchDraft, setSearchDraft] = useState(filters.search);
  const debouncedSearch = useDebounce(searchDraft, 250);

  useEffect(() => {
    setFilters({ search: debouncedSearch });
  }, [debouncedSearch, setFilters]);

  return (
    <section className="card-shell px-4 py-2.5 sm:px-5 sm:py-3">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="field-shell py-2 pl-11"
            placeholder="Search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
          />
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3 lg:min-w-[520px]">
          <select className="field-shell min-w-[140px] py-2" value={filters.priority} onChange={(event) => setFilters({ priority: event.target.value })}>
            <option value="all">Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          <select className="field-shell min-w-[150px] py-2" value={filters.assignee} onChange={(event) => setFilters({ assignee: event.target.value })}>
            <option value="all">Assignee</option>
            {teamMembers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>

          <select className="field-shell min-w-[140px] py-2" value={filters.label} onChange={(event) => setFilters({ label: event.target.value })}>
            <option value="all">Label</option>
            {labels.map((label) => (
              <option key={label.id} value={label.id}>
                {label.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </section>
  );
};
