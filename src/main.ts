import { createApp } from 'vue'

import './core/styles/main.css'
import { appRouter } from './features/router/infrastructure/appRouter'
import AppShell from './core/ui/AppShell.vue'

createApp(AppShell)
  .use(appRouter)
  .mount('#app')
