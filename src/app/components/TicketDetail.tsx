import { FlowerPicker } from "./FlowerPicker";
import { JournalArt } from "./JournalArt";
import { JOURNAL_STICKERS } from "../lib/stickers";
import { useElementWidth } from "../hooks/useElementWidth";
import { decorationSize } from "../lib/decorations";
import { useEffect, useRef, useState } from "react";
import type React from "react";
import { Heart, Check, Eraser, Minus, Pencil, Plus, RotateCcw, Trash2, Type, Undo2, X } from "./GardenIcons";
import { motion } from "motion/react";
import { createId } from "../lib/id";
import type { BrushType, Ticket, TicketDecoration, ToolboxState } from "../types";

interface TicketDetailProps {
  ticket: Ticket;
  toolbox: ToolboxState;
  onClose: () => void;
  onEdit?: (ticket: Ticket) => void;
  onDelete?: (ticketId: string) => void;
}

type EditorTool = "brush" | "eraser" | "sticker" | "tag";
type EraserMode = "pixel" | "object";
type DecorationGesture = { id: string; mode: "drag" | "resize" | "rotate"; startX: number; startY: number; startSize: number; startRotation: number; centerX: number; centerY: number } | null;
type EditSnapshot = { decorations: TicketDecoration[]; doodleUrl?: string; tags: string[]; note: string };


const BRUSHES: { id: BrushType; name: string }[] = [
  { id: "pencil", name: "Pencil" },
  { id: "marker", name: "Marker" },
  { id: "watercolor", name: "Watercolor" },
  { id: "highlighter", name: "Highlighter" },
];

const BRUSH_COLORS = ["#D4A5A5", "#7A9E7E", "#B8A9C9", "#F5D37A", "#C9A882", "#A8C5A0", "#E8B4B8", "#4A3728", "#8B7355"];

