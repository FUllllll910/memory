# Memory Garden WeChat Mini Program

This Mini Program is a `web-view` wrapper for the H5 Memory Garden app.

This is the only practical way to make the WeChat Developer Tools preview match the current web preview exactly, including fonts, icons, stickers, layout, and animations.

## Development Preview

1. Start the H5 preview server:

```text
http://127.0.0.1:5174/
```

2. Open WeChat Developer Tools.
3. Import this folder:

```text
G:\项目\flora\Memorygarden\miniprogram
```

4. Compile the Mini Program.

The entry page is:

```text
pages/webapp/index
```

The web-view URL is configured in:

```text
miniprogram/config.js
```

## Production Release

Before upload/release:

1. Deploy the H5 app to an HTTPS domain.
2. Configure that domain as a Mini Program business domain in WeChat MP backend.
3. Update `productionUrl` in `miniprogram/config.js`.
4. Set `useProduction: true`.
5. Re-enable URL check in WeChat Developer Tools / project config if needed.

## WeChat Bridge

The page listens for H5 messages. A message like this can trigger `wx.login`:

```js
wx.miniProgram.postMessage({
  data: { type: "memorygarden:wechat-login" },
});
```

The current bridge stores the login code locally as:

```text
memorygarden:wechat-login-code
```

For production, send the code to your backend and exchange it for `openid` / `session_key`.
