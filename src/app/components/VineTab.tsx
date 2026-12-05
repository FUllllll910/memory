import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { ArrowUpRight, BookOpen, Heart } from 'lucide-react';
import { TicketDetail } from './TicketDetail';
import { JournalArt } from './JournalArt';
import type { Ticket, ToolboxState } from '../types';
interface VineTabProps {
  tickets: Ticket[]; filtered?: boolean; toolbox: ToolboxState;
  onUpdateTicket: (ticket: Ticket) => void; onDeleteTicket: (ticketId: string) => void;
}
export function VineTab({ tickets, filtered, toolbox, onUpdateTicket, onDeleteTicket }: VineTabProps) {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const groups = new Map<string, Ticket[]>();
  [...tickets].sort((a,b) => b.date.localeCompare(a.date)).forEach(ticket => {
    const month = ticket.date.slice(0,7);
    groups.set(month, [...(groups.get(month) || []), ticket]);
  });
  return <div className="journal-page timeline-page">
    <header className="page-heading"><div><p className="eyebrow">日子走远 · 记忆留下</p><h1>岁月成册，翻页有声。</h1><p className="page-description">沿着日期，重逢那些有光的片刻。</p></div><div className="heading-stamp">岁月<br/>留白</div></header>
    <section className="timeline-intro"><BookOpen size={28} strokeWidth={1.2} /><div><h2>你的时光札记</h2><p>{filtered ? '这里是筛选后留下的片刻。' : '不急着向前走，也可以偶尔回头看看。'}</p></div><span>{tickets.length} <small>份记忆</small></span></section>
    {!tickets.length ? <div className="journal-empty"><JournalArt /><h2>{filtered ? '这一页，还没有找到相逢。' : '故事的第一页，等你落笔。'}</h2><p>{filtered ? '试着换个标签，或清除上方的筛选。' : '收录一张票根或照片，让时光在这里停留。'}</p></div> : <div className="timeline-groups">{[...groups].map(([month, items]) => <section className="timeline-month" key={month}>
      <div className="month-marker"><span>{month.slice(0,4)}</span><h2>{Number(month.slice(5))}月</h2><small>{items.length} 份记忆</small></div>
      <div className="timeline-grid">{items.map(ticket => <button className="journal-memory-card" key={ticket.id} onClick={() => setSelectedTicket(ticket)}>
        <div className="memory-card-picture">{ticket.imageUrl ? <img src={ticket.imageUrl} alt="" loading="lazy" /> : <JournalArt />}<span className="paper-tape" />{ticket.favorite && <span className="card-heart" aria-label="已收藏"><Heart size={16} fill="currentColor" /></span>}</div>
        <div className="memory-card-copy"><span className="card-date">{ticket.date.replaceAll('-', ' / ')}{ticket.isExample ? ' · 示例手账' : ''}</span><h3>{ticket.title}</h3><p>{ticket.note || '把那一天的风景与心情，慢慢写在这里。'}</p><div className="memory-card-bottom"><div>{ticket.tags?.slice(0,3).map(tag => <span key={tag}>{tag}</span>)}</div><ArrowUpRight size={19}/></div></div>
      </button>)}</div>
    </section>)}</div>}
    <footer className="page-colophon">所珍藏的，终会在某天温柔地回应你。<span>记忆花园 · 岁月成册</span></footer>
    <AnimatePresence>{selectedTicket && <TicketDetail ticket={selectedTicket} toolbox={toolbox} onClose={() => setSelectedTicket(null)} onEdit={ticket => {onUpdateTicket(ticket);setSelectedTicket(ticket);}} onDelete={id => {onDeleteTicket(id);setSelectedTicket(null);}} />}</AnimatePresence>
  </div>;
}
