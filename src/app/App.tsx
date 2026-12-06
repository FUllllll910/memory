import { GardenArtwork } from "./components/BotanicalArt";
import { Settings, Sprout, BookOpen, Layers, Plus } from "./components/GardenIcons";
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
  title: "The music stayed with us",
  date: "2026-06-08",
  isExample: true,
  note: "The songs followed us home, carried on the evening breeze. This is a sample memory. Open it to try writing a story of your own.",
  tags: ["Sample", "Music"],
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
    if (!saveAiSettings(value)) setStorageError("Settings could not be saved, but remain active for this session.");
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
    setStorageError(saveTickets(tickets) ? "" : "Device storage is full or unavailable. Export a backup before adding more memories.");
  }, [tickets]);

  useEffect(() => {
    setStorageError(saveToolbox(toolbox) ? "" : "Materials could not be saved. Remove unused items or export a backup.");
  }, [toolbox]);

  useEffect(() => {
    setStorageError(saveProfile(profile) ? "" : "Your profile could not be saved. You may need to sign in again after refreshing.");
  }, [profile]);

  const handleClearLocalData = () => {
    if (!window.confirm("Clear all memories, materials and profile information on this device? This cannot be undone. Please export a backup first.")) return;
    if (!clearLocalUserData()) {
      setStorageError("Data could not be cleared. Free up some storage and try again.");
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

  const navItems: { id: TabId; label: string; art: "rose" | "album" | "wateringCan" }[] = [
    { id: "garden", label: "The garden", art: "rose" },
    { id: "vine", label: "The journal", art: "album" },
    { id: "toolbox", label: "The studio", art: "wateringCan" },
  ];
  const profileLabel = profile.signedIn ? profile.nickName || "WeChat user" : "Guest";

  return (
    <div
      className="app-shell flex flex-col w-full h-full"
      style={{ fontFamily: "var(--font-handwriting)", background: "#F7F3EE", margin: "0 auto", position: "relative" }}
    >
      <div
        className="app-header flex-shrink-0 flex items-center justify-between px-5"
        style={{ height: 56, background: "rgba(247,243,238,0.95)", backdropFilter: "blur(8px)" }}
      >
        <div className="brand-lockup"><span className="brand-seal"><GardenArtwork name="rose" size={45} /></span><div><span className="app-brand">Memory Garden</span><span className="brand-caption">Let your days bloom.</span></div></div>
        <div className="flex items-center gap-2">
          <button className="header-new" onClick={() => setScanning(true)}><Plus size={16} /> Keep a moment</button><button className="icon-button header-settings" aria-label="Open AI settings" onClick={() => setSettingsOpen(true)}><Settings size={19} /></button>
          <span className="truncate" style={{ fontSize: 11, color: "#8B7355", maxWidth: 96 }}>{profileLabel}</span>
          <button
            className="rounded-full flex items-center justify-center"
            style={{ width: 28, height: 28, background: "rgba(122,158,126,0.15)", border: "1px solid rgba(122,158,126,0.25)" }}
            onClick={() => setProfileOpen(true)}
            title={profile.signedIn ? profile.nickName || "WeChat user" : "WeChat sign-in"}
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
              <GardenArtwork name={item.art} size={30} />
            </motion.span>
            <span
              style={{
                fontSize: 11,
                fontFamily: "var(--font-handwriting)",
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
  // Only translate known, unchanged sample fields. User-written memories stay untouched.
  if (["Example: Spring Concert", "春日散场，余音未歇"].includes(example.title)) example.title = EXAMPLE_TICKET.title;
  if (["Tap this flower to preview how a scanned ticket opens and how editing works.", "那晚的歌声还留在耳边，回家的路上，风也轻轻和着。这里是一份示例记忆，点开便可试着写下你的故事。"].includes(example.note || '')) example.note = EXAMPLE_TICKET.note;
  if (["example,music", "示例,音乐"].includes(example.tags?.join(",") || '')) example.tags = EXAMPLE_TICKET.tags;
  return [example, ...userTickets];
}

function AvatarFlower({ profile }: { profile: UserProfile }) {
  if (profile.avatarUrl) {
    return <img src={profile.avatarUrl} alt={profile.nickName || "WeChat avatar"} className="w-full h-full rounded-full object-cover" />;
  }

  return <GardenArtwork name="daisy" size={22} />;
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
      setError("WeChat authorization was not completed. Please try again.");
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
            <p style={{ fontFamily: "var(--serif)", fontSize: 18, color: "#4A3728", margin: 0 }}>{profile.signedIn ? profile.nickName || "WeChat user" : "WeChat sign-in"}</p>
            <p style={{ fontSize: 11, color: "#8B7355", margin: 0 }}>{profile.sessionReady ? "WeChat session ready" : "Memories are saved on this device"}</p>
          </div>
        </div>
        <div className="rounded-xl px-3 py-2 mb-3" style={profileFieldStyle}>
          <p style={{ margin: 0, fontSize: 12, color: "#8B7355", lineHeight: 1.6 }}>
            {platform.isWechatMiniProgram() ? "Authorize WeChat to use your avatar and nickname. Memories stay on this device; cross-device sync is not available yet." : "WeChat sign-in is not available on the web. You can try a guest profile; memories stay on this device."}
          </p>
        </div>
        {error && <p style={{ margin: "0 0 8px", fontSize: 12, color: "#D4604A" }}>{error}</p>}
        <button className="settings-entry" onClick={onOpenSettings}><Settings size={18} /> AI settings</button>
        <div className="flex gap-2">
          {profile.signedIn ? (
            <button className="flex-1 rounded-xl py-2" style={{ background: "#EDE6DB", color: "#8B7355", fontSize: 13 }} onClick={logout}>
              Sign out
            </button>
          ) : (
            <button className="flex-1 rounded-xl py-2" style={{ background: "#EDE6DB", color: "#8B7355", fontSize: 13 }} onClick={onClose}>
              Cancel
            </button>
          )}
          <button className="flex-1 rounded-xl py-2" style={{ background: "#7A9E7E", color: "#FDFAF6", fontSize: 13, opacity: loading ? 0.65 : 1 }} onClick={login} disabled={loading}>
            {loading ? "Getting ready…" : platform.isWechatMiniProgram() ? "Authorize WeChat" : "Try a guest profile"}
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
