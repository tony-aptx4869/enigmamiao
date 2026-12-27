# 恩格玛喵 · Enigma Meow

**汉语** | [English](README.md) | [正體漢語](README_zh-TW.md) | [Deutsch](README_de.md)

浏览器里的恩格玛机。完整模拟 Enigma I（M3）与 Kriegsmarine M4 的加解密机制，支持英文、德文两种报文，六种界面语言，浅色 / 深色主题，并内置一台可拖动旋转、转子随按键转动的 3D 恩格玛机。

纯静态站点，无后端、无账号、无网络请求；同一份构建产物可部署到 Vercel、Netlify 与 GitHub Pages。

- 方案与设计记录：工作空间根目录 `docs/plan.md`（不随本仓库分发）
- 版权：Tony Chang（<https://github.com/tony-aptx4869>）· MIT

## 功能

- **机器**：M3 三转子（I–VIII 任选三枚、UKW-B / UKW-C）与 M4 四转子（希腊轮 Beta / Gamma、薄型 UKW-B / UKW-C）
  - 缺口位、双步进、环设置、起始位置全部按原机规则；VI–VIII 为 Z、M 双缺口
  - 接线板 0–13 对（物理上限），每个字母最多接一条线；输入实时校验并指出冲突字母
  - 接线板历史预设：`6 对 · 早期`、`10 对 · 标准` 一键随机生成合法配对
- **报文**：英文 / 德文两种起草规则；只加密 A–Z，空格、数字、标点原样透传且不驱动转子
  - 德文按历史惯例转写：`Ä→AE、Ö→OE、Ü→UE、ß→SS`（不可逆，界面有提示）
- **界面语言**：English、Deutsch、汉语、正體漢語、日本語、한국어；首次按浏览器语言自动选择，之后记住选择
- **外观**：跟随系统主题（实时响应切换），可手动固定浅色 / 深色；桌面、平板、手机均有专门布局
- **3D**：Three.js 程序化建模的整机模型（橡木箱、开盖铭牌、26 键 QWERTZ 键盘与灯板、转子窗与拇指轮、前面板插孔与随接线实时生成的彩线）
  - 拖动旋转（带角度与距离限制）、滚轮 / 双指缩放、一键重置视角
  - 按下的键下沉、对应灯亮起，转子随步进转动（`prefers-reduced-motion` 下改为直接跳变）
  - WebGL 不可用时回退为静态示意图，加解密功能不受影响
- **隐私**：全部计算在浏览器内完成，报文与设置只存在本机 `localStorage`

## 快速开始

需要 Node.js 22（或 20.19+）。

```bash
npm install
npm run dev        # 本地开发 http://localhost:5173
npm run build      # 类型检查 + 生成 dist/
npm run preview    # 预览生产构建 http://localhost:4173
```

## 测试

```bash
npm test           # Vitest 单元测试（全新克隆 127 个；生成压力样本后 140 个）
npm run test:e2e   # Playwright 端到端测试（27 个用例 × 各浏览器）
```

- **单元测试**覆盖：公开校验向量（`AAAAA→BDZGO`、环 BBB 下 `EWTYX`）、双步进、双缺口、环设置、M4 希腊轮不步进、M4 与 M3 等价性（Beta + B-thin ≡ B，Gamma + C-thin ≡ C）、对合性与「字母不加密成自身」、接线板校验与随机预设、德文起草、六语消息表完整性，以及与独立参考实现 py-enigma 对拍的 81 组固定向量（随仓库提交）和 1200 组随机压力向量（由 `tools/oracle/generate_stress.py` 生成，已 git 忽略；文件存在时自动多跑 13 个用例）。
- **端到端测试**覆盖：真实页面里的加解密、换位解密、M4 切换、接线板错误与预设、设置持久化、6 语切换、主题跟随系统、8 种视口无横向溢出，以及 3D 画布的拖动旋转 / 缩放 / 重置视角（逐像素比对）、减少动效、WebGL 不可用回退。

本机未下载 Playwright 浏览器时，可用系统已安装的 Chrome / Edge 跑 Chromium 套件；WebKit 套件需先执行 `npx playwright install webkit`：

```bash
PW_CHANNEL=chrome  npx playwright test --project=chromium
PW_CHANNEL=msedge npx playwright test --project=chromium
npx playwright test --project=webkit
```

## 部署

构建产物在 `dist/`，资源使用相对路径（`base: './'`），因此放在域名根目录或子路径下都能运行。

### Vercel

仓库已含 `vercel.json`（框架 Vite、`npm run build`、输出 `dist`、静态资源长缓存）。

1. 在 Vercel 导入本仓库，根目录保持默认；
2. Framework Preset 会自动识别为 Vite，直接 Deploy；或用 CLI：`npx vercel --prod`。

### Netlify

仓库已含 `netlify.toml`（`npm run build`、发布 `dist`、Node 22、静态资源长缓存）。

1. 在 Netlify 导入本仓库，构建设置会从 `netlify.toml` 读取；
2. 直接 Deploy；或用 CLI：`npx netlify deploy --prod`。

### GitHub Pages

仓库已含 `.github/workflows/deploy-pages.yml`：推送到 `main` 或手动触发后，在 Actions 里安装依赖、跑单元测试、构建，并发布 `dist/` 到 Pages。

1. 推送到 GitHub 的 `main` 分支；
2. 仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**；
3. 等待 “Deploy to GitHub Pages” 工作流完成，站点地址为 `https://<用户名>.github.io/<仓库名>/`。

## 历史说明

- **接线板数量**：机器本身有 26 个插孔，物理上限 13 对，随机器配发 12 根线（10 根在用 + 2 根备件）。条令上，德军 1930 年代前期通常只接 **6 根**，1936-10-01 起（另有资料记为 1939-01 起）改为 **10 根** 为标准。因此本应用允许 0–13 对任意合法组合，并提供 6 对 / 10 对随机预设；预设只生成合法的随机配对，不代表任何一天的真实密钥。
- **德文**：军用 Enigma 键盘只有 26 个字母。发报前由人工按当时规则把变音字母与 ß 改写为 `AE/OE/UE/SS`；解密端得到的是改写后的拼写。本应用把这一步显式做成「报文语言：德文」的起草步骤。
- **缺口与环设置**：缺口固定在字母环上，触发进位的是窗口字母（I–V 为 Q、E、V、J、Z；VI–VIII 为 Z、M），不随环设置改变；环设置只改变内部接线的偏移量。

## 目录结构

```
src/
  enigma/        纯函数引擎：接线表、转子步进、接线板、文本起草（含测试与对拍向量）
  i18n/          六语消息表、语言检测、翻译函数
  state/         设置模型、localStorage 读写
  three/         程序化 3D 场景与贴图生成
  ui/            React 组件（顶栏、3D 容器、报文台、转子仓、接线板）
  styles/        设计变量与响应式样式
e2e/             Playwright 端到端测试
tools/oracle/    开发期 py-enigma 向量生成脚本（不参与构建）
public/          静态资源（favicon）
```

## 浏览器支持

在 Chrome、Microsoft Edge 与 WebKit（Safari 内核）上通过全部端到端用例；无 WebGL 的环境自动使用静态回退图。主要目标为 Safari、Edge、Chrome 的近期版本以及 iOS / Android 移动版。

## 许可

[MIT](LICENSE) © 2026 Tony Chang
