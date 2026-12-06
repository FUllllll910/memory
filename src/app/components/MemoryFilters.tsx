import { Heart, Search, X } from './GardenIcons';
import type { Ticket } from '../types';
import { EMPTY_FILTERS, normalizeTag, type TicketFilters } from '../lib/ticketFilters';

interface Props {
  tickets: Ticket[];
  value: TicketFilters;
  count: number;
  onChange: (filters: TicketFilters) => void;
}

export function MemoryFilters({ tickets, value, count, onChange }: Props) {
  const tagCounts = new Map<string, number>();
  tickets.forEach((ticket) => {
    new Set((ticket.tags || []).filter((tag) => typeof tag === 'string').map(normalizeTag).filter(Boolean))
      .forEach((tag) => tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1));
  });
  const tags = [...new Set([...tagCounts.keys(), ...value.tags])].sort();
  const active = Boolean(value.query.trim() || value.tags.length || value.favoritesOnly);
  return (
    <section className="memory-filters" aria-label="Find memories">
      <div className="filter-search-row">
        <label className="memory-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" value={value.query} placeholder="Search titles, tags or notes" aria-label="Search memories"
            onChange={(event) => onChange({ ...value, query: event.target.value })} />
        </label>
        <button className="filter-chip" aria-pressed={value.favoritesOnly}
          onClick={() => onChange({ ...value, favoritesOnly: !value.favoritesOnly })}>
          <Heart size={16} fill={value.favoritesOnly ? 'currentColor' : 'none'} /> Favorites
        </button>
        {active && <button className="icon-button" aria-label="Clear filters" title="Clear filters" onClick={() => onChange(EMPTY_FILTERS)}><X size={18} /></button>}
      </div>
      <div className="filter-tags" aria-label="Filter by tags; matches all selected tags">
        {tags.map((tag) => (
          <button key={tag} className="filter-chip" aria-pressed={value.tags.includes(tag)}
            onClick={() => onChange({ ...value, tags: value.tags.includes(tag) ? value.tags.filter((item) => item !== tag) : [...value.tags, tag] })}>
            {tag} <span>{tagCounts.get(tag) || 0}</span>
          </button>
        ))}
        <span className="filter-count" role="status">{active ? `${count} / ${tickets.length} memories` : `${tickets.length} ${tickets.length === 1 ? "memory" : "memories"}`}</span>
      </div>
      {active && count === 0 && <div className="filter-empty">No memories match your search.<button onClick={() => onChange(EMPTY_FILTERS)}>Clear filters</button></div>}
    </section>
  );
}
