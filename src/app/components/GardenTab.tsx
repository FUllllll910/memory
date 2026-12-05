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
        : { x: width / 2 - (center?.gardenX || gardenSize / 2) - 24, y: height / 2 - (center?.gardenY || gardenSize / 2) - 24 });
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
    if (rect) setOffset({ x: rect.width / 2 - (target.gardenX + 24) * scale, y: rect.height / 2 - (target.gardenY + 24) * scale });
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

  return (
    <div className="relative w-full h-full overflow-hidden select-none" style={{ background: "linear-gradient(180deg, #EBF5E8 0%, #D4E8CC 50%, #C0D8B8 100%)" }}>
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
              <div className="text-center" style={{ fontFamily: "'Caveat', cursive", color: "#7A9E7E" }}>
                <div style={{ fontSize: 52, marginBottom: 8 }}>🌱</div>
                <p style={{ fontSize: 18 }}>Tap the shovel to plant your first flower</p>
                <p style={{ fontSize: 14, opacity: 0.7, marginTop: 4 }}>Scan a ticket to capture a memory</p>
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
                <FlowerSVG type={flower.type} color={flower.color} size={48} rotation={flower.rotation} bloomed />
              </motion.div>
              {tickets[index].favorite && <span className="flower-favorite" aria-label="已收藏">♥</span>}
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

      <div className="garden-hint absolute top-4 left-4 pointer-events-none">
        <span style={{ fontFamily: "'Caveat', cursive", fontSize: 14, color: "#7A9E7E", opacity: 0.8 }}>
          {tickets.length} flowers - drag and pinch to explore
        </span>
      </div>

      <div className="garden-controls absolute top-4 right-4 flex gap-1">
        <button className="filter-chip" onClick={focusNext} disabled={!matchingIds.size}>定位记忆</button>
        <button className="rounded-full" style={zoomButtonStyle} onClick={() => setScale((current) => clampScale(current - 0.12))}>
          -
        </button>
        <button className="rounded-full" style={zoomButtonStyle} onClick={() => setScale((current) => clampScale(current + 0.12))}>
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
        <ShovelIcon />
      </motion.button>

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

function ShovelIcon() {
  return (
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
      <path d="M18.6 6.1c1.5-1.5 3.9-1.5 5.4 0l3.9 3.9c1.5 1.5 1.5 3.9 0 5.4l-2.1 2.1-9.3-9.3 2.1-2.1Z" fill="#F6EFE6" />
      <path d="M16.3 8.6 25.4 17.7 15.7 27.4c-1.3 1.3-3 2.1-4.9 2.3l-4.3.4.4-4.3c.2-1.9 1-3.6 2.3-4.9l7.1-12.3Z" fill="#FDFAF6" />
      <path d="M16.5 8.7 25.3 17.5" stroke="#C9A882" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12.6 18.8 15.3 21.5M9.8 22.2 12.5 24.9" stroke="#C9A882" strokeWidth="1.3" strokeLinecap="round" opacity="0.55" />
      <path d="M21.1 4.8 29.2 12.9" stroke="#FDFAF6" strokeWidth="2.4" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}
