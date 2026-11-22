// Regenerates src/client/boot-html.ts from boot.html (the standalone page).
import { readFileSync, writeFileSync } from 'node:fs'
const html = readFileSync(new URL('../boot.html', import.meta.url), 'utf8')
writeFileSync(new URL('../src/client/boot-html.ts', import.meta.url),
  '// Generated from boot.html by scripts/gen-boot-html.mjs — edit boot.html, then run `npm run build`.\nexport default ' + JSON.stringify(html) + '\n')
console.log('boot-html.ts written,', html.length, 'chars')
