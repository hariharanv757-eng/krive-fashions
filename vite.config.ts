import {defineConfig} from 'vite';import react from '@vitejs/plugin-react';import tw from '@tailwindcss/vite';
export default defineConfig({plugins:[react(),tw()],build:{sourcemap:false,chunkSizeWarningLimit:520,rollupOptions:{output:{manualChunks:{three:['three']}}}}});
