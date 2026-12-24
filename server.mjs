import {createServer} from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFileSync} from 'node:fs'
import {extname,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawn} from 'node:child_process'
import {respond} from './game/engine.mjs'
import {memoryStore} from './game/memory.mjs'

const root=dirname(fileURLToPath(import.meta.url)),store=memoryStore()
const types={'.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.woff':'font/woff','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}
const files=new Map()
export async function handle(req,res){
 const path=req.url.split('?')[0]
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 try{
  if(req.method==='POST'&&path==='/api/room'){
   if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host){res.writeHead(403);res.end();return}
   let len=0;const chunks=[]
   for await(const c of req){len+=c.length;if(len>4096){res.writeHead(413);res.end();return}chunks.push(c)}
   const result=await respond(store,new Request('http://localhost/api/room',{method:'POST',headers:{'content-type':req.headers['content-type']||''},body:Buffer.concat(chunks)}))
   res.writeHead(result.status,{'Content-Type':'application/json; charset=utf-8'})
   res.end(await result.text());return
  }
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return}
  const file=path==='/'?'/index.html':path
  if(!/^\/(?:art\/)?[a-z0-9_-]+\.(?:html|js|css|woff2?|svg|webp|png)$/i.test(file))throw Error()
  const fn=join(root,'web',file)
  if(!files.has(file)){
    const bytes=readFileSync(fn)
    files.set(file,file==='/index.html'?Buffer.from(bytes.toString().replace('<html ','<html data-offline ')):bytes)
  }
  res.writeHead(200,{'Content-Type':types[extname(file)]});res.end(files.get(file))
 }catch{if(!res.headersSent)res.writeHead(404);res.end()}
}
export function main(){
 const all=Object.entries(networkInterfaces()).flatMap(([name,items])=>
  items.filter(it=>it.family==='IPv4'&&!it.internal&&!it.address.startsWith('169.254.')).map(it=>{
   const ip=it.address
   const score=(/wi-?fi|wireless|беспровод/i.test(name)?100:0)+(/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)?40:0)-(/vpn|tunnel|virtual|docker|vethernet|vmware|zerotier|tailscale/i.test(name)?80:0)
   return {ip,score,name}
  })).sort((a,b)=>b.score-a.score)
 if(!all.length)console.log('Нет подключённой сети. Для подключения телефона запустите игру заново с Wi-Fi.')
 const ip=all.find(it=>it.ip===process.argv[2])?.ip||all[0]?.ip||'127.0.0.1'
 const http=createServer(handle)
 http.on('error',err=>{if(err.code==='EADDRINUSE')http.listen(0,ip);else{console.error(err.message);process.exitCode=1}})
 http.listen(8787,ip,()=>{
   const url='http://'+ip+':'+http.address().port+'/'
   console.log('\nДо третьего звонка\n\nОткройте на компьютере  '+url+'\nОставьте это окно открытым до конца игры. Для остановки нажмите Ctrl+C.\n')
   for(const it of all)if(it.ip!==ip)console.log('Если нужна сеть «'+it.name+'», закройте окно и выполните  START.cmd '+it.ip)
   if(process.platform==='win32')spawn('explorer.exe',[url],{windowsHide:true}).on('error',()=>console.log('Откройте адрес вручную.'))
 })
}
if(process.argv[1]===fileURLToPath(import.meta.url))main()
