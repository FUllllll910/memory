import type { FlowerType } from "./components/FlowerSVG";

export interface Ticket {
  id: string;
  title: string;
  date: string;
  note?: string;
  imageUrl?: string;
  tags?: string[];
  gardenX: number;
  gardenY: number;
  flowerType: FlowerType;
  flowerColor: string;
  flowerRotation: number;
  flowerScale: number;
}
