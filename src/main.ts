import { installUserActivity } from './utils/userActivity'
import { createApp } from 'vue'
import 'element-plus/dist/index.css'
import './style.css'
import './components/overlay/theme.css'
import App from './App.vue'
import router from './router'
import ElementPlus from 'element-plus'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { useGA } from './plugins/ga'
import { Icon } from '@iconify/vue'

const app = createApp(App)
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)

app.use(router)
app.use(ElementPlus)
app.use(pinia)
app.component('Icon', Icon)
useGA(app)
app.mount('#app')


installUserActivity()
