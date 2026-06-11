import { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Camera, Upload, X, Check } from "lucide-react";
import { FLOWER_TYPES, FLOWER_COLORS, FlowerSVG } from "./FlowerSVG";
import type { Ticket } from "../types";

interface ScanModalProps {
  onClose: () => void;
  onConfirm: (ticket: Omit<Ticket, "id" | "gardenX" | "gardenY">) => void;
}

const SAMPLE_TICKETS = [
  { title: "National Centre · Spring Concert", tags: ["music", "classical"], date: "2026-06-08" },
  { title: "Palace Museum Admission", tags: ["culture", "history"], date: "2026-05-22" },
  { title: "Shanghai Disneyland", tags: ["fun", "theme park"], date: "2026-04-15" },
  { title: "Beijing Film Festival · Premiere", tags: ["film", "art"], date: "2026-03-30" },
  { title: "West Lake Music Festival", tags: ["music", "outdoor"], date: "2026-03-12" },
];

export function ScanModal({ onClose, onConfirm }: ScanModalProps) {
  const [step, setStep] = useState<"scan" | "preview" | "confirm">("scan");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [randomSample] = useState(() => SAMPLE_TICKETS[Math.floor(Math.random() * SAMPLE_TICKETS.length)]);
  const [flowerType] = useState(() => FLOWER_TYPES[Math.floor(Math.random() * FLOWER_TYPES.length)]);
  const [flowerColor] = useState(() => {
    const type = FLOWER_TYPES[Math.floor(Math.random() * FLOWER_TYPES.length)];
    const colors = FLOWER_COLORS[type];
    return colors[Math.floor(Math.random() * colors.length)];
  });
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    setTitle(randomSample.title);
    setStep("preview");
  };

  const handleMockScan = () => {
    setTitle(randomSample.title);
    setStep("preview");
  };

  const handleConfirm = () => {
    onConfirm({
      title: title || randomSample.title,
      date: randomSample.date,
      note,
      imageUrl: previewUrl || undefined,
      tags: randomSample.tags,
      flowerType,
      flowerColor,
      flowerRotation: Math.floor(Math.random() * 30) - 15,
      flowerScale: 0.8 + Math.random() * 0.5,
    });
    onClose();
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ background: "rgba(74, 55, 40, 0.4)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        className="w-full rounded-t-3xl overflow-hidden"
        style={{ maxWidth: 480, background: "#FDFAF6", maxHeight: "85vh" }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        {/* Handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="rounded-full" style={{ width: 40, height: 4, background: "#C9B89A" }}/>
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3">
          <h3 style={{ fontFamily: "'Caveat', cursive", fontSize: 22, color: "#4A3728", margin: 0 }}>
            {step === "scan" ? "🌱 Plant a New Flower" : step === "preview" ? "✂️ Preview & Crop" : "🌸 Confirm Planting"}
          </h3>
          <button onClick={onClose} className="rounded-full p-1.5" style={{ background: "#EDE6DB" }}>
            <X size={16} color="#4A3728"/>
          </button>
        </div>

        <div className="px-6 pb-8 overflow-y-auto" style={{ maxHeight: "calc(85vh - 80px)", scrollbarWidth: "none" }}>
          <AnimatePresence mode="wait">
            {step === "scan" && (
              <motion.div key="scan" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
                <p style={{ fontSize: 13, color: "#8B7355", fontFamily: "'Noto Sans SC', sans-serif", lineHeight: 1.6 }}>
                  Scan or upload your ticket — the garden will automatically plant a unique flower just for this memory 🌸
                </p>

                {/* Camera button */}
                <motion.button
                  className="w-full rounded-2xl flex items-center gap-4 p-4"
                  style={{ background: "#EDE6DB", border: "2px dashed rgba(74,55,40,0.2)" }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleMockScan}
                >
                  <div className="rounded-xl flex items-center justify-center" style={{ width: 48, height: 48, background: "#7A9E7E" }}>
                    <Camera size={22} color="#FDFAF6"/>
                  </div>
                  <div className="text-left">
                    <p style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#4A3728", margin: 0 }}>Take a Photo</p>
                    <p style={{ fontSize: 12, color: "#8B7355", margin: 0, fontFamily: "'Noto Sans SC', sans-serif" }}>Auto-crop & recognize</p>
                  </div>
                </motion.button>

                {/* Upload button */}
                <motion.button
                  className="w-full rounded-2xl flex items-center gap-4 p-4"
                  style={{ background: "#EDE6DB", border: "2px dashed rgba(74,55,40,0.2)" }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => fileRef.current?.click()}
                >
                  <div className="rounded-xl flex items-center justify-center" style={{ width: 48, height: 48, background: "#C9A882" }}>
                    <Upload size={22} color="#FDFAF6"/>
                  </div>
                  <div className="text-left">
                    <p style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#4A3728", margin: 0 }}>Choose from Library</p>
                    <p style={{ fontSize: 12, color: "#8B7355", margin: 0, fontFamily: "'Noto Sans SC', sans-serif" }}>JPG / PNG supported</p>
                  </div>
                </motion.button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile}/>

                {/* Flower preview */}
                <div className="rounded-2xl p-4 flex items-center gap-4" style={{ background: "#F0E8DC" }}>
                  <FlowerSVG type={flowerType} color={flowerColor} size={50} rotation={0}/>
                  <div>
                    <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#7A9E7E", margin: 0 }}>You'll grow a...</p>
                    <p style={{ fontSize: 12, color: "#8B7355", margin: "2px 0 0", fontFamily: "'Noto Sans SC', sans-serif" }}>
                      Random {flowerType} · surprise loot box 🎲
                    </p>
                  </div>
                </div>
              </motion.div>
            )}

            {step === "preview" && (
              <motion.div key="preview" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                {/* Preview image */}
                <div className="rounded-2xl overflow-hidden flex items-center justify-center" style={{ background: "#EDE6DB", minHeight: 160 }}>
                  {previewUrl ? (
                    <img src={previewUrl} alt="ticket" className="w-full object-contain" style={{ maxHeight: 200 }}/>
                  ) : (
                    <div className="text-center py-8">
                      <div style={{ fontSize: 48 }}>🎫</div>
                      <p style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#8B7355", marginTop: 8 }}>{title}</p>
                    </div>
                  )}
                </div>

                {/* Title input */}
                <div>
                  <label style={{ fontSize: 12, color: "#8B7355", fontFamily: "'Noto Sans SC', sans-serif", display: "block", marginBottom: 4 }}>Ticket Name</label>
                  <input
                    className="w-full rounded-xl px-4 py-2.5 outline-none"
                    style={{ fontFamily: "'Caveat', cursive", fontSize: 16, color: "#4A3728", background: "#EDE6DB", border: "none" }}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="What's this ticket called?"
                  />
                </div>

                {/* Note */}
                <div>
                  <label style={{ fontSize: 12, color: "#8B7355", fontFamily: "'Noto Sans SC', sans-serif", display: "block", marginBottom: 4 }}>Add a note (optional)</label>
                  <textarea
                    className="w-full rounded-xl px-4 py-2.5 outline-none resize-none"
                    style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#4A3728", background: "#EDE6DB", border: "none", minHeight: 72 }}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="What happened that day?..."
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    className="flex-1 rounded-xl py-3"
                    style={{ background: "#EDE6DB", color: "#8B7355", fontFamily: "'Noto Sans SC', sans-serif", fontSize: 14 }}
                    onClick={() => setStep("scan")}
                  >
                    Re-scan
                  </button>
                  <motion.button
                    className="flex-1 rounded-xl py-3 flex items-center justify-center gap-2"
                    style={{ background: "#7A9E7E", color: "#FDFAF6", fontFamily: "'Noto Sans SC', sans-serif", fontSize: 14 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleConfirm}
                  >
                    <Check size={16}/>
                    Plant this flower
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
