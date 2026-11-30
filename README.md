<div align="center">

<h1 align="center">Beam · 闪传</h1>

<p align="center">
  <strong>同一局域网免密直连，外部访问自动生成 4 位提取码。</strong><br>
  A free transfer box with LAN-first sharing and per-share access codes on Cloudflare's edge.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Cloudflare-Workers-f6821f?logo=cloudflare&logoColor=white" alt="Cloudflare Workers">
  <img src="https://img.shields.io/badge/storage-KV-3b6ef5" alt="KV storage">
  <img src="https://img.shields.io/badge/price-free-2ea44f" alt="Free tier">
  <img src="https://img.shields.io/badge/LAN%20%2B%20WAN-6f42c1" alt="LAN and WAN">
</p>

<p align="center">
  <a href="#中文">中文</a> · <a href="#english">English</a>
</p>

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bbroot/beam)

</div>

---

## 中文

### 为什么是 Beam

Beam 把「局域网互传」和「外网分享」放进同一个界面。你在页面上切换模式：

- **本地分享**：走你自己机器上的局域网服务，同一 Wi-Fi 下的设备互传，**不需要提取码**。
- **外网分享**：走 Cloudflare Worker，每条分享**自动生成 4 位提取码**，外部设备必须输入才能取件。

无需安装 App、无需注册账号、无需自己的服务器（局域网模式只需在你机器上跑一条命令）。数据只存放在你自己的 KV 里。

### 核心能力

| 能力 | 说明 |
| --- | --- |
| 本地 / 外网自由切换 | 一个界面选择走局域网服务还是 Cloudflare，地址可配置并记住 |
| 自动提取码 | 每条分享随机生成 4 位数字码，创建后显示在结果里，也可放进链接 |
| 局域网免密 | 私有 IP（10.x / 172.16-31.x / 192.168.x / 127.0.0.1）自动信任 |
| 6 位分享码 | 去掉易混淆字符，手抄、口述、粘贴都方便 |
| 管理后台 | `/admin` 全量查看、查看提取码、单条删除、一键清空 |
| 过期自毁 | 1 小时 / 1 天 / 7 天 / 30 天 / 永久，到期自动清除 |
| 免费部署 | Cloudflare Workers + KV 免费额度即可运行 |

### 适用场景

- **家里/办公室互传**：同一局域网下手机、电脑、平板直接收发，零提取码。
- **跨网络分享**：在外网用 Cloudflare 模式，系统给每条分享生成 4 位提取码，安全交给别人。
- **临时传文件**：不想登录网盘、不想装 App，发个短码 + 提取码就行。
- **个人自动化**：用 API 把内容投递到自己的设备，脚本里直接调用。

---

### 快速开始

#### 云端部署（外网分享）

**方式 A：一键部署（推荐）**

点击页面顶部的 **Deploy to Cloudflare** 按钮 → 登录并授权 Cloudflare → 创建或选择 KV 命名空间并绑定到 `BEAM_KV` → 填写下方变量 → 部署。

> `ADMIN_PASSWORD` 默认是空值，意味着后台不可用；部署时请设置强密码。提取码不再需要全局配置，改为每条分享自动生成。

**方式 B：命令行部署**

前置条件：Node.js 18+、Cloudflare 账号、Git。

```bash
git clone https://github.com/bbroot/beam.git
cd beam

npm install                                  # 安装依赖
npx wrangler login                           # 登录 Cloudflare
npx wrangler kv namespace create BEAM_KV     # 创建 KV，记下输出的 id
```

把 id 填进 `wrangler.toml` 的 `[[kv_namespaces]]`，并设置 `ADMIN_PASSWORD`；`TRUSTED_IPS` 已填安全默认值 `127.0.0.1`，按需改成你的公网出口 IP。

```bash
npm run dev       # 本地调试
npm run deploy    # 部署到 Cloudflare
npm run tail      # 查看实时日志
```

#### 局域网模式（本地分享）

