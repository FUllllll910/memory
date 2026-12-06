import { FlowerSVG, FLOWER_COLORS, FLOWER_TYPES, type FlowerType } from "./FlowerSVG";
import { FLOWER_NAMES } from "../lib/stickers";

export function FlowerPicker({ value, onChange }: { value: FlowerType; onChange: (type: FlowerType, color: string) => void }) {
  return <fieldset className="flower-picker">
    <legend>Choose your bloom</legend>
    <p>Sixteen little ways to remember a day.</p>
    <div className="flower-picker-grid">{FLOWER_TYPES.map(type => <button type="button" key={type} aria-pressed={value === type} aria-label={`Choose ${FLOWER_NAMES[type]}`} onClick={() => onChange(type, FLOWER_COLORS[type][0])}>
      <FlowerSVG type={type} color={FLOWER_COLORS[type][0]} size={36}/><span>{FLOWER_NAMES[type]}</span>
    </button>)}</div>
  </fieldset>;
}
