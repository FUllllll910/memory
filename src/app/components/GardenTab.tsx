import { ArrowUpRight, Plus, Sprout, BookOpen, Heart, Move, ScanLine } from "lucide-react";
import { JournalArt } from "./JournalArt";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FlowerSVG, type FlowerType } from "./FlowerSVG";
import { TicketDetail } from "./TicketDetail";
import { getGardenSize } from "../lib/gardenLayout";
import type { Ticket, ToolboxState } from "../types";

interface GardenTabProps {
  tickets: Ticket[];
  matchingIds: Set<string>;
  toolbox: ToolboxState;
  onScan: () => void;
  onUpdateTicket: (ticket: Ticket) => void;
  onDeleteTicket: (ticketId: string) => void;
}

interface FlowerPosition {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  type: FlowerType;
  color: string;
}

function getFlowerPositions(tickets: Ticket[]): FlowerPosition[] {
  return tickets.map((ticket) => ({
    x: ticket.gardenX,
    y: ticket.gardenY,
    rotation: ticket.flowerRotation,
    scale: ticket.flowerScale,
    type: ticket.flowerType,
    color: ticket.flowerColor,
  }));
}

function GrassBlade({ x, y, h, rot }: { x: number; y: number; h: number; rot: number }) {
  return (
    <path
      d={`M${x} ${y} Q${x + rot * 3} ${y - h * 0.6} ${x + rot * 5} ${y - h}`}
      stroke="#A8C5A0"
      strokeWidth="1.5"
      strokeLinecap="round"
      fill="none"
      opacity="0.6"
    />
  );
}

