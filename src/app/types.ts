import type { FlowerType } from "./components/FlowerSVG";

export interface Ticket {
  id: string;
  title: string;
  date: string;
  isExample?: boolean;
  favorite?: boolean;
  note?: string;
  imageUrl?: string;
  imageName?: string;
  ocrText?: string;
  doodleUrl?: string;
  decorations?: TicketDecoration[];
  tags?: string[];
  gardenX: number;
  gardenY: number;
  flowerType: FlowerType;
  flowerColor: string;
  flowerRotation: number;
  flowerScale: number;
  createdAt: string;
  updatedAt: string;
}

export interface TicketDecoration {
  id: string;
  type: "sticker" | "accessory";
  label: string;
  imageUrl?: string;
  emoji?: string;
  x: number;
  y: number;
  size: number;
  sizePercent?: number;
  rotation: number;
}

export type BrushType = "pencil" | "marker" | "watercolor" | "highlighter";

export interface UserSticker {
  id: string;
  name: string;
  imageUrl: string;
  createdAt: string;
}

export interface ToolboxState {
  userStickers: UserSticker[];
  selectedBrush: BrushType;
  selectedColor: string;
  brushSize: number;
}

export interface UserProfile {
  nickName: string;
  avatarUrl: string;
  openid?: string;
  unionid?: string;
  sessionReady: boolean;
  signedIn: boolean;
  lastLoginAt?: string;
}
