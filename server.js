const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=__dirname, PUB=path.join(ROOT,'public'), STORE=path.join(ROOT,'data.json');
const PORT=process.env.PORT||3000, ADMIN_KEY=process.env.ADMIN_KEY||'CAMBIA-ESTA-CLAVE';
function read(){try{return JSON.parse(fs.readFileSync(STORE,'utf8'))}catch{return {content:''}}}
function send(res,code,obj){res.writeHead(code,{'content-type':'application/json; charset=utf-8','access-control-allow-origin':'*','cache-control':'no-store'});res.end(JSON.stringify(obj))}
function body(req){return new Promise((resolve,reject)=>{let s='';req.on('data',c=>{s+=c;if(s.length>20*1024*1024)reject(Error('Archivo demasiado grande'))});req.on('end',()=>{try{resolve(JSON.parse(s||'{}'))}catch{reject(Error('JSON inválido'))}});req.on('error',reject)})}
function countM3U(s){return (s.match(/^#EXTINF/ gm)||[]).length}
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(req.method==='OPTIONS'){res.writeHead(204,{'access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-admin-key','access-control-allow-methods':'GET,POST,OPTIONS'});return res.end()}
 try{
  if(u.pathname==='/api/playlist'&&req.method==='GET'){const d=read();return send(res,200,{exists:!!d.content,content:d.content||'',items:countM3U(d.content||''),updated:d.updated||null})}
  if(u.pathname==='/api/playlist'&&req.method==='POST'){
   if(req.headers['x-admin-key']!==ADMIN_KEY)return send(res,401,{error:'Clave de administrador incorrecta'});
   const b=await body(req);if(typeof b.content!=='string'||!b.content.includes('#EXTM3U'))return send(res,400,{error:'Lista M3U no válida'});
   fs.writeFileSync(STORE,JSON.stringify({content:b.content,updated:new Date().toISOString()}));
   return send(res,200,{ok:true,items:countM3U(b.content)});
  }
  if(u.pathname==='/api/import'&&req.method==='GET'){
   if(req.headers['x-admin-key']!==ADMIN_KEY)return send(res,401,{error:'Clave incorrecta'});
   const target=u.searchParams.get('url');if(!target)return send(res,400,{error:'Falta URL'});
   const parsed=new URL(target);if(!['http:','https:'].includes(parsed.protocol))return send(res,400,{error:'URL no permitida'});
   const rr=await fetch(target,{signal:AbortSignal.timeout(20000)});if(!rr.ok)return send(res,502,{error:'HTTP '+rr.status});
   const content=await rr.text();if(!content.includes('#EXTM3U'))return send(res,400,{error:'La URL no devolvió una lista M3U'});
   return send(res,200,{content});
  }
  let file=u.pathname==='/'? 'index.html':decodeURIComponent(u.pathname.slice(1));
  const full=path.resolve(PUB,file);if(!full.startsWith(PUB+path.sep)&&full!==PUB)return send(res,403,{error:'Prohibido'});
  if(!fs.existsSync(full)||!fs.statSync(full).isFile())return send(res,404,{error:'No encontrado'});
  const ext=path.extname(full).toLowerCase(),types={'.html':'text/html; charset=utf-8','.mp4':'video/mp4','.png':'image/png','.jpg':'image/jpeg','.css':'text/css','.js':'application/javascript'};
  res.writeHead(200,{'content-type':types[ext]||'application/octet-stream','cache-control':ext==='.mp4'?'public,max-age=86400':'no-cache'});fs.createReadStream(full).pipe(res);
 }catch(e){send(res,500,{error:e.message})}
});
server.listen(PORT,()=>console.log('JN TV listo en puerto '+PORT));