export function GardenTab({ matchingIds, tickets, toolbox, onScan, onUpdateTicket, onDeleteTicket }: GardenTabProps) {
  const gardenSize = getGardenSize(tickets.length);
  const [offset, setOffset] = useState(() => ({ x: -gardenSize / 2 + 220, y: -gardenSize / 2 + 260 }));
  const [scale, setScale] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [newFlowerIdx, setNewFlowerIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportSize = useRef<{ width: number; height: number } | null>(null);
  const initialCenter = useRef(tickets[tickets.length - 1]);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const previous = viewportSize.current;
      const center = initialCenter.current;
      setOffset((current) => previous
        ? { x: current.x + (width - previous.width) / 2, y: current.y + (height - previous.height) / 2 }
        : { x: width / 2 - (center?.gardenX || gardenSize / 2) - 36, y: height / 2 - (center?.gardenY || gardenSize / 2) - 36 });
      viewportSize.current = { width, height };
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  const focusNext = () => {
    const matches = tickets.filter((ticket) => matchingIds.has(ticket.id));
    if (!matches.length) return;
    const currentIndex = matches.findIndex((ticket) => ticket.id === focusedId.current);
    const target = matches[(currentIndex + 1) % matches.length];
    focusedId.current = target.id;
    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) setOffset({ x: rect.width / 2 - (target.gardenX + 36) * scale, y: rect.height / 2 - (target.gardenY + 36) * scale });
  };
  const focusedId = useRef('');
  const prevTicketCount = useRef(tickets.length);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ distance: number; scale: number } | null>(null);

  useEffect(() => {
    if (tickets.length > prevTicketCount.current) {
      const index = tickets.length - 1;
      const plantedTicket = tickets[index];
      setNewFlowerIdx(index);
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect && plantedTicket) {
        setOffset({
          x: rect.width / 2 - plantedTicket.gardenX * scale,
          y: rect.height / 2 - plantedTicket.gardenY * scale,
        });
      }
      const timer = window.setTimeout(() => setNewFlowerIdx(null), 2000);
      prevTicketCount.current = tickets.length;
      return () => window.clearTimeout(timer);
    }
    prevTicketCount.current = tickets.length;
  }, [scale, tickets]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent) => {
      if ((event.target as HTMLElement).closest("[data-flower]")) return;
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

      if (pointers.current.size === 2) {
        const [a, b] = Array.from(pointers.current.values());
        pinchStart.current = { distance: distance(a, b), scale };
        setDragging(false);
        return;
      }

      setDragging(true);
      setDragStart({ x: event.clientX - offset.x, y: event.clientY - offset.y });
    },
    [offset, scale],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (pointers.current.has(event.pointerId)) {
        pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }

      if (pointers.current.size === 2 && pinchStart.current) {
        const [a, b] = Array.from(pointers.current.values());
        setScale(clampScale(pinchStart.current.scale * (distance(a, b) / pinchStart.current.distance)));
        return;
      }

      if (!dragging) return;
      setOffset({ x: event.clientX - dragStart.x, y: event.clientY - dragStart.y });
    },
    [dragging, dragStart],
  );

  const handlePointerUp = useCallback((event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId);
    pinchStart.current = null;
    setDragging(false);
  }, []);

  const handleWheel = useCallback((event: React.WheelEvent) => {
    event.preventDefault();
    setScale((current) => clampScale(current + (event.deltaY > 0 ? -0.08 : 0.08)));
  }, []);

  const flowerPositions = getFlowerPositions(tickets);
  const grassBlades = Array.from({ length: 120 }, (_, i) => ({
    id: i,
    x: (i * 137.5) % gardenSize,
    y: (i * 89.3) % gardenSize,
    h: 12 + (i % 5) * 4,
    rot: ((i % 3) - 1) * 0.7,
  }));

  const personal = tickets.filter(ticket => !ticket.isExample);
  const recent = [...tickets].filter(ticket => matchingIds.has(ticket.id)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  return (
    <div className="journal-page garden-page">
      <header className="page-heading"><div><p className="eyebrow">生活有迹 · 草木有情</p><h1>留一隅，安放好时光。</h1><p className="page-description">一张票根，一段远行，一个舍不得忘记的瞬间。</p></div><div className="heading-stamp">私藏<br/>日常</div></header>
      <div className="garden-layout">
      <section className="garden-sheet" aria-label="我的记忆花园">
      <div className="sheet-heading"><div><Sprout size={18} /><span>我的小小花园</span></div><span>{personal.length ? `已收录 ${personal.length} 段时光` : '从第一份珍藏开始'}</span></div>
      <div className="garden-canvas relative overflow-hidden select-none">
      <div
        ref={containerRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        style={{ touchAction: "none" }}
      >
        <div
          style={{
            width: gardenSize,
            height: gardenSize,
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            transformOrigin: "0 0",
            willChange: "transform",
          }}
        >
          <svg className="absolute" style={{ left: 0, top: 0, width: gardenSize, height: gardenSize, pointerEvents: "none" }}>
            {grassBlades.map((blade) => (
              <GrassBlade key={blade.id} x={blade.x} y={blade.y} h={blade.h} rot={blade.rot} />
            ))}
            {Array.from({ length: 70 }, (_, i) => (
              <circle key={i} cx={(i * 193) % gardenSize} cy={(i * 271) % gardenSize} r={1.5} fill="#98B890" opacity="0.4" />
            ))}
          </svg>

          {tickets.length === 0 && (
            <div className="absolute" style={{ left: "50%", top: "45%", transform: "translate(-50%, -50%)" }}>
              <div className="text-center" style={{ fontFamily: "var(--serif)", color: "#7A9E7E" }}>
                <Sprout size={48} strokeWidth={1} style={{ margin: "auto" }} />
                <p style={{ fontSize: 18 }}>让第一份记忆，在这里生根</p>
                <p style={{ fontSize: 14, opacity: 0.7, marginTop: 4 }}>拍下票根或照片，留住此刻的心情</p>
              </div>
            </div>
          )}

          {flowerPositions.map((flower, index) => (
            <motion.div
              key={tickets[index].id}
              data-flower="true"
              className="absolute garden-flower"
              role="button" tabIndex={matchingIds.has(tickets[index].id) ? 0 : -1}
              aria-label={tickets[index].title}
              onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedTicket(tickets[index]); } }}
              style={{ left: flower.x, top: flower.y, cursor: "pointer", opacity: matchingIds.has(tickets[index].id) ? 1 : 0.15, pointerEvents: matchingIds.has(tickets[index].id) ? 'auto' : 'none' }}
              initial={index === newFlowerIdx ? { scale: 0, y: 20 } : { scale: flower.scale }}
              animate={{ scale: flower.scale, y: 0 }}
              transition={index === newFlowerIdx ? { type: "spring", stiffness: 200, damping: 15 } : { duration: 0 }}
              whileHover={{ scale: flower.scale * 1.15 }}
              onClick={() => setSelectedTicket(tickets[index])}
            >
              <motion.div
                initial={index === newFlowerIdx ? { scaleY: 0 } : false}
                animate={index === newFlowerIdx ? { scaleY: 1 } : undefined}
                transition={{ duration: 0.5 }}
                style={{ transformOrigin: "bottom center" }}
              >
                <FlowerSVG type={flower.type} color={flower.color} size={72} rotation={flower.rotation} bloomed />
              </motion.div>
              {tickets[index].favorite && <span className="flower-favorite" aria-label="已收藏"><Heart size={14} fill="currentColor" /></span>}
              <span className="garden-flower-label">{tickets[index].title}</span>
              <svg className="absolute" style={{ left: -8, top: 0, pointerEvents: "none", width: 64, height: 64 }}>
                <ellipse cx="10" cy="45" rx="8" ry="4" fill="#A8C5A0" transform="rotate(-25 10 45)" opacity="0.7" />
                <ellipse cx="54" cy="48" rx="7" ry="3.5" fill="#8DB88A" transform="rotate(25 54 48)" opacity="0.7" />
              </svg>
            </motion.div>
          ))}

          <AnimatePresence>
            {newFlowerIdx !== null && tickets[newFlowerIdx] && (
              <motion.div
                key="burst"
                className="absolute"
                style={{ left: tickets[newFlowerIdx].gardenX - 20, top: tickets[newFlowerIdx].gardenY - 10, pointerEvents: "none" }}
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {[0, 60, 120, 180, 240, 300].map((angle, index) => (
                  <motion.div
                    key={index}
                    className="absolute rounded-full"
                    style={{ width: 6, height: 6, background: tickets[newFlowerIdx].flowerColor, left: 10, top: 10 }}
                    initial={{ x: 0, y: 0, opacity: 1 }}
                    animate={{ x: 25 * Math.cos((angle * Math.PI) / 180), y: 25 * Math.sin((angle * Math.PI) / 180), opacity: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="garden-hint absolute pointer-events-none">
        <span className="canvas-instruction">
          <Move size={12} /> 拖动漫游 · 双指缩放
        </span>
      </div>

      <div className="garden-controls absolute top-4 right-4 flex gap-1">
        <button className="filter-chip" onClick={focusNext} disabled={!matchingIds.size}>定位记忆</button>
        <button aria-label="缩小花园" className="rounded-full" style={zoomButtonStyle} onClick={() => setScale((current) => clampScale(current - 0.12))}>
          -
        </button>
        <button aria-label="放大花园" className="rounded-full" style={zoomButtonStyle} onClick={() => setScale((current) => clampScale(current + 0.12))}>
          +
        </button>
      </div>

      <motion.button
        className="absolute bottom-6 right-6 rounded-full shadow-lg flex items-center justify-center"
        style={{ width: 64, height: 64, background: "#7A9E7E", border: "3px solid #FDFAF6" }}
        whileHover={{ scale: 1.1, rotate: -15 }}
        whileTap={{ scale: 0.9 }}
        aria-label="扫描并种下一朵花"
        onClick={onScan}
      >
        <Plus size={26} strokeWidth={1.4} />
      </motion.button>

      </div>
      <div className="sheet-footer"><span><span className="status-dot" /> 每一朵花，都是一段被珍藏的日子</span><button onClick={onScan}>收录新记忆 <ArrowUpRight size={15} /></button></div>
      </section>
      <aside className="garden-sidebar">
        <section className="invitation-card"><p className="eyebrow">写给平凡的一天</p><h2>值得记住的，<br/>不必是大事。</h2><JournalArt className="journal-art" /><p>把散落在抽屉里的小小纪念，<br/>放进四季都在的花园。</p><button className="ink-button" onClick={onScan}><ScanLine size={17} /> 收录一段时光 <ArrowUpRight size={16} /></button></section>
        <div className="memory-counts"><div><BookOpen size={17} /><strong>{personal.length}</strong><span>份珍藏</span></div><div><Heart size={17} /><strong>{personal.filter(t => t.favorite).length}</strong><span>份心头好</span></div></div>
      </aside>
      </div>
      <section className="recent-section"><div className="section-title"><div><span className="eyebrow">翻开一页</span><h2>近日拾光</h2></div><span>让记忆，有处可寻</span></div>
        <div className="recent-grid">{recent.map(ticket => <button className="recent-card" key={ticket.id} onClick={() => setSelectedTicket(ticket)}>
          <div className="recent-picture">{ticket.imageUrl ? <img src={ticket.imageUrl} alt="" /> : <JournalArt />}</div><div><span className="card-date">{ticket.isExample ? '示例手账' : ticket.date.replaceAll('-', ' / ')}</span><h3>{ticket.title}</h3><p>{ticket.note || '有些心情，等你慢慢写下。'}</p></div><ArrowUpRight size={18} /></button>)}
          <button className="add-memory-card" onClick={onScan}><Plus size={23} strokeWidth={1.2} /><span>下一页，留给新的故事</span><small>拍照或从相册导入</small></button>
        </div>
      </section>
      <footer className="page-colophon">慢慢收集，日日生长。<span>记忆花园 · 私人生活手账</span></footer>
      <AnimatePresence>
        {selectedTicket && (
          <TicketDetail
            ticket={selectedTicket}
            toolbox={toolbox}
            onClose={() => setSelectedTicket(null)}
            onEdit={(ticket) => {
              onUpdateTicket(ticket);
              setSelectedTicket(ticket);
            }}
            onDelete={(ticketId) => {
              onDeleteTicket(ticketId);
              setSelectedTicket(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

const zoomButtonStyle = {
  width: 30,
  height: 30,
  background: "rgba(253,250,246,0.85)",
  color: "#7A9E7E",
  fontSize: 18,
};

function clampScale(value: number) {
  return Math.max(0.45, Math.min(1.8, value));
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}
