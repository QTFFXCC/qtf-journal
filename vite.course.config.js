// Builds the course (Methods + all lessons) into course/methods.js — outside dist/, so it is never a public file.
// /api/course serves it only to signed-in users; the app runs it with the app's own React (window.__QTF).
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const SHARED = { react: '__QTF.React', 'react/jsx-runtime': '__QTF.jsx', i18n: '__QTF.i18n', sfx: '__QTF.sfx' }
const key = id => id === 'react' || id === 'react/jsx-runtime' ? id : (id.match(/(?:^|[/\\])(i18n|sfx)(?:\.js)?$/) || [])[1]

export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'course', emptyOutDir: true, copyPublicDir: false, reportCompressedSize: false,
    lib: { entry: 'src/Methods.jsx', name: 'QTFCourse', formats: ['iife'], fileName: () => 'methods.js' },
    rollupOptions: { external: id => !!key(id), output: { globals: id => SHARED[key(id)], inlineDynamicImports: true } },
  },
})
