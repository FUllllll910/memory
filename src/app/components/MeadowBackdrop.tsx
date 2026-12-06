import { memo, useMemo } from "react";
import grass from "../../assets/garden/soft-grass.svg";
import bush from "../../assets/garden/bush.svg";
import { FlowerSVG, FLOWER_COLORS, type FlowerType } from "./FlowerSVG";

const wildflowers: FlowerType[] = ["daisy", "aster", "magnolia", "hydrangea", "anemone", "poppy"];
type Plant = { x: number; y: number; kind: number; flower: FlowerType; size: number; angle: number; flipped: boolean; opacity: number };

function meadowPlants(size: number) {
  const plants: Plant[] = [];
  // Seed each broad patch independently, so growing the garden does not rearrange it.
  const patchSize = 480;
  for (let row = 0; row < Math.ceil(size / patchSize); row++) {
    for (let column = 0; column < Math.ceil(size / patchSize); column++) {
      let seed = ((row + 1) * 73856093 ^ (column + 1) * 19349663) >>> 0;
      const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      const add = (x: number, y: number, clustered: boolean) => {
        const plant = { x, y, kind: random(), flower: wildflowers[Math.floor(random() * wildflowers.length)], size: .6 + random() * .95, angle: (random() - .5) * 62, flipped: random() > .5, opacity: (clustered ? .45 : .32) + random() * .3 };
        if (x < 0 || y < 0 || x > size - 24 || y > size - 24 || plants.some(p => Math.hypot(p.x - x, p.y - y) < 19)) return;
        plants.push(plant);
      };
      // Uneven pockets of growth with open ground between them, rather than rows.
      for (let pocket = 0; pocket < 4; pocket++) {
        const cx = column * patchSize + random() * patchSize;
        const cy = row * patchSize + random() * patchSize;
        const spread = 28 + random() * 60;
        const count = 3 + Math.floor(random() * 5);
        for (let i = 0; i < count; i++) {
          const angle = random() * Math.PI * 2;
          const radius = Math.sqrt(random()) * spread;
          add(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * .65, true);
        }
      }
      for (let i = 0; i < 6; i++) add(column * patchSize + random() * patchSize, row * patchSize + random() * patchSize, false);
    }
  }
  return plants.sort((a, b) => a.y - b.y);
}

export const MeadowBackdrop = memo(function MeadowBackdrop({ size }: { size: number }) {
  const plants = useMemo(() => meadowPlants(size), [size]);
  return <div className="meadow-backdrop" aria-hidden="true">
    {plants.map((plant, i) => <div className="meadow-plant" key={i} style={{ left: plant.x, top: plant.y, opacity: plant.opacity, transform: `rotate(${plant.angle}deg) scale(${plant.flipped ? -plant.size : plant.size}, ${plant.size})` }}>
      {plant.kind < .28
        ? <FlowerSVG type={plant.flower} color={FLOWER_COLORS[plant.flower][0]} size={25} />
        : <img src={plant.kind > .94 ? bush : grass} alt="" draggable={false} className={plant.kind > .94 ? "meadow-shrub" : "meadow-grass"} />}
    </div>)}
  </div>;
});
