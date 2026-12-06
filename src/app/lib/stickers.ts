import art0 from "../../assets/garden/rose.svg?raw";
import art1 from "../../assets/garden/daisy.svg?raw";
import art2 from "../../assets/garden/peony.svg?raw";
import art3 from "../../assets/garden/bluebell.svg?raw";
import art4 from "../../assets/garden/album.svg?raw";
import art5 from "../../assets/garden/watering-can.svg?raw";

export const JOURNAL_STICKERS = [
  { id: "garden-rose", name: "A garden rose", imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art0)}` },
  { id: "garden-daisy", name: "Sunny daisy", imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art1)}` },
  { id: "garden-peony", name: "Spring peony", imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art2)}` },
  { id: "garden-bluebell", name: "Little bluebell", imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art3)}` },
  { id: "garden-album", name: "A well-loved album", imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art4)}` },
  { id: "garden-watering-can", name: "A little watering can", imageUrl: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art5)}` },
];
export const FLOWER_NAMES: Record<string, string> = { rose: 'Rose', daisy: 'Daisy', tulip: 'Tulip', sunflower: 'Sunflower', lavender: 'Lavender', bluebell: 'Bluebell', cosmos: 'Cosmos', poppy: 'Poppy', peony: 'Peony', aster: 'Aster', orchid: 'Orchid', pansy: 'Pansy', hydrangea: 'Hydrangea', magnolia: 'Magnolia', lotus: 'Lotus', anemone: 'Anemone', lily: 'Lily', cherry: 'Cherry blossom' };
