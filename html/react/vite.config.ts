import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import config from '../../src/config'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
  base: command == 'build' && config.proxy.enable ? `${config.proxy.path}/` : '/',
  build: {
    manifest: true,
  },
}));
