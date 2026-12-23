import {readFileSync,writeFileSync,copyFileSync} from 'node:fs'
import {join} from 'node:path'
const dir=process.argv[2]||'app'
const read=k=>readFileSync(k,'utf8').replace(/\r/g,'').trim()
const lock=JSON.parse(read('package-lock.json'))
const header=[
  'CodeCape • Third-party software acknowledgements',
  'All product names and trademarks belong to their respective owners.'
]
const desktop=[
  'Microsoft.Web.WebView2 1.0.4402.50 • SDK libraries and loader',
  read('build/sdk/LICENSE.txt'),read('build/sdk/NOTICE.txt')
]
const lines=[]
for(const [k,v] of Object.entries(lock.packages)){
  if(!k||v.dev)continue
  const info=JSON.parse(read(k+'/package.json'))
  lines.push(info.name+' '+info.version+' • '+v.license,read(k+'/LICENSE'))
}
lines.push(read('build/js-licenses.txt'))
const notices=sections=>'\ufeff'+sections.join('\n\n').replaceAll('\n','\r\n')+'\r\n'
writeFileSync(join(dir,'THIRD-PARTY-NOTICES.txt'),notices([...header,...desktop,...lines]))
writeFileSync('build/web-notices.txt',notices([...header,...lines]))
copyFileSync('LICENSE',join(dir,'LICENSE'))
writeFileSync(join(dir,'使用说明.txt'),'\ufeff'+read('使用说明.txt').replaceAll('\n','\r\n')+'\r\n')
