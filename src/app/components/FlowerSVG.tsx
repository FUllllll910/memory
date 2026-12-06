import roseArt from "../../assets/garden/rose.svg?raw";
import daisyArt from "../../assets/garden/daisy.svg?raw";
import sunflowerArt from "../../assets/garden/sunflower.svg?raw";
import poppyArt from "../../assets/garden/poppy.svg?raw";
import bluebellArt from "../../assets/garden/bluebell.svg?raw";
import peonyArt from "../../assets/garden/peony.svg?raw";
import asterArt from "../../assets/garden/aster.svg?raw";
import orchidArt from "../../assets/garden/orchid.svg?raw";
import pansyArt from "../../assets/garden/pansy.svg?raw";
import hydrangeaArt from "../../assets/garden/hydrangea.svg?raw";
import magnoliaArt from "../../assets/garden/magnolia.svg?raw";
import lotusArt from "../../assets/garden/lotus.svg?raw";
import anemoneArt from "../../assets/garden/anemone.svg?raw";
import React from "react";

export type FlowerType = "daisy" | "tulip" | "sunflower" | "rose" | "poppy" | "lavender" | "cosmos" | "bluebell" | "peony" | "aster" | "orchid" | "pansy" | "hydrangea" | "magnolia" | "lotus" | "anemone";

interface FlowerSVGProps {
  type: FlowerType;
  color: string;
  size?: number;
  rotation?: number;
  bloomed?: boolean;
}

