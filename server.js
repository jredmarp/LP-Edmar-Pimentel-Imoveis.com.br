const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 3000);
const TOKEN = process.env.HUBSPOT_PRIVATE_APP_TOKEN;
const MIME = { '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp' };
const submissions = new Map();
const send = (res, status, data) => { const body=JSON.stringify(data); res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Content-Length':Buffer.byteLength(body)}); res.end(body); };
function clean(value, max=500) { return typeof value === 'string' ? value.trim().slice(0,max) : ''; }
function nameParts(name) { const parts=clean(name,160).split(/\s+/).filter(Boolean); return {firstname:parts.shift()||'',lastname:parts.join(' ')}; }
async function createOrUpdateContact(data) {
  const headers={'Authorization':`Bearer ${TOKEN}`,'Content-Type':'application/json'};
  const payload={properties:{...data,lifecyclestage:'lead',hs_lead_status:'NEW'}};
  let response=await fetch('https://api.hubapi.com/crm/v3/objects/contacts',{method:'POST',headers,body:JSON.stringify(payload)});
  if (response.status===409) {
    const lookup=await fetch(`https://api.hubapi.com/crm/v3/objects/contacts/${encodeURIComponent(data.email)}?idProperty=email&properties=email`,{headers});
    if (!lookup.ok) throw new Error(`HubSpot lookup failed (${lookup.status})`);
    const existing=await lookup.json();
    response=await fetch(`https://api.hubapi.com/crm/v3/objects/contacts/${encodeURIComponent(existing.id)}`,{method:'PATCH',headers,body:JSON.stringify({properties:data})});
  }
  if (!response.ok) {
    await response.text();
    console.error('HubSpot contact API rejected request',response.status);
    throw new Error(`HubSpot rejected contact (${response.status})`);
  }
  return response.json();
}
async function handleLead(req,res) {
  if (req.method!=='POST') return send(res,405,{error:'Método não permitido.'});
  if (!TOKEN) return send(res,503,{error:'O recebimento de contatos está temporariamente indisponível. Fale conosco pelo WhatsApp.'});
  const client=req.socket.remoteAddress||'unknown'; const now=Date.now(); const recent=(submissions.get(client)||[]).filter(time=>now-time<60000);
  if(recent.length>=8) return send(res,429,{error:'Muitas tentativas. Aguarde um minuto ou fale conosco pelo WhatsApp.'});
  recent.push(now); submissions.set(client,recent);
  let raw='';
  for await (const chunk of req) { raw+=chunk; if(raw.length>20000) return send(res,413,{error:'Formulário muito extenso.'}); }
  let input; try { input=JSON.parse(raw); } catch { return send(res,400,{error:'Dados do formulário inválidos.'}); }
  if (clean(input.website,200)) return send(res,200,{ok:true}); // honeypot
  const fullName=clean(input.name,160); const email=clean(input.email,254).toLowerCase(); const phone=clean(input.phone,40);
  const city=clean(input.city,100); const state=clean(input.state,100)==='EX'?'Exterior':clean(input.state,100);
  if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.replace(/\D/g,'').length<8 || !city || !state) return send(res,400,{error:'Preencha nome completo, e-mail, telefone, cidade e estado corretamente.'});
  const {firstname,lastname}=nameParts(fullName);
  const interest=clean(input.interest,120); const region=clean(input.region,120); const timeline=clean(input.timeline,120); const budget=clean(input.budget,120); const note=clean(input.message,1500);
  if (!lastname || !interest || !region) return send(res,400,{error:'Informe nome e sobrenome, objetivo e região de interesse.'});
  const qualification=[`Interesse: ${interest||'não informado'}`,`Região procurada: ${region||'não informada'}`,`Prazo para compra: ${timeline||'não informado'}`,`Faixa de investimento: ${budget||'não informada'}`,note?`Observações: ${note}`:''].filter(Boolean).join('\n');
  const properties={firstname,lastname,email,phone,city,state};
  if (qualification) properties.message=qualification;
  try { await createOrUpdateContact(properties); return send(res,200,{ok:true}); }
  catch (error) { console.error('Lead submission error:',error.message); return send(res,502,{error:'Não foi possível concluir agora. Tente novamente ou fale conosco pelo WhatsApp.'}); }
}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/_app/health') { res.writeHead(200,{'Content-Type':'text/plain'}); return res.end('ok'); }
  if(url.pathname==='/api/leads') return handleLead(req,res);
  if(req.method!=='GET'&&req.method!=='HEAD') return send(res,405,{error:'Método não permitido.'});
  let pathname;
  try { pathname=decodeURIComponent(url.pathname); } catch { return send(res,400,{error:'Caminho inválido.'}); }
  if(pathname==='/') pathname='/index.html';
  if(pathname.includes('\\')||pathname.split('/').includes('..')) { res.writeHead(404); return res.end('Not found'); }
  const relative=pathname.replace(/^\/+/, '');
  const allowedRootFiles=new Set(['index.html','styles.css','crm-form.css','app.js','favicon.svg','manus-routes.json']);
  const imageFile=relative.startsWith('images/')?relative.slice('images/'.length):'';
  const imageExtension=path.extname(imageFile).toLowerCase();
  const allowedImage=Boolean(imageFile&&!imageFile.includes('/')&&!imageFile.startsWith('.')&&['.png','.jpg','.jpeg','.webp'].includes(imageExtension));
  if(!allowedRootFiles.has(relative)&&!allowedImage) { res.writeHead(404); return res.end('Not found'); }
  const target=path.resolve(ROOT,relative);
  if(!target.startsWith(ROOT+path.sep)) { res.writeHead(404); return res.end('Not found'); }
  fs.stat(target,(err,stat)=>{
    if(err||!stat.isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200,{'Content-Type':MIME[path.extname(target).toLowerCase()]||'application/octet-stream','X-Content-Type-Options':'nosniff'});
    if(req.method==='HEAD') return res.end();
    return fs.createReadStream(target).pipe(res);
  });
});
server.listen(PORT,'0.0.0.0',()=>console.log(`Web server listening on ${PORT}`));