在**同一局域网内的一台常开机器**上运行：

```bash
npm run lan       # 监听 0.0.0.0:8787
```

终端会显示该机器的局域网 IP（例如 `192.168.1.10`）。同网段设备打开 `http://192.168.1.10:8787`，或在 Cloudflare 页面的「服务地址设置」里填入这个地址并切到「本地分享」。

> 局域网模式与云端模式使用**各自独立的 KV 数据**，不会自动同步。局域网分享只在本地服务上可取，外网分享只在 Cloudflare 上可取。

---

### 配置说明（`wrangler.toml` 的 `[vars]`）

| 变量 | 含义 |
| --- | --- |
| `ADMIN_PASSWORD` | 管理后台 `/admin` 的登录密码。默认空 = 后台不可用，请设置强密码。 |
| `TRUSTED_IPS` | 额外信任的公网 IP，逗号分隔，支持 IPv4/CIDR，如 `"27.1.2.3"`。**不能留空**，默认 `127.0.0.1`（安全占位，不让任何外网 IP 免密）。私有/局域网 IP 自动信任，无需写在这里。 |
| `DEFAULT_TTL` | 默认有效期（秒），`604800` = 7 天；`0` = 永久。 |
| `MAX_FILE_SIZE` | 单文件大小上限（字节），默认 `8388608`（8MB）。KV 单值上限 25MB，base64 会放大约 1/3。 |
| `BEAM_KV` | KV 命名空间绑定名，需替换 `wrangler.toml` 中的占位 id。 |

> 已移除旧版全局固定 `ACCESS_CODE`。提取码现在由系统为**每条分享**随机生成 4 位数字，局域网 / 信任 IP 自动免除。

---

### 使用方式

**选择模式**：页面顶部点「本地分享」或「外网分享」。地址在「服务地址设置」中填写并保存在浏览器本地。

**发送**：选文字 / 文件 / 图片 → 生成分享码 → 结果里会同时给出 **6 位分享码**和 **4 位提取码**，以及「提取链接」「带码链接」「直链」。

**提取**：另一台设备切到相同模式 → 输入分享码 → 局域网设备直接取件；外部设备会弹出 4 位提取码输入框，输入后即可查看 / 复制 / 下载。

**带码链接**：`https://你的域名/?c=ABC123&k=4831` 打开后自动提取，无需手输提取码。分享时把「带码链接」发给对方最省事。

**最近分享**：局域网 / 信任设备可看到最近列表，含每条的提取码，支持一键提取或删除。

**管理后台**：访问 `/admin`，输入管理员密码。可查看**全部**分享（含提取码），单条删除、查看文字内容、打开 / 下载文件，以及「清空全部」。后台凭据使用 `HttpOnly` Cookie。

**有效期**：发送时可选 1 小时 / 1 天 / 7 天 / 30 天 / 永久，过期后 KV 记录自动删除。

### API 速查

| 路径 | 用途 |
| --- | --- |
| `GET /` | Web 界面 |
| `GET /api/config` | 当前网络是否信任、IP、上传限制、提取码位数 |
| `POST /api/create` | 创建分享，返回分享码与自动生成的 4 位提取码 |
| `GET /api/get/:code` | 读取分享；外部请求缺码时返回 `401 {needAccessCode:true}` |
| `GET /d/:code` | 下载原始内容（`?inline=1` 内联显示，`?k=提取码`） |
| `GET /api/list` | 最近分享（仅局域网 / 信任 IP） |
| `POST /api/delete/:code` | 删除分享 |
| `GET /admin` | 管理后台页面 |
| `POST /admin/login` | 管理员登录，设置 `beam_admin` Cookie |
| `GET /admin/api/list` | 后台全量列表（需管理员登录） |
| `GET /admin/api/get/:code` | 后台读取分享内容（需管理员登录） |
| `GET /admin/d/:code` | 后台下载原始内容（需管理员登录） |
| `POST /admin/api/delete/:code` | 后台删除单条（需管理员登录） |
| `POST /admin/api/clear` | 后台清空全部（需管理员登录） |

