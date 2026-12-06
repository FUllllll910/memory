import type { UserProfile } from "../types";

declare global {
  interface Window {
    wx?: WechatMiniProgramApi;
  }
}

type WechatUserInfo = {
  nickName?: string;
  avatarUrl?: string;
};

type WechatMiniProgramApi = {
  login: (options: { success?: (res: { code?: string }) => void; fail?: (error: unknown) => void }) => void;
  getUserProfile?: (options: { desc: string; success?: (res: { userInfo?: WechatUserInfo }) => void; fail?: (error: unknown) => void }) => void;
  getUserInfo?: (options: { success?: (res: { userInfo?: WechatUserInfo }) => void; fail?: (error: unknown) => void }) => void;
  getStorageSync?: (key: string) => unknown;
  setStorageSync?: (key: string, value: unknown) => void;
  showToast?: (options: { title: string; icon?: "success" | "error" | "loading" | "none" }) => void;
};

export const platform = {
  isWechatMiniProgram() {
    return typeof window !== "undefined" && typeof window.wx?.login === "function";
  },

  loadJson<T>(key: string, fallback: T): T {
    try {
      if (this.isWechatMiniProgram() && window.wx?.getStorageSync) {
        const value = window.wx.getStorageSync(key);
        return value ? (value as T) : fallback;
      }
      const raw = window.localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },

  saveJson<T>(key: string, value: T): boolean {
    try {
      if (this.isWechatMiniProgram() && window.wx?.setStorageSync) {
        window.wx.setStorageSync(key, value);
        return true;
      }
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("Memory Garden could not save local data.", error);
      return false;
    }
  },

  removeJson(key: string): boolean {
    try {
      if (this.isWechatMiniProgram() && window.wx?.setStorageSync) {
        window.wx.setStorageSync(key, "");
        return true;
      }
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.warn("Memory Garden could not remove local data.", error);
      return false;
    }
  },
};

export async function loginWithWechatProfile(current: UserProfile): Promise<UserProfile> {
  if (!platform.isWechatMiniProgram()) {
    return {
      ...current,
      nickName: current.nickName || "WeChat user",
      avatarUrl: current.avatarUrl || createPreviewWechatAvatar(),
      sessionReady: false,
      signedIn: true,
      lastLoginAt: new Date().toISOString(),
    };
  }

  const code = await wxLogin();
  const userInfo = await wxGetUserProfile();

  return {
    ...current,
    nickName: userInfo.nickName || current.nickName || "WeChat user",
    avatarUrl: userInfo.avatarUrl || current.avatarUrl,
    sessionReady: Boolean(code),
    signedIn: true,
    lastLoginAt: new Date().toISOString(),
  };
}

function createPreviewWechatAvatar() {
  const svg = [
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 96'>",
    "<rect width='96' height='96' rx='48' fill='%237A9E7E'/>",
    "<circle cx='48' cy='34' r='16' fill='%23FDFAF6'/>",
    "<path d='M20 82c5-20 19-31 28-31s23 11 28 31' fill='%23FDFAF6' opacity='.9'/>",
    "<circle cx='31' cy='24' r='9' fill='%23E8B4B8'/>",
    "<circle cx='65' cy='24' r='9' fill='%23F5D37A'/>",
    "</svg>",
  ].join("");
  return `data:image/svg+xml,${svg}`;
}

function wxLogin() {
  return new Promise<string>((resolve, reject) => {
    window.wx?.login({
      success: (res) => {
        if (res.code) {
          resolve(res.code);
          return;
        }
        reject(new Error("wx.login did not return a code."));
      },
      fail: reject,
    });
  });
}

function wxGetUserProfile() {
  return new Promise<WechatUserInfo>((resolve, reject) => {
    const api = window.wx;
    if (!api) {
      reject(new Error("WeChat API is unavailable."));
      return;
    }

    if (api.getUserProfile) {
      api.getUserProfile({
        desc: "Display your WeChat avatar and nickname in Memory Garden",
        success: (res) => resolve(res.userInfo || {}),
        fail: reject,
      });
      return;
    }

    api.getUserInfo?.({
      success: (res) => resolve(res.userInfo || {}),
      fail: reject,
    });
  });
}
