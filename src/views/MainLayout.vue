<template>
  <div class="main-layout">
    <aside class="sidebar">
      <div class="sidebar-header">
        <h2>R2 图床</h2>
      </div>

      <div class="config-section">
        <el-button type="primary" @click="showConfigDialog = true">
          <el-icon><Setting /></el-icon>
          配置 R2
        </el-button>
      </div>

      <div class="stats-section">
        <el-card shadow="hover">
          <template #header>
            <span>统计信息</span>
          </template>
          <div class="stat-item">
            <span class="stat-label">图片总数</span>
            <span class="stat-value">{{ stats.totalImages }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">总大小</span>
            <span class="stat-value">{{ formatSize(stats.totalSize) }}</span>
          </div>
        </el-card>
      </div>

      <div class="theme-toggle">
        <el-switch
          v-model="isDark"
          active-text="暗色主题"
          @change="toggleTheme"
        />
      </div>
    </aside>

    <main class="main-content">
      <div class="upload-section">
        <el-card>
          <template #header>
            <span>上传图片</span>
          </template>

          <div
            class="upload-area"
            :class="{ 'drag-over': isDragOver }"
            @dragover.prevent="isDragOver = true"
            @dragleave.prevent="isDragOver = false"
            @drop.prevent="handleDrop"
            @click="handleSelectFiles"
          >
            <el-icon class="upload-icon"><Upload /></el-icon>
            <p>点击选择或拖拽图片到此处</p>
            <p class="upload-hint">支持 PNG、JPG、GIF、WebP</p>
          </div>

          <div v-if="uploadingFiles.length > 0" class="upload-progress-list">
            <div v-for="file in uploadingFiles" :key="file.name" class="upload-item">
              <span class="file-name">{{ file.name }}</span>
              <el-progress
                :percentage="file.progress"
                :status="file.status"
              />
            </div>
          </div>
        </el-card>
      </div>

      <div class="search-section">
        <el-card>
          <template #header>
            <div class="search-header">
              <span>图片列表</span>
              <el-input
                v-model="searchKeyword"
                placeholder="搜索图片名..."
                clearable
                @input="handleSearch"
              >
                <template #prefix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
            </div>
          </template>

          <div class="image-list">
            <div v-if="images.length === 0" class="empty-state">
              <el-empty description="暂无上传记录" />
            </div>

            <div v-else class="image-grid">
              <div v-for="image in images" :key="image.id" class="image-card">
                <div class="image-preview">
                  <img :src="image.url" :alt="image.filename" @error="handleImageError" />
                </div>
                <div class="image-info">
                  <p class="image-name" :title="image.filename">{{ image.filename }}</p>
                  <p class="image-time">{{ formatDate(image.uploadedAt) }}</p>
                  <p class="image-size">{{ formatSize(image.fileSize) }}</p>
                </div>
                <div class="image-actions">
                  <el-button size="small" @click="copyUrl(image.url)">
                    <el-icon><CopyDocument /></el-icon>
                    复制 URL
                  </el-button>
                  <el-button size="small" type="danger" @click="handleDelete(image)">
                    <el-icon><Delete /></el-icon>
                    删除
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </main>

    <el-dialog
      v-model="showConfigDialog"
      title="R2 配置"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form :model="configForm" label-width="100px">
        <el-form-item label="Access Key ID">
          <el-input v-model="configForm.accessKeyId" placeholder="请输入 Access Key ID" />
        </el-form-item>
        <el-form-item label="Secret Access Key">
          <el-input v-model="configForm.secretAccessKey" type="password" placeholder="请输入 Secret Access Key" show-password />
        </el-form-item>
        <el-form-item label="Endpoint">
          <el-input v-model="configForm.endpoint" placeholder="例如: https://xxx.r2.cloudflarestorage.com" />
        </el-form-item>
        <el-form-item label="Bucket 名称">
          <el-input v-model="configForm.bucket" placeholder="请输入 Bucket 名称" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showConfigDialog = false">取消</el-button>
        <el-button type="primary" @click="saveConfig">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Setting, Upload, Search, CopyDocument, Delete } from '@element-plus/icons-vue'

interface ImageRecord {
  id: number
  filename: string
  url: string
  uploadedAt: string
  fileSize: number
  key: string
}

interface UploadingFile {
  name: string
  progress: number
  status: '' | 'success' | 'exception'
}

