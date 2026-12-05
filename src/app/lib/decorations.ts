import type { TicketDecoration } from '../types';

export function decorationSize(decoration: TicketDecoration, stageWidth: number) {
  return decoration.sizePercent && stageWidth
    ? stageWidth * decoration.sizePercent / 100
    : decoration.size;
}
