<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()
const loading = ref(true)

onMounted(async () => {
  const hasConfig = await window.electronAPI.config.has()
  if (!hasConfig) {
    router.push('/config')
  }
  loading.value = false
})
</script>

<template>
  <div class="app-container">
    <el-config-provider :locale="zhCn">
      <div v-if="loading" class="loading-container">
        <el-icon class="is-loading" :size="40">
          <Loading />
        </el-icon>
      </div>
      <router-view v-else />
    </el-config-provider>
  </div>
</template>

<script lang="ts">
import { Loading } from '@element-plus/icons-vue'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'

export default {
  components: { Loading },
  data() {
    return { zhCn }
  }
}
</script>

<style>
html, body, #app {
  margin: 0;
  padding: 0;
  height: 100%;
  overflow: hidden;
}

.app-container {
  height: 100%;
  background-color: var(--el-bg-color);
}

.loading-container {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}
</style>
