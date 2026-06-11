import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { GardenTab } from "./components/GardenTab";
import { VineTab } from "./components/VineTab";
import { ToolboxTab } from "./components/ToolboxTab";
import { ScanModal } from "./components/ScanModal";
import { FLOWER_TYPES, FLOWER_COLORS } from "./components/FlowerSVG";
import type { Ticket } from "./types";

const SEED_TICKETS: Ticket[] = [
  {
    id: "1",
    title: "National Centre · Spring Concert",
    date: "2026-06-08",
    note: "Front row center — the cello resonated right through the floor",
    tags: ["music", "classical"],
    gardenX: 120,
    gardenY: 180,
    flowerType: "rose",
    flowerColor: "#D4708A",
    flowerRotation: -8,
    flowerScale: 1.1,
  },
  {
    id: "2",
    title: "Palace Museum",
    date: "2026-05-22",
    note: "Stood before the Hall of Supreme Harmony, imagining centuries past",
    tags: ["culture", "history"],
    gardenX: 260,
    gardenY: 250,
    flowerType: "sunflower",
    flowerColor: "#F5D37A",
    flowerRotation: 12,
    flowerScale: 0.95,
  },
  {
    id: "3",
    title: "Shanghai Disneyland · Fireworks Night",
    date: "2026-04-15",
    tags: ["fun", "theme park"],
    gardenX: 80,
    gardenY: 320,
    flowerType: "tulip",
    flowerColor: "#E8B4B8",
    flowerRotation: -5,
    flowerScale: 1.0,
  },
  {
    id: "4",
    title: "West Lake Music Festival",
    date: "2026-03-12",
    note: "Lay in the grass listening — a cloud drifted by at just the right moment",
    tags: ["music", "outdoor"],
    gardenX: 340,
    gardenY: 150,
    flowerType: "daisy",
    flowerColor: "#F2C9A0",
    flowerRotation: 20,
    flowerScale: 0.85,
  },
  {
    id: "5",
    title: "Humble Administrator's Garden · Suzhou",
    date: "2026-02-28",
    tags: ["culture", "garden"],
    gardenX: 195,
    gardenY: 380,
    flowerType: "lavender",
    flowerColor: "#B8A9C9",
    flowerRotation: -12,
    flowerScale: 1.05,
  },
  {
    id: "6",
    title: "Beijing Film Festival Premiere",
    date: "2026-01-18",
    note: "The director was sitting just two rows ahead of me",
    tags: ["film"],
    gardenX: 420,
    gardenY: 300,
    flowerType: "poppy",
    flowerColor: "#D4604A",
    flowerRotation: 7,
    flowerScale: 0.9,
  },
];

type TabId = "garden" | "vine" | "toolbox";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("garden");
  const [tickets, setTickets] = useState<Ticket[]>(SEED_TICKETS);
  const [scanning, setScanning] = useState(false);

  const handleConfirmTicket = (partial: Omit<Ticket, "id" | "gardenX" | "gardenY">) => {
    const SPREAD = 600;
    const gardenX = 60 + Math.random() * SPREAD;
    const gardenY = 80 + Math.random() * 350;
    const newTicket: Ticket = {
      ...partial,
      id: String(Date.now()),
      gardenX,
      gardenY,
    };
    setTickets((prev) => [...prev, newTicket]);
  };

  const NAV_ITEMS: { id: TabId; label: string; icon: string }[] = [
    { id: "garden", label: "Garden", icon: "🌿" },
    { id: "vine", label: "Memory Vine", icon: "🌱" },
    { id: "toolbox", label: "Treasure Box", icon: "🎨" },
  ];

  return (
    <div
      className="flex flex-col w-full h-full"
      style={{ fontFamily: "'Noto Sans SC', sans-serif", background: "#F7F3EE", maxWidth: 480, margin: "0 auto", position: "relative" }}
    >
      {/* Status bar decoration */}
      <div
        className="flex-shrink-0 flex items-center justify-between px-5"
        style={{ height: 44, background: "rgba(247,243,238,0.95)", backdropFilter: "blur(8px)" }}
      >
        <span style={{ fontFamily: "'Caveat', cursive", fontSize: 18, color: "#7A9E7E" }}>Memory Garden</span>
        <div className="flex items-center gap-1">
          <span style={{ fontSize: 11, color: "#8B7355" }}>{tickets.length} flowers</span>
          <span style={{ fontSize: 16, marginLeft: 2 }}>🌸</span>
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {activeTab === "garden" && (
            <motion.div
              key="garden"
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <GardenTab tickets={tickets} onScan={() => setScanning(true)} />
            </motion.div>
          )}
          {activeTab === "vine" && (
            <motion.div
              key="vine"
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <VineTab tickets={tickets} />
            </motion.div>
          )}
          {activeTab === "toolbox" && (
            <motion.div
              key="toolbox"
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <ToolboxTab />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom navigation */}
      <nav
        className="flex-shrink-0 flex items-center justify-around px-4 pb-2 pt-2"
        style={{ background: "rgba(253,250,246,0.96)", backdropFilter: "blur(12px)", borderTop: "1px solid rgba(74,55,40,0.08)" }}
      >
        {NAV_ITEMS.map((item) => (
          <motion.button
            key={item.id}
            className="flex flex-col items-center gap-0.5 py-1.5 px-4 rounded-2xl transition-colors"
            style={{
              background: activeTab === item.id ? "rgba(122,158,126,0.15)" : "transparent",
              minWidth: 72,
            }}
            whileTap={{ scale: 0.93 }}
            onClick={() => setActiveTab(item.id)}
          >
            <motion.span
              style={{ fontSize: 22 }}
              animate={{ scale: activeTab === item.id ? 1.2 : 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 20 }}
            >
              {item.icon}
            </motion.span>
            <span
              style={{
                fontSize: 11,
                fontFamily: "'Noto Sans SC', sans-serif",
                color: activeTab === item.id ? "#7A9E7E" : "#8B7355",
                fontWeight: activeTab === item.id ? 500 : 400,
              }}
            >
              {item.label}
            </span>
          </motion.button>
        ))}
      </nav>

      {/* Scan modal */}
      <AnimatePresence>
        {scanning && (
          <ScanModal
            onClose={() => setScanning(false)}
            onConfirm={handleConfirmTicket}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
