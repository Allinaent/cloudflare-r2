<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { R2Config } from '../types'
import { ElMessage, ElForm } from 'element-plus'

const emit = defineEmits<{
  (e: 'config-saved'): void
}>()

const props = defineProps<{
  showByDefault?: boolean
}>()

const formRef = ref<InstanceType<typeof ElForm>>()
const dialogVisible = ref(false)
const loading = ref(false)
const testing = ref(false)

const form = ref<R2Config>({
  accessKeyId: '',
  secretAccessKey: '',
  endpoint: '',
  bucket: '',
  customDomain: '',
})

const rules = {
  accessKeyId: [
    { required: true, message: '请输入 Access Key ID', trigger: 'blur' }
  ],
  secretAccessKey: [
    { required: true, message: '请输入 Secret Access Key', trigger: 'blur' }
  ],
  endpoint: [
    { required: true, message: '请输入 Endpoint', trigger: 'blur' }
  ],
  bucket: [
    { required: true, message: '请输入 Bucket 名称', trigger: 'blur' }
  ],
}

const loadConfig = async () => {
  try {
    const result = await window.electronAPI.getConfig()
    if (result.success && result.data) {
      Object.assign(form.value, result.data)
    }
  } catch (error) {
    console.error('加载配置失败:', error)
  }
}

const handleTestConnection = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    testing.value = true
    
    const result = await window.electronAPI.testConnection(form.value)
    
    if (result.success && result.data) {
      ElMessage.success('连接测试成功！')
    } else {
      ElMessage.error(result.error || '连接测试失败，请检查配置')
    }
  } catch (error) {
    ElMessage.error('请先填写必填项')
  } finally {
    testing.value = false
  }
}

const handleSave = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    loading.value = true
    
    const result = await window.electronAPI.saveConfig(form.value)
    
    if (result.success) {
      ElMessage.success('配置保存成功！')
      dialogVisible.value = false
      emit('config-saved')
    } else {
      ElMessage.error(result.error || '保存失败')
    }
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

const openDialog = () => {
  dialogVisible.value = true
  loadConfig()
}

defineExpose({
  openDialog,
})

onMounted(() => {
  if (props.showByDefault) {
    openDialog()
  }
})
</script>

<template>
  <el-dialog 
    v-model="dialogVisible" 
    title="R2 配置" 
    width="500px"
    :close-on-click-modal="false"
  >
    <el-form 
      ref="formRef" 
      :model="form" 
      :rules="rules" 
      label-width="120px"
    >
      <el-form-item label="Access Key ID" prop="accessKeyId">
        <el-input 
          v-model="form.accessKeyId" 
          placeholder="请输入 Access Key ID"
          clearable
        />
      </el-form-item>
      
      <el-form-item label="Secret Access Key" prop="secretAccessKey">
        <el-input 
          v-model="form.secretAccessKey" 
          type="password"
          placeholder="请输入 Secret Access Key"
          show-password
          clearable
        />
      </el-form-item>
      
      <el-form-item label="Endpoint" prop="endpoint">
        <el-input 
          v-model="form.endpoint" 
          placeholder="例如: https://xxx.r2.cloudflarestorage.com"
          clearable
        />
      </el-form-item>
      
      <el-form-item label="Bucket 名称" prop="bucket">
        <el-input 
          v-model="form.bucket" 
          placeholder="请输入 Bucket 名称"
          clearable
        />
      </el-form-item>
      
      <el-form-item label="自定义域名" prop="customDomain">
        <el-input 
          v-model="form.customDomain" 
          placeholder="可选: 自定义域名，如 https://cdn.example.com"
          clearable
        />
      </el-form-item>
    </el-form>
    
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button 
          :loading="testing" 
          @click="handleTestConnection"
        >
          测试连接
        </el-button>
        <el-button 
          type="primary" 
          :loading="loading" 
          @click="handleSave"
        >
          保存配置
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>
