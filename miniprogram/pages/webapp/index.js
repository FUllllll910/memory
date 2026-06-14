const config = require("../../config");

Page({
  data: {
    webAppUrl: buildWebAppUrl(),
  },

  onShow() {
    if (!config.useProduction && config.cacheBustInDevelopment) {
      this.setData({ webAppUrl: buildWebAppUrl() });
    }
  },

  onLoad(options) {
    if (options.url) {
      this.setData({ webAppUrl: decodeURIComponent(options.url) });
    }
  },

  handleMessage(event) {
    const messages = event.detail.data || [];
    const latestMessage = messages[messages.length - 1];
    if (!latestMessage) return;

    if (latestMessage.type === "memorygarden:wechat-login") {
      wx.login({
        success: (res) => {
          if (res.code) wx.setStorageSync("memorygarden:wechat-login-code", res.code);
        },
      });
    }
  },
});

function buildWebAppUrl() {
  const baseUrl = config.useProduction ? config.productionUrl : config.developmentUrl;
  const query = {
    memorygarden_mp: "1",
  };

  if (!config.useProduction && config.cacheBustInDevelopment) {
    query.t = String(Date.now());
  }

  const separator = baseUrl.includes("?") ? "&" : "?";
  const queryString = Object.keys(query)
    .map((key) => `${key}=${encodeURIComponent(query[key])}`)
    .join("&");

  return `${baseUrl}${separator}${queryString}`;
}
