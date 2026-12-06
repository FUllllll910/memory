import { JOURNAL_STICKERS, FLOWER_NAMES } from "../lib/stickers";
import { useElementWidth } from "../hooks/useElementWidth";
import { decorationSize } from "../lib/decorations";
import { useEffect, useRef, useState } from "react";
import type React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, Check, Eraser, Minus, Pencil, Plus, RotateCcw, NotebookPen, Type, Undo2, Upload, X } from "./GardenIcons";
import { GardenArtwork } from "./BotanicalArt";
import { FlowerPicker } from "./FlowerPicker";
import { FlowerSVG } from "./FlowerSVG";
import { createId } from "../lib/id";
import type { AiSettings } from "../lib/aiSettings";
import { suggestMemoryMetadata, type MemoryAiSuggestion } from "../lib/aiOrganizer";
import { cropCanvasByBox, cropDataUrlByBox, prepareManualCropImage, titleFromFileName, type CropBox } from "../lib/image";
import { createEmptyTicketDraft, type TicketDraft } from "../lib/ticketDraft";
import type { BrushType, TicketDecoration, ToolboxState } from "../types";

interface ScanModalProps {
  aiSettings: AiSettings;
  onOpenSettings: () => void;
  toolbox: ToolboxState;
  onClose: () => void;
  onConfirm: (ticket: TicketDraft) => void;
}

type EditorTool = "brush" | "eraser" | "sticker" | "tag";
type EraserMode = "pixel" | "object";
type DecorationGesture = { id: string; mode: "drag" | "resize" | "rotate"; startX: number; startY: number; startSize: number; startRotation: number; centerX: number; centerY: number } | null;
type EditSnapshot = { decorations: TicketDecoration[]; doodleUrl?: string; tags: string[] };
type CropGesture = { mode: "move" | "resize"; startX: number; startY: number; startBox: CropBox } | null;

const BRUSHES: { id: BrushType; name: string }[] = [
  { id: "pencil", name: "Pencil" },
  { id: "marker", name: "Marker" },
  { id: "watercolor", name: "Watercolor" },
  { id: "highlighter", name: "Highlighter" },
];
const BRUSH_COLORS = ["#D4A5A5", "#7A9E7E", "#B8A9C9", "#F5D37A", "#C9A882", "#A8C5A0", "#E8B4B8", "#4A3728", "#8B7355"];

