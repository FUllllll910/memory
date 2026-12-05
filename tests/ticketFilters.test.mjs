import { test } from 'node:test';
import assert from 'node:assert/strict';
import { filterTickets, EMPTY_FILTERS } from '../src/app/lib/ticketFilters.ts';
const tickets = [
  { id: 'old', title: '老票根', note: '旅行', tags: [' Travel ', 'summer'] },
  { id: 'new', title: 'Concert', note: 'Sunday evening', favorite: true, tags: ['music', 'summer'] },
  { id: 'empty', title: 'Untitled' },
];
test('old tickets without favorites or tags remain readable', () => {
  assert.equal(filterTickets(tickets, EMPTY_FILTERS).length, 3);
  assert.deepEqual(filterTickets(tickets, { ...EMPTY_FILTERS, favoritesOnly: true }).map(t => t.id), ['new']);
});
test('query, all selected tags, and favorite filter combine', () => {
  assert.deepEqual(filterTickets(tickets, { query: 'SUNDAY', tags: ['Music', 'summer'], favoritesOnly: true }).map(t => t.id), ['new']);
  assert.equal(filterTickets(tickets, { query: '旅行', tags: ['travel'], favoritesOnly: false })[0].id, 'old');
  assert.equal(filterTickets(tickets, { query: '', tags: ['summer', 'travel'], favoritesOnly: true }).length, 0);
});
