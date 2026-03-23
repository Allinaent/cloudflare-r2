<script setup lang="ts">
import { reactive, ref } from 'vue'
import { UploadProgress, UploadRecord } from '../types'
import { ElMessage, ElProgress } from 'element-plus'

const emit = defineEmits<{
  (e: 'upload-success', record: UploadRecord): void
}>()

const fileInputRef = ref<HTMLInputElement | null>(null)

const uploadState = reactive({
  isDragging: false,
  isUploading: false,
  progress: {
    loaded: 0,
    total: 0,
    percentage: 0,
  } as UploadProgress,
  currentFile: null as File | null,
  customFileName: '',
  showFileNameInput: false,
})

const generateFileName = (originalName: string): string => {
  const timestamp = Date.now()
  const ext = originalName.split('.').pop()
  const name = originalName.replace(`.${ext}`, '')
  return `${name}_${timestamp}.${ext}`
}

const getObjectUrl = (file: File): string => {
  return URL.createObjectURL(file)
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const handleDragOver = (e: DragEvent) => {
  e.preventDefault()
  uploadState.isDragging = true
}

const handleDragLeave = () => {
  uploadState.isDragging = false
}

const handleDrop = (e: DragEvent) => {
  e.preventDefault()
  uploadState.isDragging = false
  
  const files = e.dataTransfer?.files
  if (files && files.length > 0) {
    handleFileSelect(files[0])
  }
}

const handleFileInput = (e: Event) => {
  const input = e.target as HTMLInputElement
  const files = input.files
  if (files && files.length > 0) {
    handleFileSelect(files[0])
  }
  input.value = ''
}

const handleFileSelect = (file: File) => {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
  
  if (!allowedTypes.includes(file.type)) {
    ElMessage.error('不支持的文件格式，请上传 PNG/JPG/GIF/WebP 格式的图片')
    return
  }
  
  if (file.size > 10 * 1024 * 1024) {
    ElMessage.error('文件大小不能超过 10MB')
    return
  }
  
  uploadState.currentFile = file
  uploadState.customFileName = generateFileName(file.name)
  uploadState.showFileNameInput = true
}

const handleUpload = async () => {
  if (!uploadState.currentFile) return
  
  uploadState.isUploading = true
  uploadState.progress = { loaded: 0, total: 100, percentage: 0 }
  
  try {
    const reader = new FileReader()
    
    reader.onload = async (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer
      const fileName = uploadState.customFileName || generateFileName(uploadState.currentFile!.name)
      
      try {
        const result = await window.electronAPI.uploadImage(
          arrayBuffer,
          fileName,
          uploadState.currentFile!.type
        )
        
        uploadState.progress.percentage = 100
        uploadState.progress.loaded = 100
        
        if (result.success && result.data) {
          await window.electronAPI.copyToClipboard(result.data.url)
          ElMessage.success(`上传成功！URL 已复制到剪贴板`)
          emit('upload-success', result.data)
        } else {
          throw new Error(result.error || '上传失败')
        }
        
        setTimeout(() => {
          resetUploadState()
        }, 1000)
      } catch (error: any) {
        ElMessage.error(`上传失败: ${error.message || '未知错误'}`)
        resetUploadState()
      }
    }
    
    reader.onerror = () => {
      ElMessage.error('读取文件失败')
      resetUploadState()
    }
    
    reader.readAsArrayBuffer(uploadState.currentFile)
  } catch (error: any) {
    ElMessage.error(`上传失败: ${error.message || '未知错误'}`)
    resetUploadState()
  }
}

const resetUploadState = () => {
  uploadState.isUploading = false
  uploadState.currentFile = null
  uploadState.customFileName = ''
  uploadState.showFileNameInput = false
  uploadState.progress = { loaded: 0, total: 0, percentage: 0 }
}

const handleCancel = () => {
  resetUploadState()
}
</script>

<template>
  <div class="upload-area-container">
    <div class="upload-header">
      <h3>上传图片</h3>
      <p>支持拖拽或点击选择图片（PNG/JPG/GIF/WebP，最大 10MB）</p>
    </div>
    
    <div
      class="upload-dropzone"
      :class="{ 'is-dragging': uploadState.isDragging, 'is-uploading': uploadState.isUploading }"
      @dragover="handleDragOver"
      @dragleave="handleDragLeave"
      @drop="handleDrop"
    >
      <template v-if="!uploadState.currentFile">
        <el-icon class="upload-icon"><Upload /></el-icon>
        <p class="upload-text">
          拖拽图片到此处，或
          <el-button type="primary" link @click="fileInputRef?.click()">
            点击选择
          </el-button>
        </p>
        <input
          ref="fileInputRef"
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          style="display: none"
          @change="handleFileInput"
        />
      </template>
      
      <template v-else>
        <div class="file-preview">
          <img 
            :src="getObjectUrl(uploadState.currentFile!)" 
            alt="preview" 
            class="preview-image"
          />
          <div class="file-info">
            <p class="file-name">{{ uploadState.currentFile?.name }}</p>
            <p class="file-size">{{ formatFileSize(uploadState.currentFile?.size || 0) }}</p>
          </div>
        </div>
        
        <div v-if="uploadState.showFileNameInput && !uploadState.isUploading" class="file-name-input">
          <el-input
            v-model="uploadState.customFileName"
            placeholder="输入自定义文件名（可选）"
            clearable
            size="small"
          />
        </div>
        
        <div v-if="uploadState.isUploading" class="upload-progress">
          <el-progress 
            :percentage="uploadState.progress.percentage" 
            :stroke-width="8"
            status="success"
          />
          <p class="progress-text">正在上传中...</p>
        </div>
        
        <div v-if="!uploadState.isUploading" class="upload-actions">
          <el-button @click="handleCancel">取消</el-button>
          <el-button type="primary" @click="handleUpload">开始上传</el-button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.upload-area-container {
  padding: 24px;
  background: #fff;
  border-radius: 12px;
  margin: 20px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.upload-header {
  margin-bottom: 20px;
}

.upload-header h3 {
  margin: 0 0 8px 0;
  color: #1e293b;
  font-size: 18px;
  font-weight: 600;
}

.upload-header p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.upload-dropzone {
  border: 2px dashed #cbd5e1;
  border-radius: 12px;
  padding: 40px;
  text-align: center;
  transition: all 0.3s ease;
  background: #f8fafc;
}

.upload-dropzone.is-dragging {
  border-color: #3b82f6;
  background: #eff6ff;
}

.upload-dropzone.is-uploading {
  opacity: 0.7;
  pointer-events: none;
}

.upload-icon {
  font-size: 48px;
  color: #94a3b8;
  margin-bottom: 16px;
}

.upload-text {
  margin: 0;
  color: #64748b;
  font-size: 14px;
}

.file-preview {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  margin-bottom: 20px;
}

.preview-image {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
}

.file-info {
  text-align: left;
}

.file-name {
  margin: 0 0 4px 0;
  color: #1e293b;
  font-size: 14px;
  font-weight: 500;
  max-width: 200px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-size {
  margin: 0;
  color: #64748b;
  font-size: 12px;
}

.file-name-input {
  max-width: 300px;
  margin: 0 auto 20px auto;
}

.upload-progress {
  max-width: 300px;
  margin: 0 auto;
}

.progress-text {
  margin: 12px 0 0 0;
  color: #64748b;
  font-size: 13px;
}

.upload-actions {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 20px;
}
</style>
