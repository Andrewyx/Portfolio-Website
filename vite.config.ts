import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import posts from './plugins/posts'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), posts()],
})
