import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
function dirname(p) { return p.slice(0, p.lastIndexOf(sep)); }
const port = Number(process.env.PORT || 4173);
const page = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Afzal profile cards preview</title><style>*{box-sizing:border-box}body{margin:0;background:#eee2da;color:#1e0b0c;font:14px system-ui}.wrap{max-width:1280px;margin:24px auto;padding:0 12px}.modes{display:grid;grid-template-columns:1fr 1fr;gap:20px}.mode{background:#fff;border-radius:12px;padding:14px;min-width:0}h2{margin:0 0 12px;font-size:15px}.row{display:flex;gap:1%;align-items:flex-start}img{display:block;width:100%;height:auto;margin:0;border-radius:0}.row img{width:49.5%}.links img{width:32%}a{color:inherit}@media(max-width:700px){.modes{grid-template-columns:1fr}.row{flex-direction:column}.row img{width:100%}}</style><main class="wrap"><h1>Profile cards preview</h1><div class="modes"><section class="mode"><h2>Light cards</h2><div id="light"></div></section><section class="mode"><h2>Dark cards</h2><div id="dark"></div></section></div></main><script>const cards=['header','about','stack','stats','languages','streak','projects-heading',${JSON.stringify(Array.from({length:4},(_,i)=>`project-${i+1}`))},'links',${JSON.stringify(Array.from({length:3},(_,i)=>`link-${i+1}`))},'footer'].flat();for(const mode of ['light','dark']){const host=document.getElementById(mode);for(const name of cards){if(name==='languages'||name==='project-2'||name==='project-4'||name==='link-2'||name==='link-3')continue;const img=document.createElement('img');img.src='/profile/cards/'+name+'-'+mode+'.svg';img.alt=name+' '+mode;if(['stats','project-1','project-3'].includes(name)){const row=document.createElement('div');row.className='row';row.append(img);const partner=document.createElement('img');partner.src='/profile/cards/'+(name==='stats'?'languages':name==='project-1'?'project-2':'project-4')+'-'+mode+'.svg';partner.alt=partner.src.split('/').pop();row.append(partner);host.append(row)}else if(name==='link-1'){const row=document.createElement('div');row.className='row links';for(let i=1;i<=3;i++){const button=document.createElement('img');button.src='/profile/cards/link-'+i+'-'+mode+'.svg';button.alt='link-'+i+' '+mode;row.append(button)}host.append(row)}else host.append(img)}}</script>`;
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${port}`);
  if (url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(page); return; }
  const file = resolve(root, '.' + decodeURIComponent(url.pathname));
  if (!file.startsWith(root + sep)) { res.writeHead(403); res.end('Forbidden'); return; }
  try { await stat(file); const type = extname(file) === '.svg' ? 'image/svg+xml' : 'text/plain'; res.writeHead(200, { 'content-type': type }); res.end(await readFile(file)); }
  catch { res.writeHead(404); res.end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Preview available at http://127.0.0.1:${port}`));
