# AI 面试复盘系统 · 前端

基于 Vue 3 和 Vite 的面试复盘前端。用户上传面试录音、选择已解析简历并填写岗位 JD，由后端异步生成转写、逐题评分和改进建议；前端提供报告阅读、笔记、公开面经与管理中心。

当前界面以电脑端为设计目标。用户端采用暖纸色背景、衬线标题和横向文章列表，复盘报告优先展示整体表现及改进建议。移动端尚未作为本轮验收范围。

管理后台采用深墨色侧栏、暖纸色表格工作区与统一页面标题，支持筛选、标签页缓存和刷新，以及同主题的详情抽屉和操作弹窗。

## 功能与使用流程

### 用户端

1. **账号与个人信息**：用户名或邮箱登录、邮箱验证码注册、修改昵称和密码、上传 JPG/PNG 头像（最大 5 MB）。登录、注册和个人信息页采用统一的编辑风格；个人信息以账号概览和编号设置区组织资料、头像与安全设置，头像支持上传前预览及取消选择，修改密码成功后清除当前登录并返回登录页。登录和注册支持密码显隐、大写锁定提示和提交反馈。注册页提供验证码重发倒计时及密码确认；用户名为 2–50 个字符、密码为 6–50 个字符，注册后自动登录，自动登录失败时可直接前往登录页。
2. **准备分析材料**：上传 PDF 简历（小于 20 MB），等待解析成功后选择使用；支持解析失败重试和从简历库移除。移除不影响历史面试引用。
3. **创建面试**：上传 MP3/WAV 录音（最大 2 GB，页面提示最长 2 小时），填写职位、面试类型及岗位 JD；标题、公司、行业、轮次和实际面试时间为可选信息。音频与简历区域等宽等高，简历列表可视区域最多显示两份，超过两份时在列表内上下滚动查看；下拉选择器保留全部简历。
4. **管理面试**：搜索、筛选、排序和分页查看记录；按任务状态提供取消处理、失败重试、重新分析、编辑面试信息及删除操作。编辑弹窗支持标题、公司、岗位、行业、轮次、实际面试时间、面试类型和岗位 JD，通过 `PUT /interviews/{id}/information` 保存。修改岗位或 JD 后，后端按已有转写条件决定是否重新分析，前端根据返回结果提示“已保存”或“已提交重新分析”。回收站展示保留期内的记录，可恢复 7 天内删除的面试。
5. **阅读复盘**：完整长报告配左侧目录，包含整体表现、五维评分、逐题反馈、评分依据、改进建议、参考答案、录音与转写、面试和题目笔记；支持播放速度调整、对话时间定位及说话人角色校正。角色化转写使用独立角色栏，以朱红色标识面试官、深绿色标识应聘者，同时显示角色名称与图标；原文使用 16px 深色文字，保留内容、顺序与换行，时间采用分秒格式，未知角色明确标为“角色待确认”。没有合并发言时显示原始片段，只有整段转写时直接完整显示。
6. **公开面经**：从已完成面试中选择题目，确认敏感内容并预览后发布，可选择展示 AI 标准答案。面经详情采用连续文章版式，提供作者信息、编号题目、参考答案及左侧阅读目录；目录与标题区域顶部对齐，滚动时保持可见并避让返回按钮，AI 参考答案使用折角文稿图标。登录后按权限点赞、收藏、评论和回复，支持 Ctrl + Enter 发布评论。详情页不显示底部分页，评论较多时在评论区加载更多，失败可独立重试。
7. **我的面经与收藏**：采用横向文章信息流和分隔线；我的面经支持编辑、预览、删除及重新发布，管理下架的内容按规则只读；收藏列表支持阅读和取消收藏。

### 管理中心

- 用户管理：查询用户，修改状态与角色。
- 面试管理：查询详情，并按权限编辑、取消、重试、删除或恢复。
- 经验管理：查看公开面经并调整管理状态。
- 评论管理：查询评论详情及删除评论。
- AI 配置：管理模型服务配置及默认配置。
- 系统统计：展示实际指标、面试处理状态分布和平均评分，无评分数据时显示“—”。
- 审计日志：分页查看后台操作记录。

