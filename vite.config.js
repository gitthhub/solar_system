import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  root: 'src',
  base: './',
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true }), {
    name: 'orbita-offline',
    apply: 'build',
    transformIndexHtml(html) {
      const notices = ['three','lucide-react','react','react-dom','scheduler'].map(
        name=>name+'\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8')
      ).join('\n\n')
      return html
        .replace('</body>', '<!-- Third-party notices\n'+notices.replaceAll('--','—')+'\n-->\n</body>')
    }
  }],
  build: { outDir: '../dist', emptyOutDir: false, modulePreload: false, target: 'es2020' },
})
