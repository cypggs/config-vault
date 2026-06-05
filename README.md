# ConfigVault - 配置管理平台

一个现代化的配置管理平台，用于管理不同应用、不同环境的配置，支持版本控制、Diff 对比、回滚和审计日志。

## 功能特性

- **应用管理** - 创建、编辑、删除应用
- **环境管理** - 为每个应用管理多个环境（dev/test/staging/prod）
- **配置版本控制** - 每次保存自动创建新版本，版本号自动递增
- **版本 Diff 对比** - 对比任意两个版本的差异，高亮显示增删改
- **配置回滚** - 一键回滚到任意历史版本（回滚会创建新版本，保留完整版本链）
- **审计日志** - 记录所有变更操作（创建/更新/删除/回滚），支持筛选和分页
- **多种格式支持** - JSON、YAML、.env、Properties

## 技术栈

- **前端**: Next.js 16 + TypeScript + Tailwind CSS
- **后端**: Next.js API Routes
- **数据库**: Supabase (PostgreSQL)
- **部署**: Vercel
- **图标**: Lucide React

## 数据库初始化

在首次使用之前，需要在 Supabase Dashboard 中执行数据库初始化脚本：

1. 打开 [Supabase Dashboard](https://supabase.com/dashboard/project/mclpscvtkxldycxoidoc)
2. 进入 SQL Editor
3. 打开 `database.sql` 文件，复制全部内容
4. 在 SQL Editor 中粘贴并执行

或者通过 psql 执行：

```bash
psql "postgresql://postgres:[PASSWORD]@db.mclpscvtkxldycxoidoc.supabase.co:5432/postgres" -f database.sql
```

## 开发

```bash
# 安装依赖
npm install

# 配置环境变量（复制 .env.local）
cp .env.local.example .env.local

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000

## 部署

项目已自动部署到 Vercel，每次推送到 `main` 分支会自动重新部署。

## API 端点

### 应用
- `GET /api/apps` - 列出所有应用
- `POST /api/apps` - 创建应用
- `GET /api/apps/:id` - 获取应用详情
- `PUT /api/apps/:id` - 更新应用
- `DELETE /api/apps/:id` - 删除应用

### 环境
- `GET /api/apps/:id/environments` - 列出环境
- `POST /api/apps/:id/environments` - 创建环境

### 配置版本
- `GET /api/apps/:id/envs/:envId/configs` - 列出版本历史
- `POST /api/apps/:id/envs/:envId/configs` - 保存新版本
- `GET /api/apps/:id/envs/:envId/configs/:version` - 获取指定版本
- `POST /api/apps/:id/envs/:envId/configs/rollback` - 回滚到指定版本

### Diff & Audit
- `GET /api/apps/:id/envs/:envId/diff?from=v1&to=v2` - 对比两个版本
- `GET /api/audit-logs` - 查询审计日志

## 项目结构

```
config-vault/
├── app/                  # Next.js App Router
│   ├── api/             # API 路由
│   ├── apps/[id]/       # 应用详情页
│   ├── audit/           # 审计日志页
│   ├── layout.tsx       # 根布局
│   └── page.tsx         # Dashboard 首页
├── components/          # React 组件
├── lib/                 # 工具函数
│   ├── supabase.ts      # Supabase 客户端
│   ├── diff.ts          # Diff 算法
│   └── utils.ts         # 通用工具
├── types/               # TypeScript 类型定义
├── database.sql         # 数据库初始化脚本
└── README.md
```

## License

MIT