const isDark = ref(false)
const showConfigDialog = ref(false)
const searchKeyword = ref('')
const isDragOver = ref(false)
const images = ref<ImageRecord[]>([])
const uploadingFiles = ref<UploadingFile[]>([])
const stats = reactive({
  totalImages: 0,
  totalSize: 0,
})

const configForm = reactive({
  accessKeyId: '',
  secretAccessKey: '',
  endpoint: '',
  bucket: '',
})

const toggleTheme = (value: boolean) => {
  isDark.value = value
  localStorage.setItem('theme', value ? 'dark' : 'light')
  document.documentElement.classList.toggle('dark-theme', value)
}

const formatSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN')
}

const loadConfig = async () => {
  const hasConfig = await window.electronAPI.checkConfig()
  if (!hasConfig) {
    showConfigDialog.value = true
  }
}

const saveConfig = async () => {
  if (!configForm.accessKeyId || !configForm.secretAccessKey || !configForm.endpoint || !configForm.bucket) {
    ElMessage.warning('请填写所有配置项')
    return
  }

  try {
    await window.electronAPI.saveConfig(configForm)
    ElMessage.success('配置保存成功')
    showConfigDialog.value = false
  } catch (error) {
    ElMessage.error('配置保存失败')
  }
}

const loadStats = async () => {
  const data = await window.electronAPI.getStats()
  stats.totalImages = data.totalImages
  stats.totalSize = data.totalSize
}

const loadImages = async (keyword: string = '') => {
  images.value = await window.electronAPI.searchImages(keyword)
}

const handleSearch = () => {
  loadImages(searchKeyword.value)
}

const handleSelectFiles = async () => {
  const filePaths = await window.electronAPI.selectFile()
  if (filePaths.length > 0) {
    await uploadFilesFromPaths(filePaths)
  }
}

const handleDrop = async (event: DragEvent) => {
  isDragOver.value = false
  const files = event.dataTransfer?.files
  if (files && files.length > 0) {
    await uploadFilesFromFileList(files)
  }
}

const uploadFilesFromFileList = async (files: FileList) => {
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    await uploadSingleFile(file)
  }
}

const uploadFilesFromPaths = async (paths: string[]) => {
  for (const filePath of paths) {
    const fileName = filePath.split(/[/\\]/).pop() || 'image'
    const response = await fetch(`file://${filePath}`)
    const blob = await response.blob()
    const arrayBuffer = await blob.arrayBuffer()

    uploadingFiles.value.push({
      name: fileName,
      progress: 0,
      status: '',
    })

    try {
      const result = await window.electronAPI.uploadFile({
        name: fileName,
        data: arrayBuffer,
      })

      const fileIndex = uploadingFiles.value.findIndex((f: UploadingFile) => f.name === fileName)
      if (fileIndex !== -1) {
        uploadingFiles.value[fileIndex].progress = 100
        uploadingFiles.value[fileIndex].status = 'success'
      }

      await window.electronAPI.copyToClipboard(result.url)
      ElMessage.success(`上传成功，URL 已复制到剪贴板: ${result.url}`)

      setTimeout(() => {
        uploadingFiles.value = uploadingFiles.value.filter((f: UploadingFile) => f.name !== fileName)
      }, 2000)

      await loadImages()
      await loadStats()
    } catch (error) {
      const fileIndex = uploadingFiles.value.findIndex((f: UploadingFile) => f.name === fileName)
      if (fileIndex !== -1) {
        uploadingFiles.value[fileIndex].status = 'exception'
      }
      ElMessage.error(`上传失败: ${fileName}`)
    }
  }
}

const uploadSingleFile = async (file: File) => {
  const arrayBuffer = await file.arrayBuffer()

  uploadingFiles.value.push({
    name: file.name,
    progress: 0,
    status: '',
  })

  try {
    const result = await window.electronAPI.uploadFile({
      name: file.name,
      data: arrayBuffer,
    })

    const fileIndex = uploadingFiles.value.findIndex((f: UploadingFile) => f.name === file.name)
    if (fileIndex !== -1) {
      uploadingFiles.value[fileIndex].progress = 100
      uploadingFiles.value[fileIndex].status = 'success'
    }

    await window.electronAPI.copyToClipboard(result.url)
    ElMessage.success(`上传成功，URL 已复制到剪贴板: ${result.url}`)

    setTimeout(() => {
      uploadingFiles.value = uploadingFiles.value.filter((f: UploadingFile) => f.name !== file.name)
    }, 2000)

    await loadImages()
    await loadStats()
  } catch (error) {
    const fileIndex = uploadingFiles.value.findIndex((f: UploadingFile) => f.name === file.name)
    if (fileIndex !== -1) {
      uploadingFiles.value[fileIndex].status = 'exception'
    }
    ElMessage.error(`上传失败: ${file.name}`)
  }
}

