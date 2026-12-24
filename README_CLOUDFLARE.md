# Ecig销售数据全自动管理中心 - Cloudflare 部署与运行指南

本项目基于 **Cloudflare 官方免费技术栈（Worker + D1 SQLite 数据库 + Cron 定时触发器）** 构建。
**电脑不用开机、网页不用打开，云端每天早上 09:00（北京时间）准时自动挑选符合 7 天复购规则的客户生成 1 条销售记录。**

---

## 🌟 核心工作流程

```
[每天 09:00 准时触发]
        │
        ▼
[Cloudflare Cron Trigger 闹钟]
        │
        ▼
[Cloudflare Worker 无服务器脚本]
        │
        ├─ 1. 查询今天是否已有记录 (防重复)
        ├─ 2. 筛选 7 天内未购买的客户 (符合复购冷却)
        ├─ 3. 随机选出 1 位客户打上今日日期
        ▼
[写入 Cloudflare D1 (SQLite 数据库)]
        │
        ▼
[您打开网页即看当月流水，随时一键导出 Excel 报表]
```

---

## 🚀 极简部署流程（在 Cloudflare 网页端操作，约 3 分钟）

### 第一步：创建 D1 数据库并初始化表结构

1. 登录 [Cloudflare 控制台](https://dash.cloudflare.com/)；
2. 在左侧菜单点击 **存储与数据库 (Storage & Databases)** -> **D1 SQL 数据库 (D1)**；
3. 点击 **创建数据库 (Create database)**，输入数据库名称（例如：`ecig_sales_db`），点击创建；
4. 进入刚刚创建的数据库，点击顶部的 **控制台 (Console)** 选项卡；
5. 用记事本打开本项目中的 `schema.sql` 文件，**复制全部 SQL 代码**，粘贴到控制台输入框中，点击 **执行 (Execute)**；
   *(此时 77 位基础客户和数据表已全部初始化完毕！)*

---

### 第二步：创建 Cloudflare Worker 脚本

1. 在左侧菜单点击 **计算 (Workers & Pages)** -> **创建应用程序 (Create Application)**；
2. 选择 **Worker**，命名为 `ecig-sales-generator`，点击 **部署 (Deploy)**；
3. 部署成功后，点击 **编辑代码 (Edit code)**；
4. 用记事本打开本项目中的 `worker.js`，**复制全部代码**，全选替换编辑器里的所有内容，点击右上角 **保存并部署 (Save and deploy)**。

---

### 第三步：绑定 D1 数据库到 Worker（关键）

1. 返回刚才创建的 Worker 页面，点击 **设置 (Settings)** 选项卡；
2. 在左侧找到 **变量与机密 (Variables and Secrets)**（部分界面为 **绑定 / Bindings**）；
3. 找到 **D1 数据库绑定 (D1 Database Bindings)**，点击 **添加绑定 (Add)**：
   - **变量名称 (Variable name)**：必须严格填写 `DB`（全部大写）
   - **D1 数据库**：下拉选择第一步创建的 `ecig_sales_db`
4. 点击 **保存并部署 (Save and deploy)**。

---

### 第四步：添加每日自动出单定时器 (Cron Trigger)

1. 在 Worker 的 **设置 (Settings)** 选项卡中，点击 **触发器 (Triggers)**；
2. 找到 **Cron 触发器 (Cron Triggers)**，点击 **添加 Cron 触发器 (Add Cron Trigger)**；
3. 在 Cron 表达式输入框填入：
   ```cron
   0 1 * * *
   ```
   *(注：UTC 时间 01:00 正好是北京时间每天早晨 09:00)*
4. 点击 **保存 (Save)**。

**🎉 大功告成！从现在起，每天 09:00 云端就会自动出单并存入数据库！**

---

### 第五步：使用前端看板

1. **直接离线双击使用**：
   在电脑上直接双击打开 `index.html`，点击右上角的 **⚙️ 节点设置**，将你 Worker 的域名填入（如 `https://ecig-sales-generator.xxx.workers.dev`），网页就会瞬间连接上云端 D1 数据库！
2. **部署到 Cloudflare Pages 上线**：
   在 Cloudflare **Pages** 中，选择 **上传资产 (Direct Upload)**，直接把本项目文件夹（包含 `index.html`）拖入部署。上线后在网页端同样可直接连接查看！

---

## 🛠️ 高级：使用 Wrangler 命令行一键部署（面向开发者）

如果你本地安装了 Node.js，可以直接在终端执行：

```bash
# 1. 登录 Cloudflare
npx wrangler login

# 2. 创建 D1 数据库
npx wrangler d1 create ecig_sales_db

# 3. 将终端输出的 database_id 填入 wrangler.toml 中的 database_id

# 4. 初始化数据表
npx wrangler d1 execute ecig_sales_db --file=./schema.sql --remote

# 5. 一键发布 Worker 与定时任务
npx wrangler deploy
```

---

## 💡 常见问题与操作技巧

1. **我想立即测试今天出单，不想等到明天 09:00 怎么办？**
   在首页顶部的「今日出单看板」右侧，点击 **「🔄 换一位客户 (重新生成今日)」** 按钮，系统会立即执行一次云端抽取并写入！
2. **如何查看或导出某一历史月份的报表？**
   在首页的月份选择条下拉选择（例如 `2026年08月`），表格自动加载该月所有连续流水，点击 **「📥 导出本月 Excel 报表」** 即可获得格式符合监管要求的 `.xlsx` 文件。
3. **换电脑后如何同步数据？**
   由于数据存放在 Cloudflare 云端，您在任何电脑或手机上访问网址，看到的数据完全实时一致；同时在「批量管理」->「数据备份」中，随时可以下载全量 JSON 备份保存在自己硬盘中。
