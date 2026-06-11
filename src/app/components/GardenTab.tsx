import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { FlowerSVG, FLOWER_TYPES, FLOWER_COLORS, FlowerType } from "./FlowerSVG";
import { TicketDetail } from "./TicketDetail";
import type { Ticket } from "../types";

interface GardenTabProps {
  tickets: Ticket[];
  onScan: () => void;
}

interface FlowerPosition {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  type: FlowerType;
  color: string;
  isNew?: boolean;
}

function getFlowerPositions(tickets: Ticket[]): FlowerPosition[] {
  return tickets.map((t) => ({
    x: t.gardenX,
    y: t.gardenY,
    rotation: t.flowerRotation,
    scale: t.flowerScale,
    type: t.flowerType,
    color: t.flowerColor,
  }));
}

// Hand-drawn grass SVG background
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

export function GardenTab({ tickets, onScan }: GardenTabProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [newFlowerIdx, setNewFlowerIdx] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const prevTicketCount = useRef(tickets.length);

  useEffect(() => {
    if (tickets.length > prevTicketCount.current) {
      setNewFlowerIdx(tickets.length - 1);
      const timer = setTimeout(() => setNewFlowerIdx(null), 2000);
      prevTicketCount.current = tickets.length;
      return () => clearTimeout(timer);
    }
    prevTicketCount.current = tickets.length;
  }, [tickets.length]);

  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-flower]")) return;
    setDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  }, [offset]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragging) return;
    setOffset({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  }, [dragging, dragStart]);

  const handlePointerUp = useCallback(() => setDragging(false), []);

  const flowerPositions = getFlowerPositions(tickets);

  // Generate grass blades
  const grassBlades = Array.from({ length: 80 }, (_, i) => ({
    id: i,
    x: ((i * 137.5) % 800) - 100,
    y: ((i * 89.3) % 600) - 100,
    h: 12 + (i % 5) * 4,
    rot: ((i % 3) - 1) * 0.7,
  }));

  return (
    <div className="relative w-full h-full overflow-hidden select-none" style={{ background: "linear-gradient(180deg, #EBF5E8 0%, #D4E8CC 50%, #C0D8B8 100%)" }}>
      {/* Draggable canvas */}
      <div
        ref={containerRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div style={{ transform: `translate(${offset.x}px, ${offset.y}px)`, willChange: "transform" }}>
          {/* Background grass SVG */}
          <svg className="absolute" style={{ left: -200, top: -200, width: 1200, height: 900, pointerEvents: "none" }}>
            {grassBlades.map((b) => (
              <GrassBlade key={b.id} x={b.x + 200} y={b.y + 800} h={b.h} rot={b.rot} />
            ))}
            {/* Ground texture dots */}
            {Array.from({ length: 40 }, (_, i) => (
              <circle key={i} cx={((i * 193) % 1000)} cy={750 + (i % 3) * 15} r={1.5} fill="#98B890" opacity="0.4"/>
            ))}
          </svg>

          {/* Empty state */}
          {tickets.length === 0 && (
            <div className="absolute" style={{ left: "50%", top: "45%", transform: "translate(-50%, -50%)" }}>
              <div className="text-center" style={{ fontFamily: "'Caveat', cursive", color: "#7A9E7E" }}>
                <div style={{ fontSize: 52, marginBottom: 8 }}>🌱</div>
                <p style={{ fontSize: 18 }}>Tap the shovel to plant your first flower</p>
                <p style={{ fontSize: 14, opacity: 0.7, marginTop: 4 }}>Scan a ticket to capture a memory</p>
              </div>
            </div>
          )}

          {/* Flowers */}
          {flowerPositions.map((fp, i) => (
            <motion.div
              key={tickets[i].id}
              data-flower="true"
              className="absolute"
              style={{ left: fp.x, top: fp.y, cursor: "pointer" }}
              initial={i === newFlowerIdx ? { scale: 0, y: 20 } : { scale: fp.scale }}
              animate={{ scale: fp.scale, y: 0 }}
              transition={i === newFlowerIdx ? { type: "spring", stiffness: 200, damping: 15 } : { duration: 0 }}
              whileHover={{ scale: fp.scale * 1.15 }}
              onClick={() => setSelectedTicket(tickets[i])}
            >
              {/* Sprout animation for new flower */}
              {i === newFlowerIdx ? (
                <motion.div
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.5 }}
                  style={{ transformOrigin: "bottom center" }}
                >
                  <FlowerSVG type={fp.type} color={fp.color} size={48} rotation={fp.rotation} bloomed={true}/>
                </motion.div>
              ) : (
                <FlowerSVG type={fp.type} color={fp.color} size={48} rotation={fp.rotation} bloomed={true}/>
              )}
              {/* Green leaves around flower */}
              <svg className="absolute" style={{ left: -8, top: 0, pointerEvents: "none", width: 64, height: 64 }}>
                <ellipse cx="10" cy="45" rx="8" ry="4" fill="#A8C5A0" transform="rotate(-25 10 45)" opacity="0.7"/>
                <ellipse cx="54" cy="48" rx="7" ry="3.5" fill="#8DB88A" transform="rotate(25 54 48)" opacity="0.7"/>
              </svg>
            </motion.div>
          ))}

          {/* Sprout burst animation for new flower */}
          <AnimatePresence>
            {newFlowerIdx !== null && tickets[newFlowerIdx] && (
              <motion.div
                key="burst"
                className="absolute"
                style={{ left: tickets[newFlowerIdx].gardenX - 20, top: tickets[newFlowerIdx].gardenY - 10, pointerEvents: "none" }}
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {[0,60,120,180,240,300].map((a, i) => (
                  <motion.div
                    key={i}
                    className="absolute rounded-full"
                    style={{ width: 6, height: 6, background: tickets[newFlowerIdx].flowerColor, left: 10, top: 10 }}
                    initial={{ x: 0, y: 0, opacity: 1 }}
                    animate={{ x: 25 * Math.cos(a * Math.PI / 180), y: 25 * Math.sin(a * Math.PI / 180), opacity: 0 }}
                    transition={{ duration: 0.6, delay: 0.3 }}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Garden label */}
      <div className="absolute top-4 left-4 pointer-events-none">
        <span style={{ fontFamily: "'Caveat', cursive", fontSize: 14, color: "#7A9E7E", opacity: 0.8 }}>
          {tickets.length} flowers · drag to explore
        </span>
      </div>

      {/* FAB shovel button */}
      <motion.button
        className="absolute bottom-6 right-6 rounded-full shadow-lg flex items-center justify-center"
        style={{ width: 64, height: 64, background: "#7A9E7E", border: "3px solid #FDFAF6" }}
        whileHover={{ scale: 1.1, rotate: -15 }}
        whileTap={{ scale: 0.9 }}
        onClick={onScan}
      >
        <ShovelIcon />
      </motion.button>

      {/* Ticket detail modal */}
      <AnimatePresence>
        {selectedTicket && (
          <TicketDetail ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function ShovelIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 30 30" fill="none">
      <path d="M20 4 L26 10 L16 20 L10 14 Z" fill="#FDFAF6" opacity="0.95"/>
      <path d="M10 14 L4 26 L8 26 L16 20Z" fill="#FDFAF6" opacity="0.8"/>
      <rect x="22" y="2" width="4" height="8" rx="2" fill="#E8DDD0" transform="rotate(45 22 2)"/>
      <path d="M22 8 L8 22" stroke="#C9A882" strokeWidth="1.5" strokeLinecap="round" opacity="0.5"/>
    </svg>
  );
}
