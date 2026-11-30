<div align="center">

<h1 align="center">Beam · 闪传</h1>

<p align="center">
  <strong>一个码，多设备互传。纯外网访问，打开就能用。</strong><br>
  One code, all your devices. Cloudflare-only, zero setup.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Cloudflare-Workers-f6821f?logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
  <img src="https://img.shields.io/badge/storage-KV-3b6ef5" alt="KV storage">
  <img src="https://img.shields.io/badge/price-free-2ea44f" alt="Free tier">
  <img src="https://img.shields.io/badge/setup-zero-6f42c1" alt="Zero setup">
</p>

<p align="center">
  <a href="#中文">中文</a> · <a href="#english">English</a>
</p>

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bbroot/beam)

</div>

---

## 中文

### 为什么是 Beam

Beam 部署在 Cloudflare，只有一个网址。打开后在输入框写内容或附加文件，生成一个 **6 位分享码**；另一台设备打开同一个网址、输入这个码即可取走文字、图片或文件。

没有第二重提取码，不用切模式，也不用填服务地址。所有设备都通过同一个 Cloudflare 网址访问。

### 核心能力

| 能力 | 说明 |
| --- | --- |
| 单码互传 | 全程只有一个 6 位分享码 |
| 三合一输入 | 一个输入框 + 可选附件；不选附件即文字，选了自动识别图片/文件 |
| 纯外网访问 | 所有设备通过同一个 Cloudflare 网址访问 |
| 管理后台 | `/admin` 全量查看、单条删除、一键清空 |
| 过期自毁 | 1 小时 / 1 天 / 7 天 / 30 天 / 永久，到期自动清除 |
| 免费部署 | Cloudflare Workers + KV 免费额度即可运行 |

### 适用场景

- **跨设备互传**：手机、电脑、平板打开同一个网址，用一个码收发。
- **临时传文件**：不想登录网盘、不想装 App，发个码就行。
- **外部协作**：把网址和分享码发给对方，对方直接取件。
- **个人自动化**：用 API 把内容投递到自己的设备。

---

### 快速开始

#### 一键部署（全新仓库）

点击页面顶部的 **Deploy to Cloudflare** 按钮即可。

> 注意：按钮会在你的账号下**新建一个同名仓库**。如果你已经有自己的仓库，不要点按钮，用下面的「导入现有仓库」。

#### 导入现有仓库

Cloudflare Dashboard → Workers & Pages → Create application → GitHub/GitLab → **Import an existing Git repository** → 选中你的仓库 → 填好构建配置 → Save and Deploy。

#### 命令行部署

前置条件：Node.js 18+、Cloudflare 账号、Git。

```bash
git clone https://github.com/bbroot/beam.git
cd beam
npm install
npx wrangler login
npx wrangler kv namespace create BEAM_KV
```

把输出的 KV id 填进 `wrangler.toml` 的 `[[kv_namespaces]]`，把 `ADMIN_PASSWORD` 设为 Secret，然后：

```bash
npm run dev       # 本地预览
npm run deploy    # 部署到 Cloudflare
npm run tail      # 查看实时日志
```

### 配置说明（`wrangler.toml` 的 `[vars]`）

| 变量 | 含义 |
| --- | --- |
| `ADMIN_PASSWORD` | 管理后台 `/admin` 的登录密码，建议设为 Secret，不写进仓库。 |
| `TRUSTED_IPS` | 不能留空，默认 `127.0.0.1`。只控制「最近分享」列表的可见性，不影响取件。 |
| `DEFAULT_TTL` | 默认有效期（秒），`604800` = 7 天；`0` = 永久。 |
| `MAX_FILE_SIZE` | 单文件大小上限（字节），默认 `8388608`（8MB）。 |
| `BEAM_KV` | KV 命名空间绑定名，需替换占位 id。 |

### Cloudflare 后台构建配置

| 字段 | 填写 |
| --- | --- |
| Root directory | 留空（仓库根目录） |
| Build command | 留空 |
| Deploy command | `npx wrangler deploy` |

Workers Builds 会根据 `package-lock.json` 自动安装依赖。

---

### 使用方式

**发送**：在输入框写内容；要发图片或文件时附加可选文件（不选附件就是文字）→ 生成分享码 → 把链接或码发给另一台设备。

**提取**：另一台设备打开同一网址 → 输入分享码 → 查看 / 复制 / 下载。没有任何第二重密码。

**最近分享**：`TRUSTED_IPS` 中的设备可看到最近列表，支持一键提取或删除。

**管理后台**：访问 `/admin`，输入管理员密码，可查看全部分享、单条删除或一键清空。

**有效期**：发送时可选 1 小时 / 1 天 / 7 天 / 30 天 / 永久。

> 安全提示：任何拿到分享码的人都能取件，请只把码发给你信任的对象。

### API 速查

