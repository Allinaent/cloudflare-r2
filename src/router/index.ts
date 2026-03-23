import { createRouter, createWebHashHistory } from 'vue-router'
import ConfigView from '@/views/ConfigView.vue'
import MainView from '@/views/MainView.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/',
      name: 'main',
      component: MainView
    },
    {
      path: '/config',
      name: 'config',
      component: ConfigView
    }
  ]
})

export default router
