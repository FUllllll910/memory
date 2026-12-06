import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { GardenArtwork } from "./BotanicalArt";
import { Heart } from "./GardenIcons";
import { FlowerSVG } from "./FlowerSVG";
import { TicketDetail } from "./TicketDetail";
import type { Ticket, ToolboxState } from "../types";

interface VineTabProps {
  tickets: Ticket[];
  filtered?: boolean;
  toolbox: ToolboxState;
  onUpdateTicket: (ticket: Ticket) => void;
  onDeleteTicket: (ticketId: string) => void;
}

const NODE_HEIGHT = 206;
const VINE_X = 38;

function groupByDate(tickets: Ticket[]): { date: string; items: Ticket[] }[] {
  const groups: Record<string, Ticket[]> = {};
  const sorted = [...tickets].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  for (const ticket of sorted) {
    const date = ticket.date.slice(0, 10);
    if (!groups[date]) groups[date] = [];
    groups[date].push(ticket);
  }

  return Object.entries(groups).map(([date, items]) => ({
    date,
    items: items.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
  }));
}

function buildVinePath(groups: { date: string; items: Ticket[] }[]) {
  if (groups.length === 0) return "";
  const rootY = 60 + groups.length * NODE_HEIGHT + 60;
  const segments: string[] = [`M${VINE_X} ${rootY}`];

  let y = rootY;
  for (let index = groups.length - 1; index >= 0; index -= 1) {
    const nextY = 60 + index * NODE_HEIGHT;
    const swayX = index % 2 === 0 ? VINE_X - 14 : VINE_X + 14;
    segments.push(`C${swayX} ${y - 20} ${swayX} ${nextY + 20} ${VINE_X} ${nextY}`);
    y = nextY;
  }

  segments.push(`C${VINE_X - 8} ${y - 14} ${VINE_X + 8} ${y - 28} ${VINE_X} 20`);
  return segments.join(" ");
}

