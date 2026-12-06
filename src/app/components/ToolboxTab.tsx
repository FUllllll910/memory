import { GardenArtwork } from "./BotanicalArt";
import { JOURNAL_STICKERS } from "../lib/stickers";
import { useRef, useState } from "react";
import { Download, Mail, Minus, Plus, Shield, Trash2, Settings, ArrowUpRight, Check } from "./GardenIcons";
import { prepareImage } from "../lib/image";
import { createId } from "../lib/id";
import { exportBackup } from "../lib/storage";
import type { Ticket, ToolboxState, UserSticker } from "../types";

interface ToolboxTabProps {
  toolbox: ToolboxState;
  tickets: Ticket[];
  onChangeToolbox: (toolbox: ToolboxState) => void;
  onClearLocalData: () => void;
  onOpenSettings: () => void;
}

export function ToolboxTab({ toolbox, tickets, onChangeToolbox, onClearLocalData, onOpenSettings }: ToolboxTabProps) {
  const [selectedMaterial, setSelectedMaterial] = useState(JOURNAL_STICKERS[0]);
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const updateToolbox = (patch: Partial<ToolboxState>) => {
    onChangeToolbox({ ...toolbox, ...patch });
  };

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    setUploading(true);
    setError("");
    try {
      const stickers: UserSticker[] = [];
      for (const file of files) {
        const prepared = await prepareImage(file, 512, 0.9);
        stickers.push({
          id: createId("sticker"),
          name: prepared.name,
          imageUrl: prepared.dataUrl,
          createdAt: new Date().toISOString(),
        });
      }
      updateToolbox({ userStickers: [...toolbox.userStickers, ...stickers] });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "This image could not be imported. Try a smaller image.");
    } finally {
      setUploading(false);
    }
  };

  const handleExport = () => {
    const blob = new Blob([exportBackup(tickets, toolbox)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `memory-garden-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const addMaterial = () => {
    if (toolbox.userStickers.some(item => item.id === `journal-${selectedMaterial.id}`)) return;
    updateToolbox({ userStickers: [...toolbox.userStickers, { id: `journal-${selectedMaterial.id}`, name: selectedMaterial.name, imageUrl: selectedMaterial.imageUrl, createdAt: new Date().toISOString() }] });
    setNotice(`${selectedMaterial.name} has been added to your collection.`);
  };
  const collected = toolbox.userStickers.some(item => item.id === `journal-${selectedMaterial.id}`);
  return <div className="journal-page toolbox-page">
    <header className="page-heading"><div><p className="eyebrow">Little treasures, lovely details</p><h1>A corner for little treasures.</h1><p className="page-description">A bloom, a little color, a page that feels like you.</p></div><GardenArtwork name="wateringCan" size={70} className="heading-art" /></header>
    <div className="toolbox-layout">
      <div className="material-column">
        <section className="paper-section"><div className="section-title"><div><span className="eyebrow">For your journal</span><h2>Little embellishments</h2></div><span>Garden illustration collection</span></div>
          <div className="material-workbench"><div className="material-grid">{JOURNAL_STICKERS.map(item => <button key={item.id} className="material-tile" aria-pressed={selectedMaterial.id === item.id} onClick={() => {setSelectedMaterial(item);setNotice('');}}><img src={item.imageUrl} alt="" /><span>{item.name}</span></button>)}</div>
          <div className="material-preview"><img src={selectedMaterial.imageUrl} alt={selectedMaterial.name} /><h3>{selectedMaterial.name}</h3><p>A little warmth for an ordinary page.</p><button className="ink-button" onClick={addMaterial} disabled={collected}>{collected ? <Check size={16} /> : <Plus size={16} />}{collected ? 'Added to your collection' : 'Add to collection'}</button></div></div>
          <p className="quiet-note">Find these in Stickers when adding or editing a memory. Move and resize them to make the page your own.</p><p className="material-notice" role="status">{notice}</p>
        </section>
        <section className="paper-section"><div className="section-title"><div><span className="eyebrow">Made yours</span><h2>Your collection</h2></div><span>{toolbox.userStickers.length} items</span></div>
          {error && <p role="alert" className="settings-status">{error}</p>}
          <div className="personal-materials">{toolbox.userStickers.map(sticker => <div key={sticker.id} className="personal-material"><img src={sticker.imageUrl} alt={sticker.name}/><span>{sticker.name}</span><button aria-label={`Remove material: ${sticker.name}`} onClick={() => {updateToolbox({ userStickers: toolbox.userStickers.filter(item => item.id !== sticker.id) }); setNotice('');}}><Minus size={13}/></button></div>)}
          <button className="upload-material" onClick={() => fileRef.current?.click()} disabled={uploading}><Plus size={25} strokeWidth={1.2}/><span>{uploading ? 'Adding…' : 'Import your own'}</span><small>Photos, drawings and transparent stickers</small></button></div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleUpload}/>
        </section>
      </div>
      <aside className="toolbox-sidebar">
        <section className="settings-card"><GardenArtwork name="wateringCan" size={52}/><span className="eyebrow">A helping hand</span><h2>A little help with the words.</h2><p>Choose a vision model for title and tag suggestions. You decide what belongs in your story.</p><button className="line-button" onClick={onOpenSettings}>Open AI settings <ArrowUpRight size={17}/></button></section>
        <section className="settings-card backup-card"><GardenArtwork name="album" size={52}/><span className="eyebrow">Safe keeping</span><h2>Keep a copy, close by.</h2><p>Export your memories and materials as a backup to keep somewhere safe.</p><button className="line-button" onClick={handleExport}>Export a backup <ArrowUpRight size={17}/></button></section>
        <section className="storage-note"><Shield size={18}/><div><h3>Kept on this device</h3><p>Your memories live in this browser. Cloud sync is not available yet. Export a backup before clearing browser data.</p><button className="danger-link" onClick={onClearLocalData}><Trash2 size={13}/> Clear local data</button></div></section>
        <a className="contact-link" href="mailto:2434895003@qq.com?subject=Memory Garden feedback"><Mail size={17}/><div>Write to the garden<small>Questions and ideas are always welcome.</small></div><ArrowUpRight size={17}/></a>
      </aside>
    </div>
    <footer className="page-colophon">Some little things hold a whole season.<a href="https://www.svgrepo.com/collection/flowers-2/" target="_blank" rel="noreferrer">Artwork: SVG Repo · Adapted palette</a></footer>
  </div>;
}
