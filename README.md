# R2 图床客户端

基于 Electron + Vue 3 开发的 Cloudflare R2 图床桌面客户端。

## 功能特性

- **配置管理**: 首次启动显示配置界面，支持加密存储 R2 凭证
- **图片上传**: 支持拖拽或点击选择图片，自动生成文件名或自定义命名
- **上传记录**: 本地存储上传记录，支持按文件名模糊搜索
- **图片管理**: 查看缩略图、复制链接、删除图片（同时删除 R2 对象）

## 技术栈

- **前端**: Vue 3 + TypeScript + Element Plus
- **后端**: Electron + aws-sdk/client-s3
- **存储**: electron-store（配置和记录）

## 项目结构

```
cloudflare-r2-glm/
├── electron/                 # Electron 主进程
│   ├── main.ts              # 主进程入口
│   ├── preload.ts           # 预加载脚本
│   └── services/            # 服务模块
│       ├── r2.ts            # R2 API 服务
│       ├── config.ts        # 配置管理
│       └── database.ts      # 数据存储
├── src/                     # Vue 渲染进程
│   ├── main.ts              # Vue 入口
│   ├── App.vue              # 根组件
│   ├── router/              # 路由配置
│   ├── views/               # 页面组件
│   │   ├── ConfigView.vue   # 配置页面
│   │   └── MainView.vue     # 主页面
│   ├── types/               # 类型定义
│   └── styles/              # 样式文件
├── package.json
├── vite.config.ts
└── tsconfig.json
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建应用

```bash
# 构建但不打包
npm run build:dir

# 完整构建并打包
npm run build
```

## 配置说明

首次启动应用需要配置以下信息：

| 字段 | 说明 |
|------|------|
| Access Key ID | R2 API 令牌的 Access Key ID |
| Secret Access Key | R2 API 令牌的 Secret Access Key |
| Endpoint | R2 的 Endpoint 地址 |
| Bucket 名称 | R2 存储桶名称 |
| 公开访问 URL | 可选，用于生成图片公开链接 |

### 获取 R2 凭证

1. 登录 Cloudflare Dashboard
2. 进入 R2 Object Storage
3. 创建或选择一个 Bucket
4. 在 R2 > Manage R2 API Tokens 创建 API 令牌
5. 获取 Access Key ID 和 Secret Access Key

## 支持的图片格式

- PNG
- JPG / JPEG
- GIF
- WebP

## 许可证

MIT