export function VineTab({ filtered, tickets, toolbox, onUpdateTicket, onDeleteTicket }: VineTabProps) {
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const groups = groupByDate(tickets);

  const totalHeight = groups.length * NODE_HEIGHT + 200;
  const vinePath = buildVinePath(groups);


  if (tickets.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center" style={{ background: "#F7F3EE" }}>
        <div className="text-center" style={{ fontFamily: "var(--font-handwriting)", color: "#7A9E7E" }}>
          <GardenArtwork name="bluebell" size={64} className="mx-auto" />
          <p style={{ fontSize: 18, marginTop: 8 }}>{filtered ? "No matching memories" : "The vine is still growing"}</p>
          <p style={{ fontSize: 14, opacity: 0.7, marginTop: 4 }}>{filtered ? "Try another tag or clear the filters above" : "Scan a ticket to leave a mark in time"}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="journal-page vine-page" style={{ background: "#F7F3EE" }}>
      <header className="page-heading"><div><p className="eyebrow">Rooted in the days we keep</p><h1>Memory Vine</h1><p className="page-description">{tickets.length} {tickets.length === 1 ? "memory" : "memories"} · Follow the vine through time.</p></div><GardenArtwork name="bluebell" size={64} className="heading-art" /></header>

      <div className="vine-timeline" aria-label="Memories along the vine">
        <div style={{ position: "relative", width: "100%", minHeight: totalHeight }}>
          <svg className="absolute left-0 top-0 pointer-events-none" style={{ width: VINE_X * 2 + 20, height: totalHeight, overflow: "visible" }}>
            <path d={vinePath} fill="none" stroke="rgba(122,158,126,0.2)" strokeWidth="7" strokeLinecap="round" />
            <motion.path
              d={vinePath}
              fill="none"
              stroke="#7A9E7E"
              strokeWidth="3.5"
              strokeLinecap="round"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.8, ease: "easeOut" }}
            />
            <path d={vinePath} fill="none" stroke="rgba(200,230,190,0.5)" strokeWidth="1.5" strokeLinecap="round" />

            {groups.map((_, index) => {
              const nodeY = 60 + index * NODE_HEIGHT;
              const leafSide = index % 2 === 0;
              return (
                <g key={`node-${index}`}>
                  <ellipse
                    cx={VINE_X + (leafSide ? 22 : -22)}
                    cy={nodeY + NODE_HEIGHT * 0.35}
                    rx="11"
                    ry="5"
                    fill="#A8C5A0"
                    transform={`rotate(${leafSide ? 35 : -35} ${VINE_X + (leafSide ? 22 : -22)} ${nodeY + NODE_HEIGHT * 0.35})`}
                    opacity="0.75"
                  />
                  <ellipse
                    cx={VINE_X + (leafSide ? -18 : 18)}
                    cy={nodeY + NODE_HEIGHT * 0.65}
                    rx="8"
                    ry="4"
                    fill="#8DB88A"
                    transform={`rotate(${leafSide ? -28 : 28} ${VINE_X + (leafSide ? -18 : 18)} ${nodeY + NODE_HEIGHT * 0.65})`}
                    opacity="0.6"
                  />
                  <circle cx={VINE_X} cy={nodeY} r="7" fill="#FDFAF6" stroke="#7A9E7E" strokeWidth="2.5" />
                  <circle cx={VINE_X} cy={nodeY} r="3.5" fill="#7A9E7E" />
                </g>
              );
            })}

            <g>
              <ellipse cx={VINE_X} cy={60 + groups.length * NODE_HEIGHT + 70} rx="14" ry="6" fill="#A8C5A0" opacity="0.5" />
              <text x={VINE_X} y={60 + groups.length * NODE_HEIGHT + 90} textAnchor="middle" fill="#8B7355" fontSize="16" fontFamily="var(--font-handwriting)" opacity="0.5">
                root
              </text>
            </g>
          </svg>

          <div style={{ paddingLeft: VINE_X * 2 + 8, paddingRight: 8, paddingTop: 44 }}>
            {groups.map((group, groupIndex) => (
              <motion.div
                key={group.date}
                style={{ minHeight: NODE_HEIGHT, paddingBottom: 16 }}
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: groupIndex * 0.07 + 0.3 }}
              >
                <div className="flex items-center gap-2 mb-2.5">
                  <div className="rounded-full px-3 py-0.5" style={{ background: "rgba(122,158,126,0.15)", border: "1px solid rgba(122,158,126,0.3)" }}>
                    <span style={{ fontFamily: "var(--font-handwriting)", fontSize: 18, color: "#7A9E7E" }}>{group.date}</span>
                  </div>
                  <span style={{ fontSize: 15, color: "#C9A882", fontFamily: "var(--font-handwriting)" }}>
                    {group.items.length} {group.items.length === 1 ? "flower" : "flowers"}
                  </span>
                </div>

                <div className="flex gap-2.5 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                  {group.items.map((ticket) => (
                    <motion.button
                      key={ticket.id}
                      title={ticket.title}
                      className="vine-memory-card relative rounded-2xl overflow-hidden"
                      aria-label={ticket.title}
                      style={{
                        width: 144,
                        height: 148,
                        flex: "0 0 auto",
                        background: "#FDFAF6",
                        border: "1px solid rgba(74,55,40,0.1)",
                        boxShadow: "0 2px 8px rgba(74,55,40,0.06)",
                        cursor: "pointer",
                        textAlign: "left",
                      }}
                      whileHover={{ scale: 1.06, y: -3 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      {ticket.imageUrl ? (
                        <img src={ticket.imageUrl} alt={ticket.title} className="w-full object-cover" style={{ height: 98 }} />
                      ) : (
                        <div className="w-full flex items-center justify-center" style={{ height: 98, background: "#EDE6DB" }}>
                          <FlowerSVG type={ticket.flowerType} color={ticket.flowerColor} size={48} rotation={0} />
                        </div>
                      )}
                      <div className="px-2 py-1.5">
                        <p className="truncate" style={{ fontSize: 16, color: "#4A3728", fontFamily: "var(--font-handwriting)", margin: 0, lineHeight: 1.4 }}>
                          {ticket.title}
                        </p>
                      </div>
                      {ticket.favorite && <span className="vine-favorite" aria-label="Saved to favorites"><Heart size={13} fill="currentColor" /></span>}
                      <div className="absolute top-1 right-1">
                        <FlowerSVG type={ticket.flowerType} color={ticket.flowerColor} size={16} rotation={ticket.flowerRotation} />
                      </div>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      <footer className="page-colophon">Every memory, another leaf.<span>Memory Garden · The journal</span></footer>
      <AnimatePresence>
        {selectedTicket && (
          <TicketDetail
            ticket={selectedTicket}
            toolbox={toolbox}
            onClose={() => setSelectedTicket(null)}
            onEdit={(updatedTicket) => {
              onUpdateTicket(updatedTicket);
              setSelectedTicket(updatedTicket);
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
