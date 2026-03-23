# Cloudflare R2 图床客户端

一个基于 Electron + Vue 3 开发的跨平台桌面应用，用于管理 Cloudflare R2 图床。

## 功能特性

### 1. 配置管理
- 首次启动自动显示配置界面
- 支持 R2 Access Key ID、Secret Access Key、Endpoint、Bucket 名称配置
- 配置加密存储到本地
- 支持随时修改配置

### 2. 图片上传
- 支持拖拽上传
- 支持点击选择图片上传
- 支持 PNG、JPG、GIF、WebP 格式
- 自动生成文件名（原文件名 + 时间戳）
- 显示上传进度条
- 上传完成后自动复制 URL 到剪贴板
- 上传记录保存到本地 SQLite 数据库

### 3. 图片管理
- 按图片名模糊搜索（本地数据库查询）
- 搜索结果展示缩略图、文件名、上传时间
- 一键复制 URL
- 删除图片（同时删除 R2 对象和本地记录）

### 4. UI 设计
- 使用 Element Plus 组件库
- 简洁布局：左侧配置/统计面板，右侧上传区 + 搜索列表
- 支持暗色主题切换

## 技术栈

- **前端框架**: Vue 3 + TypeScript
- **状态管理**: Pinia
- **UI 组件库**: Element Plus
- **桌面框架**: Electron
- **R2 SDK**: @aws-sdk/client-s3
- **本地存储**: electron-store（配置）+ better-sqlite3（上传记录）

## 项目结构

```
cloudflare-r2-image-host/
├── electron/
│   ├── main.ts          # Electron 主进程
│   └── preload.ts       # 预加载脚本
├── src/
│   ├── main.ts          # Vue 应用入口
│   ├── App.vue          # 根组件
│   ├── router/
│   │   └── index.ts     # 路由配置
│   ├── views/
│   │   └── MainLayout.vue  # 主界面
│   └── vite-env.d.ts    # 类型声明
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.node.json
└── index.html
```

## 安装和运行

### 1. 安装依赖

```bash
npm install
```

### 2. 开发模式运行

```bash
npm run dev
```

### 3. 构建应用

```bash
# 构建生产版本
npm run build

# 打包 Electron 应用
npm run electron:build
```

## 使用说明

### 首次使用

1. 启动应用后会自动弹出配置界面
2. 在 Cloudflare R2 控制台获取以下信息：
   - **Access Key ID**: 在 R2 API 令牌页面创建
   - **Secret Access Key**: 创建令牌时生成
   - **Endpoint**: 在 R2 存储桶详情页面查看 S3 API 端点
   - **Bucket 名称**: 你的存储桶名称
3. 填写配置并保存

### 上传图片

1. **拖拽上传**: 将图片文件拖拽到上传区域
2. **点击上传**: 点击上传区域选择图片文件
3. 上传完成后，URL 会自动复制到剪贴板

### 管理图片

1. 在搜索框输入关键词搜索图片
2. 点击"复制 URL"按钮复制图片链接
3. 点击"删除"按钮删除图片（会同时删除 R2 上的文件）

### 主题切换

在左侧边栏底部可以切换暗色/亮色主题

## 注意事项

1. **安全性**: 配置信息使用 electron-store 加密存储，但请妥善保管你的 R2 密钥
2. **文件大小**: 建议上传单张图片不超过 10MB
3. **网络**: 确保网络连接正常，R2 API 调用需要访问 Cloudflare 服务器

## 开发相关

### 代码规范

```bash
# 运行 ESLint 检查
npm run lint

# 运行 TypeScript 类型检查
npm run typecheck
```

### 调试

开发模式下按 `Ctrl+Shift+I` (Windows/Linux) 或 `Cmd+Option+I` (Mac) 打开开发者工具

## 许可证

MIT License