const copyUrl = async (url: string) => {
  await window.electronAPI.copyToClipboard(url)
  ElMessage.success('URL 已复制到剪贴板')
}

const handleDelete = async (image: ImageRecord) => {
  try {
    await ElMessageBox.confirm('确定要删除这张图片吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning',
    })

    await window.electronAPI.deleteImage(image.id, image.key)
    ElMessage.success('删除成功')
    await loadImages()
    await loadStats()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}

const handleImageError = (event: Event) => {
  const img = event.target as HTMLImageElement
  img.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2YzZjRmNiIvPjx0ZXh0IHg9IjUwIiB5PSI1MCIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMTQiIGZpbGw9IiM5Y2EzYWYiIHRleHQtYW5jaG9yPSJtaWRkbGUiPkltYWdlIEVycm9yPC90ZXh0Pjwvc3ZnPg=='
}

onMounted(async () => {
  await loadConfig()
  await loadImages()
  await loadStats()

  const savedTheme = localStorage.getItem('theme')
  isDark.value = savedTheme === 'dark'
  if (isDark.value) {
    document.documentElement.classList.add('dark-theme')
  }
})
</script>

<style scoped>
.main-layout {
  display: flex;
  height: 100%;
  background: #f5f7fa;
}

.main-layout.dark-theme {
  background: #1a1a1a;
}

.sidebar {
  width: 260px;
  background: #fff;
  border-right: 1px solid #e4e7ed;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.dark-theme .sidebar {
  background: #2d2d2d;
  border-right-color: #404040;
}

.sidebar-header h2 {
  color: #409eff;
  font-size: 24px;
  margin: 0;
}

.dark-theme .sidebar-header h2 {
  color: #409eff;
}

.config-section,
.stats-section {
  width: 100%;
}

.stat-item {
  display: flex;
  justify-content: space-between;
  padding: 8px 0;
}

.stat-label {
  color: #909399;
}

.dark-theme .stat-label {
  color: #909399;
}

.stat-value {
  font-weight: bold;
  color: #303133;
}

.dark-theme .stat-value {
  color: #e5e5e5;
}

.theme-toggle {
  margin-top: auto;
}

.main-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.upload-area {
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
}

.upload-area:hover,
.upload-area.drag-over {
  border-color: #409eff;
  background: #ecf5ff;
}

.dark-theme .upload-area {
  border-color: #404040;
}

.dark-theme .upload-area:hover,
.dark-theme .upload-area.drag-over {
  border-color: #409eff;
  background: #1a3a5c;
}

.upload-icon {
  font-size: 48px;
  color: #909399;
}

.upload-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}

.upload-progress-list {
  margin-top: 20px;
}

.upload-item {
  margin-bottom: 12px;
}

.file-name {
  display: block;
  margin-bottom: 8px;
  font-size: 14px;
  color: #606266;
}

.dark-theme .file-name {
  color: #c0c4cc;
}

.search-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-header .el-input {
  width: 250px;
}

.image-list {
  min-height: 300px;
}

.empty-state {
  padding: 40px 0;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
}

.image-card {
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transition: all 0.3s;
}

.image-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.dark-theme .image-card {
  background: #2d2d2d;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.image-preview {
  width: 100%;
  height: 150px;
  overflow: hidden;
  background: #f5f7fa;
}

.dark-theme .image-preview {
  background: #404040;
}

.image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.image-info {
  padding: 12px;
}

.image-name {
  font-size: 14px;
  font-weight: bold;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  margin: 0 0 4px 0;
}

.dark-theme .image-name {
  color: #e5e5e5;
}

.image-time,
.image-size {
  font-size: 12px;
  color: #909399;
  margin: 2px 0;
}

.image-actions {
  padding: 12px;
  display: flex;
  gap: 8px;
}

.image-actions .el-button {
  flex: 1;
  font-size: 12px;
}
</style>
