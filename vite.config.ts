/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // DOM simulado para os testes. O fetch é simulado SÓ nos testes; a
    // aplicação sempre consome a API real.
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
