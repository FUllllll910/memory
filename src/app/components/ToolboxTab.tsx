import { JOURNAL_STICKERS } from "../lib/stickers";
import { useRef, useState } from "react";
import { Download, Mail, Minus, Plus, Shield, Trash2, Settings, ArrowUpRight, Check } from "lucide-react";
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
      setError(caught instanceof Error ? caught.message : "这张素材暂时无法导入，请换一张较小的图片。");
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
    setNotice(`「${selectedMaterial.name}」已放入我的素材。`);
  };
  const collected = toolbox.userStickers.some(item => item.id === `journal-${selectedMaterial.id}`);
  return <div className="journal-page toolbox-page">
    <header className="page-heading"><div><p className="eyebrow">纸间有趣 · 心中有藏</p><h1>拾光小筑，慢慢装点。</h1><p className="page-description">收一片叶，贴一张旧票，把回忆写成自己的模样。</p></div><div className="heading-stamp">纸上<br/>风物</div></header>
    <div className="toolbox-layout">
      <div className="material-column">
        <section className="paper-section"><div className="section-title"><div><span className="eyebrow">手账素材</span><h2>纸间小物</h2></div><span>六款原创矢量素材</span></div>
          <div className="material-workbench"><div className="material-grid">{JOURNAL_STICKERS.map(item => <button key={item.id} className="material-tile" aria-pressed={selectedMaterial.id === item.id} onClick={() => {setSelectedMaterial(item);setNotice('');}}><img src={item.imageUrl} alt="" /><span>{item.name}</span></button>)}</div>
          <div className="material-preview"><span className="paper-tape" /><img src={selectedMaterial.imageUrl} alt={selectedMaterial.name} /><h3>{selectedMaterial.name}</h3><p>为寻常的一页，添一点心意。</p><button className="ink-button" onClick={addMaterial} disabled={collected}>{collected ? <Check size={16} /> : <Plus size={16} />}{collected ? '已放入素材匣' : '放入我的素材'}</button></div></div>
          <p className="quiet-note">收录或编辑记忆时，在「贴纸」中选用；拖动、缩放，让每一页都不同。</p><p className="material-notice" role="status">{notice}</p>
        </section>
        <section className="paper-section"><div className="section-title"><div><span className="eyebrow">你的独家收藏</span><h2>我的素材匣</h2></div><span>{toolbox.userStickers.length} 件小物</span></div>
          {error && <p role="alert" className="settings-status">{error}</p>}
          <div className="personal-materials">{toolbox.userStickers.map(sticker => <div key={sticker.id} className="personal-material"><img src={sticker.imageUrl} alt={sticker.name}/><span>{sticker.name}</span><button aria-label={`移除素材：${sticker.name}`} onClick={() => {updateToolbox({ userStickers: toolbox.userStickers.filter(item => item.id !== sticker.id) }); setNotice('');}}><Minus size={13}/></button></div>)}
          <button className="upload-material" onClick={() => fileRef.current?.click()} disabled={uploading}><Plus size={25} strokeWidth={1.2}/><span>{uploading ? '正在收好…' : '导入自己的素材'}</span><small>照片、手绘、透明贴纸</small></button></div>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleUpload}/>
        </section>
      </div>
      <aside className="toolbox-sidebar">
        <section className="settings-card"><Settings size={24} strokeWidth={1.3}/><span className="eyebrow">整理偏好</span><h2>让灵感，有个帮手。</h2><p>选择图像识别模型，帮助你拟标题、找标签。每一条建议，都由你决定是否留下。</p><button className="line-button" onClick={onOpenSettings}>打开 AI 整理设置 <ArrowUpRight size={17}/></button></section>
        <section className="settings-card backup-card"><Download size={24} strokeWidth={1.3}/><span className="eyebrow">妥善珍藏</span><h2>给回忆，多一份留存。</h2><p>将记忆与素材导出为备份文件，保存到自己安心的地方。</p><button className="line-button" onClick={handleExport}>导出完整备份 <ArrowUpRight size={17}/></button></section>
        <section className="storage-note"><Shield size={18}/><div><h3>只在这台设备里</h3><p>记忆保存在当前浏览器，暂不支持云端同步。清理浏览器数据前，请先导出备份。</p><button className="danger-link" onClick={onClearLocalData}><Trash2 size={13}/> 清空本地数据</button></div></section>
        <a className="contact-link" href="mailto:2434895003@qq.com?subject=记忆花园反馈"><Mail size={17}/><div>给花园写封信<small>建议与问题，欢迎来信。</small></div><ArrowUpRight size={17}/></a>
      </aside>
    </div>
    <footer className="page-colophon">有些小物，藏着一整个季节。<span>记忆花园 · 拾光小筑</span></footer>
  </div>;
}
