import { createApp } from 'vue'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/source-serif-4/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import './styles/base.css'
import App from './App.vue'

const app = createApp(App)

// Erros de componente chegam aqui em vez de sumirem no console sem contexto.
app.config.errorHandler = (err, instance, info) => {
  console.error(`[vue] ${info}:`, err, instance?.$options?.name ?? '')
}

app.mount('#app')