| 路径 | 用途 |
| --- | --- |
| `GET /` | Web 界面 |
| `GET /api/config` | 当前 IP、上传限制 |
| `POST /api/create` | 创建分享，返回 6 位分享码 |
| `GET /api/get/:code` | 凭唯一分享码读取内容 |
| `GET /d/:code` | 下载原始内容（`?inline=1` 内联显示） |
| `GET /api/list` | 最近分享（仅信任 IP） |
| `POST /api/delete/:code` | 删除分享 |
| `GET /admin` | 管理后台页面 |
| `POST /admin/login` | 管理员登录 |
| `GET /admin/api/list` | 后台全量列表 |
| `POST /admin/api/clear` | 后台清空全部 |

后台接口使用 `X-Admin-Token` 请求头或 `beam_admin` Cookie。

### 额度与限制

- KV 免费额度：1 GB 存储，每日 1,000 次写、10,000 次读（以官方说明为准）。
- 单文件默认上限 8MB，KV 单值上限 25MB。
- 分享码 6 位，创建时检测碰撞并重试。

---

## English

### Why Beam

Beam runs on Cloudflare and has a single URL. Open it, type content or attach a file, and get a **6-character share code**. Another device opens the same URL and enters the code to pick up text, images, or files.

No second access code, no mode switching, no service URLs to configure. Every device uses the same Cloudflare URL.

### Key features

| Feature | Details |
| --- | --- |
| Single code | Only one 6-character share code end to end |
| One composer | One text box plus an optional attachment; no attachment means text, otherwise image/file is detected automatically |
| Cloudflare-only | Every device uses the same public URL |
| Admin panel | `/admin` full listing, per-item delete, clear all |
| Auto-expiry | 1 hour / 1 day / 7 days / 30 days / forever |
| Free deployment | Runs on the Cloudflare Workers + KV free tier |

### Use cases

- **Cross-device transfer**: phones, laptops, and tablets open the same URL and share with one code.
- **One-off file transfer**: no cloud drive login, no app — just a code.
- **External collaboration**: send the URL plus the code to the recipient.
- **Personal automation**: post content from a script and pick it up on any device via the API.

---

### Quick start

#### One-click deploy (fresh repository)

Click **Deploy to Cloudflare** above.

> This button creates a **new repository with the same name** in your account. If you already have your own repository, do not use it — import the existing repo instead.

#### Import an existing repository

Cloudflare Dashboard → Workers & Pages → Create application → GitHub/GitLab → **Import an existing Git repository** → select your repo → configure builds → Save and Deploy.

#### Command line

Requirements: Node.js 18+, a Cloudflare account, and Git.

```bash
git clone https://github.com/bbroot/beam.git
cd beam
npm install
npx wrangler login
npx wrangler kv namespace create BEAM_KV
```

Put the KV id into `[[kv_namespaces]]` in `wrangler.toml`, set the `ADMIN_PASSWORD` secret, then:

```bash
npm run dev       # local preview
npm run deploy    # deploy to Cloudflare
npm run tail      # stream live logs
```

### Configuration (`[vars]` in `wrangler.toml`)

| Variable | Meaning |
| --- | --- |
| `ADMIN_PASSWORD` | Password for `/admin`; set it as a secret rather than committing it. |
| `TRUSTED_IPS` | Must not be empty; defaults to `127.0.0.1`. Only controls visibility of the "Recent" list, not retrieval. |
| `DEFAULT_TTL` | Default lifetime in seconds; `604800` = 7 days, `0` = forever. |
| `MAX_FILE_SIZE` | Upload cap in bytes, `8388608` (8MB) by default. |
| `BEAM_KV` | KV binding name; replace the placeholder id. |

### Cloudflare build settings

| Field | Value |
| --- | --- |
| Root directory | Leave blank (repository root) |
| Build command | Leave blank |
| Deploy command | `npx wrangler deploy` |

Workers Builds installs dependencies automatically from `package-lock.json`.

---

### How to use

**Send**: just type into the box; attach an optional file for images/files (no attachment means text) → generate a code → send the link or the 6-character code.

**Retrieve**: open the same URL on another device → enter the code → view / copy / download. There is no second password.

**Recent**: devices in `TRUSTED_IPS` see recent shares, ready to retrieve or delete.

**Admin panel**: visit `/admin` and sign in to see all shares, delete individually, or clear everything.

**Lifetime**: choose 1 hour / 1 day / 7 days / 30 days / forever when sending.

> Security note: anyone with the share code can retrieve the content. Only share the code with people/devices you trust.

### API reference

| Path | Purpose |
| --- | --- |
| `GET /` | Web UI |
| `GET /api/config` | Current IP and upload limits |
| `POST /api/create` | Create a share; returns the 6-character code |
| `GET /api/get/:code` | Read content with the single share code |
| `GET /d/:code` | Download raw content (`?inline=1` inline) |
| `GET /api/list` | Recent shares (trusted IPs only) |
| `POST /api/delete/:code` | Delete one share |
| `GET /admin` | Admin panel page |
| `POST /admin/login` | Admin login |
| `GET /admin/api/list` | Full admin listing |
| `POST /admin/api/clear` | Admin clear all |

Admin APIs use the `X-Admin-Token` header or `beam_admin` cookie.

### Limits

- KV free tier: 1 GB storage, 1,000 writes / 10,000 reads per day (check current official limits).
- Files default to an 8MB cap; KV value limit is 25MB.
- Share codes are 6 characters, checked for collisions on creation.
