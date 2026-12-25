// Claude Code's own numbers, the ones its /stats tells: the server reads them from every transcript on this computer,
// and they are asked again while the tab is open.
const claude={data:null,timer:0}
async function askStats(){clearTimeout(claude.timer);try{claude.data=await(await fetch('/stats')).json()}catch{}const open=panel.on&&panel.tab==='stats';if(open){panel.sig='';drawPanel()}if(open&&!claude.data?.ready)claude.timer=setTimeout(askStats,2000)}
setInterval(()=>{if(panel.on&&panel.tab==='stats'&&!document.hidden)askStats()},60000)
const modelName=m=>{const[kind,...v]=m.replace(/^claude-/,'').split('-');return kind[0].toUpperCase()+kind.slice(1)+(v.length?' '+v.filter(x=>!/^\d{8}$/.test(x)).join('.'):'')}
const lasted=s=>{const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} d ${h} h`:h?`${h} h ${m} min`:`${Math.max(1,m)} min`}
const dayName=d=>new Date(d+'T12:00').toLocaleDateString(EN?'en':'es',{day:'numeric',month:'short',year:'numeric'})
// The last half year, a column a week, coloured by how many messages each day had.
function heat(days){const W=26,c=el('canvas'),g=c.getContext('2d'),cell=10,gap=2;c.width=W*(cell+gap)-gap;c.height=7*(cell+gap)-gap;c.className='heatmap'
 const today=new Date(),start=new Date(today);start.setDate(today.getDate()-today.getDay()-(W-1)*7);const max=Math.max(1,...Object.values(days).map(v=>v[0])),INK=['#2a2238','#4b3a63','#7a4f73','#b0705a','#e2926a','#ffd34d']
 for(let w=0;w<W;w++)for(let d=0;d<7;d++){const at=new Date(start);at.setDate(start.getDate()+w*7+d);if(at>today)continue;const key=at.toLocaleDateString('sv'),n=days[key]?.[0]??0
  g.fillStyle=INK[n?Math.min(5,1+Math.floor(Math.sqrt(n/max)*5)):0];g.fillRect(w*(cell+gap),d*(cell+gap),cell,cell)}
 c.setAttribute('role','img');c.setAttribute('aria-label',L('Actividad de los últimos seis meses','Activity of the last six months'));return c}
function hoursOf(hours){const c=el('canvas'),g=c.getContext('2d'),max=Math.max(1,...hours);c.width=24*6-2;c.height=32;c.className='hours'
 hours.forEach((n,h)=>{const t=Math.max(1,Math.round(n/max*32));g.fillStyle=n===max?'#ffd34d':'#7a4f73';g.fillRect(h*6,32-t,4,t)});c.setAttribute('role','img');c.setAttribute('aria-label',L('Mensajes por hora del día','Messages by hour of the day'));return c}
function statsPage(page){const s=claude.data;if(!s?.ready){if(!s)askStats();return page.append(nothing('stats',L('Contando tus sesiones de Claude Code… la primera vez tarda unos segundos.','Counting your Claude Code sessions… the first time takes a few seconds.')))}
 const models=Object.entries(s.models).map(([m,r])=>[m,r,r.input+r.output]).sort((a,b)=>b[2]-a[2]),total=models.reduce((n,[,,t])=>n+t,0),fav=models[0],peak=s.hours.indexOf(Math.max(...s.hours)),busiest=Object.entries(s.days).sort((a,b)=>b[1][0]-a[1][0])[0]
 const cacheRead=models.reduce((n,[,r])=>n+r.cacheRead,0),cacheWrite=models.reduce((n,[,r])=>n+r.cacheWrite,0),num=(v,t,hint)=>{const d=el('div','num',el('b','',v),el('span','',t));if(hint)d.title=hint;return d}
 page.append(el('div','stats',
  el('div','nums',num(short(total),L('Tokens totales','Total tokens'),L('Entrada y salida de todos los modelos, sin la caché','Input and output of every model, without the cache')),num(fav?modelName(fav[0]):'—',L('Modelo favorito','Favourite model')),
   num(String(s.sessions),L('Sesiones','Sessions')),num(short(s.messages),L('Mensajes','Messages')),num(L(`${s.streak} días`,`${s.streak} days`),L('Racha actual','Current streak')),num(L(`${s.bestStreak} días`,`${s.bestStreak} days`),L('Mejor racha','Longest streak')),
   num(String(s.activeDays),L('Días activos','Active days')),num(s.longest?lasted(s.longest.seconds):'—',L('Sesión más larga','Longest session'),s.longest&&L(`${s.longest.messages} mensajes`,`${s.longest.messages} messages`)),
   num(`${peak}:00`,L('Hora pico','Peak hour')),num(short(s.tools),L('Herramientas usadas','Tool calls'))),spendBox(s),
  el('h3','',L('Actividad','Activity')),heat(s.days),el('div','mut small legend',busiest?L(`Día más activo: ${dayName(busiest[0])} · ${busiest[1][0]} mensajes`,`Busiest day: ${dayName(busiest[0])} · ${busiest[1][0]} messages`):'',s.first?L(` · desde ${dayName(new Date(s.first*1000).toLocaleDateString('sv'))}`,` · since ${dayName(new Date(s.first*1000).toLocaleDateString('sv'))}`):''),
  el('h3','',L('Por hora','By hour')),hoursOf(s.hours),el('div','mut small legend',el('span','','0:00'),el('span','','12:00'),el('span','','23:00')),
  el('h3','',L('Modelos','Models')),...models.map(([m,r,t])=>{const pct=total?t/total*100:0,bar=el('i');bar.style.width=pct+'%';return el('div','model',el('div','row',el('b','',modelName(m)),el('span','mut',`${short(t)} · ${pct<1?pct.toFixed(1).replace('.',EN?'.':','):Math.round(pct)}%`)),el('div','bar',bar),el('div','mut small',L(`entrada ${short(r.input)} · salida ${short(r.output)}`,`in ${short(r.input)} · out ${short(r.output)}`)))}),
  el('p','mut small',L(`Además, ${short(cacheRead)} tokens leídos de la caché y ${short(cacheWrite)} escritos en ella.`,`Besides, ${short(cacheRead)} tokens read from the cache and ${short(cacheWrite)} written to it.`)),
  total?el('p','fun',L(`Con tus tokens se escribiría El Quijote unas ${Math.max(1,Math.round(total/6e5))} veces.`,`Your tokens would write War and Peace about ${Math.max(1,Math.round(total/7.3e5))} times.`)):''))}
