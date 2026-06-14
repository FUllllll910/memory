import type { Ticket } from "../types";
import { createFlowerTraits, placeTicketInGarden } from "./gardenLayout";
import { createId } from "./id";

export type TicketDraft = Omit<
  Ticket,
  "id" | "gardenX" | "gardenY" | "createdAt" | "updatedAt"
>;

export function createTicketFromDraft(draft: TicketDraft, existingTickets: Ticket[]): Ticket {
  const now = new Date().toISOString();
  const position = placeTicketInGarden(existingTickets);

  return {
    ...draft,
    ...position,
    id: createId("ticket"),
    createdAt: now,
    updatedAt: now,
  };
}

export function createEmptyTicketDraft(): Pick<
  Ticket,
  "flowerType" | "flowerColor" | "flowerRotation" | "flowerScale"
> {
  return createFlowerTraits();
}
