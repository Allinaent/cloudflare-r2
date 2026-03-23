<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Upload, Search, Setting, Delete, CopyDocument, Picture } from '@element-plus/icons-vue'
import type { UploadRecord, Stats } from '@/types'

const router = useRouter()

const searchKeyword = ref('')
const records = ref<UploadRecord[]>([])
const stats = ref<Stats>({ totalFiles: 0, totalSize: 0 })
const uploadRef = ref()
const isDragging = ref(false)
const uploading = ref(false)
const uploadProgress = ref(0)
const customName = ref('')
const showCustomName = ref(false)
const pendingFiles = ref<string[]>([])

const formatSize = (bytes: number) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

const formatDate = (timestamp: number) => {
  return new Date(timestamp).toLocaleString('zh-CN')
}

const loadStats = async () => {
  stats.value = await window.electronAPI.records.getStats()
}

const loadRecords = async () => {
  if (searchKeyword.value) {
    records.value = await window.electronAPI.records.search(searchKeyword.value)
  } else {
    records.value = await window.electronAPI.records.getAll()
  }
}

const handleSearch = () => {
  loadRecords()
}

const handleSelectFiles = async () => {
  const files = await window.electronAPI.upload.selectFiles()
  if (files.length > 0) {
    pendingFiles.value = files
    showCustomName.value = true
  }
}

const handleDrop = (e: DragEvent) => {
  isDragging.value = false
  const files = Array.from(e.dataTransfer?.files || [])
    .filter(f => /\.(png|jpg|jpeg|gif|webp)$/i.test(f.name))
    .map(f => (f as any).path)
  
  if (files.length > 0) {
    pendingFiles.value = files
    showCustomName.value = true
  }
}

const handleUpload = async () => {
  if (pendingFiles.value.length === 0) return
  
  uploading.value = true
  uploadProgress.value = 0
  
  try {
    for (let i = 0; i < pendingFiles.value.length; i++) {
      const result = await window.electronAPI.upload.upload(
        pendingFiles.value[i],
        pendingFiles.value.length === 1 ? customName.value || undefined : undefined
      )
      
      await window.electronAPI.upload.copyUrl(result.url)
      ElMessage.success(`${result.name} 上传成功，链接已复制`)
      uploadProgress.value = ((i + 1) / pendingFiles.value.length) * 100
    }
    
    customName.value = ''
    showCustomName.value = false
    pendingFiles.value = []
    await loadRecords()
    await loadStats()
  } catch (error: any) {
    ElMessage.error(error.message || '上传失败')
  } finally {
    uploading.value = false
  }
}

const handleCopyUrl = async (url: string) => {
  await window.electronAPI.upload.copyUrl(url)
  ElMessage.success('链接已复制')
}

const handleDelete = async (record: UploadRecord) => {
  try {
    await ElMessageBox.confirm('确定要删除这张图片吗？此操作不可恢复。', '删除确认', {
      type: 'warning'
    })
    
    await window.electronAPI.records.delete(record.id, record.name)
    ElMessage.success('删除成功')
    await loadRecords()
    await loadStats()
  } catch {}
}

const goToConfig = () => {
  router.push('/config')
}

onMounted(() => {
  loadRecords()
  loadStats()
})
</script>

