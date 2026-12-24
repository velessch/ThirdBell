// Bundle the player entry in one response for mobile browsers opened by a QR scan.
import {readFile, writeFile} from 'node:fs/promises'
const file = name => new URL('./web/' + name, import.meta.url)
const [html, css, js] = await Promise.all(['index.html', 'client.css', 'client.js'].map(name => readFile(file(name), 'utf8')))
const assets = /\/\/ BEGIN external assets[\s\S]*?\/\/ END external assets/
if (!assets.test(html) || /<\/style/i.test(css) || /<\/script/i.test(js)) {
  throw new Error('Cannot safely inline invitation assets')
}
const room = html
  .replace('<head>', '<head>\n<base href="/">')
  .replace(assets, 'styled=true;')
  .replace('</body>', () => '<style>' + css + '</style>\n<script>' + js + '\n</script>\n</body>')
await writeFile(file('room.html'), room)
