# workjs · 设备中转站

基于 **Cloudflare Worker + KV** 的免费多设备互传工具。部署后得到一个网址，你的所有设备打开同一个网址即可互传：

- **文字**：粘贴文本生成短码
- **文件**：上传文件（默认上限 8MB）
- **图片**：上传图片，可直接预览/下载

访问策略：**本地信任 IP 免提取码；外部设备必须输入提取码**。另带独立**管理后台 `/admin`**，可查看并删除全部分享。

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/bbroot/workjs)

---

## 一、部署（免费）

### 方式 A：一键部署（推荐）

点击上方 **Deploy to Cloudflare** 按钮 → 登录/授权 Cloudflare → 选择或创建 KV 命名空间并绑定到 `WORKJS_KV` → 填写下方变量 → 部署。

> **务必设置 `ACCESS_CODE` 和 `ADMIN_PASSWORD`**：仓库里默认是空值，意味着公开访问且后台不可用。

> 一键部署页面里需要把 `wrangler.toml` 中的 `REPLACE_WITH_YOUR_KV_NAMESPACE_ID` 换成真实 KV namespace id；若部署向导未自动填入，可按方式 B 手动创建。

### 方式 B：本地命令行部署

前置条件：Node.js 18+、Cloudflare 账号、Git。

```bash
git clone https://github.com/bbroot/workjs.git
cd workjs

# 1. 安装依赖（只需一次）
npm install

# 2. 登录 Cloudflare
npx wrangler login

# 3. 创建 KV 命名空间，记下输出的 id
npx wrangler kv namespace create WORKJS_KV

# 4. 把 id 填进 wrangler.toml 的 [[kv_namespaces]] id 字段
#    同时按需修改 ACCESS_CODE / ADMIN_PASSWORD / TRUSTED_IPS

# 5. 本地调试（可选）
npm run dev

# 6. 部署
npm run deploy
```

部署成功后终端会输出 Worker 的 URL，例如 `https://workjs.<你的账号>.workers.dev`，这就是所有设备共用的地址。

> 修改配置后重新执行 `npm run deploy` 即可生效。查看实时日志用 `npm run tail`。

---

## 二、配置说明（wrangler.toml 的 `[vars]`）

| 变量 | 含义 |
| --- | --- |
| `ACCESS_CODE` | 外部设备访问所需的提取码。仓库中默认留空 = 完全公开，部署时请务必设置。 |
| `ADMIN_PASSWORD` | 管理后台 `/admin` 的登录密码。仓库中默认留空 = 后台不可用，部署时请务必设置强密码。 |
| `TRUSTED_IPS` | 免提取码的 IP 列表，逗号分隔，支持 IPv4 与 CIDR，例如 `"27.1.2.3, 192.168.1.0/24"`。留空 = 所有设备都要提取码。 |
| `DEFAULT_TTL` | 默认有效期（秒），`604800` = 7 天；设为 `0` 表示永久。 |
| `MAX_FILE_SIZE` | 单文件大小上限（字节），默认 `8388608`（8MB）。KV 单值上限 25MB，base64 会放大约 1/3，不建议超过 16MB。 |

### 如何拿到「本地」的公网 IP

Cloudflare 看到的是设备的**公网出口 IP**。打开部署后的网址，页脚会显示「当前 IP」，把它加入 `TRUSTED_IPS`；也可以在路由器/搜索引擎查「我的 IP」。

- 家里多台设备通常共享同一个公网 IP，把它填进去即可全部免密。
- 公网 IP 会变（动态 IP）。变化后需更新 `TRUSTED_IPS` 并重新部署；或填出口 IP 所在的 CIDR 段（范围更大，安全性略低）。
- 想彻底关闭免密：把 `TRUSTED_IPS` 留空。
- 想完全公开：把 `ACCESS_CODE` 留空。

> 说明：因为 Worker 运行在 Cloudflare 边缘，局域网内的设备也是通过该公网地址访问，所以「本地」= 你的公网出口 IP 在信任列表里，而不是传统意义的局域网直连。

---

## 三、使用

**发送**：打开网址 → 「发送」→ 选文字/文件/图片 → 生成分享码 → 复制分享码或链接给另一台设备。

**提取**：另一台设备打开网址 → 「提取」→ 输入分享码 → 查看/复制/下载。
如果对方是外部网络，会先弹出提取码输入框，输入你在 `ACCESS_CODE` 设置的码即可。

**最近分享**：本地信任设备可看到最近的分享列表，支持一键提取或删除。

**管理后台**：访问 `/admin`，输入 `ADMIN_PASSWORD` 登录。可查看**全部**分享（不受信任 IP 限制），支持单条删除、查看文字内容、打开/下载文件，以及「清空全部」。管理员请求使用 `HttpOnly` Cookie，凭据不会暴露给页面脚本。

**链接中带码**（可选）：形如 `https://你的域名/?c=ABC123` 的链接打开后会自动提取；也可追加 `&k=提取码` 直接在链接里带上访问码，例如 `.../?c=ABC123&k=你的提取码`。

**有效期**：发送时可选 1 小时 / 1 天 / 7 天 / 30 天 / 永久。过期后 KV 中记录自动删除。

### 路由

| 路径 | 用途 |
| --- | --- |
| `GET /` | Web 界面 |
| `GET /api/config` | 当前网络的鉴权状态、IP、上传限制 |
| `POST /api/create` | 创建分享，返回短码 |
| `GET /api/get/:code` | 读取分享内容与元数据 |
| `GET /d/:code` | 下载文件/图片原始内容（`?inline=1` 内联显示，`?k=提取码`） |
| `GET /api/list` | 最近分享（仅信任 IP） |
| `POST /api/delete/:code` | 删除分享 |
| `GET /admin` | 管理后台页面 |
| `POST /admin/login` | 管理员登录，设置 `workjs_admin` Cookie |
| `GET /admin/api/list` | 后台全量列表（需管理员登录） |
| `GET /admin/api/get/:code` | 后台读取分享内容（需管理员登录） |
| `GET /admin/d/:code` | 后台下载原始内容（需管理员登录） |
| `POST /admin/api/delete/:code` | 后台删除单条（需管理员登录） |
| `POST /admin/api/clear` | 后台清空全部（需管理员登录） |

所有普通 API 都接受 `X-Access-Code` 请求头、`workjs_code` Cookie 或 `?k=` 查询参数作为提取码凭据。后台接口使用 `X-Admin-Token` 请求头或 `workjs_admin` Cookie。

---

## 四、免费额度与限制

Cloudflare Workers / KV 免费额度（以官方当前说明为准）：

- KV 存储 1 GB，每日 1,000 次写、10,000 次读、1,000 次列表操作。
- 文件受 KV 单值 25MB 限制；本项目默认限制 8MB。
- 分享码 6 位，使用去除易混淆字符的 32 字符集，碰撞概率极低，创建时会检测并重试。

适合个人/小团队日常互传。超大量文件建议改用 Cloudflare R2（免费 10GB）并对接 Worker，本项目未引入以避免额外配置。
