import type { FlowerType } from "../components/FlowerSVG";
import { FLOWER_COLORS, FLOWER_TYPES } from "../components/FlowerSVG";
import type { Ticket } from "../types";

export const BASE_GARDEN_SIZE = 720;

export function getGardenSize(ticketCount: number) {
  const rings = Math.max(1, Math.ceil(Math.sqrt(Math.max(ticketCount, 1) / 24)));
  return BASE_GARDEN_SIZE + rings * 420;
}

export function createFlowerTraits() {
  const flowerType = randomItem(FLOWER_TYPES);
  const flowerColor = randomItem(FLOWER_COLORS[flowerType]);

  return {
    flowerType,
    flowerColor,
    flowerRotation: Math.floor(Math.random() * 36) - 18,
    flowerScale: 0.82 + Math.random() * 0.42,
  };
}

export function placeTicketInGarden(existingTickets: Ticket[]) {
  const size = getGardenSize(existingTickets.length + 1);
  const center = size / 2;
  const minDistance = 58;
  const anchor = findPlantingAnchor(existingTickets, center);
  const ring = Math.floor(Math.sqrt(Math.max(existingTickets.length, 1)));

  for (let attempt = 0; attempt < 80; attempt += 1) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 86 + ring * 28 + Math.random() * (90 + ring * 10);
    const x = anchor.x + Math.cos(angle) * radius;
    const y = anchor.y + Math.sin(angle) * radius;

    if (isFarEnough(x, y, existingTickets, minDistance)) {
      return clampPoint(x, y, size);
    }
  }

  const index = existingTickets.length;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const radius = 80 + 28 * Math.sqrt(index);
  const x = center + Math.cos(index * goldenAngle) * radius;
  const y = center + Math.sin(index * goldenAngle) * radius;
  return clampPoint(x, y, size);
}

function findPlantingAnchor(tickets: Ticket[], center: number) {
  const userTickets = tickets.filter((ticket) => !ticket.isExample);
  const latest = userTickets[userTickets.length - 1] ?? tickets[tickets.length - 1];
  if (latest) return { x: latest.gardenX, y: latest.gardenY };
  return { x: center, y: center };
}

function isFarEnough(x: number, y: number, tickets: Ticket[], minDistance: number) {
  return tickets.every((ticket) => {
    const dx = ticket.gardenX - x;
    const dy = ticket.gardenY - y;
    return Math.sqrt(dx * dx + dy * dy) >= minDistance;
  });
}

function clampPoint(x: number, y: number, size: number) {
  const margin = 80;
  return {
    gardenX: Math.max(margin, Math.min(size - margin, x)),
    gardenY: Math.max(margin, Math.min(size - margin, y)),
  };
}

function randomItem<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function isFlowerType(value: string): value is FlowerType {
  return FLOWER_TYPES.includes(value as FlowerType);
}
