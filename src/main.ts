import { createApp } from 'vue'
import App from './App.vue'
import { init } from './storage'
import './style.css'
createApp(App).mount('#app')
void init()
