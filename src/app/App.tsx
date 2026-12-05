import { Settings, Sprout, BookOpen, Layers, Plus } from "lucide-react";
import { MemoryFilters } from "./components/MemoryFilters";
import { AiSettingsModal } from "./components/AiSettingsModal";
import { EMPTY_FILTERS, filterTickets } from "./lib/ticketFilters";
import { DEFAULT_AI_SETTINGS, loadAiSettings, saveAiSettings, type AiSettings } from "./lib/aiSettings";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { GardenTab } from "./components/GardenTab";
import { ScanModal } from "./components/ScanModal";
import { ToolboxTab } from "./components/ToolboxTab";
import { VineTab } from "./components/VineTab";
import { createTicketFromDraft, type TicketDraft } from "./lib/ticketDraft";
import { loginWithWechatProfile, platform } from "./lib/platform";
import { clearLocalUserData, DEFAULT_TOOLBOX, loadProfile, loadTickets, loadToolbox, saveProfile, saveTickets, saveToolbox } from "./lib/storage";
import type { Ticket, ToolboxState, UserProfile } from "./types";

const EXAMPLE_TICKET: Ticket = {
  id: "example-ticket",
  title: "春日散场，余音未歇",
  date: "2026-06-08",
  isExample: true,
  note: "那晚的歌声还留在耳边，回家的路上，风也轻轻和着。这里是一份示例记忆，点开便可试着写下你的故事。",
  tags: ["示例", "音乐"],
  gardenX: 360,
  gardenY: 360,
  flowerType: "rose",
  flowerColor: "#D4708A",
  flowerRotation: -8,
  flowerScale: 1.1,
  createdAt: "2026-06-08T10:00:00.000Z",
  updatedAt: "2026-06-08T10:00:00.000Z",
};

