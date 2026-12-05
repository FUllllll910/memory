import { useRef, useState } from "react";
import { Download, Mail, Minus, Plus, Shield, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { prepareImage } from "../lib/image";
import { createId } from "../lib/id";
import { exportBackup } from "../lib/storage";
import type { Ticket, ToolboxState, UserSticker } from "../types";

interface ToolboxTabProps {
  toolbox: ToolboxState;
  tickets: Ticket[];
  onChangeToolbox: (toolbox: ToolboxState) => void;
  onClearLocalData: () => void;
}

const DEFAULT_STICKERS = [
  "🌸",
  "🌿",
  "🍃",
  "🌻",
  "🌷",
  "🌼",
  "🍀",
  "✨",
  "⭐",
  "🎟️",
  "📌",
  "📎",
  "🎀",
  "🏷️",
  "📷",
  "🎵",
  "🎬",
  "🎗️",
];

export function ToolboxTab({ toolbox, tickets, onChangeToolbox, onClearLocalData }: ToolboxTabProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const updateToolbox = (patch: Partial<ToolboxState>) => {
    onChangeToolbox({ ...toolbox, ...patch });
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    try {
      const stickers: UserSticker[] = [];
      for (const file of files) {
        const prepared = await prepareImage(file, 512, 0.9);
        stickers.push({
          id: createId("sticker"),
          name: prepared.name,
          imageUrl: prepared.dataUrl,
          createdAt: new Date().toISOString(),
        });
      }
      updateToolbox({ userStickers: [...toolbox.userStickers, ...stickers] });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to import this sticker. Please try a smaller image.");
    } finally {
      setUploading(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([exportBackup(tickets, toolbox)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `memory-garden-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="toolbox-content w-full h-full flex flex-col" style={{ background: "#F7F3EE" }}>
      <div className="px-6 pt-6 pb-4 flex-shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 style={{ fontFamily: "'Caveat', cursive", fontSize: 26, color: "#4A3728", margin: 0 }}>Treasure Box</h2>
            <p style={{ fontSize: 12, color: "#8B7355", margin: "2px 0 0", fontFamily: "'Noto Sans SC', sans-serif" }}>Sticker materials for decorating memories</p>
          </div>
          <button className="rounded-full p-2" style={{ background: "#EDE6DB" }} onClick={handleExport} title="Export JSON backup">
            <Download size={16} color="#8B7355" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-8" style={{ scrollbarWidth: "none" }}>
        <div className="mb-4">
          <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>My Stickers</p>
          {error && <p style={{ margin: "0 0 8px", fontSize: 12, color: "#D4604A" }}>{error}</p>}
          <div className="flex flex-wrap gap-2">
            {toolbox.userStickers.map((sticker) => (
              <motion.div key={sticker.id} className="relative rounded-xl overflow-hidden" style={{ width: 60, height: 60, background: "#EDE6DB", border: "1px solid rgba(74,55,40,0.1)" }} whileHover={{ scale: 1.1 }}>
                <img src={sticker.imageUrl} className="w-full h-full object-contain p-1" alt={sticker.name} />
                <button className="absolute top-0.5 right-0.5 rounded-full" style={{ background: "rgba(74,55,40,0.15)", padding: 2 }} onClick={() => updateToolbox({ userStickers: toolbox.userStickers.filter((item) => item.id !== sticker.id) })}>
                  <Minus size={10} color="#4A3728" />
                </button>
              </motion.div>
            ))}

            <motion.button
              className="rounded-xl flex items-center justify-center"
              style={{ width: 60, height: 60, background: "#EDE6DB", border: "2px dashed rgba(74,55,40,0.2)", opacity: uploading ? 0.6 : 1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              <Plus size={20} color="#8B7355" />
            </motion.button>
            <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleUpload} />
          </div>
        </div>

        <div>
          <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", marginBottom: 8 }}>Default Sticker Library</p>
          <div className="flex flex-wrap gap-2">
            {DEFAULT_STICKERS.map((sticker) => (
              <motion.button key={sticker} className="rounded-xl flex items-center justify-center" style={{ width: 48, height: 48, background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.08)", fontSize: 24 }} whileHover={{ scale: 1.15, y: -2 }} whileTap={{ scale: 0.9 }}>
                {sticker}
              </motion.button>
            ))}
          </div>
        </div>

        <div className="mt-6 rounded-2xl p-4" style={{ background: "#EDE6DB" }}>
          <p style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#7A9E7E", marginBottom: 4 }}>How to use</p>
          <p style={{ fontFamily: "'Noto Sans SC', sans-serif", fontSize: 12, color: "#8B7355", lineHeight: 1.6 }}>
            Open any ticket in the Garden or Vine tab, tap edit, then add stickers or adjust brushes directly on the ticket.
          </p>
        </div>

        <div className="mt-4 rounded-2xl p-4" style={{ background: "#F0E8DC" }}>
          <div className="flex items-start gap-3">
            <Shield size={18} color="#7A9E7E" style={{ marginTop: 2, flexShrink: 0 }} />
            <div>
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#7A9E7E", margin: 0 }}>Privacy & storage</p>
              <p style={{ fontFamily: "'Noto Sans SC', sans-serif", fontSize: 12, color: "#8B7355", lineHeight: 1.6, margin: "4px 0 10px" }}>
                Scans are stored on this device. Cloud sync must use a backend service; never place a WeChat AppSecret in this app.
              </p>
              <button className="rounded-xl px-3 py-2 flex items-center gap-2" style={{ background: "rgba(212,96,74,0.12)", color: "#D4604A", fontSize: 12 }} onClick={onClearLocalData}>
                <Trash2 size={14} />
                Clear local data
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl p-4" style={{ background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.08)" }}>
          <div className="flex items-start gap-3">
            <Mail size={18} color="#7A9E7E" style={{ marginTop: 2, flexShrink: 0 }} />
            <div>
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#7A9E7E", margin: 0 }}>Contact</p>
              <p style={{ fontFamily: "'Noto Sans SC', sans-serif", fontSize: 12, color: "#8B7355", lineHeight: 1.6, margin: "4px 0 10px" }}>
                Questions, feedback, or data requests can be sent by email.
              </p>
              <a
                href="mailto:2434895003@qq.com?subject=Memory%20Garden%20Support"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  color: "#4A3728",
                  fontSize: 12,
                  textDecoration: "none",
                  background: "#EDE6DB",
                  borderRadius: 12,
                  padding: "8px 12px",
                }}
              >
                <Mail size={14} />
                2434895003@qq.com
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
