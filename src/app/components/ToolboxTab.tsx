import { useState, useRef } from "react";
import { motion } from "motion/react";
import { Plus, Pencil, Minus } from "lucide-react";

type ToolCategory = "stickers" | "brushes" | "accessories";

const SYSTEM_STICKERS = ["🌸", "🌿", "🍀", "🌻", "🌷", "🌹", "🍃", "🌼", "🎀", "📌", "🖇️", "✂️", "📎", "🎫", "🎟️", "🗓️", "⭐", "💫", "🌟", "✨", "🎈", "🎉", "📸", "🎵", "🎶", "🍵", "☕", "🧁", "🍰", "🎂"];

const BRUSHES = [
  { name: "Pencil", icon: "✏️", style: "dashed" },
  { name: "Marker", icon: "🖊️", style: "solid-thick" },
  { name: "Watercolor", icon: "🎨", style: "watercolor" },
  { name: "Highlighter", icon: "🖌️", style: "highlight" },
];

const BRUSH_COLORS = ["#D4A5A5", "#7A9E7E", "#B8A9C9", "#F5D37A", "#C9A882", "#A8C5A0", "#E8B4B8", "#4A3728", "#8B7355", "#FDFAF6"];

const ACCESSORIES = [
  { name: "Wooden Pin", emoji: "📌" },
  { name: "Colorful Tape", emoji: "🎀" },
  { name: "Kraft Tape", emoji: "🩹" },
  { name: "Paper Clip", emoji: "📎" },
  { name: "Ribbon Bow", emoji: "🎗️" },
  { name: "Stamp", emoji: "📮" },
  { name: "Handwritten Tag", emoji: "🏷️" },
  { name: "Star Sticker", emoji: "⭐" },
];