type TabId = "garden" | "vine" | "toolbox";

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>("garden");
  const [tickets, setTickets] = useState<Ticket[]>(() => normalizeInitialTickets(loadTickets([EXAMPLE_TICKET])));
  const [toolbox, setToolbox] = useState<ToolboxState>(() => ({ ...DEFAULT_TOOLBOX, ...loadToolbox() }));
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [aiSettings, setAiSettings] = useState(loadAiSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const matchingTickets = filterTickets(tickets, filters);
  const matchingIds = new Set(matchingTickets.map((ticket) => ticket.id));
  const handleAiSettings = (value: AiSettings) => {
    setAiSettings(value);
    if (!saveAiSettings(value)) setStorageError("设置暂时无法保存，本次使用仍然有效。");
  };
  const [profileOpen, setProfileOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    const viewport = window.visualViewport;
    const resize = () => document.documentElement.style.setProperty('--app-height', `${viewport?.height || window.innerHeight}px`);
    resize();
    viewport?.addEventListener('resize', resize);
    window.addEventListener('resize', resize);
    return () => { viewport?.removeEventListener('resize', resize); window.removeEventListener('resize', resize); };
  }, []);

  useEffect(() => {
    setStorageError(saveTickets(tickets) ? "" : "设备存储已满或暂不可用，请先导出备份，再收录新的记忆。");
  }, [tickets]);

  useEffect(() => {
    setStorageError(saveToolbox(toolbox) ? "" : "素材保存失败，请移除不用的素材或导出备份。");
  }, [toolbox]);

  useEffect(() => {
    setStorageError(saveProfile(profile) ? "" : "个人信息未能保存，刷新后可能需要重新登录。");
  }, [profile]);

  const handleClearLocalData = () => {
    if (!window.confirm("确定清空此设备上的记忆、素材和个人信息吗？此操作无法撤销，请先导出备份。")) return;
    if (!clearLocalUserData()) {
      setStorageError("暂时无法清空数据，请释放设备空间后重试。");
      return;
    }
    setAiSettings({ ...DEFAULT_AI_SETTINGS });
    setFilters(EMPTY_FILTERS);
    setTickets(normalizeInitialTickets([EXAMPLE_TICKET]));
    setToolbox(DEFAULT_TOOLBOX);
    setProfile({ nickName: "", avatarUrl: "", sessionReady: false, signedIn: false });
    setStorageError("");
  };

  const handleConfirmTicket = (draft: TicketDraft) => {
    setFilters(EMPTY_FILTERS);
    setActiveTab("garden");
    setTickets((prev) => [...prev, createTicketFromDraft(draft, prev)]);
  };

  const handleUpdateTicket = (ticket: Ticket) => {
    setTickets((prev) =>
      prev.map((item) =>
        item.id === ticket.id ? { ...ticket, updatedAt: new Date().toISOString() } : item,
      ),
    );
  };

  const handleDeleteTicket = (ticketId: string) => {
    setTickets((prev) => prev.filter((ticket) => ticket.id !== ticketId));
  };

  const navItems: { id: TabId; label: string; icon: typeof Sprout }[] = [
    { id: "garden", label: "一隅花园", icon: Sprout },
    { id: "vine", label: "岁月成册", icon: BookOpen },
    { id: "toolbox", label: "拾光小筑", icon: Layers },
  ];
  const profileLabel = profile.signedIn ? profile.nickName || "微信用户" : "未登录";

  return (
    <div
      className="app-shell flex flex-col w-full h-full"
      style={{ fontFamily: "'Noto Sans SC', sans-serif", background: "#F7F3EE", margin: "0 auto", position: "relative" }}
    >
      <div
        className="app-header flex-shrink-0 flex items-center justify-between px-5"
        style={{ height: 56, background: "rgba(247,243,238,0.95)", backdropFilter: "blur(8px)" }}
      >
        <div className="brand-lockup"><span className="brand-seal"><Sprout size={25} strokeWidth={1.3} /></span><div><span className="app-brand">记忆花园</span><span className="brand-caption">把日子，种成花。</span></div></div>
        <div className="flex items-center gap-2">
          <button className="header-new" onClick={() => setScanning(true)}><Plus size={16} /> 收录一刻</button><button className="icon-button header-settings" aria-label="打开整理设置" onClick={() => setSettingsOpen(true)}><Settings size={19} /></button>
          <span className="truncate" style={{ fontSize: 11, color: "#8B7355", maxWidth: 96 }}>{profileLabel}</span>
          <button
            className="rounded-full flex items-center justify-center"
            style={{ width: 28, height: 28, background: "rgba(122,158,126,0.15)", border: "1px solid rgba(122,158,126,0.25)" }}
            onClick={() => setProfileOpen(true)}
            title={profile.signedIn ? profile.nickName || "微信用户" : "微信登录"}
          >
            <AvatarFlower profile={profile} />
          </button>
        </div>
      </div>

      {activeTab !== "toolbox" && <MemoryFilters tickets={tickets} value={filters} count={matchingTickets.length} onChange={setFilters} />}
      <div className="app-content flex-1 relative overflow-hidden">
        {storageError && (
          <div className="absolute left-4 right-4 top-3 z-40 rounded-xl px-3 py-2" style={{ background: "#F7D8CF", color: "#8B3E2F", fontSize: 12, boxShadow: "0 8px 20px rgba(74,55,40,0.12)" }}>
            {storageError}
          </div>
        )}
        <AnimatePresence mode="wait">
          {activeTab === "garden" && (
            <motion.div key="garden" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <GardenTab matchingIds={matchingIds} tickets={tickets} toolbox={toolbox} onScan={() => setScanning(true)} onUpdateTicket={handleUpdateTicket} onDeleteTicket={handleDeleteTicket} />
            </motion.div>
          )}
          {activeTab === "vine" && (
            <motion.div key="vine" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <VineTab filtered={matchingTickets.length !== tickets.length} tickets={matchingTickets} toolbox={toolbox} onUpdateTicket={handleUpdateTicket} onDeleteTicket={handleDeleteTicket} />
            </motion.div>
          )}
          {activeTab === "toolbox" && (
            <motion.div key="toolbox" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <ToolboxTab toolbox={toolbox} onChangeToolbox={setToolbox} tickets={tickets} onOpenSettings={() => setSettingsOpen(true)} onClearLocalData={handleClearLocalData} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <nav
        className="app-nav flex-shrink-0 flex items-center justify-around px-4 pb-2 pt-2"
        style={{ background: "rgba(253,250,246,0.96)", backdropFilter: "blur(12px)", borderTop: "1px solid rgba(74,55,40,0.08)" }}
      >
        {navItems.map((item) => (
          <motion.button
            key={item.id}
            className="flex flex-col items-center gap-0.5 py-1.5 px-4 rounded-2xl transition-colors"
            style={{
              background: activeTab === item.id ? "rgba(122,158,126,0.15)" : "transparent",
              minWidth: 72,
            }}
            whileTap={{ scale: 0.93 }}
            aria-current={activeTab === item.id ? "page" : undefined}
            onClick={() => setActiveTab(item.id)}
          >
            <motion.span style={{ fontSize: 22 }} animate={{ scale: activeTab === item.id ? 1.2 : 1 }} transition={{ type: "spring", stiffness: 400, damping: 20 }}>
              <item.icon size={23} strokeWidth={1.4} />
            </motion.span>
            <span
              style={{
                fontSize: 11,
                fontFamily: "'Noto Sans SC', sans-serif",
                color: activeTab === item.id ? "#7A9E7E" : "#8B7355",
                fontWeight: activeTab === item.id ? 500 : 400,
              }}
            >
              {item.label}
            </span>
          </motion.button>
        ))}
      </nav>

      <AnimatePresence>{scanning && <ScanModal aiSettings={aiSettings} onOpenSettings={() => setSettingsOpen(true)} toolbox={toolbox} onClose={() => setScanning(false)} onConfirm={handleConfirmTicket} />}</AnimatePresence>
      <AnimatePresence>{profileOpen && <ProfileModal onOpenSettings={() => { setProfileOpen(false); setSettingsOpen(true); }} profile={profile} onSave={setProfile} onClose={() => setProfileOpen(false)} />}</AnimatePresence>
      {settingsOpen && <AiSettingsModal settings={aiSettings} onSave={handleAiSettings} onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

function normalizeInitialTickets(tickets: Ticket[]) {
  const oldSeedIds = new Set(["1", "2", "3", "4", "5", "6"]);
  const userTickets = tickets.filter((ticket) => !oldSeedIds.has(ticket.id) && ticket.id !== EXAMPLE_TICKET.id);
  const savedExample = tickets.find((ticket) => ticket.id === EXAMPLE_TICKET.id);
  const example = { ...EXAMPLE_TICKET, ...savedExample };
  // Only migrate the original sample copy; preserve anything the user edited.
  if (example.title === "Example: Spring Concert") example.title = EXAMPLE_TICKET.title;
  if (example.note === "Tap this flower to preview how a scanned ticket opens and how editing works.") example.note = EXAMPLE_TICKET.note;
  if (example.tags?.join(",") === "example,music") example.tags = EXAMPLE_TICKET.tags;
  return [example, ...userTickets];
}

function AvatarFlower({ profile }: { profile: UserProfile }) {
  if (profile.avatarUrl) {
    return <img src={profile.avatarUrl} alt={profile.nickName || "微信头像"} className="w-full h-full rounded-full object-cover" />;
  }

  return (
    <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
      <circle cx="14" cy="14" r="13" fill={profile.signedIn ? "#7A9E7E" : "#FDFAF6"} />
      <circle cx="14" cy="9" r="4" fill="#D4708A" />
      <circle cx="9" cy="14" r="4" fill="#E8B4B8" />
      <circle cx="19" cy="14" r="4" fill="#C96882" />
      <circle cx="14" cy="19" r="4" fill="#D4A5A5" />
      <circle cx="14" cy="14" r="3" fill="#F5D37A" />
    </svg>
  );
}

function ProfileModal({ profile, onSave, onClose, onOpenSettings }: { onOpenSettings: () => void; profile: UserProfile; onSave: (profile: UserProfile) => void; onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const login = async () => {
    setLoading(true);
    setError("");
    try {
      onSave(await loginWithWechatProfile(profile));
      onClose();
    } catch {
      setError("微信授权未完成，请稍后再试。");
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    onSave({ nickName: "", avatarUrl: "", sessionReady: false, signedIn: false });
    onClose();
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-start justify-end p-4"
      style={{ background: "rgba(74, 55, 40, 0.18)" }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        className="rounded-2xl p-4"
        style={{ width: 260, background: "#FDFAF6", border: "1px solid rgba(74,55,40,0.1)", boxShadow: "0 10px 30px rgba(74,55,40,0.16)" }}
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -10, opacity: 0 }}
      >
        <div className="flex items-center gap-3 mb-3">
          <div className="rounded-full flex items-center justify-center" style={{ width: 42, height: 42, background: "rgba(122,158,126,0.15)" }}>
            <AvatarFlower profile={profile} />
          </div>
          <div>
            <p style={{ fontFamily: "var(--serif)", fontSize: 18, color: "#4A3728", margin: 0 }}>{profile.signedIn ? profile.nickName || "微信用户" : "微信登录"}</p>
            <p style={{ fontSize: 11, color: "#8B7355", margin: 0 }}>{profile.sessionReady ? "微信会话已准备" : "记忆暂存于此设备"}</p>
          </div>
        </div>
        <div className="rounded-xl px-3 py-2 mb-3" style={profileFieldStyle}>
          <p style={{ margin: 0, fontSize: 12, color: "#8B7355", lineHeight: 1.6 }}>
            {platform.isWechatMiniProgram() ? "授权后可使用微信头像和昵称。记忆仍保存在当前设备，尚不支持跨设备同步。" : "网页版暂不支持真实微信登录。可体验访客资料，记忆仅保存在当前设备。"}
          </p>
        </div>
        {error && <p style={{ margin: "0 0 8px", fontSize: 12, color: "#D4604A" }}>{error}</p>}
        <button className="settings-entry" onClick={onOpenSettings}><Settings size={18} /> AI 整理设置</button>
        <div className="flex gap-2">
          {profile.signedIn ? (
            <button className="flex-1 rounded-xl py-2" style={{ background: "#EDE6DB", color: "#8B7355", fontSize: 13 }} onClick={logout}>
              退出
            </button>
          ) : (
            <button className="flex-1 rounded-xl py-2" style={{ background: "#EDE6DB", color: "#8B7355", fontSize: 13 }} onClick={onClose}>
              取消
            </button>
          )}
          <button className="flex-1 rounded-xl py-2" style={{ background: "#7A9E7E", color: "#FDFAF6", fontSize: 13, opacity: loading ? 0.65 : 1 }} onClick={login} disabled={loading}>
            {loading ? "正在准备…" : platform.isWechatMiniProgram() ? "微信授权" : "体验访客资料"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

const profileFieldStyle = {
  background: "#EDE6DB",
  color: "#4A3728",
  fontSize: 13,
  border: "none",
};
