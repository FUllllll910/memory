# 记忆花园 · Memory Garden

**把一张票根、一张拍立得，种成花园里的一朵花。**

记忆花园是一款收藏纸质纪念物和照片的个人项目。用户可以拍摄或导入票根、拍立得和旅行照片，裁剪并增强画面，补上标题、标签和回忆，再把它保存到自己的花园。想找回某一天时，可以沿着时光藤蔓按日期翻阅。

**[查看项目演示视频（MP4，约 74 MB）](https://github.com/FUllllll910/memory/releases/download/project-demo/MemoryGarden.mp4)** · **[体验网页版](https://www.memorygarden.com.cn/)**

微信小程序版本已提交审核。上方链接可用于查看项目演示。

## 核心体验

| 功能 | 体验 |
| --- | --- |
| 采集与扫描 | 用相机或相册导入图片，拖动裁剪框保留想收藏的区域，再增强文字、图案和色彩。 |
| AI 辅助整理 | 根据扫描件给出类型、标题、标签和回忆文案建议。用户可以逐项采纳、修改，也可以直接手动填写。 |
| 手账编辑 | 添加贴纸、标签和画笔标记，支持橡皮擦、撤销与再次编辑。 |
| 花园与时光藤蔓 | 每份扫描件对应一朵花。可以在花园里拖动和缩放，也可以在藤蔓上按日期查找。 |
| 数据管理 | 收藏保存在当前设备，支持 JSON 备份导出和清除本地数据。 |

## AI 整理如何工作

在扫描预览中主动点击 **Analyze** 后，前端调用 Vercel 的 `/api/organize-memory`。配置视觉模型时，服务端会将压缩后的扫描图发给模型，返回类型、标题、标签和回忆文案等结构化建议。云端不可用时，页面会使用基于文件名、图片比例和已有输入的本地建议。

AI 建议需要用户采纳，最后点击 **Plant this flower** 才会保存。模型密钥由服务端读取。

## 技术实现

| 层级 | 实现 |
| --- | --- |
| 前端 | React、TypeScript、Vite、Tailwind CSS、Motion |
| 图像处理 | Canvas 裁剪与增强，支持画笔、橡皮擦和贴纸叠加 |
| 微信小程序 | `miniprogram/` 通过 WebView 加载同一套网页界面 |
| AI 服务 | Vercel Functions 调用兼容 Chat Completions 的模型接口 |

## 本地运行

```bash
npm ci
npm run dev
```

打开终端显示的 Vite 地址即可体验。普通 Vite 开发服务使用本地整理建议。要运行云端 AI 接口，请在 Vercel 服务端配置 `AI_API_KEY`、`AI_BASE_URL`、`AI_MODEL`，视觉模式使用 `AI_INPUT_MODE=vision`。变量示例见 [`.env.example`](.env.example)。

原始界面设计见 [Figma 文件](https://www.figma.com/design/PvFRbJR7XXvaqZ6NHh7ayX/%E8%AE%B0%E5%BF%86%E8%8A%B1%E5%9B%AD-App-%E8%AE%BE%E8%AE%A1--Copy-)。
