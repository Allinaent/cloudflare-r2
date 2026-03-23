<template>
  <div class="app-container" :class="{ 'dark-theme': isDark }">
    <el-config-provider :locale="zhCn">
      <MainLayout />
    </el-config-provider>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import MainLayout from './views/MainLayout.vue'

const isDark = ref(false)

onMounted(() => {
  const savedTheme = localStorage.getItem('theme')
  isDark.value = savedTheme === 'dark'
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  height: 100%;
  width: 100%;
}

.app-container {
  height: 100%;
  background: #f5f7fa;
}

.app-container.dark-theme {
  background: #1a1a1a;
}
</style>
