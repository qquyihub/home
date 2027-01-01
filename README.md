# UyiHub Home

基于 Vue 3 + Vite 的个人主页与信息聚合门户，包含主页面、探索面板、Memos 动态、天气、站点连通性检测和可选音乐解析服务。

![主页效果：壁纸背景 + 毛玻璃卡片](./docs/preview.webp)

已收录的站点：

- 博客 / 资源站等链接都在 `src/config.js` 里的 `siteLinks`，换成你自己的即可

## 功能

- 载入动画、极光渐变背景（随昼夜时段自动变色，支持自定义背景图）
- 按时段问候语、打字机轮换标语（超长自动滚动、光标跟随闪烁）
- 一言（Hitokoto API，失败自动兜底本地语句，点击卡片即可换一句）
- 实时时钟与日期（农历 + 节日倒数）
- 实时天气长卡（uapis 聚合接口：免 Key、自动定位到县级、湿度/体感/AQI、未来几天高低温双曲线，可固定城市）
- 网站列表（一行 3 个紧凑卡片，在 config.js 里加站点自动扩展）
- 公告卡（内容来自 **Memos** 公开动态：置顶优先、相对时间、图片标识，标题与展示条数可配置，卡头含 GitHub / 邮箱等社交图标）
- 二级「探索更多」面板（点击左上角 Logo 进入）：
  - 每日新闻（60s API，自动更新）
  - 多平台热榜（微博/B站/V2EX/IT之家/知乎/掘金等，平台与顺序可配置）
  - 音乐播放器（网易云歌单，多源自动切换 + 断链自愈 + 歌词同步，填歌单 ID 启用）
  - Epic 限免（两款游戏完整展示）
  - 程序员历史上的今天
  - 网络连通性检测（浏览器直连探测并显示耗时；跨域站点无法读取 HTTP 状态码）
  - GitHub 数据卡（可选）
- 页脚建站运行天数
- 自定义圆点光标 + 移动/点击涟漪、卡片悬停 3D 倾斜 + 光泽动效（手感对齐 FluentPlayer 封面）
- 移动端自适应、暗色玻璃拟态风格；所有卡片均可在 config.js 中开关与排序

## 部署

### 平台托管部署（推荐）

前端静态页面可部署至 Vercel、Netlify、Cloudflare Pages 或 EdgeOne。仓库中的 `api/` 洛雪音乐解析后端使用 Node.js Serverless Functions，按当前实现仅适用于 Vercel；Cloudflare Pages / EdgeOne 的 `functions/` 目录只提供网易云搜索、专辑和歌曲信息代理，并不等同于 `/api/url` 音源解析服务。

框架预设：`Vite`

根目录：`./`

输出目录：`dist`

构建命令：`npm run build`

安装命令：`npm install`

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/qquyihub/home&project-name=uyihub-home&repository-name=home)

> 想绑定自己的域名（如 `home.example.com`）：在 Vercel 项目设置 → **Domains** 中添加，按提示到域名 DNS 处加一条 CNAME 记录指向 `cname.vercel-dns.com` 即可。

### 本地开发部署