页面入口和按钮可见性基于 `/auth/profile` 返回的权限码；接口访问由后端继续校验。

## 界面约定

- 上传页使用单页编号章节；“返回列表”位于详情页左上角固定位置。
- 报告目录支持章节跳转和滚动高亮，跳转避开顶部导航。
- 复盘报告顶部的“校正说话人”“发布面经”按钮等宽等高，目录底部寄语保持两行居中显示。
- 界面标题及装饰文案使用中文，保留 AI 配置、JD、API Key 等专业名称；点赞统一使用大拇指图标，收藏使用独立图标。
- 用户端与管理端的分页列表共用中文分页，分页栏跟随列表内容排在末尾，滚动到底部时可见，不固定或悬浮在窗口底部。详情、上传等无需分页的页面不显示分页栏；列表总记录不足 10 条时隐藏分页栏，10 条起显示。
- 全部 10 处列表分页默认第 **1 页、每页 10 条**，可选 **10 / 20 / 50 条**；更改条数后回到第 1 页，接口参数为 `page`、`size`。多页列表切换为更大的每页条数后保留控件，便于继续调整。
- 输入框、文本域和选择器使用中性灰色焦点边线；校验失败保留错误文字，边框不使用红色或重复外框。
- 点击或跳转到正文板块时不显示整块外框；按钮、输入框等交互控件继续保留键盘焦点提示。
- 确认框、编辑弹窗与详情抽屉共用纸色背景、衬线标题和朱红色按钮；长表单在正文区域滚动，标题与底部操作保持可见。
- 后台六个管理列表采用独立的居中“序号”列，按分页连续编号，表头、正文、状态及操作按钮统一居中；标题不拼接编号，关联记录编号不加 `#` 前缀。
- 评分、统计及编号采用等高齐线数字，保持底部对齐；“发布记录”“我的收藏”下方红线随文字宽度显示。
- 回收站抽屉挂载到页面根节点，贴住窗口右侧，遮罩覆盖整个窗口。
- 用户端支持减少动态效果的系统偏好；字体使用本机字体回退，无需请求外部字体服务。

视觉规范与实现说明见 [编辑风格设计文档](docs/editorial-design.md)。
管理后台的页面、主题及统计字段说明见 [后台设计文档](docs/admin-design.md)。

## 技术栈

| 用途 | 技术 |
| --- | --- |
| 语言与框架 | JavaScript、Vue 3.5、Composition API、`<script setup>` |
| 开发与构建 | Vite 8、`@vitejs/plugin-vue` 6 |
| UI 与图标 | Element Plus 2、`@element-plus/icons-vue`，中文语言包 |
| 路由与状态 | Vue Router 4、Pinia 3 |
| 请求与图表 | Axios 1、ECharts 6 |
| 样式与进度 | Sass、NProgress |

依赖声明见 [package.json](package.json)，安装版本以 [package-lock.json](package-lock.json) 为准。

## 本地运行

使用 Node.js **20.19+（20.x）或 22.12+**。本次验证环境为 Node.js 24.14.0。后端需运行在 `http://localhost:8080`，并完成数据库、认证、简历解析和 AI 服务等配置。

```bash
npm ci
npm run dev
```

访问 `http://localhost:5173`。开发环境的 `.env.development` 已设置：

```dotenv
VITE_APP_BASE_API=/api
```

请求示例：浏览器访问 `/api/interviews?page=1&size=10`，Vite 会代理到 `http://localhost:8080/interviews?page=1&size=10`。`vite.config.js` 只代理 `/api` 前缀，并在转发时移除该前缀；认证、简历、面经、头像、录音及管理端请求均遵循此规则。

后端地址可在 [vite.config.js](vite.config.js) 的 `server.proxy['/api'].target` 中修改。只启动前端可以查看登录、注册等界面，真实数据及异步解析、评分需要后端服务。

当前配套后端的开发实现会把验证码写入服务日志，尚未接入实际邮件发送。验证码有效期为 5 分钟，同一邮箱的获取间隔为 60 秒。

## 构建与部署

```bash
npm run build
npm run preview
```

构建产物位于 `dist/`。`preview` 仅供本地检查产物；实际部署的 API 转发需要由生产服务器配置。

