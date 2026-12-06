import rose from '../../assets/garden/rose.svg';
import daisy from '../../assets/garden/daisy.svg';
import bluebell from '../../assets/garden/bluebell.svg';
import peony from '../../assets/garden/peony.svg';
import sunflower from '../../assets/garden/sunflower.svg';
import album from '../../assets/garden/album.svg';
import wateringCan from '../../assets/garden/watering-can.svg';

const artwork = { rose, daisy, bluebell, peony, sunflower, album, wateringCan };
export function GardenArtwork({ name, size = 32, className = '' }: { name: keyof typeof artwork; size?: number; className?: string }) {
  return <img src={artwork[name]} alt="" aria-hidden="true" draggable={false} className={`garden-art-icon ${className}`} style={{ width: size, height: size }} />;
}
export function BotanicalArt({ className = '', variant = 'album' }: { className?: string; variant?: 'album' | 'flowers' }) {
  return <div className={`botanical-art botanical-art--${variant} ${className}`} aria-hidden="true">
    <img className="art-flower art-flower--one" src={rose} alt="" draggable={false}/>
    <img className="art-flower art-flower--two" src={daisy} alt="" draggable={false}/>
    <img className="art-flower art-flower--three" src={bluebell} alt="" draggable={false}/>
    <img className="art-keepsake" src={variant === 'album' ? album : wateringCan} alt="" draggable={false}/>
  </div>;
}
