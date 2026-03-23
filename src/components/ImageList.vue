<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { UploadRecord } from '../types';
import { ElMessage, ElMessageBox, ElImageViewer } from 'element-plus';
const imageList = ref<UploadRecord[]>([]);
const loading = ref(false);
const searchKeyword = ref('');
const currentPage = ref(1);
const pageSize = 12;
const total = ref(0);
const showViewer = ref(false);
const viewerIndex = ref(0);
const viewerImages = ref<string[]>([]);
const loadImageList = async () => {
 loading.value = true;
 try {
 const result = await window.electronAPI.getUploadRecords(searchKeyword.value);
 if (result.success && result.data) {
 imageList.value = result.data;
 total.value = result.data.length;
 } else {
 throw new Error(result.error || '加载失败');
 }
 }
 catch (error: any) {
 ElMessage.error(error.message || '加载图片列表失败');
 }
 finally {
 loading.value = false;
 }
};
const handleSearch = () => {
 currentPage.value = 1;
 loadImageList();
};
const handleReset = () => {
 searchKeyword.value = '';
 currentPage.value = 1;
 loadImageList();
};
const handleCopyUrl = async (url: string) => {
 try {
 const result = await window.electronAPI.copyToClipboard(url);
 if (result.success) {
 ElMessage.success('URL 已复制到剪贴板');
 } else {
 throw new Error(result.error);
 }
 }
 catch (error: any) {
 ElMessage.error(error.message || '复制失败');
 }
};
const handlePreview = (_record: UploadRecord, index: number) => {
 viewerImages.value = imageList.value.map(item => item.url);
 viewerIndex.value = index;
 showViewer.value = true;
};
const handleDelete = async (record: UploadRecord) => {
 try {
 await ElMessageBox.confirm(`确定要删除图片 "${record.fileName}" 吗？此操作将同时删除云端文件和本地记录，无法恢复。`, '确认删除', {
 confirmButtonText: '确认删除',
 cancelButtonText: '取消',
 type: 'warning',
 confirmButtonClass: 'el-button--danger',
 });
 loading.value = true;
 const result = await window.electronAPI.deleteRecord(record.id, record.key);
 if (result.success) {
 ElMessage.success('删除成功');
 loadImageList();
 } else {
 throw new Error(result.error || '删除失败');
 }
 }
 catch (error) {
 if (error !== 'cancel') {
 ElMessage.error('删除失败');
 }
 }
 finally {
 loading.value = false;
 }
};
const formatFileSize = (bytes: number): string => {
 if (bytes === 0)
 return '0 B';
 const k = 1024;
 const sizes = ['B', 'KB', 'MB', 'GB'];
 const i = Math.floor(Math.log(bytes) / Math.log(k));
 return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};
const formatTime = (timeStr: string): string => {
 const date = new Date(timeStr);
 return date.toLocaleString('zh-CN', {
 year: 'numeric',
 month: '2-digit',
 day: '2-digit',
 hour: '2-digit',
 minute: '2-digit',
 });
};
const paginatedList = computed(() => {
 const start = (currentPage.value - 1) * pageSize;
 const end = start + pageSize;
 return imageList.value.slice(start, end);
});
onMounted(() => {
 loadImageList();
});
</script>

<template>
  <div class="image-list-container">
    <div class="list-header">
      <h3>图片管理</h3>
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="按图片名搜索..."
          style="width: 300px"
          clearable
          @keyup.enter="handleSearch"
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
        <el-button type="primary" @click="handleSearch" :loading="loading">
          搜索
        </el-button>
        <el-button @click="handleReset">重置</el-button>
      </div>
    </div>
    
    <div class="list-content">
      <div v-if="loading" class="loading-state">
        <el-icon class="loading-icon"><Loading /></el-icon>
        <p>加载中...</p>
      </div>
      
      <div v-else-if="imageList.length === 0" class="empty-state">
        <el-icon class="empty-icon"><Picture /></el-icon>
        <p>暂无图片记录</p>
        <p class="empty-tip">上传第一张图片开始使用吧</p>
      </div>
      
      <div v-else class="image-grid">
        <div
          v-for="(item, index) in paginatedList"
          :key="item.id"
          class="image-card"
        >
          <div class="card-cover" @click="handlePreview(item, index)">
            <img :src="item.url" :alt="item.fileName" class="cover-image" />
            <div class="cover-overlay">
              <el-icon class="overlay-icon"><View /></el-icon>
              <span>点击预览</span>
            </div>
          </div>
          
          <div class="card-content">
            <p class="file-name" :title="item.fileName">{{ item.fileName }}</p>
            <div class="file-meta">
              <span class="meta-item">{{ formatFileSize(item.fileSize) }}</span>
              <span class="meta-item">{{ formatTime(item.uploadTime) }}</span>
            </div>
          </div>
          
          <div class="card-actions">
            <el-button
              size="small"
              type="primary"
              link
              @click="handleCopyUrl(item.url)"
            >
              <el-icon><CopyDocument /></el-icon>
              复制链接
            </el-button>
            <el-button
              size="small"
              type="danger"
              link
              @click="handleDelete(item)"
            >
              <el-icon><Delete /></el-icon>
              删除
            </el-button>
          </div>
        </div>
      </div>
      
      <div v-if="imageList.length > 0" class="pagination-wrapper">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next, jumper"
          background
        />
      </div>
    </div>
    
    <el-image-viewer
      v-if="showViewer"
      :url-list="viewerImages"
      :initial-index="viewerIndex"
      :hide-on-click-modal="true"
      @close="showViewer = false"
    />
  </div>
</template>

<style scoped>
.image-list-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0 20px 20px 20px;
  overflow: hidden;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background: #fff;
  border-radius: 12px 12px 0 0;
  border-bottom: 1px solid #e2e8f0;
}

.list-header h3 {
  margin: 0;
  color: #1e293b;
  font-size: 18px;
  font-weight: 600;
}

.search-bar {
  display: flex;
  gap: 12px;
  align-items: center;
}

.list-content {
  flex: 1;
  background: #fff;
  border-radius: 0 0 12px 12px;
  padding: 20px;
  overflow-y: auto;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: #94a3b8;
}

.loading-icon,
.empty-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.loading-icon {
  animation: rotating 1.5s linear infinite;
}

@keyframes rotating {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.empty-state p {
  margin: 0 0 8px 0;
  font-size: 14px;
}

.empty-tip {
  font-size: 12px !important;
  color: #cbd5e1;
}

.image-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.image-card {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  overflow: hidden;
  transition: all 0.3s ease;
  background: #fff;
}

.image-card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.card-cover {
  position: relative;
  width: 100%;
  height: 150px;
  overflow: hidden;
  cursor: pointer;
}

.cover-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}

.card-cover:hover .cover-image {
  transform: scale(1.05);
}

.cover-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.card-cover:hover .cover-overlay {
  opacity: 1;
}

.overlay-icon {
  font-size: 24px;
  margin-bottom: 8px;
}

.cover-overlay span {
  font-size: 12px;
}

.card-content {
  padding: 12px;
}

.file-name {
  margin: 0 0 8px 0;
  color: #1e293b;
  font-size: 13px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.meta-item {
  color: #94a3b8;
  font-size: 11px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-actions {
  display: flex;
  padding: 8px 12px;
  border-top: 1px solid #f1f5f9;
}

.card-actions .el-button {
  flex: 1;
  justify-content: center;
  padding: 4px 8px;
}

.pagination-wrapper {
  display: flex;
  justify-content: center;
  padding-top: 20px;
  margin-top: 20px;
  border-top: 1px solid #e2e8f0;
}
</style>