<template>
  <div class="main-layout">
    <div class="sidebar">
      <div class="sidebar-header">
        <h2>R2 图床</h2>
      </div>
      
      <div class="stats-card">
        <div class="stats-item">
          <span class="stats-value">{{ stats.totalFiles }}</span>
          <span class="stats-label">已上传</span>
        </div>
        <div class="stats-item">
          <span class="stats-value">{{ formatSize(stats.totalSize) }}</span>
          <span class="stats-label">总大小</span>
        </div>
      </div>
      
      <div class="sidebar-menu">
        <el-button type="primary" class="upload-btn" @click="handleSelectFiles">
          <el-icon><Upload /></el-icon>
          选择图片上传
        </el-button>
        
        <el-button class="config-btn" @click="goToConfig">
          <el-icon><Setting /></el-icon>
          配置设置
        </el-button>
      </div>
    </div>
    
    <div class="main-content">
      <div 
        class="upload-area"
        :class="{ dragover: isDragging }"
        @dragover.prevent="isDragging = true"
        @dragleave="isDragging = false"
        @drop.prevent="handleDrop"
        @click="handleSelectFiles"
      >
        <el-icon :size="48" color="#909399"><Upload /></el-icon>
        <p class="upload-text">拖拽图片到此处或点击选择</p>
        <p class="upload-hint">支持 PNG、JPG、GIF、WebP 格式</p>
      </div>
      
      <el-dialog v-model="showCustomName" title="上传设置" width="400px">
        <el-form label-width="80px">
          <el-form-item label="自定义名称">
            <el-input 
              v-model="customName" 
              placeholder="留空则自动生成（原文件名+时间戳）"
            />
          </el-form-item>
          <el-form-item label="待上传">
            <span>{{ pendingFiles.length }} 个文件</span>
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="showCustomName = false">取消</el-button>
          <el-button type="primary" :loading="uploading" @click="handleUpload">
            开始上传
          </el-button>
        </template>
      </el-dialog>
      
      <div v-if="uploading" class="progress-bar">
        <el-progress :percentage="uploadProgress" :stroke-width="8" />
      </div>
      
      <div class="search-section">
        <el-input
          v-model="searchKeyword"
          placeholder="按图片名搜索..."
          :prefix-icon="Search"
          clearable
          @input="handleSearch"
          class="search-input"
        />
      </div>
      
      <div class="records-section">
        <div v-if="records.length === 0" class="empty-state">
          <el-icon :size="64" color="#c0c4cc"><Picture /></el-icon>
          <p>暂无上传记录</p>
        </div>
        
        <div v-else class="records-grid">
          <el-card v-for="record in records" :key="record.id" class="record-card" shadow="hover">
            <img :src="record.url" :alt="record.name" class="thumbnail" @click="handleCopyUrl(record.url)" />
            <div class="record-info">
              <div class="record-name" :title="record.name">{{ record.name }}</div>
              <div class="record-meta">
                <span>{{ formatSize(record.size) }}</span>
                <span>{{ formatDate(record.uploadTime) }}</span>
              </div>
            </div>
            <div class="record-actions">
              <el-button type="primary" size="small" @click="handleCopyUrl(record.url)">
                <el-icon><CopyDocument /></el-icon>
              </el-button>
              <el-button type="danger" size="small" @click="handleDelete(record)">
                <el-icon><Delete /></el-icon>
              </el-button>
            </div>
          </el-card>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.main-layout {
  display: flex;
  height: 100vh;
}

.sidebar {
  width: 260px;
  background-color: var(--el-bg-color-page);
  border-right: 1px solid var(--el-border-color-light);
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.sidebar-header h2 {
  margin: 0 0 20px 0;
  font-size: 20px;
  color: var(--el-text-color-primary);
}

.stats-card {
  background: linear-gradient(135deg, var(--el-color-primary-light-3), var(--el-color-primary));
  color: white;
  border-radius: 8px;
  padding: 16px;
  display: flex;
  justify-content: space-around;
  margin-bottom: 20px;
}

.stats-item {
  text-align: center;
}

.stats-value {
  display: block;
  font-size: 24px;
  font-weight: 600;
}

.stats-label {
  font-size: 12px;
  opacity: 0.9;
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.upload-btn, .config-btn {
  width: 100%;
}

.main-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.upload-area {
  border: 2px dashed var(--el-border-color);
  border-radius: 8px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  margin-bottom: 20px;
}

.upload-area:hover,
.upload-area.dragover {
  border-color: var(--el-color-primary);
  background-color: var(--el-color-primary-light-9);
}

.upload-text {
  margin: 16px 0 8px;
  font-size: 16px;
  color: var(--el-text-color-primary);
}

.upload-hint {
  margin: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.progress-bar {
  margin-bottom: 20px;
}

.search-section {
  margin-bottom: 20px;
}

.search-input {
  max-width: 400px;
}

.empty-state {
  text-align: center;
  padding: 60px 0;
  color: var(--el-text-color-secondary);
}

.empty-state p {
  margin-top: 16px;
}

.records-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
}

.record-card {
  cursor: pointer;
}

.thumbnail {
  width: 100%;
  height: 140px;
  object-fit: cover;
  border-radius: 4px;
}

.record-info {
  padding: 12px 0 8px;
}

.record-name {
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--el-text-color-primary);
}

.record-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}

.record-actions {
  display: flex;
  gap: 8px;
  padding-top: 8px;
  border-top: 1px solid var(--el-border-color-lighter);
}
</style>