export function FlowerSVG({ type, color, size = 48, rotation = 0, bloomed = true }: FlowerSVGProps) {
  const stock = ({ rose: roseArt, daisy: daisyArt, sunflower: sunflowerArt, poppy: poppyArt, bluebell: bluebellArt, peony: peonyArt, aster: asterArt, orchid: orchidArt, pansy: pansyArt, hydrangea: hydrangeaArt, magnolia: magnoliaArt, lotus: lotusArt, anemone: anemoneArt } as Partial<Record<FlowerType, string>>)[type];
  if (stock && bloomed) {
    // Preserve a user's saved flower color while retaining the artwork's layered shading.
    const target = /^#[0-9a-f]{6}$/i.test(color) ? color : '#d4708a';
    const rgb = [1, 3, 5].map(i => parseInt(target.slice(i, i + 2), 16));
    const keepOriginalPalette = ['peony', 'aster', 'orchid', 'pansy', 'hydrangea', 'magnolia', 'lotus', 'anemone'].includes(type) && color.toLowerCase() === FLOWER_COLORS[type][0].toLowerCase();
    const recolored = keepOriginalPalette ? stock : stock.replace(/#[0-9a-f]{6}/gi, hex => {
      const base = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
      if ((type === 'daisy' && base[0] > 250 && base[1] < 230) || (type === 'bluebell' && base[0] > 220)) return hex;
      const light = (Math.max(...base) + Math.min(...base)) / 510;
      const blend = Math.max(-0.2, Math.min(0.65, (light - 0.62) * 1.8));
      return '#' + rgb.map(v => Math.round(blend > 0 ? v + (255-v)*blend : v*(1+blend)).toString(16).padStart(2,'0')).join('');
    });
    return <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(recolored)}`} alt="" aria-hidden="true" draggable={false} width={size} height={size} style={{ transform: `rotate(${rotation}deg)`, objectFit: 'contain' }} />;
  }
  const s = size;
  const style = { transform: `rotate(${rotation}deg)`, transformOrigin: "center bottom" };

  if (!bloomed) {
    // Sprout
    return (
      <svg width={s * 0.6} height={s * 0.8} viewBox="0 0 24 32" fill="none" style={style}>
        <path d="M12 30 C12 20 12 15 12 8" stroke="#7A9E7E" strokeWidth="1.5" strokeLinecap="round"/>
        <ellipse cx="8" cy="16" rx="5" ry="3" fill="#A8C5A0" transform="rotate(-30 8 16)" opacity="0.85"/>
        <ellipse cx="16" cy="12" rx="5" ry="3" fill="#8DB88A" transform="rotate(30 16 12)" opacity="0.85"/>
        <circle cx="12" cy="8" r="3" fill={color} opacity="0.7"/>
      </svg>
    );
  }

  switch (type) {
    case "daisy":
      return (
        <svg width={s} height={s * 1.3} viewBox="0 0 40 52" fill="none" style={style}>
          <path d="M20 50 C20 38 20 30 20 18" stroke="#7A9E7E" strokeWidth="2" strokeLinecap="round"/>
          <ellipse cx="13" cy="32" rx="6" ry="3.5" fill="#A8C5A0" transform="rotate(-30 13 32)" opacity="0.8"/>
          {[0,45,90,135,180,225,270,315].map((a, i) => (
            <ellipse key={i} cx={20 + 9 * Math.cos((a - 90) * Math.PI / 180)} cy={18 + 9 * Math.sin((a - 90) * Math.PI / 180)} rx="4.5" ry="2.5" fill={color} transform={`rotate(${a} ${20 + 9 * Math.cos((a - 90) * Math.PI / 180)} ${18 + 9 * Math.sin((a - 90) * Math.PI / 180)})`} opacity="0.9"/>
          ))}
          <circle cx="20" cy="18" r="5" fill="#F5D37A"/>
          <circle cx="20" cy="18" r="3" fill="#E8B84B"/>
        </svg>
      );

    case "tulip":
      return (
        <svg width={s * 0.8} height={s * 1.4} viewBox="0 0 32 56" fill="none" style={style}>
          <path d="M16 54 C16 40 16 32 16 20" stroke="#7A9E7E" strokeWidth="2" strokeLinecap="round"/>
          <path d="M16 30 C10 28 8 22 10 16 C12 10 16 8 16 8 C16 8 20 10 22 16 C24 22 22 28 16 30Z" fill={color} opacity="0.9"/>
          <path d="M11 22 C9 18 10 14 12 11" stroke={color} strokeWidth="1" strokeLinecap="round" opacity="0.5"/>
          <ellipse cx="11" cy="34" rx="5" ry="3" fill="#A8C5A0" transform="rotate(-25 11 34)" opacity="0.8"/>
        </svg>
      );

    case "sunflower":
      return (
        <svg width={s * 1.1} height={s * 1.4} viewBox="0 0 44 56" fill="none" style={style}>
          <path d="M22 54 C22 40 22 32 22 20" stroke="#7A9E7E" strokeWidth="2.5" strokeLinecap="round"/>
          <ellipse cx="16" cy="36" rx="6" ry="3" fill="#A8C5A0" transform="rotate(-30 16 36)" opacity="0.8"/>
          {[0,30,60,90,120,150,180,210,240,270,300,330].map((a, i) => (
            <ellipse key={i} cx={22 + 11 * Math.cos((a - 90) * Math.PI / 180)} cy={20 + 11 * Math.sin((a - 90) * Math.PI / 180)} rx="5" ry="2.5" fill={color} transform={`rotate(${a} ${22 + 11 * Math.cos((a - 90) * Math.PI / 180)} ${20 + 11 * Math.sin((a - 90) * Math.PI / 180)})`} opacity="0.85"/>
          ))}
          <circle cx="22" cy="20" r="7" fill="#6B4226"/>
          <circle cx="22" cy="20" r="5" fill="#5A3520"/>
          {[0,60,120,180,240,300].map((a, i) => (
            <circle key={i} cx={22 + 3 * Math.cos(a * Math.PI / 180)} cy={20 + 3 * Math.sin(a * Math.PI / 180)} r="1" fill="#8B5A3A"/>
          ))}
        </svg>
      );

    case "rose":
      return (
        <svg width={s} height={s * 1.3} viewBox="0 0 40 52" fill="none" style={style}>
          <path d="M20 50 C20 38 20 28 20 18" stroke="#7A9E7E" strokeWidth="2" strokeLinecap="round"/>
          <path d="M20 28 C14 26 12 22 14 18" stroke="#5A8A5E" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M14 22 C10 20 12 14 16 13" stroke="#5A8A5E" strokeWidth="1" strokeLinecap="round" opacity="0.6"/>
          <path d="M20 10 C16 10 13 13 13 17 C13 20 15 22 17 23 C18 23.5 20 24 20 24 C20 24 22 23.5 23 23 C25 22 27 20 27 17 C27 13 24 10 20 10Z" fill={color} opacity="0.9"/>
          <path d="M20 12 C18 12 16 14 16 17 C16 19 17.5 21 20 22" stroke="white" strokeWidth="1" strokeLinecap="round" opacity="0.4"/>
          <path d="M17 11 C15 9 15 13 16 15" fill={color} opacity="0.7"/>
          <path d="M23 11 C25 9 25 13 24 15" fill={color} opacity="0.7"/>
        </svg>
      );

    case "poppy":
      return (
        <svg width={s} height={s * 1.3} viewBox="0 0 40 52" fill="none" style={style}>
          <path d="M20 50 C19 38 18 28 20 18" stroke="#7A9E7E" strokeWidth="2" strokeLinecap="round"/>
          <ellipse cx="14" cy="32" rx="5" ry="3" fill="#A8C5A0" transform="rotate(-25 14 32)" opacity="0.8"/>
          {[0, 90, 180, 270].map((a, i) => (
            <ellipse key={i} cx={20 + 8 * Math.cos((a - 90) * Math.PI / 180)} cy={18 + 8 * Math.sin((a - 90) * Math.PI / 180)} rx="7" ry="5" fill={color} transform={`rotate(${a} ${20 + 8 * Math.cos((a - 90) * Math.PI / 180)} ${18 + 8 * Math.sin((a - 90) * Math.PI / 180)})`} opacity="0.85"/>
          ))}
          <circle cx="20" cy="18" r="4" fill="#2A4A2E"/>
          <circle cx="20" cy="18" r="2.5" fill="#1A3A1E"/>
        </svg>
      );

    case "lavender":
      return (
        <svg width={s * 0.6} height={s * 1.4} viewBox="0 0 24 56" fill="none" style={style}>
          <path d="M12 54 C12 38 12 25 12 14" stroke="#7A9E7E" strokeWidth="1.5" strokeLinecap="round"/>
          <ellipse cx="8" cy="38" rx="5" ry="2.5" fill="#A8C5A0" transform="rotate(-30 8 38)" opacity="0.8"/>
          {[0,1,2,3,4,5,6,7].map((i) => (
            <React.Fragment key={i}>
              <ellipse cx={12 + (i % 2 === 0 ? -4 : 4)} cy={14 + i * 4} rx="3.5" ry="2" fill={color} opacity={0.7 + i * 0.03}/>
            </React.Fragment>
          ))}
        </svg>
      );

    case "cosmos":
      return (
        <svg width={s} height={s * 1.3} viewBox="0 0 40 52" fill="none" style={style}>
          <path d="M20 50 C20 38 21 28 20 18" stroke="#7A9E7E" strokeWidth="2" strokeLinecap="round"/>
          <ellipse cx="26" cy="34" rx="5" ry="3" fill="#A8C5A0" transform="rotate(25 26 34)" opacity="0.8"/>
          {[0,60,120,180,240,300].map((a, i) => (
            <path
              key={i}
              d={`M20 18 C${20 + 5 * Math.cos((a - 90) * Math.PI / 180)} ${18 + 5 * Math.sin((a - 90) * Math.PI / 180)} ${20 + 13 * Math.cos((a - 90) * Math.PI / 180)} ${18 + 13 * Math.sin((a - 90) * Math.PI / 180)} ${20 + 9 * Math.cos((a - 90) * Math.PI / 180)} ${18 + 9 * Math.sin((a - 90) * Math.PI / 180)}Z`}
              fill={color}
              opacity="0.86"
            />
          ))}
          <circle cx="20" cy="18" r="4.5" fill="#F5D37A"/>
        </svg>
      );

    case "bluebell":
      return (
        <svg width={s * 0.75} height={s * 1.4} viewBox="0 0 30 56" fill="none" style={style}>
          <path d="M15 54 C14 40 16 29 15 16" stroke="#7A9E7E" strokeWidth="1.8" strokeLinecap="round"/>
          <ellipse cx="10" cy="38" rx="5" ry="2.8" fill="#A8C5A0" transform="rotate(-30 10 38)" opacity="0.8"/>
          {[0,1,2,3].map((i) => (
            <g key={i} transform={`translate(${i % 2 === 0 ? 7 : 16} ${14 + i * 7}) rotate(${i % 2 === 0 ? -16 : 18})`}>
              <path d="M0 0 C5 1 7 5 5 10 C3 13 -3 13 -5 10 C-7 5 -5 1 0 0Z" fill={color} opacity="0.88"/>
              <path d="M-4 10 Q0 7 4 10" stroke="#FDFAF6" strokeWidth="0.8" opacity="0.6"/>
            </g>
          ))}
        </svg>
      );

    default:
      return null;
  }
}

export const FLOWER_TYPES: FlowerType[] = ["daisy", "tulip", "sunflower", "rose", "poppy", "lavender", "cosmos", "bluebell", "peony", "aster", "orchid", "pansy", "hydrangea", "magnolia", "lotus", "anemone"];

export const FLOWER_COLORS: Record<FlowerType, string[]> = {
  daisy: ["#F5E6D3", "#FAD7B5", "#F2C9A0", "#EBD5C2"],
  tulip: ["#D4A5A5", "#E8B4B8", "#C9A0B0", "#DDB8C4"],
  sunflower: ["#F5D37A", "#E8C45A", "#F0C86A", "#E6B84A"],
  rose: ["#D4708A", "#C96882", "#E08090", "#B85A72"],
  poppy: ["#D4604A", "#E07055", "#C85848", "#D86850"],
  lavender: ["#B8A9C9", "#A898BE", "#C4B2D0", "#9E8AB8"],
  cosmos: ["#E8B4B8", "#F2C9D4", "#D4A5C4", "#F0B7A4"],
  peony: ["#D59CAD"],
  aster: ["#AD98D6"],
  orchid: ["#D695C9"],
  pansy: ["#B192CF"],
  hydrangea: ["#90ADE0"],
  magnolia: ["#F3E3C4"],
  lotus: ["#D9A0CD"],
  anemone: ["#EEE0BD"],
  bluebell: ["#91A9D8", "#A8BCE6", "#8EA4C8", "#B8A9C9"],
};