export function ScanModal({ aiSettings, onOpenSettings, toolbox, onClose, onConfirm }: ScanModalProps) {
  const [step, setStep] = useState<"scan" | "review" | "preview">("scan");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [pendingScan, setPendingScan] = useState<{ dataUrl: string; previewDataUrl?: string; name: string } | null>(null);
  const [imageName, setImageName] = useState<string | undefined>();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [decorations, setDecorations] = useState<TicketDecoration[]>([]);
  const [history, setHistory] = useState<EditSnapshot[]>([]);
  const [selectedDecorationId, setSelectedDecorationId] = useState<string | null>(null);
  const [draggingDecorationId, setDraggingDecorationId] = useState<string | null>(null);
  const [decorationGesture, setDecorationGesture] = useState<DecorationGesture>(null);
  const [activeTool, setActiveTool] = useState<EditorTool>("brush");
  const [brushType, setBrushType] = useState<BrushType>(toolbox.selectedBrush);
  const [brushColor, setBrushColor] = useState(toolbox.selectedColor);
  const [brushSize, setBrushSize] = useState(toolbox.brushSize);
  const [eraserMode, setEraserMode] = useState<EraserMode>("pixel");
  const [eraserSize, setEraserSize] = useState(16);
  const [isDrawing, setIsDrawing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);
  const aiController = useRef<AbortController | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<MemoryAiSuggestion | null>(null);
  const [error, setError] = useState("");
  const [previewAspect, setPreviewAspect] = useState<number | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | undefined>();
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraAspect, setCameraAspect] = useState(3 / 4);
  const [reviewAspect, setReviewAspect] = useState(3 / 4);
  const [cropBox, setCropBox] = useState<CropBox>({ x: 0.18, y: 0.22, width: 0.64, height: 0.46 });
  const [cropGesture, setCropGesture] = useState<CropGesture>(null);
  const [flowerTraits, setFlowerTraits] = useState(() => createEmptyTicketDraft());
  const { ref: stageRef, setElement: setStageElement, width: stageWidth } = useElementWidth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const libraryRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraFrameRef = useRef<HTMLCanvasElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const scanLoopRef = useRef<number | null>(null);

  useEffect(() => () => stopInlineCamera(), []);

  useEffect(() => {
    aiController.current?.abort();
    setAiLoading(false);
    setAiSuggestion(null);
    return () => aiController.current?.abort();
  }, [previewUrl, aiSettings]);

  useEffect(() => {
    if (!cameraOpen || !videoRef.current || !cameraStreamRef.current) return;
    videoRef.current.srcObject = cameraStreamRef.current;
    videoRef.current.play().catch(() => {
      setError("Camera preview is unavailable. Choose an image from your library.");
      stopInlineCamera();
    });
  }, [cameraOpen]);

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setProcessing(true);
    setError("");
    try {
      const prepared = await prepareManualCropImage(file);
      setPendingScan(prepared);
      setSourcePreviewUrl(undefined);
      setReviewAspect(prepared.width / prepared.height);
      setCropBox(defaultCropBox(prepared.width / prepared.height));
      setPreviewAspect(null);
      setImageName(prepared.name);
      setTitle((current) => current || titleFromFileName(prepared.name));
      setStep("review");
    } catch (caught) {
      setError(readErrorMessage(caught, "This image could not be processed. Try another one."));
    } finally {
      setProcessing(false);
    }
  };

  const startInlineCamera = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      cameraRef.current?.click();
      return;
    }

    try {
      setProcessing(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 1920 },
        },
        audio: false,
      });
      cameraStreamRef.current = stream;
      setCameraOpen(true);
      setCameraReady(false);
    } catch {
      setError("Camera preview is unavailable. You can still choose or take a photo through your device library.");
    } finally {
      setProcessing(false);
    }
  };

  const stopInlineCamera = () => {
    if (scanLoopRef.current) window.clearTimeout(scanLoopRef.current);
    scanLoopRef.current = null;
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOpen(false);
    setCameraReady(false);
  };

  const captureInlineCamera = () => {
    const frame = drawVideoToCanvas();
    if (!frame) return;
    setProcessing(true);
    try {
      const prepared = cropCanvasByBox(frame, cropBox, `A moment through the lens ${new Date().toISOString().slice(0, 10)}`);
      setPendingScan(null);
      setSourcePreviewUrl(undefined);
      setPreviewUrl(prepared.dataUrl);
      setPreviewAspect(null);
      setImageName(prepared.name);
      setTitle((current) => current || "A moment through the lens");
      setStep("preview");
      stopInlineCamera();
    } catch (caught) {
      setError(readErrorMessage(caught, "The photo could not be captured. Please try again."));
    } finally {
      setProcessing(false);
    }
  };

  const drawVideoToCanvas = (maxSize = 1800) => {
    const video = videoRef.current;
    const canvas = cameraFrameRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) return null;
    const scale = Math.min(1, maxSize / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas;
  };

  const resetScan = () => {
    setPreviewUrl(null);
    setPendingScan(null);
    setSourcePreviewUrl(undefined);
    setPreviewAspect(null);
    setDecorations([]);
    setTags([]);
    setHistory([]);
    setSelectedDecorationId(null);
    setStep("scan");
  };

  const extractPendingScan = async () => {
    if (!pendingScan) return;
    setProcessing(true);
    try {
      const cropped = await cropDataUrlByBox(pendingScan.dataUrl, cropBox, pendingScan.name);
      setPreviewUrl(cropped.dataUrl);
      setImageName(cropped.name);
      setPreviewAspect(null);
      setStep("preview");
    } catch (caught) {
      setError(readErrorMessage(caught, "The image could not be cropped. Adjust the green frame and try again."));
    } finally {
      setProcessing(false);
    }
  };

  const beginCropGesture = (event: React.PointerEvent, mode: "move" | "resize") => {
    event.preventDefault();
    event.stopPropagation();
    setCropGesture({ mode, startX: event.clientX, startY: event.clientY, startBox: cropBox });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveCropGesture = (event: React.PointerEvent) => {
    if (!cropGesture) return;
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const dx = (event.clientX - cropGesture.startX) / rect.width;
    const dy = (event.clientY - cropGesture.startY) / rect.height;
    if (cropGesture.mode === "move") {
      setCropBox((current) => clampCropBox({ ...current, x: cropGesture.startBox.x + dx, y: cropGesture.startBox.y + dy }));
      return;
    }
    setCropBox(
      clampCropBox({
        ...cropGesture.startBox,
        width: cropGesture.startBox.width + dx,
        height: cropGesture.startBox.height + dy,
      }),
    );
  };

  const closeModal = () => {
    stopInlineCamera();
    onClose();
  };

  const handleConfirm = () => {
    const doodleUrl = canvasRef.current ? canvasRef.current.toDataURL("image/png") : undefined;
    onConfirm({
      title: title.trim() || "Untitled memory",
      date,
      note: note.trim() || undefined,
      imageUrl: previewUrl || undefined,
      imageName,
      ocrText: title.trim() || undefined,
      doodleUrl,
      decorations,
      tags,
      ...flowerTraits,
    });
    onClose();
  };

  const handleAiOrganize = async () => {
    aiController.current?.abort();
    const controller = new AbortController();
    aiController.current = controller;
    setAiLoading(true);
    setError("");
    try {
      const suggestion = await suggestMemoryMetadata({
          imageDataUrl: previewUrl || undefined,
          imageName,
          date,
          aspect: previewAspect || reviewAspect,
          existingTitle: title,
          existingNote: note,
          existingTags: tags,
        }, aiSettings, controller.signal);
      if (!controller.signal.aborted) setAiSuggestion(suggestion);
    } catch (caught) {
      if (!controller.signal.aborted) setError(readErrorMessage(caught, "AI suggestions are unavailable. You can still write this memory yourself."));
    } finally {
      if (!controller.signal.aborted) setAiLoading(false);
    }
  };

  const applyAiSuggestion = (target: "title" | "tags" | "note" | "all") => {
    if (!aiSuggestion) return;
    if (target === "title" || target === "all") setTitle(aiSuggestion.title);
    if (target === "note" || target === "all") setNote(aiSuggestion.note);
    if (target === "tags" || target === "all") {
      setTags((current) => Array.from(new Set([...current, ...aiSuggestion.tags])));
    }
  };

  const pushHistory = () => {
    setHistory((current) => [
      ...current.slice(-24),
      {
        decorations: decorations.map((item) => ({ ...item })),
        doodleUrl: canvasRef.current?.toDataURL("image/png"),
        tags: [...tags],
      },
    ]);
  };

  const undo = () => {
    const snapshot = history[history.length - 1];
    if (!snapshot) return;
    setHistory((current) => current.slice(0, -1));
    setDecorations(snapshot.decorations);
    setTags(snapshot.tags);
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
    setDecorations((current) => [...current, { ...item, id, x: 50, y: 50, size: 38, sizePercent: stageWidth ? 3800 / stageWidth : undefined, rotation: Math.floor(Math.random() * 20) - 10 }]);
    setSelectedDecorationId(id);
    setActiveTool("sticker");
  };

  const updateDecoration = (id: string, patch: Partial<TicketDecoration>) => {
    setDecorations((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const updateDecorationPosition = (id: string, clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    updateDecoration(id, {
      x: clamp(((clientX - rect.left) / rect.width) * 100, 4, 96),
      y: clamp(((clientY - rect.top) / rect.height) * 100, 4, 96),
    });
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
    if (!canvasRef.current || (activeTool !== "brush" && activeTool !== "eraser")) return;
    if (activeTool === "eraser" && eraserMode === "object") {
      clearDoodleLayer();
      return;
    }
    pushHistory();
    const pos = getCanvasPoint(event, canvasRef.current);
    setLastPos(pos);
    setIsDrawing(true);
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
    if (!isDrawing || !canvasRef.current || (activeTool !== "brush" && activeTool !== "eraser")) return;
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

  return (
    <motion.div
      className="editor-overlay scan-overlay fixed inset-0 z-50 flex items-end justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ background: "rgba(74, 55, 40, 0.4)", backdropFilter: "blur(4px)" }}
      onClick={(event) => {
        if (event.target === event.currentTarget) closeModal();
      }}
    >
      <motion.div
        className="scan-panel w-full rounded-t-3xl overflow-hidden"
        role="dialog" aria-modal="true" aria-label="Capture a memory"
        style={{ background: "#FDFAF6" }}
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="rounded-full" style={{ width: 40, height: 4, background: "#C9B89A" }} />
        </div>

        <div className="flex items-center justify-between px-6 py-3">
          <h3 style={{ fontFamily: "var(--serif)", fontSize: 22, color: "#4A3728", margin: 0 }}>
            {step === "scan" ? "Keep a moment" : step === "review" ? "Frame the moment" : "Give your memory a page"}
          </h3>
          <button aria-label="Close capture" onClick={closeModal} className="rounded-full p-1.5" style={{ background: "#EDE6DB" }}>
            <X size={16} color="#4A3728" />
          </button>
        </div>

        <div className="scan-body px-6 pb-8 overflow-y-auto" style={{ scrollbarWidth: "none" }}>
          <AnimatePresence mode="wait">
            {step === "scan" && (
              <motion.div key="scan" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
                <p style={{ fontSize: 13, color: "#8B7355", fontFamily: "var(--font-handwriting)", lineHeight: 1.6 }}>
                  A ticket, a letter, a photograph softened by time. Give the things worth keeping a place to stay.
                </p>

                {error && <p style={{ fontSize: 12, color: "#D4604A", fontFamily: "var(--font-handwriting)" }}>{error}</p>}

                {cameraOpen ? (
                  <div className="rounded-2xl overflow-hidden" style={{ background: "#EDE6DB", border: "2px dashed rgba(74,55,40,0.2)" }}>
                    <div
                      className="relative"
                      style={{ aspectRatio: `${cameraAspect}`, background: "#4A3728", touchAction: "none" }}
                      onPointerMove={moveCropGesture}
                      onPointerUp={(event) => {
                        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                        setCropGesture(null);
                      }}
                    >
                      <video
                        ref={videoRef}
                        className="absolute inset-0 w-full h-full object-fill"
                        playsInline
                        muted
                        onLoadedMetadata={(event) => {
                          const video = event.currentTarget;
                          if (video.videoWidth && video.videoHeight) {
                            setCameraAspect(video.videoWidth / video.videoHeight);
                            setCropBox(defaultCropBox(video.videoWidth / video.videoHeight));
                          }
                          setCameraReady(true);
                        }}
                      />
                      <CropBoxOverlay box={cropBox} onPointerDown={beginCropGesture} />
                    </div>
                    <div className="flex gap-2 p-3">
                      <button className="flex-1 rounded-xl py-2" style={{ background: "#F0E8DC", color: "#8B7355", fontSize: 13 }} onClick={stopInlineCamera}>
                        Cancel
                      </button>
                      <button className="flex-1 rounded-xl py-2 flex items-center justify-center gap-2" style={{ background: "#7A9E7E", color: "#FDFAF6", fontSize: 13 }} onClick={captureInlineCamera} disabled={!cameraReady || processing}>
                        <Camera size={15} />
                        Capture this moment
                      </button>
                    </div>
                  </div>
                ) : (
                  <motion.button
                    className="w-full rounded-2xl flex items-center gap-4 p-4"
                    style={{ background: "#EDE6DB", border: "2px dashed rgba(74,55,40,0.2)", opacity: processing ? 0.7 : 1 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={startInlineCamera}
                    disabled={processing}
                  >
                    <div className="rounded-xl flex items-center justify-center" style={{ width: 48, height: 48, background: "#7A9E7E" }}>
                      <Camera size={22} color="#FDFAF6" />
                    </div>
                    <div className="text-left">
                      <p style={{ fontFamily: "var(--serif)", fontSize: 16, color: "#4A3728", margin: 0 }}>Take a photo</p>
                      <p style={{ fontSize: 12, color: "#8B7355", margin: 0, fontFamily: "var(--font-handwriting)" }}>
                        {processing ? "Opening the camera…" : "Move the green frame around the part you want to keep"}
                      </p>
                    </div>
                  </motion.button>
                )}

                <motion.button
                  className="w-full rounded-2xl flex items-center gap-4 p-4"
                  style={{ background: "#EDE6DB", border: "2px dashed rgba(74,55,40,0.2)", opacity: processing ? 0.7 : 1 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => libraryRef.current?.click()}
                  disabled={processing}
                >
                  <div className="rounded-xl flex items-center justify-center" style={{ width: 48, height: 48, background: "#C9A882" }}>
                    <Upload size={22} color="#FDFAF6" />
                  </div>
                  <div className="text-left">
                    <p style={{ fontFamily: "var(--serif)", fontSize: 16, color: "#4A3728", margin: 0 }}>Choose from your library</p>
                    <p style={{ fontSize: 12, color: "#8B7355", margin: 0, fontFamily: "var(--font-handwriting)" }}>Choose an image and make a little memory</p>
                  </div>
                </motion.button>

                <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
                <input ref={libraryRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                <canvas ref={cameraFrameRef} className="hidden" />

                <div className="rounded-2xl p-4 flex items-center gap-4" style={{ background: "#F0E8DC" }}>
                  <FlowerSVG type={flowerTraits.flowerType} color={flowerTraits.flowerColor} size={50} rotation={0} />
                  <div>
                    <p style={{ fontFamily: "var(--serif)", fontSize: 15, color: "#7A9E7E", margin: 0 }}>This memory will become a flower</p>
                    <p style={{ fontSize: 12, color: "#8B7355", margin: "2px 0 0", fontFamily: "var(--font-handwriting)" }}>
                      {FLOWER_NAMES[flowerTraits.flowerType] || "Flower"} · A little bloom for a day of your own
                    </p>
                  </div>
                </div>
                <FlowerPicker value={flowerTraits.flowerType} onChange={(flowerType, flowerColor) => setFlowerTraits(current => ({ ...current, flowerType, flowerColor }))} />
              </motion.div>
            )}

            {step === "review" && (
              <motion.div key="review" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
                <div
                  className="relative rounded-2xl overflow-hidden"
                  style={{ background: "#EDE6DB", aspectRatio: `${reviewAspect}`, width: `min(100%, ${reviewAspect * 48}dvh)`, margin: "0 auto", touchAction: "none" }}
                  onPointerMove={moveCropGesture}
                  onPointerUp={(event) => {
                    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
                    setCropGesture(null);
                  }}
                >
                  <img src={pendingScan?.dataUrl} alt="Image to crop" className="absolute inset-0 w-full h-full object-fill" />
                  <CropBoxOverlay box={cropBox} onPointerDown={beginCropGesture} />
                </div>
                <div className="flex gap-3">
                  <button className="flex-1 rounded-xl py-3" style={{ background: "#EDE6DB", color: "#8B7355", fontFamily: "var(--font-handwriting)", fontSize: 14 }} onClick={resetScan}>
                    Choose another
                  </button>
                  <motion.button
                    className="flex-1 rounded-xl py-3 flex items-center justify-center gap-2"
                    style={{ background: "#7A9E7E", color: "#FDFAF6", fontFamily: "var(--font-handwriting)", fontSize: 14 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={extractPendingScan}
                    disabled={!pendingScan}
                  >
                    <Check size={16} />
                    Use this crop
                  </motion.button>
                </div>
              </motion.div>
            )}

            {step === "preview" && (
              <motion.div key="preview" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="scan-editor">
                <div className="scan-image-area">
                {sourcePreviewUrl && (
                  <div className="rounded-2xl overflow-hidden" style={{ background: "#F0E8DC", border: "1px solid rgba(122,158,126,0.22)" }}>
                    <img src={sourcePreviewUrl} alt="Detected ticket edges" className="w-full object-contain" style={{ maxHeight: 150 }} />
                  </div>
                )}
                <div
                  ref={setStageElement}
                  className="relative rounded-2xl overflow-hidden flex items-center justify-center"
                  style={{
                    background: "#EDE6DB",
                    minHeight: previewAspect ? undefined : 160,
                    aspectRatio: previewAspect ? `${previewAspect}` : undefined,
                    width: previewAspect ? `min(100%, ${previewAspect * 48}dvh)` : "100%",
                    margin: "0 auto",
                  }}
                >
                  {previewUrl ? (
                    <img
                      src={previewUrl}
                      alt="Memory scan"
                      className="w-full h-full object-contain"
                      onLoad={(event) => {
                        const image = event.currentTarget;
                        if (image.naturalWidth && image.naturalHeight) setPreviewAspect(image.naturalWidth / image.naturalHeight);
                      }}
                    />
                  ) : (
                    <div className="text-center py-8">
                      <GardenArtwork name="album" size={64} className="mx-auto" />
                      <p style={{ fontFamily: "var(--serif)", fontSize: 16, color: "#8B7355", marginTop: 8 }}>{title}</p>
                    </div>
                  )}
                  <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full"
                    style={{ pointerEvents: activeTool === "brush" || activeTool === "eraser" ? "auto" : "none", cursor: activeTool === "eraser" ? "cell" : "crosshair", touchAction: "none" }}
                    width={760}
                    height={400}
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
                        touchAction: "none",
                        outline: selectedDecorationId === decoration.id ? "2px dashed rgba(122,158,126,0.8)" : "none",
                        borderRadius: 8,
                      }}
                      onPointerDown={(event) => {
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
                <div className="scan-tools space-y-4">
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <EditorTabs activeTool={activeTool} onChange={setActiveTool} />
                    </div>
                    <button className="rounded-lg flex items-center justify-center" style={{ width: 36, background: history.length ? "#EDE6DB" : "rgba(237,230,219,0.45)" }} onClick={undo} disabled={!history.length} title="Undo">
                      <Undo2 size={15} color={history.length ? "#4A3728" : "#C9B89A"} />
                    </button>
                  </div>
                  {activeTool === "brush" && <BrushEditor brushType={brushType} brushColor={brushColor} brushSize={brushSize} onBrushType={setBrushType} onBrushColor={setBrushColor} onBrushSize={setBrushSize} />}
                  {activeTool === "eraser" && <EraserEditor eraserMode={eraserMode} eraserSize={eraserSize} onMode={setEraserMode} onSize={setEraserSize} onClear={clearDoodleLayer} />}
                  {activeTool === "sticker" && (
                    <>
                      <div className="flex gap-1.5 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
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
                      </div>
                      {selectedDecoration && <StickerAdjuster decoration={selectedDecoration} onRemove={() => removeDecoration(selectedDecoration.id)} />}
                    </>
                  )}
                  {activeTool === "tag" && <TagEditor tags={tags} draft={tagDraft} onDraft={setTagDraft} onAdd={addTag} onRemove={(tag) => setTags((current) => current.filter((item) => item !== tag))} />}
                </div>

                {error && <p role="alert" className="settings-status">{error}</p>}
                {aiSettings.mode === 'off'
                  ? <button className="text-button" onClick={onOpenSettings}>AI is off · Open settings</button>
                  : <><AiOrganizePanel suggestion={aiSuggestion} loading={aiLoading} onAnalyze={handleAiOrganize} onApply={applyAiSuggestion} />
                    <button className="text-button" onClick={onOpenSettings}>{aiSettings.mode === 'custom' ? `Model · ${aiSettings.model}` : 'Using the website AI'} · Settings</button></>}


                <FlowerPicker value={flowerTraits.flowerType} onChange={(flowerType, flowerColor) => setFlowerTraits(current => ({ ...current, flowerType, flowerColor }))} />
                <div>
                  <label htmlFor="scan-name" style={labelStyle}>Give this moment a name</label>
                  <input id="scan-name" className="w-full rounded-xl px-4 py-2.5 outline-none" style={fieldStyle} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="For example: The concert in the evening breeze" />
                </div>

                <div>
                  <label htmlFor="scan-date" style={labelStyle}>The day it happened</label>
                  <input className="w-full rounded-xl px-4 py-2.5 outline-none" id="scan-date" style={fieldStyle} type="date" value={date} onChange={(event) => setDate(event.target.value)} />
                </div>

                <div>
                  <label htmlFor="scan-note" style={labelStyle}>A few words, if you like</label>
                  <textarea id="scan-note" className="w-full rounded-xl px-4 py-2.5 outline-none resize-none" style={{ ...fieldStyle, minHeight: 72 }} value={note} onChange={(event) => setNote(event.target.value)} placeholder="What would you like to remember about that day?" />
                </div>

                <div className="flex gap-3">
                  <button className="flex-1 rounded-xl py-3" style={{ background: "#EDE6DB", color: "#8B7355", fontFamily: "var(--font-handwriting)", fontSize: 14 }} onClick={resetScan}>
                    Choose another
                  </button>
                  <motion.button
                    className="flex-1 rounded-xl py-3 flex items-center justify-center gap-2"
                    style={{ background: "#7A9E7E", color: "#FDFAF6", fontFamily: "var(--font-handwriting)", fontSize: 14 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={handleConfirm}
                  >
                    <Check size={16} />
                    Plant this memory
                  </motion.button>
                </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}

function AiOrganizePanel({
  suggestion,
  loading,
  onAnalyze,
  onApply,
}: {
  suggestion: MemoryAiSuggestion | null;
  loading: boolean;
  onAnalyze: () => void;
  onApply: (target: "title" | "tags" | "note" | "all") => void;
}) {
  return (
    <div className="rounded-2xl p-3" style={{ background: "#F0E8DC", border: "1px solid rgba(122,158,126,0.16)" }}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="rounded-full flex items-center justify-center" style={{ width: 28, height: 28, background: "#FDFAF6" }}>
            <NotebookPen size={15} color="#7A9E7E" />
          </span>
          <div>
            <p style={{ fontFamily: "var(--serif)", fontSize: 16, color: "#7A9E7E", margin: 0 }}>A little inspiration</p>
            <p style={{ fontSize: 11, color: "#8B7355", margin: 0 }}>Sends your image for suggestions. You choose what to keep.</p>
          </div>
        </div>
        <button className="rounded-xl px-3 py-2" style={{ background: "#7A9E7E", color: "#FDFAF6", fontSize: 12, opacity: loading ? 0.65 : 1 }} onClick={onAnalyze} disabled={loading}>
          {loading ? "Gathering ideas…" : "Suggest details"}
        </button>
      </div>

      {suggestion?.warning && <p className="settings-status" role="status">{suggestion.warning}</p>}
      {suggestion && (
        <div className="mt-3 space-y-2">
          <div className="rounded-xl p-3" style={{ background: "#FDFAF6" }}>
            <div className="flex items-center justify-between gap-2">
              <span style={{ fontSize: 12, color: "#4A3728" }}>{suggestion.kind}</span>
              <span style={{ fontSize: 11, color: "#8B7355" }}>{suggestion.source === "cloud-ai" ? "Cloud recognition" : "Local suggestion"} · {Math.round(suggestion.confidence * 100)}%</span>
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {suggestion.visualHints.map((hint) => (
                <span key={hint} className="rounded-full px-2 py-0.5" style={{ background: "#EDE6DB", color: "#8B7355", fontSize: 10 }}>
                  {hint}
                </span>
              ))}
            </div>
          </div>

          <SuggestionRow label="Title" value={suggestion.title} onApply={() => onApply("title")} />
          <SuggestionRow label="Tags" value={suggestion.tags.join(", ")} onApply={() => onApply("tags")} />
          <SuggestionRow label="Memories" value={suggestion.note} onApply={() => onApply("note")} />
          <button className="w-full rounded-xl py-2" style={{ background: "#E1EAD9", color: "#4A3728", fontSize: 12 }} onClick={() => onApply("all")}>
            Use all suggestions
          </button>
        </div>
      )}
    </div>
  );
}

function SuggestionRow({ label, value, onApply }: { label: string; value: string; onApply: () => void }) {
  return (
    <div className="rounded-xl p-3" style={{ background: "#FDFAF6" }}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p style={{ margin: 0, color: "#8B7355", fontSize: 11 }}>{label}</p>
          <p style={{ margin: "2px 0 0", color: "#4A3728", fontSize: 12, lineHeight: 1.45 }}>{value}</p>
        </div>
        <button className="rounded-lg px-2 py-1 flex-shrink-0" style={{ background: "#EDE6DB", color: "#8B7355", fontSize: 11 }} onClick={onApply}>
          Use suggestion
        </button>
      </div>
    </div>
  );
}

function CropBoxOverlay({ box, onPointerDown }: { box: CropBox; onPointerDown: (event: React.PointerEvent, mode: "move" | "resize") => void }) {
  return (
    <>
      <div className="absolute inset-0 pointer-events-none" style={{ background: "rgba(0,0,0,0.18)" }} />
      <div
        className="absolute"
        style={{
          left: `${box.x * 100}%`,
          top: `${box.y * 100}%`,
          width: `${box.width * 100}%`,
          height: `${box.height * 100}%`,
          border: "3px solid #21E34A",
          boxShadow: "0 0 0 999px rgba(0,0,0,0.22), 0 0 18px rgba(33,227,74,0.35)",
          borderRadius: 10,
          cursor: "move",
          touchAction: "none",
        }}
        onPointerDown={(event) => onPointerDown(event, "move")}
      >
        <span style={cropCornerStyle("left", "top")} />
        <span style={cropCornerStyle("right", "top")} />
        <span style={cropCornerStyle("left", "bottom")} />
        <span
          style={{
            ...cropCornerStyle("right", "bottom"),
            width: 22,
            height: 22,
            cursor: "nwse-resize",
          }}
          onPointerDown={(event) => onPointerDown(event, "resize")}
        />
      </div>
    </>
  );
}

function defaultCropBox(aspect: number): CropBox {
  if (aspect >= 1) {
    return { x: 0.16, y: 0.22, width: 0.68, height: 0.52 };
  }
  return { x: 0.16, y: 0.24, width: 0.68, height: 0.42 };
}

function clampCropBox(box: CropBox): CropBox {
  const width = clamp(box.width, 0.18, 0.96);
  const height = clamp(box.height, 0.14, 0.96);
  return {
    x: clamp(box.x, 0, 1 - width),
    y: clamp(box.y, 0, 1 - height),
    width,
    height,
  };
}

function cropCornerStyle(horizontal: "left" | "right", vertical: "top" | "bottom"): React.CSSProperties {
  return {
    position: "absolute",
    [horizontal]: -7,
    [vertical]: -7,
    width: 14,
    height: 14,
    borderRadius: "50%",
    background: "#FDFAF6",
    border: "2px solid #21E34A",
    pointerEvents: horizontal === "right" && vertical === "bottom" ? "auto" : "none",
  };
}

function readErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function EditorTabs({ activeTool, onChange }: { activeTool: EditorTool; onChange: (tool: EditorTool) => void }) {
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

const labelStyle = {
  fontSize: 12,
  color: "#8B7355",
  fontFamily: "var(--font-handwriting)",
  display: "block",
  marginBottom: 4,
};

const fieldStyle: React.CSSProperties = {
  fontFamily: "var(--serif)",
  fontSize: 16,
  color: "#4A3728",
  background: "#EDE6DB",
  border: "none",
  width: "100%",
  boxSizing: "border-box",
  display: "block",
};
