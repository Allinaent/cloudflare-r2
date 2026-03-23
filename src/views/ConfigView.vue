<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { R2Config } from '@/types'

const router = useRouter()
const formRef = ref()
const loading = ref(false)
const isEdit = ref(false)

const form = ref<R2Config>({
  accessKeyId: '',
  secretAccessKey: '',
  endpoint: '',
  bucket: '',
  publicUrl: ''
})

const rules = {
  accessKeyId: [{ required: true, message: '请输入 Access Key ID', trigger: 'blur' }],
  secretAccessKey: [{ required: true, message: '请输入 Secret Access Key', trigger: 'blur' }],
  endpoint: [{ required: true, message: '请输入 Endpoint', trigger: 'blur' }],
  bucket: [{ required: true, message: '请输入 Bucket 名称', trigger: 'blur' }]
}

onMounted(async () => {
  const config = await window.electronAPI.config.get()
  if (config) {
    form.value = config
    isEdit.value = true
  }
})

const handleSubmit = async () => {
  await formRef.value.validate()
  loading.value = true
  try {
    await window.electronAPI.config.save(form.value)
    ElMessage.success(isEdit.value ? '配置已更新' : '配置保存成功')
    router.push('/')
  } catch (error) {
    ElMessage.error('保存配置失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="config-page">
    <el-card class="config-card">
      <template #header>
        <div class="card-header">
          <span>{{ isEdit ? '修改配置' : '首次配置' }}</span>
        </div>
      </template>
      
      <el-form ref="formRef" :model="form" :rules="rules" label-width="140px" class="config-form">
        <el-form-item label="Access Key ID" prop="accessKeyId">
          <el-input v-model="form.accessKeyId" placeholder="请输入 Access Key ID" />
        </el-form-item>
        
        <el-form-item label="Secret Access Key" prop="secretAccessKey">
          <el-input 
            v-model="form.secretAccessKey" 
            type="password" 
            placeholder="请输入 Secret Access Key"
            show-password
          />
        </el-form-item>
        
        <el-form-item label="Endpoint" prop="endpoint">
          <el-input v-model="form.endpoint" placeholder="例如: https://xxx.r2.cloudflarestorage.com" />
        </el-form-item>
        
        <el-form-item label="Bucket 名称" prop="bucket">
          <el-input v-model="form.bucket" placeholder="请输入 Bucket 名称" />
        </el-form-item>
        
        <el-form-item label="公开访问 URL" prop="publicUrl">
          <el-input v-model="form.publicUrl" placeholder="可选，例如: https://pub-xxx.r2.dev" />
          <div class="form-tip">用于生成图片的公开访问链接</div>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" :loading="loading" @click="handleSubmit">
            {{ isEdit ? '更新配置' : '保存配置' }}
          </el-button>
          <el-button v-if="isEdit" @click="router.push('/')">返回</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<style scoped>
.config-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background-color: var(--el-bg-color-page);
}

.config-card {
  width: 600px;
}

.card-header {
  font-size: 18px;
  font-weight: 500;
}

.form-tip {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  margin-top: 4px;
}
</style>