普通 API 接受 `X-Share-Code` 请求头、`beam_code` Cookie 或 `?k=` 查询参数作为**该分享的提取码**；后台接口使用 `X-Admin-Token` 请求头或 `beam_admin` Cookie。

### 额度与限制

- Cloudflare KV 免费额度：1 GB 存储，每日 1,000 次写、10,000 次读、1,000 次列表操作（以官方当前说明为准）。
- 文件受 KV 单值 25MB 限制，本项目默认限制 8MB。
- 分享码 6 位、提取码 4 位，均随机生成；分享码创建时会检测并重试碰撞。

> 适合个人与小团队日常互传。超大量文件建议改用 Cloudflare R2（免费 10GB）并对接 Worker，本项目未引入以避免额外配置。

---

## English

### Why Beam

Beam puts **LAN transfer** and **WAN sharing** in one interface. Switch modes at the top of the page:

- **Local share**: goes through a LAN service running on your own machine. Devices on the same Wi-Fi exchange files **without any access code**.
- **WAN share**: goes through the Cloudflare Worker. Every share gets an **auto-generated 4-digit access code**; external devices must enter it to pick up.

No app to install, no account to create, no server to maintain (LAN mode only needs one command on your machine). Your data lives only in your own KV.

### Key features

| Feature | Details |
| --- | --- |
| Local / WAN switch | Pick LAN service or Cloudflare in one UI; addresses are configurable and remembered |
| Automatic access code | A random 4-digit code is generated per share, shown at creation, and can be embedded in the link |
| LAN passwordless | Private IPs (10.x / 172.16-31.x / 192.168.x / 127.0.0.1) are trusted automatically |
| 6-character share code | Ambiguous characters removed — easy to type, read aloud, or paste |
| Admin panel | `/admin` full listing with access codes, per-item delete, clear all |
| Auto-expiry | 1 hour / 1 day / 7 days / 30 days / forever, then self-destruct |
| Free deployment | Runs on the Cloudflare Workers + KV free tier |

### Use cases

- **Home or office transfer**: phones, laptops, and tablets on the same LAN send and receive with zero codes.
- **Cross-network sharing**: use WAN mode; Beam generates a 4-digit code per share for the recipient.
- **One-off file transfer**: no cloud drive login, no app — just a share code plus access code.
- **Personal automation**: post content from a script and pick it up on any device via the API.

---

### Quick start

#### Cloud deployment (WAN share)

**Option A: One-click deploy (recommended)**

Click **Deploy to Cloudflare** above → sign in and authorize Cloudflare → create or pick a KV namespace and bind it to `BEAM_KV` → fill in the variables below → deploy.

> `ADMIN_PASSWORD` is empty by default, which disables the admin panel; set a strong one when deploying. The global fixed `ACCESS_CODE` is gone — codes are now generated per share.

**Option B: Command line**

Requirements: Node.js 18+, a Cloudflare account, and Git.

```bash
git clone https://github.com/bbroot/beam.git
cd beam

npm install                                  # install dependencies
npx wrangler login                           # log in to Cloudflare
npx wrangler kv namespace create BEAM_KV     # create KV; copy the printed id
```

Put the id into `[[kv_namespaces]]` in `wrangler.toml` and set `ADMIN_PASSWORD`. `TRUSTED_IPS` already has a safe default of `127.0.0.1`; change it to your public egress IP if needed.

```bash
npm run dev       # local preview
npm run deploy    # deploy to Cloudflare
npm run tail      # stream live logs
```

#### LAN mode (local share)

On **one always-on machine in your LAN**, run:

```bash
npm run lan       # listens on 0.0.0.0:8787
```

The terminal shows that machine's LAN IP (e.g. `192.168.1.10`). Devices on the same subnet open `http://192.168.1.10:8787`, or fill this address into "Service addresses" on the Cloudflare page and switch to **Local share**.

