import { Heart, Search, X } from 'lucide-react';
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
    <section className="memory-filters" aria-label="查找记忆">
      <div className="filter-search-row">
        <label className="memory-search">
          <Search size={18} aria-hidden="true" />
          <input type="search" value={value.query} placeholder="搜索标题、标签或备注" aria-label="搜索记忆"
            onChange={(event) => onChange({ ...value, query: event.target.value })} />
        </label>
        <button className="filter-chip" aria-pressed={value.favoritesOnly}
          onClick={() => onChange({ ...value, favoritesOnly: !value.favoritesOnly })}>
          <Heart size={16} fill={value.favoritesOnly ? 'currentColor' : 'none'} /> 收藏
        </button>
        {active && <button className="icon-button" aria-label="清除筛选" title="清除筛选" onClick={() => onChange(EMPTY_FILTERS)}><X size={18} /></button>}
      </div>
      <div className="filter-tags" aria-label="标签筛选，同时匹配所选标签">
        {tags.map((tag) => (
          <button key={tag} className="filter-chip" aria-pressed={value.tags.includes(tag)}
            onClick={() => onChange({ ...value, tags: value.tags.includes(tag) ? value.tags.filter((item) => item !== tag) : [...value.tags, tag] })}>
            {tag} <span>{tagCounts.get(tag) || 0}</span>
          </button>
        ))}
        <span className="filter-count" role="status">{active ? `${count} / ${tickets.length} 份记忆` : `${tickets.length} 份记忆`}</span>
      </div>
      {active && count === 0 && <div className="filter-empty">没有找到匹配的记忆。<button onClick={() => onChange(EMPTY_FILTERS)}>清除筛选</button></div>}
    </section>
  );
}
