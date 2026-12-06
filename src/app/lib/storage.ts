import type { ToolboxState, Ticket, UserProfile } from "../types";
import { AI_SETTINGS_KEY } from "./aiSettings";
import { platform } from "./platform";

const DATA_VERSION = 2;
const TICKETS_KEY = "memorygarden:tickets:v2";
const TOOLBOX_KEY = "memorygarden:toolbox:v2";
const PROFILE_KEY = "memorygarden:profile:v2";
const LEGACY_TICKETS_KEY = "memorygarden:tickets:v1";
const LEGACY_TOOLBOX_KEY = "memorygarden:toolbox:v1";
const LEGACY_PROFILE_KEY = "memorygarden:profile:v1";

type StoredEnvelope<T> = {
  version: number;
  updatedAt: string;
  data: T;
};

export const DEFAULT_TOOLBOX: ToolboxState = {
  userStickers: [],
  selectedBrush: "pencil",
  selectedColor: "#D4A5A5",
  brushSize: 3,
};

export const DEFAULT_PROFILE: UserProfile = {
  nickName: "",
  avatarUrl: "",
  sessionReady: false,
  signedIn: false,
};

export function loadTickets(fallback: Ticket[]) {
  return loadVersioned<Ticket[]>(TICKETS_KEY, LEGACY_TICKETS_KEY, fallback, migrateTickets);
}

export function saveTickets(tickets: Ticket[]) {
  return saveVersioned(TICKETS_KEY, tickets);
}

export function loadToolbox() {
  return {
    ...DEFAULT_TOOLBOX,
    ...loadVersioned<Partial<ToolboxState>>(TOOLBOX_KEY, LEGACY_TOOLBOX_KEY, {}, migrateToolbox),
  };
}

export function saveToolbox(toolbox: ToolboxState) {
  return saveVersioned(TOOLBOX_KEY, toolbox);
}

export function loadProfile() {
  return {
    ...DEFAULT_PROFILE,
    ...loadVersioned<Partial<UserProfile>>(PROFILE_KEY, LEGACY_PROFILE_KEY, {}, migrateProfile),
  };
}

export function saveProfile(profile: UserProfile) {
  return saveVersioned(PROFILE_KEY, profile);
}

export function clearLocalUserData() {
  return [TICKETS_KEY, TOOLBOX_KEY, PROFILE_KEY, LEGACY_TICKETS_KEY, LEGACY_TOOLBOX_KEY, LEGACY_PROFILE_KEY, AI_SETTINGS_KEY].map((key) => platform.removeJson(key)).every(Boolean);
}

export function exportBackup(tickets: Ticket[], toolbox: ToolboxState) {
  return JSON.stringify(
    {
      version: 1,
      appDataVersion: DATA_VERSION,
      exportedAt: new Date().toISOString(),
      tickets,
      toolbox,
    },
    null,
    2,
  );
}

function loadVersioned<T>(key: string, legacyKey: string, fallback: T, migrate: (value: unknown, fallback: T) => T): T {
  const envelope = platform.loadJson<StoredEnvelope<T> | T | null>(key, null);
  if (isEnvelope<T>(envelope)) return migrate(envelope.data, fallback);
  if (envelope) return migrate(envelope, fallback);

  const legacy = platform.loadJson<unknown>(legacyKey, null);
  if (!legacy) return fallback;
  const migrated = migrate(legacy, fallback);
  saveVersioned(key, migrated);
  return migrated;
}

function saveVersioned<T>(key: string, value: T) {
  return platform.saveJson<StoredEnvelope<T>>(key, {
    version: DATA_VERSION,
    updatedAt: new Date().toISOString(),
    data: value,
  });
}

function isEnvelope<T>(value: unknown): value is StoredEnvelope<T> {
  return Boolean(value && typeof value === "object" && "version" in value && "data" in value);
}

function migrateTickets(value: unknown, fallback: Ticket[]): Ticket[] {
  if (!Array.isArray(value)) return fallback;
  const now = new Date().toISOString();
  return value
    .filter((ticket) => ticket && typeof ticket === "object")
    .map((ticket) => {
      const item = ticket as Partial<Ticket>;
      return {
        ...item,
        id: String(item.id || `ticket-${Date.now()}`),
        title: item.title || "Untitled memory",
        date: item.date || now.slice(0, 10),
        gardenX: Number(item.gardenX || 360),
        gardenY: Number(item.gardenY || 360),
        flowerType: item.flowerType || "daisy",
        flowerColor: item.flowerColor || "#D4A5A5",
        flowerRotation: Number(item.flowerRotation || 0),
        flowerScale: Number(item.flowerScale || 1),
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || item.createdAt || now,
        decorations: Array.isArray(item.decorations) ? item.decorations : [],
        favorite: item.favorite === true,
        tags: Array.isArray(item.tags) ? item.tags.filter((tag) => typeof tag === "string") : [],
      } as Ticket;
    });
}

function migrateToolbox(value: unknown, fallback: Partial<ToolboxState>): Partial<ToolboxState> {
  if (!value || typeof value !== "object") return fallback;
  const toolbox = value as Partial<ToolboxState>;
  return {
    userStickers: Array.isArray(toolbox.userStickers) ? toolbox.userStickers : [],
    selectedBrush: toolbox.selectedBrush || DEFAULT_TOOLBOX.selectedBrush,
    selectedColor: toolbox.selectedColor || DEFAULT_TOOLBOX.selectedColor,
    brushSize: Number(toolbox.brushSize || DEFAULT_TOOLBOX.brushSize),
  };
}

function migrateProfile(value: unknown, fallback: Partial<UserProfile>): Partial<UserProfile> {
  if (!value || typeof value !== "object") return fallback;
  const profile = value as Partial<UserProfile>;
  return {
    nickName: profile.nickName || "",
    avatarUrl: profile.avatarUrl || "",
    openid: profile.openid,
    unionid: profile.unionid,
    sessionReady: Boolean(profile.sessionReady),
    signedIn: Boolean(profile.signedIn),
    lastLoginAt: profile.lastLoginAt,
  };
}
