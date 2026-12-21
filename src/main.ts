import { installUserActivity } from './utils/userActivity'
import { createApp } from 'vue'
import 'element-plus/es/components/message/style/css'
import './style.css'
import './components/overlay/theme.css'
import App from './App.vue'
import router from './router'
import 'element-plus/es/components/message-box/style/css'
import { ElLoading } from 'element-plus'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { useGA } from './plugins/ga'
import { Icon } from '@iconify/vue'

const app = createApp(App)
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

app.use(router)
app.use(ElLoading)
app.use(pinia)
app.component('Icon', Icon)
useGA(app)
app.mount('#app')


installUserActivity()
