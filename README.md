<div align="center">

<h1 align="center">Beam · 闪传</h1>

<p align="center">
  <strong>把文字、文件和图片，咻地发到另一台设备。</strong><br>
  A free, serverless transfer box running on Cloudflare's edge.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Cloudflare-Workers-f6821f?logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
  <img src="https://img.shields.io/badge/storage-KV-3b6ef5" alt="KV storage">
  <img src="https://img.shields.io/badge/price-free-2ea44f" alt="Free tier">
  <img src="https://img.shields.io/badge/deploy-one%20click-6f42c1" alt="One-click deploy">
</p>

<p align="center">
  <a href="#中文">中文</a> · <a href="#english">English</a>
</p>

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bbroot/beam)

</div>

---

## 中文

### 为什么是 Beam

Beam 是一个跑在 Cloudflare 边缘的**免费传输盒子**。打开一个网址，把文字、文件或图片生成 6 位短码，另一台设备输入短码即可取走。信任的网络免密收发，外部访问可加一道提取码；自带管理后台，随时查看和清理。

无需安装 App、无需注册账号、无需自己的服务器。数据只存放在你自己的 Cloudflare KV 命名空间里。

### 核心能力

| 能力 | 说明 |
| --- | --- |
| 多格式互传 | 文字、文件、图片，一个页面全部搞定 |
| 6 位短码 | 去掉易混淆字符，手抄、口述、粘贴都方便 |
| 本地免密 | 信任 IP 直接收发，零摩擦 |
| 外部提取码 | 非信任网络必须输入访问码，支持链接带码 |
| 管理后台 | `/admin` 全量查看、单条删除、一键清空 |
| 过期自毁 | 1 小时 / 1 天 / 7 天 / 30 天 / 永久，到期自动清除 |
| 免费部署 | Cloudflare Workers + KV 免费额度即可运行 |

### 适用场景

- **跨设备剪贴板**：手机上复制一段文字，电脑上输入短码取走。
- **临时传文件**：不想登录网盘、不想装 App，发个短码就行。
- **外部协作分享**：给非本地同事一个带提取码的链接，到期自动失效。
- **个人自动化**：用 API 把内容投递到自己的设备，脚本里直接调用。

---

### 快速开始

#### 方式 A：一键部署（推荐）

点击页面顶部的 **Deploy to Cloudflare** 按钮 → 登录并授权 Cloudflare → 创建或选择 KV 命名空间并绑定到 `BEAM_KV` → 填写下方变量 → 部署。

> **务必设置 `ACCESS_CODE` 和 `ADMIN_PASSWORD`**：仓库里默认是空值，意味着完全公开且后台不可用。

#### 方式 B：命令行部署

前置条件：Node.js 18+、Cloudflare 账号、Git。

```bash
git clone https://github.com/bbroot/beam.git
cd beam

npm install                                  # 安装依赖
npx wrangler login                           # 登录 Cloudflare
npx wrangler kv namespace create BEAM_KV     # 创建 KV，记下输出的 id
```

把 id 填进 `wrangler.toml` 的 `[[kv_namespaces]]`，并设置 `ACCESS_CODE` / `ADMIN_PASSWORD` / `TRUSTED_IPS`。

```bash
npm run dev       # 本地调试，可选
npm run deploy    # 部署到 Cloudflare
npm run tail      # 查看实时日志
```

部署后终端会输出 Worker 地址，例如 `https://beam.<你的账号>.workers.dev`，这就是所有设备共用的网址。

---

### 配置说明（`wrangler.toml` 的 `[vars]`）

| 变量 | 含义 |
| --- | --- |
| `ACCESS_CODE` | 外部设备访问所需的提取码。默认空 = 完全公开，部署时请务必设置。 |
| `ADMIN_PASSWORD` | 管理后台 `/admin` 的登录密码。默认空 = 后台不可用，部署时请务必设置强密码。 |
| `TRUSTED_IPS` | 免提取码的 IP 列表，逗号分隔，支持 IPv4 与 CIDR，如 `"27.1.2.3, 192.168.1.0/24"`。留空 = 所有设备都要提取码。 |
| `DEFAULT_TTL` | 默认有效期（秒），`604800` = 7 天；`0` = 永久。 |
| `MAX_FILE_SIZE` | 单文件大小上限（字节），默认 `8388608`（8MB）。KV 单值上限 25MB，base64 会放大约 1/3。 |
| `BEAM_KV` | KV 命名空间绑定名，需替换 `wrangler.toml` 中的占位 id。 |

#### 如何拿到“本地”的公网 IP

Cloudflare 看到的是设备的**公网出口 IP**。打开部署后的网址，页脚会显示「当前 IP」，把它加入 `TRUSTED_IPS` 即可。

