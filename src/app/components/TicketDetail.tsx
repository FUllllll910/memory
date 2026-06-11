import { useState, useRef } from "react";
import { motion } from "motion/react";
import { X, Pencil, Check } from "lucide-react";
import type { Ticket } from "../types";

interface TicketDetailProps {
  ticket: Ticket;
  onClose: () => void;
  onEdit?: (ticket: Ticket) => void;
}

export function TicketDetail({ ticket, onClose, onEdit }: TicketDetailProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [note, setNote] = useState(ticket.note || "");
  const [drawMode, setDrawMode] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  const handleSave = () => {
    onEdit?.({ ...ticket, note });
    setIsEditing(false);
  };

  const startDraw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!drawMode || !canvasRef.current) return;
    setIsDrawing(true);
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    setLastPos({ x: clientX - rect.left, y: clientY - rect.top });
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !drawMode || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext("2d");
    if (!ctx) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(lastPos.x, lastPos.y);
    ctx.lineTo(x, y);
    ctx.strokeStyle = "#C9A882";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.stroke();
    setLastPos({ x, y });
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ background: "rgba(74, 55, 40, 0.5)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Parting grass animation */}
      <motion.div
        className="absolute inset-0 pointer-events-none overflow-hidden"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        {[...Array(12)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{
              left: "50%",
              top: "50%",
              width: 40,
              height: 40,
              fontSize: 28,
              marginLeft: -20,
              marginTop: -20,
            }}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{
              x: (i % 2 === 0 ? -1 : 1) * (60 + (i * 23) % 80),
              y: ((i * 37) % 60) - 30,
              opacity: 0,
              rotate: (i % 2 === 0 ? -1 : 1) * (20 + i * 8),
            }}
            transition={{ duration: 0.5, delay: i * 0.03 }}
          >
            {i % 3 === 0 ? "🌿" : i % 3 === 1 ? "🍃" : "🌸"}
          </motion.div>
        ))}
      </motion.div>

      <motion.div
        className="relative rounded-2xl shadow-2xl overflow-hidden"
        style={{ maxWidth: 380, width: "90%", background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.1)" }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.6, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      >
        {/* Close button */}
        <button
          className="absolute top-3 right-3 z-10 rounded-full p-1.5 transition-colors"
          style={{ background: "rgba(74,55,40,0.08)" }}
          onClick={onClose}
        >
          <X size={16} color="#4A3728"/>
        </button>

        {/* Ticket image */}
        <div className="relative" style={{ background: "#EDE6DB", minHeight: 200 }}>
          {ticket.imageUrl ? (
            <img src={ticket.imageUrl} alt="票根" className="w-full object-contain" style={{ maxHeight: 280 }} />
          ) : (
            <div className="flex items-center justify-center" style={{ height: 200 }}>
              <div className="text-center" style={{ fontFamily: "'Caveat', cursive", color: "#8B7355" }}>
                <div style={{ fontSize: 48 }}>🎫</div>
                <p style={{ fontSize: 14, marginTop: 8 }}>{ticket.title}</p>
              </div>
            </div>
          )}

          {/* Draw canvas overlay */}
          {drawMode && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              style={{ cursor: "crosshair", touchAction: "none" }}
              width={380}
              height={280}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={() => setIsDrawing(false)}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={() => setIsDrawing(false)}
            />
          )}
        </div>

        {/* Ticket info */}
        <div className="p-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 style={{ fontFamily: "'Caveat', cursive", fontSize: 20, color: "#4A3728", margin: 0 }}>{ticket.title}</h3>
              <p style={{ fontSize: 12, color: "#8B7355", margin: "2px 0 0" }}>{ticket.date}</p>
            </div>
            <div className="flex gap-2">
              <button
                className="rounded-full p-1.5 transition-colors"
                style={{ background: drawMode ? "#7A9E7E" : "rgba(74,55,40,0.08)" }}
                onClick={() => setDrawMode(!drawMode)}
                title="涂鸦"
              >
                <Pencil size={14} color={drawMode ? "#FDFAF6" : "#4A3728"}/>
              </button>
              {isEditing ? (
                <button
                  className="rounded-full p-1.5 transition-colors"
                  style={{ background: "#7A9E7E" }}
                  onClick={handleSave}
                >
                  <Check size={14} color="#FDFAF6"/>
                </button>
              ) : (
                <button
                  className="rounded-full p-1.5 transition-colors"
                  style={{ background: "rgba(74,55,40,0.08)" }}
                  onClick={() => setIsEditing(true)}
                >
                  <Pencil size={14} color="#4A3728"/>
                </button>
              )}
            </div>
          </div>

          {/* Note */}
          {isEditing ? (
            <textarea
              className="w-full rounded-lg p-2 resize-none outline-none"
              style={{
                fontFamily: "'Caveat', cursive",
                fontSize: 15,
                color: "#4A3728",
                background: "#F0E8DC",
                border: "1px solid rgba(74,55,40,0.15)",
                minHeight: 60,
              }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Write the story behind this ticket..."
              autoFocus
            />
          ) : (
            note && (
              <p style={{ fontFamily: "'Caveat', cursive", fontSize: 15, color: "#8B7355", lineHeight: 1.5, margin: 0 }}>
                {note}
              </p>
            )
          )}

          {/* Tags */}
          {ticket.tags && ticket.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {ticket.tags.map((tag) => (
                <span key={tag} className="px-2 py-0.5 rounded-full" style={{ background: "#EDE6DB", fontSize: 11, color: "#8B7355", fontFamily: "'Noto Sans SC', sans-serif" }}>
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