export function TicketDetail({ ticket, toolbox, onClose, onEdit, onDelete }: TicketDetailProps) {
  const [flower, setFlower] = useState({ flowerType: ticket.flowerType, flowerColor: ticket.flowerColor });
  const [favorite, setFavorite] = useState(Boolean(ticket.favorite));
  const [isEditing, setIsEditing] = useState(false);
  const [activeTool, setActiveTool] = useState<EditorTool>("brush");
  const [note, setNote] = useState(ticket.note || "");
  const [tags, setTags] = useState<string[]>(ticket.tags || []);
  const [tagDraft, setTagDraft] = useState("");
  const [decorations, setDecorations] = useState<TicketDecoration[]>(ticket.decorations || []);
  const [history, setHistory] = useState<EditSnapshot[]>([]);
  const [selectedDecorationId, setSelectedDecorationId] = useState<string | null>(null);
  const [draggingDecorationId, setDraggingDecorationId] = useState<string | null>(null);
  const [decorationGesture, setDecorationGesture] = useState<DecorationGesture>(null);
  const [brushType, setBrushType] = useState<BrushType>(toolbox.selectedBrush);
  const [brushColor, setBrushColor] = useState(toolbox.selectedColor);
  const [brushSize, setBrushSize] = useState(toolbox.brushSize);
  const [eraserSize, setEraserSize] = useState(16);
  const [eraserMode, setEraserMode] = useState<EraserMode>("pixel");
  const { ref: stageRef, setElement: setStageElement, width: stageWidth } = useElementWidth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [imageAspect, setImageAspect] = useState<number | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setFlower({ flowerType: ticket.flowerType, flowerColor: ticket.flowerColor });
    setNote(ticket.note || "");
    setTags(ticket.tags || []);
    setDecorations(ticket.decorations || []);
    setHistory([]);
    setSelectedDecorationId(null);
  }, [ticket.id, ticket.note, ticket.tags, ticket.decorations, ticket.flowerType, ticket.flowerColor]);

  useEffect(() => {
    if (!isEditing || !ticket.doodleUrl || !canvasRef.current) return;
    const image = new Image();
    image.onload = () => {
      const context = canvasRef.current?.getContext("2d");
      if (!context || !canvasRef.current) return;
      context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      context.drawImage(image, 0, 0, canvasRef.current.width, canvasRef.current.height);
    };
    image.src = ticket.doodleUrl;
  }, [isEditing, ticket.doodleUrl]);

  const saveChanges = () => {
    const canvas = canvasRef.current;
    const doodleUrl = canvas ? canvas.toDataURL("image/png") : ticket.doodleUrl;
    onEdit?.({ ...ticket, ...flower, favorite, note: note.trim() || undefined, tags, doodleUrl, decorations });
    setIsEditing(false);
    setSelectedDecorationId(null);
  };

  const pushHistory = () => {
    setHistory((current) => [
      ...current.slice(-24),
      {
        decorations: decorations.map((item) => ({ ...item })),
        doodleUrl: canvasRef.current?.toDataURL("image/png") || ticket.doodleUrl,
        tags: [...tags],
        note,
      },
    ]);
  };

  const undo = () => {
    const snapshot = history[history.length - 1];
    if (!snapshot) return;
    setHistory((current) => current.slice(0, -1));
    setDecorations(snapshot.decorations);
    setTags(snapshot.tags);
    setNote(snapshot.note);
    setSelectedDecorationId(null);

    const context = canvasRef.current?.getContext("2d");
    if (!context || !canvasRef.current) return;
    context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    if (!snapshot.doodleUrl) return;
    const image = new Image();
    image.onload = () => {
      context.clearRect(0, 0, canvasRef.current!.width, canvasRef.current!.height);
      context.drawImage(image, 0, 0, canvasRef.current!.width, canvasRef.current!.height);
    };
    image.src = snapshot.doodleUrl;
  };

  const addDecoration = (item: Pick<TicketDecoration, "type" | "label" | "imageUrl" | "emoji">) => {
    pushHistory();
    const id = createId("decoration");
    setDecorations((current) => [
      ...current,
      {
        ...item,
        id,
        x: 50,
        y: 50,
        size: 38, sizePercent: stageWidth ? 3800 / stageWidth : undefined,
        rotation: Math.floor(Math.random() * 20) - 10,
      },
    ]);
    setSelectedDecorationId(id);
    setActiveTool("sticker");
    setIsEditing(true);
  };

  const updateDecoration = (id: string, patch: Partial<TicketDecoration>) => {
    setDecorations((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const updateDecorationPosition = (id: string, clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clamp(((clientX - rect.left) / rect.width) * 100, 4, 96);
    const y = clamp(((clientY - rect.top) / rect.height) * 100, 4, 96);
    updateDecoration(id, { x, y });
  };

  const addTag = () => {
    const value = tagDraft.trim();
    if (!value || tags.includes(value)) return;
    pushHistory();
    setTags((current) => [...current, value]);
    setTagDraft("");
  };

  const clearDoodleLayer = () => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !canvasRef.current) return;
    pushHistory();
    context.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
  };

  const startDraw = (event: React.MouseEvent | React.TouchEvent) => {
    if (!isEditing || !canvasRef.current || (activeTool !== "brush" && activeTool !== "eraser")) return;
    if (activeTool === "eraser" && eraserMode === "object") {
      clearDoodleLayer();
      return;
    }

    pushHistory();
    setIsDrawing(true);
    const pos = getCanvasPoint(event, canvasRef.current);
    setLastPos(pos);
  };

  const beginDecorationGesture = (event: React.PointerEvent, decoration: TicketDecoration, mode: "drag" | "resize" | "rotate") => {
    event.stopPropagation();
    pushHistory();
    setSelectedDecorationId(decoration.id);
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const centerX = rect.left + (decoration.x / 100) * rect.width;
    const centerY = rect.top + (decoration.y / 100) * rect.height;
    setDecorationGesture({ id: decoration.id, mode, startX: event.clientX, startY: event.clientY, startSize: decorationSize(decoration, stageWidth), startRotation: decoration.rotation, centerX, centerY });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDecorationGesture = (event: React.PointerEvent) => {
    if (!decorationGesture) return;

    if (decorationGesture.mode === "drag") {
      updateDecorationPosition(decorationGesture.id, event.clientX, event.clientY);
      return;
    }

    if (decorationGesture.mode === "resize") {
      const startDistance = distance({ x: decorationGesture.startX, y: decorationGesture.startY }, { x: decorationGesture.centerX, y: decorationGesture.centerY }) || 1;
      const nextDistance = distance({ x: event.clientX, y: event.clientY }, { x: decorationGesture.centerX, y: decorationGesture.centerY });
      const size = clamp(decorationGesture.startSize * (nextDistance / startDistance), 20, Math.max(112, stageWidth * 0.7));
      updateDecoration(decorationGesture.id, { size, sizePercent: stageWidth ? size / stageWidth * 100 : undefined });
      return;
    }

    const startAngle = Math.atan2(decorationGesture.startY - decorationGesture.centerY, decorationGesture.startX - decorationGesture.centerX);
    const nextAngle = Math.atan2(event.clientY - decorationGesture.centerY, event.clientX - decorationGesture.centerX);
    updateDecoration(decorationGesture.id, { rotation: decorationGesture.startRotation + ((nextAngle - startAngle) * 180) / Math.PI });
  };

  const draw = (event: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !isEditing || !canvasRef.current || (activeTool !== "brush" && activeTool !== "eraser")) return;
    const context = canvasRef.current.getContext("2d");
    if (!context) return;
    const pos = getCanvasPoint(event, canvasRef.current);

    context.beginPath();
    context.moveTo(lastPos.x, lastPos.y);
    context.lineTo(pos.x, pos.y);
    context.lineCap = "round";
    context.lineJoin = "round";

    if (activeTool === "eraser") {
      context.globalCompositeOperation = "destination-out";
      context.globalAlpha = 1;
      context.lineWidth = eraserSize;
    } else {
      context.globalCompositeOperation = "source-over";
      context.strokeStyle = brushColor;
      context.globalAlpha = brushType === "watercolor" ? 0.45 : brushType === "highlighter" ? 0.55 : 1;
      context.lineWidth = brushType === "marker" ? brushSize + 2 : brushSize;
    }

    context.stroke();
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 1;
    setLastPos(pos);
  };

  const selectedDecoration = decorations.find((item) => item.id === selectedDecorationId);
  const removeDecoration = (id: string) => {
    pushHistory();
    setDecorations((current) => current.filter((item) => item.id !== id));
    setSelectedDecorationId(null);
  };
  const stageStyle: React.CSSProperties = {
    background: "#EDE6DB",
    minHeight: ticket.imageUrl && imageAspect ? undefined : 200,
    aspectRatio: ticket.imageUrl && imageAspect ? `${imageAspect}` : undefined,
    width: ticket.imageUrl && imageAspect ? `min(100%, ${imageAspect * 48}dvh)` : "100%",
    margin: "0 auto",
    overflow: "hidden",
  };

  return (
    <motion.div
      className="editor-overlay fixed inset-0 z-50 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ background: "rgba(74, 55, 40, 0.5)", backdropFilter: "blur(4px)" }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        className="detail-panel relative rounded-2xl shadow-2xl overflow-hidden"
        role="dialog" aria-modal="true" aria-label={ticket.title}
        style={{ background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.1)" }}
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.6, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      >
        <button className="absolute top-3 right-3 z-10 rounded-full p-1.5 transition-colors" style={{ background: "rgba(74,55,40,0.08)" }} aria-label="Close memory" onClick={onClose}>
          <X size={16} color="#4A3728" />
        </button>

        <div className="detail-image-area"><div ref={setStageElement} className="image-stage relative" style={stageStyle}>
          {ticket.imageUrl ? (
            <img
              src={ticket.imageUrl}
              alt={ticket.title}
              className="w-full h-full object-contain"
              onLoad={(event) => {
                const image = event.currentTarget;
                if (image.naturalWidth && image.naturalHeight) setImageAspect(image.naturalWidth / image.naturalHeight);
              }}
            />
          ) : (
            <div className="flex items-center justify-center" style={{ height: 200 }}>
              <div className="text-center" style={{ fontFamily: "var(--serif)", color: "#8B7355" }}>
                <JournalArt className="detail-sample-art" />
                <p style={{ fontSize: 14, marginTop: 8 }}>{ticket.title}</p>
              </div>
            </div>
          )}

          {ticket.doodleUrl && !isEditing && <img src={ticket.doodleUrl} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none" />}

          {isEditing && (
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full"
              style={{ cursor: activeTool === "eraser" ? "cell" : activeTool === "brush" ? "crosshair" : "default", touchAction: "none", pointerEvents: activeTool === "brush" || activeTool === "eraser" ? "auto" : "none" }}
              width={760}
              height={560}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={() => setIsDrawing(false)}
              onMouseLeave={() => setIsDrawing(false)}
              onTouchStart={startDraw}
              onTouchMove={(event) => {
                event.preventDefault();
                draw(event);
              }}
              onTouchEnd={() => setIsDrawing(false)}
            />
          )}

          {decorations.map((decoration) => (
            <button
              key={decoration.id}
              className="absolute flex items-center justify-center"
              style={{
                left: `${decoration.x}%`,
                top: `${decoration.y}%`,
                width: decorationSize(decoration, stageWidth),
                height: decorationSize(decoration, stageWidth),
                transform: `translate(-50%, -50%) rotate(${decoration.rotation}deg)`,
                fontSize: decorationSize(decoration, stageWidth) * 0.78,
                pointerEvents: isEditing ? "auto" : "none",
                cursor: isEditing ? "grab" : "default",
                touchAction: "none",
                outline: selectedDecorationId === decoration.id ? "2px dashed rgba(122,158,126,0.8)" : "none",
                borderRadius: 8,
              }}
              onPointerDown={(event) => {
                if (!isEditing) return;
                event.stopPropagation();
                if (activeTool === "eraser" && eraserMode === "object") {
                  pushHistory();
                  setDecorations((current) => current.filter((item) => item.id !== decoration.id));
                  return;
                }
                beginDecorationGesture(event, decoration, "drag");
              }}
              onPointerMove={moveDecorationGesture}
              onPointerUp={(event) => {
                if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                setDraggingDecorationId(null);
                setDecorationGesture(null);
              }}
              title={isEditing ? "Drag to reposition" : decoration.label}
            >
              {decoration.imageUrl ? <img src={decoration.imageUrl} alt={decoration.label} className="w-full h-full object-contain" /> : decoration.emoji}
              {selectedDecorationId === decoration.id && (
                <>
                  <span
                    style={stickerDeleteHandleStyle}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => {
                      event.stopPropagation();
                      removeDecoration(decoration.id);
                    }}
                  >
                    ×
                  </span>
                  <span
                    style={stickerResizeHandleStyle}
                    onPointerDown={(event) => beginDecorationGesture(event, decoration, "resize")}
                    onPointerMove={moveDecorationGesture}
                    onPointerUp={(event) => {
                      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                      setDecorationGesture(null);
                    }}
                  />
                  <span
                    style={stickerRotateHandleStyle}
                    onPointerDown={(event) => beginDecorationGesture(event, decoration, "rotate")}
                    onPointerMove={moveDecorationGesture}
                    onPointerUp={(event) => {
                      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                      setDecorationGesture(null);
                    }}
                  />
                </>
              )}
            </button>
          ))}
        </div>

        </div>
        <div className="detail-tools p-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 style={{ fontFamily: "var(--serif)", fontSize: 20, color: "#4A3728", margin: 0 }}>{ticket.title}</h3>
              <p style={{ fontSize: 12, color: "#8B7355", margin: "2px 0 0" }}>
                {ticket.isExample ? "Sample memory · " : ""}
                {ticket.date}
              </p>
            </div>
            <div className="detail-actions flex gap-2">
              <button className="icon-button" aria-label={favorite ? "Remove from favorites" : "Add to favorites"} aria-pressed={favorite}
                onClick={() => { setFavorite(!favorite); if (!isEditing) onEdit?.({ ...ticket, favorite: !favorite }); }}>
                <Heart size={18} color="#C96882" fill={favorite ? '#C96882' : 'none'} />
              </button>
              {isEditing ? (
                <button className="rounded-full p-1.5 transition-colors" style={{ background: "#7A9E7E" }} onClick={saveChanges} title="Save">
                  <Check size={14} color="#FDFAF6" />
                </button>
              ) : (
                <button className="rounded-full p-1.5 transition-colors" style={{ background: "rgba(74,55,40,0.08)" }} onClick={() => setIsEditing(true)} title="Edit">
                  <Pencil size={14} color="#4A3728" />
                </button>
              )}
              {onDelete && (
                <button
                  className="rounded-full p-1.5 transition-colors"
                  style={{ background: "rgba(212,96,74,0.12)" }}
                  onClick={() => {
                    if (window.confirm("Delete this memory from your garden? This cannot be undone.")) onDelete(ticket.id);
                  }}
                  title="Delete"
                >
                  <Trash2 size={14} color="#D4604A" />
                </button>
              )}
            </div>
          </div>

          {isEditing && <FlowerPicker value={flower.flowerType} onChange={(flowerType, flowerColor) => setFlower({ flowerType, flowerColor })} />}
          {isEditing ? (
            <textarea
              className="w-full rounded-lg p-2 resize-none outline-none"
              style={{ fontFamily: "var(--serif)", fontSize: 15, color: "#4A3728", background: "#F0E8DC", border: "1px solid rgba(74,55,40,0.15)", minHeight: 48 }}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Write the story behind this little keepsake…"
            />
          ) : (
            note && <p style={{ fontFamily: "var(--serif)", fontSize: 15, color: "#8B7355", lineHeight: 1.5, margin: 0 }}>{note}</p>
          )}

          {isEditing && (
            <div className="mt-3 space-y-3">
              <div className="flex gap-2">
                <div className="flex-1">
                  <ToolTabs activeTool={activeTool} onChange={setActiveTool} />
                </div>
                <button className="rounded-lg flex items-center justify-center" style={{ width: 36, background: history.length ? "#EDE6DB" : "rgba(237,230,219,0.45)" }} onClick={undo} disabled={!history.length} title="Undo">
                  <Undo2 size={15} color={history.length ? "#4A3728" : "#C9B89A"} />
                </button>
              </div>

              {activeTool === "brush" && <BrushEditor brushType={brushType} brushColor={brushColor} brushSize={brushSize} onBrushType={setBrushType} onBrushColor={setBrushColor} onBrushSize={setBrushSize} />}

              {activeTool === "eraser" && <EraserEditor eraserMode={eraserMode} eraserSize={eraserSize} onMode={setEraserMode} onSize={setEraserSize} onClear={clearDoodleLayer} />}

              {activeTool === "sticker" && (
                <>
                  <DecorationStrip title="Little embellishments">
                    {toolbox.userStickers.map((sticker) => (
                      <ToolButton key={sticker.id} onClick={() => addDecoration({ type: "sticker", label: sticker.name, imageUrl: sticker.imageUrl })}>
                        <img src={sticker.imageUrl} alt={sticker.name} className="w-full h-full object-contain p-1" />
                      </ToolButton>
                    ))}
                    {JOURNAL_STICKERS.map((material) => (
                      <ToolButton key={material.id} onClick={() => addDecoration({ type: "sticker", label: material.name, imageUrl: material.imageUrl })}>
                        <img src={material.imageUrl} alt={material.name} className="w-full h-full object-contain" />
                      </ToolButton>
                    ))}
                  </DecorationStrip>
                  {selectedDecoration && <StickerAdjuster decoration={selectedDecoration} onRemove={() => removeDecoration(selectedDecoration.id)} />}
                </>
              )}

              {activeTool === "tag" && <TagEditor tags={tags} draft={tagDraft} onDraft={setTagDraft} onAdd={addTag} onRemove={(tag) => setTags((current) => current.filter((item) => item !== tag))} />}
            </div>
          )}

          {!isEditing && tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-3">
              {tags.map((tag) => (
                <span key={tag} className="px-2 py-0.5 rounded-full" style={{ background: "#EDE6DB", fontSize: 11, color: "#8B7355", fontFamily: "var(--font-handwriting)" }}>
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

function ToolTabs({ activeTool, onChange }: { activeTool: EditorTool; onChange: (tool: EditorTool) => void }) {
  const tools: { id: EditorTool; label: string; icon: React.ReactNode }[] = [
    { id: "brush", label: "Brush", icon: <Pencil size={13} /> },
    { id: "eraser", label: "Eraser", icon: <Eraser size={13} /> },
    { id: "sticker", label: "Stickers", icon: <RotateCcw size={13} /> },
    { id: "tag", label: "Tags", icon: <Type size={13} /> },
  ];

  return (
    <div className="grid grid-cols-4 gap-1.5">
      {tools.map((tool) => (
        <button
          key={tool.id}
          className="rounded-lg flex items-center justify-center gap-1 py-1.5"
          style={{ background: activeTool === tool.id ? "#7A9E7E" : "#EDE6DB", color: activeTool === tool.id ? "#FDFAF6" : "#4A3728", fontSize: 11 }}
          onClick={() => onChange(tool.id)}
        >
          {tool.icon}
          {tool.label}
        </button>
      ))}
    </div>
  );
}

function BrushEditor({
  brushType,
  brushColor,
  brushSize,
  onBrushType,
  onBrushColor,
  onBrushSize,
}: {
  brushType: BrushType;
  brushColor: string;
  brushSize: number;
  onBrushType: (type: BrushType) => void;
  onBrushColor: (color: string) => void;
  onBrushSize: (size: number) => void;
}) {
  return (
    <div className="rounded-xl p-3" style={{ background: "#F0E8DC" }}>
      <div className="flex items-center justify-between mb-2">
        <p style={{ fontFamily: "var(--serif)", fontSize: 13, color: "#8B7355", margin: 0 }}>Brush</p>
        <span style={{ fontSize: 11, color: "#8B7355" }}>{brushSize} px</span>
      </div>
      <div className="rounded-lg flex items-center justify-center mb-2" style={{ height: 34, background: "#FDFAF6" }}>
        <div style={{ width: 96, height: Math.max(2, brushType === "marker" ? brushSize + 2 : brushSize), borderRadius: 999, background: brushColor, opacity: brushType === "watercolor" ? 0.45 : brushType === "highlighter" ? 0.55 : 1 }} />
      </div>
      <div className="flex gap-1.5 overflow-x-auto mb-2" style={{ scrollbarWidth: "none" }}>
        {BRUSHES.map((brush) => (
          <button key={brush.id} className="rounded-lg px-2 py-1 flex-shrink-0" style={{ background: brushType === brush.id ? "#7A9E7E" : "#FDFAF6", color: brushType === brush.id ? "#FDFAF6" : "#4A3728", fontSize: 11 }} onClick={() => onBrushType(brush.id)}>
            {brush.name}
          </button>
        ))}
      </div>
      <SliderRow value={brushSize} min={1} max={24} onChange={onBrushSize}>
        <div className="flex gap-1 flex-1 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {BRUSH_COLORS.map((color) => (
            <button key={color} className="rounded-full flex-shrink-0" style={{ width: 24, height: 24, background: color, border: brushColor === color ? "3px solid #4A3728" : "2px solid rgba(74,55,40,0.15)" }} onClick={() => onBrushColor(color)} />
          ))}
        </div>
      </SliderRow>
    </div>
  );
}

function EraserEditor({ eraserMode, eraserSize, onMode, onSize, onClear }: { eraserMode: EraserMode; eraserSize: number; onMode: (mode: EraserMode) => void; onSize: (size: number) => void; onClear: () => void }) {
  return (
    <div className="rounded-xl p-3" style={{ background: "#F0E8DC" }}>
      <div className="flex items-center justify-between mb-2">
        <p style={{ fontFamily: "var(--serif)", fontSize: 13, color: "#8B7355", margin: 0 }}>Eraser</p>
        <span style={{ fontSize: 11, color: "#8B7355" }}>{eraserSize} px</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 mb-2">
        {(["pixel", "object"] as EraserMode[]).map((mode) => (
          <button key={mode} className="rounded-lg py-1.5" style={{ background: eraserMode === mode ? "#7A9E7E" : "#FDFAF6", color: eraserMode === mode ? "#FDFAF6" : "#4A3728", fontSize: 11 }} onClick={() => onMode(mode)}>
            {mode === "pixel" ? "Erase strokes" : "Remove objects"}
          </button>
        ))}
      </div>
      <SliderRow value={eraserSize} min={6} max={48} onChange={onSize}>
        <button className="rounded-lg px-3 py-1.5" style={{ background: "#FDFAF6", color: "#8B7355", fontSize: 11 }} onClick={onClear}>
          Clear drawing
        </button>
      </SliderRow>
    </div>
  );
}

function StickerAdjuster({ decoration, onRemove }: { decoration: TicketDecoration; onRemove: () => void }) {
  return (
    <div className="rounded-xl p-3" style={{ background: "#F0E8DC" }}>
      <div className="flex items-center justify-between">
        <span style={{ fontFamily: "var(--serif)", fontSize: 13, color: "#8B7355" }}>Stickers</span>
        <button className="rounded-lg px-2 py-1" style={{ background: "rgba(212,96,74,0.12)", color: "#D4604A", fontSize: 11 }} onClick={onRemove}>
          Remove
        </button>
      </div>
      <p style={{ margin: "6px 0 0", color: "#8B7355", fontSize: 11 }}>Drag to move. Use the bottom-right handle to resize and the top-right handle to rotate.</p>
    </div>
  );
}

function TagEditor({ tags, draft, onDraft, onAdd, onRemove }: { tags: string[]; draft: string; onDraft: (value: string) => void; onAdd: () => void; onRemove: (tag: string) => void }) {
  return (
    <div className="rounded-xl p-3" style={{ background: "#F0E8DC" }}>
      <div className="flex gap-2 mb-2">
        <input
          className="flex-1 rounded-lg px-3 py-2 outline-none"
          style={{ background: "#FDFAF6", color: "#4A3728", fontSize: 13 }}
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onAdd();
            }
          }}
          placeholder="Write a tag"
        />
        <button className="rounded-lg px-3" style={{ background: "#7A9E7E", color: "#FDFAF6", fontSize: 12 }} onClick={onAdd}>
          Add
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {tags.map((tag) => (
          <button key={tag} className="rounded-full px-2 py-0.5" style={{ background: "#FDFAF6", color: "#8B7355", fontSize: 11 }} onClick={() => onRemove(tag)}>
            {tag} ×
          </button>
        ))}
      </div>
    </div>
  );
}

function DecorationStrip({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p style={{ fontFamily: "var(--serif)", fontSize: 13, color: "#8B7355", marginBottom: 6 }}>{title}</p>
      <div className="flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
        {children}
      </div>
    </div>
  );
}

function ToolButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button className="rounded-lg flex items-center justify-center flex-shrink-0" style={{ width: 36, height: 36, background: "#EDE6DB", fontSize: 20 }} onClick={onClick}>
      {children}
    </button>
  );
}