- 家里多台设备通常共享同一公网 IP，填进去即可全部免密。
- 公网 IP 会变（动态 IP），变化后需更新 `TRUSTED_IPS` 并重新部署；也可填 CIDR 段（范围更大，安全性略低）。
- 想彻底关闭免密：`TRUSTED_IPS` 留空。
- 想完全公开：`ACCESS_CODE` 留空。

> 因为 Worker 运行在 Cloudflare 边缘，局域网设备也是通过该公网地址访问，所以“本地”指你的公网出口 IP 在信任列表里，而非传统意义的局域网直连。

---

### 使用方式

**发送**：打开网址 → 「发送」→ 选文字 / 文件 / 图片 → 生成分享码 → 把短码或链接发给另一台设备。

**提取**：另一台设备打开网址 → 「提取」→ 输入短码 → 查看 / 复制 / 下载。外部网络会先弹出提取码输入框。

**最近分享**：本地信任设备可看到最近列表，支持一键提取或删除。

**管理后台**：访问 `/admin`，输入管理员密码登录。可查看**全部**分享（不受信任 IP 限制），支持单条删除、查看文字内容、打开 / 下载文件以及「清空全部」。后台凭据使用 `HttpOnly` Cookie，不会暴露给页面脚本。

**带码链接**：`https://你的域名/?c=ABC123` 打开后会自动提取；也可追加 `&k=提取码`，例如 `.../?c=ABC123&k=你的提取码`。

**有效期**：发送时可选 1 小时 / 1 天 / 7 天 / 30 天 / 永久，过期后 KV 记录自动删除。

### API 速查

| 路径 | 用途 |
| --- | --- |
| `GET /` | Web 界面 |
| `GET /api/config` | 当前网络的鉴权状态、IP、上传限制 |
| `POST /api/create` | 创建分享，返回短码 |
| `GET /api/get/:code` | 读取分享内容与元数据 |
| `GET /d/:code` | 下载原始内容（`?inline=1` 内联显示，`?k=提取码`） |
| `GET /api/list` | 最近分享（仅信任 IP） |
| `POST /api/delete/:code` | 删除分享 |
| `GET /admin` | 管理后台页面 |
| `POST /admin/login` | 管理员登录，设置 `beam_admin` Cookie |
| `GET /admin/api/list` | 后台全量列表（需管理员登录） |
| `GET /admin/api/get/:code` | 后台读取分享内容（需管理员登录） |
| `GET /admin/d/:code` | 后台下载原始内容（需管理员登录） |
| `POST /admin/api/delete/:code` | 后台删除单条（需管理员登录） |
| `POST /admin/api/clear` | 后台清空全部（需管理员登录） |

普通 API 接受 `X-Access-Code` 请求头、`beam_code` Cookie 或 `?k=` 查询参数；后台接口使用 `X-Admin-Token` 请求头或 `beam_admin` Cookie。

### 额度与限制

- Cloudflare KV 免费额度：1 GB 存储，每日 1,000 次写、10,000 次读、1,000 次列表操作（以官方当前说明为准）。
- 文件受 KV 单值 25MB 限制，本项目默认限制 8MB。
- 短码 6 位，使用去除易混淆字符的 32 字符集，碰撞概率极低，创建时会检测并重试。

> 适合个人与小团队日常互传。超大量文件建议改用 Cloudflare R2（免费 10GB）并对接 Worker，本项目未引入以避免额外配置。

---

## English

### Why Beam

Beam is a **free transfer box** running on Cloudflare's edge. Open one URL, turn text, files, or images into a 6-character code, and pick them up on another device. Trusted networks send and receive without friction; external visitors need an access code. A built-in admin panel keeps everything under control.

No app to install, no account to create, no server to maintain. Your data lives only in your own Cloudflare KV namespace.

### Key features

| Feature | Details |
| --- | --- |
| Multiple formats | Text, files, and images in one page |
| 6-character codes | Ambiguous characters removed — easy to type, read aloud, or paste |
| Local passwordless | Trusted IPs transfer instantly |
| Access code | External networks must provide a code; codes can travel in links |
| Admin panel | `/admin` full listing, per-item delete, clear all |
| Auto-expiry | 1 hour / 1 day / 7 days / 30 days / forever, then self-destruct |
| Free deployment | Runs on the Cloudflare Workers + KV free tier |

### Use cases

- **Cross-device clipboard**: copy on your phone, paste on your laptop with a short code.
- **One-off file transfer**: no cloud drive login, no app — just share a code.
- **External sharing**: give collaborators a link with an access code that expires automatically.
- **Personal automation**: post content from a script and pick it up on any device via the API.

---

### Quick start

#### Option A: One-click deploy (recommended)

Click the **Deploy to Cloudflare** button above → sign in and authorize Cloudflare → create or pick a KV namespace and bind it to `BEAM_KV` → fill in the variables below → deploy.

> **Set `ACCESS_CODE` and `ADMIN_PASSWORD`**: both are empty in the repo by default, which means fully public access and a disabled admin panel.