export function ToolboxTab() {
  const [activeTab, setActiveTab] = useState<ToolCategory>("stickers");
  const [userStickers, setUserStickers] = useState<string[]>([]);
  const [selectedColor, setSelectedColor] = useState(BRUSH_COLORS[0]);
  const [brushSize, setBrushSize] = useState(3);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const url = URL.createObjectURL(file);
      setUserStickers((prev) => [...prev, url]);
    });
    e.target.value = "";
  };

  return (
    <div className="w-full h-full flex flex-col" style={{ background: "#F7F3EE" }}>
      {/* Header */}
      <div className="px-6 pt-6 pb-4 flex-shrink-0">
        <h2 style={{ fontFamily: "'Caveat', cursive", fontSize: 26, color: "#4A3728", margin: 0 }}>Treasure Box</h2>
        <p style={{ fontSize: 12, color: "#8B7355", margin: "2px 0 0", fontFamily: "'Noto Sans SC', sans-serif" }}>
          Decoration materials & drawing tools
        </p>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 px-6 mb-4 flex-shrink-0">
        {(["stickers", "brushes", "accessories"] as ToolCategory[]).map((tab) => (
          <motion.button
            key={tab}
            className="px-4 py-1.5 rounded-full transition-colors"
            style={{
              background: activeTab === tab ? "#7A9E7E" : "#EDE6DB",
              color: activeTab === tab ? "#FDFAF6" : "#8B7355",
              fontSize: 13,
              fontFamily: "'Noto Sans SC', sans-serif",
            }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "stickers" ? "🎨 Stickers" : tab === "brushes" ? "✏️ Brushes" : "📌 Accessories"}
          </motion.button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 pb-8" style={{ scrollbarWidth: "none" }}>
        {activeTab === "stickers" && (
          <div>
            {/* User stickers */}
            <div className="mb-4">
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>
                My Stickers
              </p>
              <div className="flex flex-wrap gap-2">
                {userStickers.map((src, i) => (
                  <motion.div
                    key={i}
                    className="relative rounded-xl overflow-hidden"
                    style={{ width: 60, height: 60, background: "#EDE6DB", border: "1px solid rgba(74,55,40,0.1)" }}
                    whileHover={{ scale: 1.1 }}
                  >
                    <img src={src} className="w-full h-full object-contain p-1" alt="sticker"/>
                    <button
                      className="absolute top-0.5 right-0.5 rounded-full"
                      style={{ background: "rgba(74,55,40,0.15)", padding: 2 }}
                      onClick={() => setUserStickers((prev) => prev.filter((_, j) => j !== i))}
                    >
                      <Minus size={10} color="#4A3728"/>
                    </button>
                  </motion.div>
                ))}

                {/* Upload button */}
                <motion.button
                  className="rounded-xl flex items-center justify-center"
                  style={{ width: 60, height: 60, background: "#EDE6DB", border: "2px dashed rgba(74,55,40,0.2)" }}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => fileRef.current?.click()}
                >
                  <Plus size={20} color="#8B7355"/>
                </motion.button>
                <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleUpload}/>
              </div>
            </div>

            {/* System stickers */}
            <div>
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>Built-in Stickers</p>
              <div className="flex flex-wrap gap-2">
                {SYSTEM_STICKERS.map((s, i) => (
                  <motion.button
                    key={i}
                    className="rounded-xl flex items-center justify-center"
                    style={{ width: 48, height: 48, background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.08)", fontSize: 24 }}
                    whileHover={{ scale: 1.15, y: -2 }}
                    whileTap={{ scale: 0.9 }}
                  >
                    {s}
                  </motion.button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === "brushes" && (
          <div className="space-y-6">
            {/* Brush types */}
            <div>
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>Brush Type</p>
              <div className="grid grid-cols-2 gap-2">
                {BRUSHES.map((b) => (
                  <motion.button
                    key={b.name}
                    className="rounded-xl p-3 flex items-center gap-3"
                    style={{ background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.1)" }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    <span style={{ fontSize: 24 }}>{b.icon}</span>
                    <span style={{ fontFamily: "'Noto Sans SC', sans-serif", fontSize: 13, color: "#4A3728" }}>{b.name}</span>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Color palette */}
            <div>
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>Color</p>
              <div className="flex flex-wrap gap-2">
                {BRUSH_COLORS.map((c) => (
                  <motion.button
                    key={c}
                    className="rounded-full"
                    style={{
                      width: 36,
                      height: 36,
                      background: c,
                      border: selectedColor === c ? "3px solid #4A3728" : "2px solid rgba(74,55,40,0.15)",
                      boxShadow: selectedColor === c ? "0 0 0 2px #FDFAF6 inset" : "none",
                    }}
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setSelectedColor(c)}
                  />
                ))}
              </div>
            </div>

            {/* Brush size */}
            <div>
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>
                Size · {brushSize}px
              </p>
              <div className="flex items-center gap-3">
                <button
                  className="rounded-full flex items-center justify-center"
                  style={{ width: 32, height: 32, background: "#EDE6DB" }}
                  onClick={() => setBrushSize(Math.max(1, brushSize - 1))}
                >
                  <Minus size={14} color="#4A3728"/>
                </button>
                <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "#EDE6DB" }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${(brushSize / 20) * 100}%`, background: selectedColor }}
                  />
                </div>
                <button
                  className="rounded-full flex items-center justify-center"
                  style={{ width: 32, height: 32, background: "#EDE6DB" }}
                  onClick={() => setBrushSize(Math.min(20, brushSize + 1))}
                >
                  <Plus size={14} color="#4A3728"/>
                </button>
              </div>
              {/* Preview stroke */}
              <div className="mt-3 rounded-xl p-3 flex items-center justify-center" style={{ background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.1)" }}>
                <svg width="160" height="40" viewBox="0 0 160 40">
                  <path d="M10 30 C40 5 80 35 120 15 C140 8 150 20 150 25" stroke={selectedColor} strokeWidth={brushSize} fill="none" strokeLinecap="round"/>
                </svg>
              </div>
            </div>
          </div>
        )}

        {activeTab === "accessories" && (
          <div>
            <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>Journal Accessories</p>
            <div className="grid grid-cols-2 gap-3">
              {ACCESSORIES.map((acc) => (
                <motion.button
                  key={acc.name}
                  className="rounded-xl p-4 flex flex-col items-center gap-2"
                  style={{ background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.1)" }}
                  whileHover={{ scale: 1.04, y: -2 }}
                  whileTap={{ scale: 0.96 }}
                >
                  <span style={{ fontSize: 32 }}>{acc.emoji}</span>
                  <span style={{ fontFamily: "'Noto Sans SC', sans-serif", fontSize: 12, color: "#8B7355" }}>{acc.name}</span>
                </motion.button>
              ))}
            </div>

            <div className="mt-6 rounded-2xl p-4" style={{ background: "#EDE6DB" }}>
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#7A9E7E", marginBottom: 4 }}>💡 How to use</p>
              <p style={{ fontFamily: "'Noto Sans SC', sans-serif", fontSize: 12, color: "#8B7355", lineHeight: 1.6 }}>
                Open any ticket in the Garden or Vine tab, tap the edit button, and decorate your memory using stickers, brushes, and accessories from this Treasure Box.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