function SliderRow({ value, min, max, onChange, children }: { value: number; min: number; max: number; onChange: (value: number) => void; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <button className="rounded-full flex items-center justify-center" style={{ width: 28, height: 28, background: "#EDE6DB" }} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus size={13} color="#4A3728" />
      </button>
      {children}
      <button className="rounded-full flex items-center justify-center" style={{ width: 28, height: 28, background: "#EDE6DB" }} onClick={() => onChange(Math.min(max, value + 1))}>
        <Plus size={13} color="#4A3728" />
      </button>
    </div>
  );
}

function getCanvasPoint(event: React.MouseEvent | React.TouchEvent, canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const clientX = "touches" in event ? event.touches[0].clientX : event.clientX;
  const clientY = "touches" in event ? event.touches[0].clientY : event.clientY;
  return {
    x: ((clientX - rect.left) / rect.width) * canvas.width,
    y: ((clientY - rect.top) / rect.height) * canvas.height,
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

const stickerResizeHandleStyle: React.CSSProperties = {
  position: "absolute",
  right: -7,
  bottom: -7,
  width: 14,
  height: 14,
  borderRadius: "50%",
  background: "#FDFAF6",
  border: "2px solid #7A9E7E",
  cursor: "nwse-resize",
  touchAction: "none",
};

const stickerRotateHandleStyle: React.CSSProperties = {
  position: "absolute",
  right: -7,
  top: -7,
  width: 14,
  height: 14,
  borderRadius: "50%",
  background: "#F5D37A",
  border: "2px solid #7A9E7E",
  cursor: "grab",
  touchAction: "none",
};

const stickerDeleteHandleStyle: React.CSSProperties = {
  position: "absolute",
  left: -8,
  top: -8,
  width: 18,
  height: 18,
  borderRadius: "50%",
  background: "#FDFAF6",
  border: "2px solid rgba(212,96,74,0.75)",
  color: "#D4604A",
  fontSize: 12,
  lineHeight: "14px",
  fontFamily: "var(--font-handwriting)",
  fontWeight: 700,
  cursor: "pointer",
  touchAction: "none",
  transform: "rotate(0deg)",
};
