const PROFILE_KEY = "memorygarden:profile:v1";

Page({
  data: {
    activeTab: "garden",
    showTicket: false,
    showScanSheet: false,
    editorOpen: false,
    stickers: ["✿", "♡", "✦", "★", "⌁", "⌇", "!", "#", "♪", "✓", "✎", "⌘"],
    profile: {
      nickName: "",
      avatarUrl: "",
      sessionReady: false,
      signedIn: false,
    },
  },

  onLoad() {
    const profile = wx.getStorageSync(PROFILE_KEY);
    if (profile) this.setData({ profile });
  },

  switchTab(event) {
    const activeTab = event.currentTarget.dataset.tab;
    if (!activeTab) return;
    this.setData({ activeTab, showTicket: false, showScanSheet: false, editorOpen: false });
  },

  openTicket() {
    this.setData({ showTicket: true, editorOpen: false });
  },

  closeTicket() {
    this.setData({ showTicket: false, editorOpen: false });
  },

  toggleEditor() {
    this.setData({ editorOpen: !this.data.editorOpen });
  },

  toggleScanSheet() {
    this.setData({ showScanSheet: !this.data.showScanSheet });
  },

  noop() {},

  handleUpload() {
    wx.showToast({ title: "贴纸上传入口", icon: "none" });
  },

  handleBackup() {
    wx.showToast({ title: "导出备份入口", icon: "none" });
  },

  async handleWechatLogin() {
    try {
      const code = await wxLogin();
      const userInfo = await wxGetUserProfile();
      const profile = {
        nickName: userInfo.nickName || "微信用户",
        avatarUrl: userInfo.avatarUrl || "",
        sessionReady: Boolean(code),
        signedIn: true,
        lastLoginAt: new Date().toISOString(),
      };

      wx.setStorageSync(PROFILE_KEY, profile);
      this.setData({ profile });
      wx.showToast({ title: "已登录", icon: "success" });
    } catch (error) {
      wx.showToast({ title: "授权未完成", icon: "none" });
    }
  },
});

function wxLogin() {
  return new Promise((resolve, reject) => {
    wx.login({
      success(res) {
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
  return new Promise((resolve, reject) => {
    wx.getUserProfile({
      desc: "用于在记忆花园中展示你的微信头像和昵称",
      success(res) {
        resolve(res.userInfo || {});
      },
      fail: reject,
    });
  });
}
