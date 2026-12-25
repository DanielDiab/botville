// Search in every conversation, closed ones too, by text, project and date. The reader goes through the transcripts in
// blocks, a few seconds at a time, and the page asks again from where it stopped: a 2 GB one is never read whole.
const hunt={on:false,turn:0,hits:[],read:0,total:0,done:true,projects:null,q:'',project:'',from:'',to:''}
ICONS9.lupa=['..sss....','.s...s...','s.iii.s..','s.iii.s..','s.iii.s..','.s...s...','..sss.o..','......oo.','.......oo']
async function openSearch(){if(panel.on)closePanel();if(office.pick)pick(null);hunt.on=true;$('buscar').hidden=false;drawSearch();$('buscar').querySelector('input')?.focus()
 if(!hunt.projects){try{hunt.projects=await(await fetch('/projects')).json()}catch{hunt.projects=[]}if(hunt.on)drawSearch()}}
function closeSearch(){if(!hunt.on)return;hunt.on=false;hunt.turn++;$('buscar').hidden=true;$('buscar').replaceChildren();document.activeElement?.blur()}
const size=n=>n>=1e9?(n/1e9).toFixed(1).replace('.',EN?'.':',')+' GB':n>=1e6?Math.round(n/1e6)+' MB':Math.round(n/1e3)+' kB'
const dayStart=d=>d?new Date(d+'T00:00:00').getTime()/1000:0
async function runSearch(){const mine=++hunt.turn;Object.assign(hunt,{hits:[],read:0,total:0,done:false});drawSearch();let cursor=null
 while(mine===hunt.turn){let r=null;try{const a=await fetch('/search?'+new URLSearchParams({q:hunt.q,project:hunt.project,from:dayStart(hunt.from),to:hunt.to?dayStart(hunt.to)+86400:0,...cursor?{cursor:JSON.stringify(cursor)}:{}}));r=a.ok?await a.json():null}catch{}
  if(mine!==hunt.turn)return
  if(!r){hunt.done=true;hunt.bad=true;return drawSearch()}
  hunt.hits.push(...r.hits);Object.assign(hunt,{read:r.read,total:r.total,done:r.done,bad:false});drawSearch();if(r.done)return;cursor=r.cursor}}
const convs=h=>new Set(h.hits.map(x=>x.sid)).size
const WHO={human:()=>L('Tú','You'),agent:()=>L('Agente','Agent')}
function drawSearch(){const box=$('buscar');if(!hunt.on)return;const x=button('×','x',closeSearch);x.setAttribute('aria-label',L('Cerrar','Close'))
 const q=el('input'),project=el('select'),from=el('input'),to=el('input');q.type='search';q.value=hunt.q;q.maxLength=200;q.placeholder=L('¿Qué texto buscas?','What text are you looking for?');q.setAttribute('aria-label',L('Texto','Text'))
 project.append(...[['',L('Todos los proyectos','All projects')],...(hunt.projects??[]).map(p=>[p.id,tilde(p.cwd)])].map(([v,t])=>{const o=el('option','',t);o.value=v;return o}));project.value=hunt.project;project.setAttribute('aria-label',L('Proyecto','Project'))
 for(const[n,k,t]of[[from,'from',L('Desde','From')],[to,'to',L('Hasta','To')]]){n.type='date';n.value=hunt[k];n.setAttribute('aria-label',t)}
 const go=()=>{hunt.q=q.value.trim();hunt.project=project.value;hunt.from=from.value;hunt.to=to.value;if(hunt.q.length<2){q.focus();return}runSearch()}
 q.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}}
 const form=el('div','form',q,project,el('label','',L('Desde','From'),from),el('label','',L('Hasta','To'),to),button(L('Buscar','Search'),'warm',go))
 const share=hunt.total?Math.min(1,hunt.read/hunt.total):0,fill=el('i');fill.style.width=Math.round(share*100)+'%'
 const status=!hunt.q?el('p','mut small',L('Busca en todas tus conversaciones de Claude Code, también las cerradas. Solo en lo que escribieron tú, los agentes y otras sesiones, no en lo que devolvieron las herramientas.','Search all your Claude Code conversations, closed ones too. Only in what you, the agents and other sessions wrote, not in what tools returned.'))
  :el('div','status',el('span','',hunt.bad?L('No se pudo buscar.','The search failed.'):hunt.done?L(`${hunt.hits.length===1?'1 resultado':hunt.hits.length+' resultados'} en ${convs(hunt)===1?'1 conversación':convs(hunt)+' conversaciones'} · ${size(hunt.total)} leídos`,`${hunt.hits.length===1?'1 result':hunt.hits.length+' results'} in ${convs(hunt)===1?'1 conversation':convs(hunt)+' conversations'} · ${size(hunt.total)} read`):L(`Buscando… ${Math.round(share*100)} % de ${size(hunt.total)}`,`Searching… ${Math.round(share*100)}% of ${size(hunt.total)}`)),hunt.done?null:el('div','bar',fill),hunt.done?null:button(L('Detener','Stop'),'',()=>{hunt.turn++;hunt.done=true;drawSearch()}))
 const by=new Map();for(const h of hunt.hits){if(!by.has(h.sid))by.set(h.sid,[]);by.get(h.sid).push(h)}
 const list=el('div','results',...[...by].map(([sid,hs])=>{const h0=hs[0],more=hs.at(-1).more??0
  const act=h0.alive?button(L('Ver conversación','See conversation'),'',()=>{closeSearch();choose(sid)}):button(L('Reabrir','Reopen'),'',async()=>{try{await post('/resume?'+new URLSearchParams({id:sid}));toast(L('Abriendo la conversación de nuevo…','Opening the conversation again…'))}catch{toast(L('No se pudo reabrir: usa claude --resume en su carpeta','It could not be reopened: use claude --resume in its folder'))}})
  return el('div','found',el('div','line',el('b','',h0.alive?h0.name:L('Conversación cerrada','Closed conversation')),el('span','mut small',tilde(h0.cwd||'')),act),
   ...hs.map(h=>el('div','hit',el('span','mut small',`${h.who==='peer'?h.from||L('Otra sesión','Another session'):WHO[h.who]()} · ${hour(h.at*1000)}`),el('div','',h.before,el('mark','',h.hit),h.after))),
   more?el('div','mut small',L(`Y ${more} más en esta conversación.`,`And ${more} more in this conversation.`)):null)}))
 if(hunt.q&&hunt.done&&!hunt.hits.length&&!hunt.bad)list.append(el('p','mut',L('Nada con ese texto en esas conversaciones.','Nothing with that text in those conversations.')))
 const keep=box.querySelector('.results')?.scrollTop,had=box.contains(document.activeElement)?document.activeElement.getAttribute('aria-label'):null
 box.replaceChildren(el('div','fr box',el('div','top',px('lupa'),el('h2','',L('Buscar en las conversaciones','Search the conversations')),x),form,status,list))
 if(keep)box.querySelector('.results').scrollTop=keep;if(had)box.querySelector(`[aria-label="${CSS.escape(had)}"]`)?.focus()}
addEventListener('keydown',e=>{if(hunt.on&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeSearch()}},true)
$('find').onclick=()=>openSearch()
