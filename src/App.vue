<script setup lang="ts">
import { ref, onMounted } from 'vue'
import ConfigPanel from './components/ConfigPanel.vue'
import UploadArea from './components/UploadArea.vue'
import ImageList from './components/ImageList.vue'
import { ElMessage } from 'element-plus'

const showConfig = ref(false)
const isConfigured = ref(false)
const uploadKey = ref(0)

const checkConfig = async () => {
  try {
    const result = await window.electronAPI.getConfig()
    isConfigured.value = !!(result.success && result.data && result.data.accessKeyId && result.data.secretAccessKey)
  } catch (error) {
    isConfigured.value = false
  }
}

const handleConfigSaved = () => {
  showConfig.value = false
  isConfigured.value = true
  ElMessage.success('配置保存成功！')
  uploadKey.value++
}

const handleOpenConfig = () => {
  showConfig.value = true
}

const handleUploadSuccess = () => {
  uploadKey.value++
}

onMounted(() => {
  checkConfig()
})
</script>

<template>
  <div class="app-container">
    <el-config-provider>
      <div class="main-layout">
        <aside class="sidebar">
          <div class="sidebar-header">
            <h2>R2 图床</h2>
            <p>Cloudflare R2 图床客户端</p>
          </div>
          
          <div class="sidebar-content">
            <ConfigPanel 
              :show-by-default="!isConfigured"
              @config-saved="handleConfigSaved"
            />
            
            <div class="sidebar-actions">
              <el-button 
                type="primary" 
                @click="handleOpenConfig"
                class="config-btn"
              >
                <el-icon><Setting /></el-icon>
                配置设置
              </el-button>
            </div>
          </div>
          
          <div class="sidebar-footer">
            <p>版本 1.0.0</p>
          </div>
        </aside>
        
        <main class="content">
          <div v-if="!isConfigured && !showConfig" class="welcome-screen">
            <el-icon class="welcome-icon"><Picture /></el-icon>
            <h2>欢迎使用 R2 图床</h2>
            <p>请先配置您的 Cloudflare R2 存储信息</p>
            <el-button type="primary" size="large" @click="handleOpenConfig">
              开始配置
            </el-button>
          </div>
          
          <template v-else>
            <UploadArea 
              :key="uploadKey"
              @upload-success="handleUploadSuccess"
            />
            <ImageList :key="uploadKey" />
          </template>
        </main>
      </div>
    </el-config-provider>
  </div>
</template>

<style scoped>
.app-container {
  height: 100vh;
  overflow: hidden;
}

.main-layout {
  display: flex;
  height: 100%;
}

.sidebar {
  width: 280px;
  background: linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%);
  border-right: 1px solid #e2e8f0;
  display: flex;
  flex-direction: column;
}

.sidebar-header {
  padding: 30px 20px;
  text-align: center;
  border-bottom: 1px solid #e2e8f0;
}

.sidebar-header h2 {
  margin: 0 0 8px 0;
  color: #1e293b;
  font-size: 24px;
  font-weight: 600;
}

.sidebar-header p {
  margin: 0;
  color: #64748b;
  font-size: 13px;
}

.sidebar-content {
  flex: 1;
  padding: 20px;
  overflow-y: auto;
}

.sidebar-actions {
  margin-top: 20px;
}

.config-btn {
  width: 100%;
  justify-content: center;
}

.sidebar-footer {
  padding: 15px 20px;
  text-align: center;
  border-top: 1px solid #e2e8f0;
}

.sidebar-footer p {
  margin: 0;
  color: #94a3b8;
  font-size: 12px;
}

.content {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #f1f5f9;
}

.welcome-screen {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
  text-align: center;
}

.welcome-icon {
  font-size: 80px;
  color: #3b82f6;
  margin-bottom: 24px;
}

.welcome-screen h2 {
  margin: 0 0 12px 0;
  color: #1e293b;
  font-size: 28px;
  font-weight: 600;
}

.welcome-screen p {
  margin: 0 0 32px 0;
  color: #64748b;
  font-size: 16px;
}
</style>