1. **克隆仓库：**

   **建议先 Fork [qquyihub/home](https://github.com/qquyihub/home/fork) 到自己的账号，再克隆自己的仓库。**

   ```bash
   git clone https://github.com/你的用户名/home.git
   cd home
   ```

2. **安装依赖：**

   ```bash
   npm install
   ```

3. **自定义配置：**

   - 编辑 `src/config.js` 自定义站点设置（站点信息、卡片开关、面板排列、监控站点等）

4. **启动开发服务器：**

   ```bash
   npm run dev
   ```

   页面将在 `http://localhost:5173` 可用，修改配置实时热更新。

## 自定义

### 基本信息（最重要）

所有个性化内容集中在 **`src/config.js`**，修改后提交推送即可自动重新部署：

| 配置项 | 说明 |
| --- | --- |
| `siteConfig.siteName` | 左上角站点名称 |
| `siteConfig.logo` | Logo 图标：留空用内置「Z」徽章；填图片路径/URL 替换（载入页、左上角、favicon 同步生效） |
| `siteConfig.greet` | 问候语大标题 |
| `siteConfig.desc` | 一句话介绍（打字机轮换的第一句） |
| `siteConfig.motto` | 打字机轮换标语数组，只留一项则固定显示 |
| `siteConfig.siteStart` | 建站日期，页脚据此显示「已运行 N 天」 |
| `siteConfig.author` | 页脚版权署名 |
| `siteConfig.clickEffect` | 自定义光标 + 涟漪特效开关 |
| `siteConfig.weatherCity` | 天气城市 adcode，留空 = 自动定位 |
| `siteConfig.announcement` | 公告卡配置：`title` 卡片名称（如「公告」「动态」）、`apiUrl` Memos 实例地址、`parent` 只显示某用户（如 `users/yourname`，留空显示全部公开动态）、`limit` 展示条数 |
| `siteConfig.homeCards` | 主页各卡片开关（greet / announce / hitokoto / clock / weather / siteLinks），`false` 隐藏 |
| `siteConfig.panelCards` | 二级面板卡片排列：数组顺序 = 排列顺序，删掉某项 = 隐藏该卡 |
| `siteConfig.githubUser` | GitHub 卡的用户名（需把 `github` 加入 `panelCards` 才显示） |
| `siteConfig.musicPlaylist` | 音乐卡网易云歌单 ID（需把 `music` 加入 `panelCards` 才显示） |
| `siteConfig.hotPlatforms` | 热榜平台与顺序（weibo / bilibili / v2ex / ithome / hellogithub / zhihu / juejin / sspai 等） |
| `siteConfig.siteMonitors` | 站点监控卡的目标站点列表（`{ name, url }`，需把 `monitor` 加入 `panelCards`） |
| `socialLinks` | 「公告」卡头里的社交图标（GitHub / 邮箱等，**记得改成自己的**） |
| `siteLinks` | 网站列表卡片 |

社交图标 `icon` 可选：`github` / `mail` / `bilibili` / `telegram` / `qq` / `rss`
网站图标 `icon` 可选：`blog` / `cloud` / `music` / `video` / `code` / `star`

### 音乐播放器

填入网易云歌单 ID（歌单页地址栏 `playlist?id=xxx`）即可启用。播放器特性：

- 多 Meting 源并发竞速拉取歌单，单源故障无感
- 每首歌自动在多个源之间探测可用播放链接，断链/过期自愈
- 全部源失败自动跳下一首，红字提示不打哑巴尬
- 歌单本地缓存 6 小时，进面板秒开；预载但不自动出声，点击播放才响
- 歌词同步滚动居中，点歌词行跳转进度
- 可选启用**洛雪音源解析**（serverless 函数，见下），默认走公共 Meting

#### 可选：洛雪音源解析（Vercel Serverless，默认不启用）

公共 Meting 接口对 VIP / 版权受限曲目拿不到可播放直链。本仓库自带一份 **serverless 版的洛雪音源解析**
（`api/` + `lib/`，跟主页一起部署在 Vercel），把洛雪（LX Music）自定义音源脚本跑在函数里：

- 前端调**同源**的 `/api/url`：不需要额外域名、证书、CORS 配置，也不用再维护一台服务器；
- 服务端用 Node 原生 `vm` 跑脚本（脚本本来就是 JS，连垫片都不用），
  多音源按成绩分波对冲、赢家一出即掐断其余、直链探活、连续失败熔断；
- 直链缓存放在 CDN 边缘（`s-maxage=900`），**命中缓存的请求根本不进函数**，不消耗调用次数；
- 解析不到时自动降级回 Meting，所以**开着也不影响原来能用的情况**。

**默认是关的**——`config.js` 里 `musicSource` 默认 `"meting"`，要启用改成 `"proxy"`：

```js
musicSource: "meting", // 默认：只走公共 Meting 接口
// musicSource: "proxy", // 启用自带的 Vercel Serverless 解析
musicQuality: "320k",   // 128k / 320k / flac / flac24bit
```

本地音源脚本放入 [`sources/`](sources/README.md)，部署时由根目录 `vercel.json` 的 `includeFiles` 打包。也可通过 `SOURCE_URLS` 从远端加载脚本，但脚本会在各 Serverless 实例冷启动时执行，更新不保证立即同步。

部署到 Vercel 后，访问 `https://你的域名/api/health` 可查看健康检查函数实例加载的音源状态。注意 `/api/health` 与 `/api/url` 是独立函数，实例状态和运行统计不共享。

> 安全提醒：音源脚本会在服务端执行，只能使用自己审查并信任的脚本。Node.js `vm` 不是安全沙箱；不要把远程脚本地址当作安全隔离机制。

### 公告卡（Memos 动态）

公告卡直接读取 Memos 的公开动态，展示效果与 [Firefly](https://github.com/CuteLeaf/Firefly) 的「动态」一致：
置顶优先、其余按发布时间从新到旧，显示相对时间、置顶标签与「含图片」标识，点任意一条可跳到 Memos 原文。

在 `src/config.js` 里配置：

```js
announcement: {
  title: "公告",                          // 卡片名称，可改成「动态」「说说」等
  apiUrl: "https://memos.example.com",    // 你的 Memos 实例地址（不带结尾斜杠）
  parent: "",                             // 只显示某用户，如 "users/yourname"；留空显示全部公开动态
  limit: 3,                               // 卡片最多展示几条
},
```

字段命名与 [Firefly 的动态配置](https://github.com/CuteLeaf/Firefly)（`apiUrl` / `parent`）保持一致。

Memos 端需注意两点：

1. 动态可见性设为 **公开（PUBLIC）**——公告卡由访客浏览器直接请求 Memos API，未登录状态只能读到公开动态；
2. 允许跨域（CORS）：在 Memos 服务端或反向代理放行前端域名（返回 `Access-Control-Allow-Origin`）。

公告数据在浏览器本地缓存 10 分钟；Memos 更新后，访客刷新页面时最多 10 分钟拉取到最新内容。
点击卡片右下角的「查看全部 →」可直接进入 Memos 站点。

### 站点监控卡

`siteMonitors` 里列出你的站点，卡片每 60 秒从访客浏览器发起连通性探测并显示响应耗时。跨域目标采用 `no-cors` 请求，浏览器拿不到 HTTP 状态码，因此“可连接”只表示请求在网络层完成，不等于目标返回 HTTP 2xx 或业务健康。需要准确状态码时，应使用目标站点的健康检查 API 或受控服务端探针。

### 自定义背景

三种方式（`src/config.js` 的 `bgApi`）：

1. **默认**：留空使用动态极光渐变背景
2. **静态图**：把图片命名为 `background.jpg` 放到 `public/images/` 即自动生效（无需改配置，会自动压暗保证文字可读）
3. **随机壁纸 API**：`bgApi` 填接口地址，每次打开页面随机换一张，加载完成后淡入、失败自动回退极光渐变。已实测可用的接口：
   - `https://bing.liushen.fun/api/random?redirect=true`（必应每日壁纸，当前启用）
   - `https://www.dmoe.cc/random.php`、`https://t.alcy.cc/ycy`、`https://api.paugram.com/wall/`（二次元随机）

### 实时天气（可选）

默认使用 [uapis.cn](https://uapis.cn) 聚合天气接口，**无需申请任何 Key**：优先用浏览器定位获取访客精确位置（可精确到区县，需访客授权），拒绝授权或定位失败时自动回退按 IP 定位，显示实况温度、湿度、体感、风向风力、AQI 和未来几天高低温曲线，数据本地缓存 30 分钟。

想固定显示某个城市（不随访客位置变化）：在 `src/config.js` 里把 `weatherCity` 填为该城市的 adcode（[行政区划代码表](https://lbs.amap.com/api/webservice/download)），如 `"410100"` 郑州。

接口不可用时天气卡自动隐藏，其余功能不受影响。

### 浏览器图标

替换 `public/loge.webp` 或 `public/favicon.svg`，并在 `src/config.js` 的 `siteConfig.logo` 中设置主 Logo 路径。页面加载后会同步浏览器 favicon。

## 性能

一个页面里同时有十几张毛玻璃卡片、一张全屏壁纸和一个 410 行的歌单，**GPU 是这个项目最需要盯的资源**。下面是实测确认过的结论（GTX 1650 / 1920×1080，同机空白页底噪约 38%），改动前请先看一眼，避免把已经踩平的坑再踩回去：

- **整屏 `mix-blend-mode` 极贵**。背景那层 5% 的颗粒纹理用了 `overlay` 混合，独占约 8 个 GPU 点——整屏混合层会被逐帧重算，哪怕下面什么都没变。改成普通低透明度叠加后，一级界面 GPU 从 49% 降到 41%。
- **模糊本身不贵，"模糊的背景会变"才贵**。静态壁纸上的 `backdrop-filter`、乃至全屏 44px 模糊叠呼吸动画都几乎不花 GPU（一次栅格化后只剩缩放纹理）；但如果面板背景压在**还在更新**的主页上（时钟每秒、打字机每 35–90ms 改字），整屏模糊就会逐帧重算——二级面板打开时 GPU 从 49% 飙到 73%，根因就在这里。
- **不要在带毛玻璃的容器上做 `opacity` 动画**。Chromium 在透明度动画期间会暂停 `backdrop-filter` 渲染，卡片会"先透底、模糊后到"；进场/退场只能用 `transform`。
- **面板本体不要做位移动画**。面板自带壁纸层，本体一动背景就整块跟着平移。现在是面板静止、背景不透明（复用同一张壁纸 `--bg-src`），只有卡片错峰浮起。
- **长列表要渐进上屏**。410 行歌单一次性渲染 ≈ 5300 个节点、约 100ms 主线程长任务；改成首屏 24 行 + 空闲时间补齐，配合行上 `content-visibility: auto`。注意 `contain-intrinsic-size` 量的是**内容盒**（不含 padding），填成行高会让 `offsetTop` 累积漂移、自动定位偏出上百像素。
- **长文本必须给 `min-width: 0`**。只写 `text-overflow: ellipsis` 不够，外层 flex/grid 链路上任何一环不能收缩，省略号就不生效（典型：`justify-self: start` 让宽度走 fit-content，而下限仍是 nowrap 文本的 min-content）。

## 目录结构

```
zlion-homepage/
├── docs/
│   └── preview.webp         # README 用的效果图（不进构建产物）
├── public/
│   ├── favicon.svg          # 网站图标
│   └── images/              # 放 background.jpg 可自定义背景
├── api/                     # Vercel 函数（音乐直链解析 / 健康检查）
├── functions/               # Cloudflare Pages / EdgeOne 函数（网易云接口代理）
├── lib/                     # 共享函数逻辑（洛雪音源解析核心等）
├── src/
│   ├── config.js            # ★ 所有个性化配置（卡片开关/排序也在这里）
│   ├── App.vue              # 页面布局
│   ├── style.css            # 全局样式（颜色变量等）
│   └── components/          # 各功能组件
└── vite.config.js
```

## 致谢

- 布局与功能灵感来自 [imsyy/home](https://github.com/imsyy/home)（MIT License）
- **音乐播放器实现参考 [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly) 项目的 MusicManager**（多源降级、链接自愈等核心逻辑照搬自该项目的优秀设计，特此致谢）
- **公告卡参考 [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly) 的动态（Memos）实现**（置顶同步、时间排序与图片识别等，特此致谢）
- 图标基于 [Lucide](https://lucide.dev/)（ISC License）
- 一言 API：[hitokoto.cn](https://hitokoto.cn/)；今日诗词：[jinrishici.com](https://www.jinrishici.com/)
- 天气 / 热榜 / 新闻等数据接口：[uapis.cn](https://uapis.cn/)、[60s API](https://github.com/vikiboss/60s)
- 若AI参考了您的代码，在此一并致谢。

## 说明
- 整体项目均为vibe coding实现，若侵犯了您的权益请联系我删除。


## 项目检查

本仓库使用 Node.js 内置测试运行器，无需额外测试依赖：

```bash
npm test
npm run build
```

合并代码前建议两项都通过。Vercel 部署时，根目录 `vercel.json` 会将 `sources/**` 一并打包进 API 函数，避免运行时读取音源目录时报文件不存在。