> LAN mode and cloud mode use **separate KV stores** and do not sync. Local shares live only on the LAN service; WAN shares live only on Cloudflare.

---

### Configuration (`[vars]` in `wrangler.toml`)

| Variable | Meaning |
| --- | --- |
| `ADMIN_PASSWORD` | Password for `/admin`. Empty by default = admin disabled; set a strong one when deploying. |
| `TRUSTED_IPS` | Extra trusted public IPs, comma-separated, IPv4/CIDR supported, e.g. `"27.1.2.3"`. **Must not be empty**; defaults to `127.0.0.1` (safe placeholder that exempts no WAN IP). Private/LAN IPs are trusted automatically and need not be listed. |
| `DEFAULT_TTL` | Default lifetime in seconds; `604800` = 7 days, `0` = forever. |
| `MAX_FILE_SIZE` | Upload cap in bytes, `8388608` (8MB) by default. KV value limit is 25MB and base64 adds ~1/3. |
| `BEAM_KV` | KV binding name; replace the placeholder id in `wrangler.toml`. |

> The old global fixed `ACCESS_CODE` has been removed. Access codes are now randomly generated **per share** as 4 digits, automatically waived on LAN / trusted IPs.

---

### How to use

**Choose a mode**: click **Local share** or **WAN share** at the top. Addresses are saved in your browser under "Service addresses".

**Send**: choose text / file / image → generate a share. The result shows both the **6-character share code** and the **4-digit access code**, plus a retrieval link, a link with the code embedded, and a direct link.

**Retrieve**: on another device switch to the same mode → enter the share code → LAN devices pick up directly; external devices are prompted for the 4-digit access code first.

**Link with code**: `https://your-domain/?c=ABC123&k=4831` auto-retrieves on open. Sending the "link with code" is the easiest option.

**Recent**: LAN / trusted devices see recent shares with their access codes, ready to retrieve or delete.

**Admin panel**: visit `/admin` and sign in. See **all** shares (including access codes), delete individually, view text, open / download files, or clear everything. Admin credentials use an `HttpOnly` cookie.

**Lifetime**: choose 1 hour / 1 day / 7 days / 30 days / forever when sending. Expired records are removed from KV automatically.

### API reference

| Path | Purpose |
| --- | --- |
| `GET /` | Web UI |
| `GET /api/config` | Whether the current network is trusted, IP, upload limits, code length |
| `POST /api/create` | Create a share; returns share code and generated 4-digit access code |
| `GET /api/get/:code` | Read share; external requests without a code get `401 {needAccessCode:true}` |
| `GET /d/:code` | Download raw content (`?inline=1` inline, `?k=access-code`) |
| `GET /api/list` | Recent shares (LAN / trusted IPs only) |
| `POST /api/delete/:code` | Delete one share |
| `GET /admin` | Admin panel page |
| `POST /admin/login` | Admin login, sets the `beam_admin` cookie |
| `GET /admin/api/list` | Full admin listing (login required) |
| `GET /admin/api/get/:code` | Admin read (login required) |
| `GET /admin/d/:code` | Admin raw download (login required) |
| `POST /admin/api/delete/:code` | Admin delete one (login required) |
| `POST /admin/api/clear` | Admin clear all (login required) |

Regular APIs accept the `X-Share-Code` header, `beam_code` cookie, or `?k=` query parameter as the **per-share access code**. Admin APIs use the `X-Admin-Token` header or `beam_admin` cookie.

### Limits

- Cloudflare KV free tier: 1 GB storage, 1,000 writes / 10,000 reads / 1,000 list operations per day (check current official limits).
- Files are capped by KV's 25MB value limit; this project defaults to 8MB.
- Share codes are 6 characters and access codes are 4 digits, both randomly generated; share-code collisions are checked and retried.

> Ideal for personal and small-team transfers. For very large files, consider adding Cloudflare R2 (10GB free) to the Worker — intentionally not included here to keep setup minimal.