#### Option B: Command line

Requirements: Node.js 18+, a Cloudflare account, and Git.

```bash
git clone https://github.com/bbroot/beam.git
cd beam

npm install                                  # install dependencies
npx wrangler login                           # log in to Cloudflare
npx wrangler kv namespace create BEAM_KV     # create KV; copy the printed id
```

Put the id into `[[kv_namespaces]]` in `wrangler.toml`, then set `ACCESS_CODE` / `ADMIN_PASSWORD` / `TRUSTED_IPS`.

```bash
npm run dev       # optional local preview
npm run deploy    # deploy to Cloudflare
npm run tail      # stream live logs
```

After deployment the CLI prints your Worker URL, e.g. `https://beam.<your-account>.workers.dev`. That single URL serves every device.

---

### Configuration (`[vars]` in `wrangler.toml`)

| Variable | Meaning |
| --- | --- |
| `ACCESS_CODE` | Code required from external devices. Empty by default = fully public; set it when deploying. |
| `ADMIN_PASSWORD` | Password for `/admin`. Empty by default = admin disabled; set a strong one when deploying. |
| `TRUSTED_IPS` | Comma-separated IPs exempt from the access code, IPv4 and CIDR supported, e.g. `"27.1.2.3, 192.168.1.0/24"`. Empty = every device needs the code. |
| `DEFAULT_TTL` | Default lifetime in seconds; `604800` = 7 days, `0` = forever. |
| `MAX_FILE_SIZE` | Upload cap in bytes, `8388608` (8MB) by default. KV value limit is 25MB and base64 adds ~1/3. |
| `BEAM_KV` | KV binding name; replace the placeholder id in `wrangler.toml`. |

#### Finding your "local" public IP

Cloudflare sees your device's **public egress IP**. Open the deployed URL — the footer shows the current IP — and add it to `TRUSTED_IPS`.

- Devices at home usually share one public IP; add it once to make them all passwordless.
- Dynamic IPs change. Update `TRUSTED_IPS` and redeploy, or use a CIDR range (broader, slightly less secure).
- To disable passwordless access: leave `TRUSTED_IPS` empty.
- To make everything public: leave `ACCESS_CODE` empty.

> Because the Worker runs at Cloudflare's edge, LAN devices also arrive through that public address. "Local" therefore means your public egress IP is trusted, not classic LAN peer-to-peer.

---

### How to use

**Send**: open the URL → **Send** → choose text / file / image → generate a code → share the code or link.

**Retrieve**: on another device open the URL → **Retrieve** → enter the code → view / copy / download. External networks are prompted for the access code first.

**Recent**: trusted local devices see recent shares with one-click retrieve or delete.

**Admin panel**: visit `/admin` and sign in with the admin password. See **all** shares regardless of trusted IP, delete individually, view text, open / download files, or clear everything. Admin credentials use an `HttpOnly` cookie and are never exposed to page scripts.

**Link with code**: `https://your-domain/?c=ABC123` auto-retrieves on open; append `&k=access-code`, e.g. `.../?c=ABC123&k=your-code`.

**Lifetime**: choose 1 hour / 1 day / 7 days / 30 days / forever when sending. Expired records are removed from KV automatically.

### API reference

| Path | Purpose |
| --- | --- |
| `GET /` | Web UI |
| `GET /api/config` | Auth state, IP, and upload limits for the current network |
| `POST /api/create` | Create a share and return its code |
| `GET /api/get/:code` | Read share content and metadata |
| `GET /d/:code` | Download raw content (`?inline=1` inline, `?k=access-code`) |
| `GET /api/list` | Recent shares (trusted IPs only) |
| `POST /api/delete/:code` | Delete one share |
| `GET /admin` | Admin panel page |
| `POST /admin/login` | Admin login, sets the `beam_admin` cookie |
| `GET /admin/api/list` | Full admin listing (login required) |
| `GET /admin/api/get/:code` | Admin read (login required) |
| `GET /admin/d/:code` | Admin raw download (login required) |
| `POST /admin/api/delete/:code` | Admin delete one (login required) |
| `POST /admin/api/clear` | Admin clear all (login required) |

Regular APIs accept the `X-Access-Code` header, `beam_code` cookie, or `?k=` query parameter. Admin APIs use the `X-Admin-Token` header or `beam_admin` cookie.

### Limits

- Cloudflare KV free tier: 1 GB storage, 1,000 writes / 10,000 reads / 1,000 list operations per day (check current official limits).
- Files are capped by KV's 25MB value limit; this project defaults to 8MB.
- Codes are 6 characters from a 32-character alphabet with ambiguous glyphs removed; collisions are checked and retried on creation.

> Ideal for personal and small-team transfers. For very large files, consider adding Cloudflare R2 (10GB free) to the Worker — intentionally not included here to keep setup minimal.
