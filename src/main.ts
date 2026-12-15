import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@globalhive/vuejs-tour/dist/style.css'
import 'primeicons/primeicons.css'
import './style.css'
import App from './App.vue'
import router from './router'

createApp(App).use(createPinia()).use(router).mount('#app')
