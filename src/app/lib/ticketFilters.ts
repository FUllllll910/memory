import type { Ticket } from '../types';

export interface TicketFilters { query: string; tags: string[]; favoritesOnly: boolean }
export const EMPTY_FILTERS: TicketFilters = { query: '', tags: [], favoritesOnly: false };
export const normalizeTag = (tag: string) => tag.trim().toLocaleLowerCase();

export function filterTickets(tickets: Ticket[], filters: TicketFilters) {
  const query = filters.query.trim().toLocaleLowerCase();
  return tickets.filter((ticket) => {
    const tags = (ticket.tags || []).filter((tag) => typeof tag === 'string').map(normalizeTag);
    const searchable = [ticket.title, ticket.note, ...tags].filter(Boolean).join(' ').toLocaleLowerCase();
    return (!filters.favoritesOnly || ticket.favorite === true)
      && (!query || searchable.includes(query))
      && filters.tags.every((tag) => tags.includes(normalizeTag(tag)));
  });
}