请求封装从 `VITE_APP_BASE_API` 读取接口前缀，环境变量在构建时写入产物。仓库内 `.env.production` 的接口前缀为空，表示直接请求当前域名的后端路径；部署时应按实际网关配置设置。推荐通过被 Git 忽略的 `.env.production.local` 覆盖为统一 `/api` 前缀，再执行构建：

```dotenv
VITE_APP_BASE_API=/api
```

生产服务器需要同时处理前端 History 路由回退和 API 转发。以下为部署在域名根路径的 Nginx 示例（替换静态目录及后端地址）：

```nginx
server {
    listen 80;
    server_name example.com;
    root /path/to/AI_InterviewReview_front/dist;
    index index.html;
    client_max_body_size 2100m;

    location ^~ /api/ {
        proxy_pass http://127.0.0.1:8080/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

`proxy_pass` 尾部的 `/` 会移除 `/api/` 前缀；头像和音频文件同样通过该前缀访问。若使用独立 API 域名，则将 `VITE_APP_BASE_API` 设置为实际地址，并在后端配置对应的跨域访问。

## 页面入口

| 路径 | 页面 | 访问条件 |
| --- | --- | --- |
| `/login`、`/register` | 登录、注册 | 公开 |
| `/experiences`、`/experiences/:id` | 经验广场、面经详情 | 公开；互动需登录及相应权限 |
| `/` | 跳转到 `/interviews` | 登录 |
| `/interviews` | 我的面试 | `interview:read` |
| `/interview/upload` | 上传面试 | `interview:create` |
| `/interview/:id` | 复盘报告 | `interview:read` |
| `/my-experiences` | 我的面经 | `experience:publish` |
| `/experience-favorites` | 收藏的面经 | `experience:interact` |
| `/profile` | 个人信息 | 登录 |
| `/management/users` | 用户管理 | `user:read` |
| `/management/interviews` | 面试管理 | `interview:read_all` |
| `/management/experiences` | 经验管理 | `experience:read_all` |
| `/management/comments` | 评论管理 | `comment:read_all` |
| `/management/ai-config` | AI 配置 | `ai_config:read` |
| `/management/stats` | 系统统计 | `system:stats:read` |
| `/management/audit-logs` | 审计日志 | `audit:read` |

动态路由定义位于 [usePermissionStore.js](src/store/usePermissionStore.js)，公开路由位于 [router/index.js](src/router/index.js)。

## 代码结构

```text
src/
├── api/                    # auth、interview、resume、publication、experience、admin、aiConfig
├── assets/styles/          # 全局基础样式、编辑风格、报告、上传、登录与焦点规范
├── components/             # 报告目录、返回列表、中文分页、文章条目、评论等
├── directive/              # v-permission 权限指令
├── layout/                 # UserLayout 和管理中心布局
├── router/                 # 静态路由与导航守卫
├── store/                  # 用户、权限与界面状态
├── utils/                  # Axios 请求封装、认证、头像及统一分页配置
├── views/
│   ├── admin/              # 管理中心
│   ├── experience/         # 经验广场、详情、我的面经、收藏的面经
│   ├── interview/          # 面试列表、上传、复盘报告
│   ├── login/、register/   # 登录与注册
│   └── profile/、error/    # 个人信息与错误页面
├── App.vue
└── main.js
docs/editorial-design.md    # 本轮界面规范及验证说明
md/                        # 业务需求、开发与数据库等设计资料
```

HTTP 请求实例位于 `src/utils/request.js`，`src/api/request.js` 为兼容入口。统一响应为 `{ code, message, data }`，成功码为 `200`；分页页面读取 `data.records` 和 `data.total`。分页默认值与选项集中在 `src/utils/pagination.js`。

## 验证说明

仓库提供 `dev`、`build`、`preview` 三个 npm 命令，目前未内置 `npm test`。本轮已执行生产构建和浏览器检查，覆盖桌面布局、登录、上传、报告、面经互动、表单焦点、回收站及统一分页。浏览器检查使用模拟接口，不代表真实后端或 AI 服务的联调结果；详细记录见 [设计文档](docs/editorial-design.md)。

构建仍有部分资源超过 500 kB 的体积提示，当前不影响生成产物。
