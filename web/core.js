// Botville's page: the language, the small helpers, the list of agents and the conversation.
// Spanish or English: the browser's, or the one chosen. Who already used it in Spanish keeps it.
const LANG=(()=>{try{let l=localStorage.getItem('idioma');if(!l){l=localStorage.length||/^es/i.test(navigator.language)?'es':'en';localStorage.setItem('idioma',l)}return l}catch{return/^es/i.test(navigator.language)?'es':'en'}})(),EN=LANG==='en',L=(es,en)=>EN?en:es
const swapLang=()=>{try{localStorage.setItem('idioma',EN?'es':'en')}catch{}location.reload()}
document.documentElement.lang=LANG
if(EN){const put=(q,t,at)=>{const n=document.querySelector(q);at?n.setAttribute(at,t):n.textContent=t};put('aside h1','Agents');put('aside','Agents','aria-label');put('#live','Reading…');put('#hire','＋ New agent');put('section','Conversation','aria-label');put('#older','Load earlier');put('#canvas','Office with the agents','aria-label');put('#firma span','Made by ');put('#buzon','Mailbox','aria-label');put('#arbol','Branches','aria-label');put('#lienzo','Paint','aria-label');put('#tablero','Board','aria-label');put('#revision','Review changes','aria-label');put('#buscar','Search','aria-label');put('#find','Search the conversations');put('#hint','WASD walk   E talk   Enter write');put('#dock','Command bar','aria-label');put('#panel','Command centre','aria-label');put('#card','Agent sheet','aria-label');put('#down','Go to latest ↓')}
// What the reader itself words, in Spanish.
const READER={Read:[/^Lee /,'Reads '],Edit:[/^Edita /,'Edits '],Write:[/^Escribe /,'Writes '],SendMessage:[/^Mensaje a /,'Message to '],Agent:[/^Lanza un subagente: /,'Starts a subagent: ']}
const NOTES={'Contexto compactado: el agente sigue con un resumen':'Context compacted: the agent goes on with a summary','Aviso de una tarea en segundo plano':'Notice from a background task'}
// Only the tools the reader words itself: what a person or an agent wrote stays as it is.
const toolText=(t,tool)=>EN&&t&&Object.hasOwn(READER,tool??'')?t.replace(...READER[tool]):t
const cutText=t=>t?.replace(/\n… \((\d+) caracteres más\)$/,'\n… ($1 more characters)').replace(/^\[imagen\]$/gm,'[image]')
function readerItems(items){if(EN)for(const x of items){if(x.k==='tool')x.name=toolText(x.name,x.tool);if(x.k==='note')x.text=NOTES[x.text]??x.text;if(x.k==='peer'&&x.who==='Otra sesión')x.who='Another session';if(x.more)x.more=cutText(x.more);if(x.k!=='note')x.text=cutText(x.text)}return items}
const MOOD_EN={'Medianoche en la pizzería':'Midnight at the pizzeria','Clásica':'Classic','Café de playa':'Beach café','Refugio nevado':'Snowy cabin','Lluvia en el bosque':'Forest rain','Órbita':'Orbit','Cumpleaños':'Birthday'}
const HUES=['#d97757','#4e9bdc','#c78a2c','#4fae7b','#a582dd','#d6709b','#5aa9a5']
// 18×12 cells: the same robot, holding what its role works with.
const BODY=['...kkkkk...','..bbbbbbb..','..bebbbeb..','bbbebbbebbb','b.bbbbbbb.b','..bbbbbbb..','...b...b...','...b...b...']
const TOOLS={
 lead:{x:11,y:1,at:0,p:['wrrrr.','wrrrrr','wrrrr.','w.....','w.....','w.....','w.....','w.....','w.....']},
 design:{x:11,y:1,at:0,p:['....pp.','...ppp.','...pp..','..ss...','..o....','.oo....','.o.....','oo.....']},
 spec:{x:11,y:2,at:0,p:['wwwwww','wllllw','wwwwww','wllllw','wwwwww','wllwww','wwwwww']},
 server:{x:11,y:2,at:0,p:['ssssss','sgslls','ssssss','......','ssssss','sgslls','ssssss']},
 review:{x:10,y:0,at:0,p:['...ssss.','..s....s','..s.i..s','..s....s','..s....s','...ssss.','..oo....','.oo.....']},
 code:{x:1,y:8,at:3,p:['ssssssssssssssss','slslslslslslslss','sslslslslslslsls','sslllllllllllsss']},
 none:{x:0,y:0,at:3,p:[]}}
const INK={e:'#161616',r:'#e0544a',w:'light-dark(#b9b3a6,#eceae4)',l:'light-dark(#f4f2ec,#7d7a74)',s:'light-dark(#7f7b73,#bdbab3)',o:'#b07d4a',p:'#e86fa6',g:'#4fbf85',i:'#8fc7ea'}
const $=id=>document.getElementById(id)
const el=(tag,cls,...kids)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.append(...kids.filter(k=>k!=null&&k!==''));return n}
const now=()=>Date.now()/1000
const age=t=>{const s=Math.max(0,Math.round(now()-t));return s<60?s+' s':s<3600?Math.floor(s/60)+' min':s<86400?Math.floor(s/3600)+' h '+Math.floor(s%3600/60)+' min':Math.floor(s/86400)+' d'}
const short=n=>n>=1e9?(n/1e9).toFixed(1).replace('.0','').replace('.',EN?'.':',')+(EN?'B':' mil M'):n>=1e6?(n/1e6).toFixed(1).replace('.0','').replace('.',EN?'.':',')+'M':n>=1000?Math.round(n/1000)+'k':String(n)
const group=a=>a.status==='waiting'?'needs':a.status==='idle'?'idle':'running'
let data=null,sel=null,edges=null,busy=false,turn=0,calls=new Map()

// One path per colour, and each robot drawn once: 81 squares of its own for each made this page heavy.
const robots=new Map()
function robot(a,where){const c=hue(a),key=where+a.role+c+worn(a),ns='http://www.w3.org/2000/svg';if(robots.has(key))return robots.get(key)
 const s=document.createElementNS(ns,'svg'),tool=TOOLS[a.role]??TOOLS.none,inks=new Map()
 s.setAttribute('viewBox','0 0 18 12');s.setAttribute('aria-hidden','true');s.setAttribute('shape-rendering','crispEdges')
 if(robots.size>120)robots.clear()
 if(looks[a.id]){s.setAttribute('viewBox','0 0 18 15');compose(a,0,false,'').forEach((row,y)=>row.forEach((f,x)=>{if(f)inks.set(f,(inks.get(f)??'')+`M${x} ${y}h1.02v1.02h-1.02z`)}));for(const[f,d]of inks){const q=document.createElementNS(ns,'path');q.setAttribute('d',d);q.setAttribute('fill',f);s.append(q)}robots.set(key,s);return s}
 const put=(rows,ox,oy)=>rows.forEach((r,y)=>[...r].forEach((p,x)=>{if(p!=='.')inks.set(p,(inks.get(p)??'')+`M${x+ox} ${y+oy}h1.02v1.02h-1.02z`)}))
 put(BODY,tool.at,a.role==='code'?1:3);put(tool.p,tool.x,tool.y)
 for(const[p,d]of inks){const q=document.createElementNS(ns,'path');q.setAttribute('d',d);q.setAttribute('fill',p==='b'?c:p==='k'?`color-mix(in srgb,${c} 60%,white)`:INK[p]);s.append(q)}
 robots.set(key,s);return s}
// What each agent wears, kept in this browser by its session: a conversation opened again finds its clothes.
let looks={}
const hue=a=>looks[a.id]?.color??HUES[(data.all??data.agents).findIndex(b=>b.id===a.id)%HUES.length]
const worn=a=>JSON.stringify(looks[a.id]??0)
// What shows an agent is built once and then only its texts change: Safari is slow to let go of removed nodes, and
// drawing them again at each step grew this page to 1 GB in a day. `u` holds what puts a new state in place.
const say=(u,f)=>{const n=new Text('');u.push(a=>{const s=f(a);if(n.data!==s)n.data=s});return n}
const look=(u,n,f)=>{u.push(a=>{const s=f(a);if(n.className!==s)n.className=s});return n}
const showIf=(u,n,f)=>{u.push(a=>{const off=!f(a);if(n.hidden!==off)n.hidden=off});return n}
function clock(u,f){const n=el('span'),x=new Text('');n.append(x);u.push(a=>{const at=f(a);n.dataset.t=at;const s=age(at);if(x.data!==s)x.data=s});return n}
const share=a=>a.window?a.ctx/a.window:0
function context(u){const n=el('span','mut',showIf(u,look(u,el('b','',say(u,a=>Math.round(share(a)*100)+' %')),a=>share(a)>=.8?'bad':share(a)>=.6?'warn':'ok'),a=>a.window),
  say(u,a=>a.window?L(` de ${a.isEstimate?'≈':''}${short(a.window)} · ${short(a.ctx)} usados`,` of ${a.isEstimate?'≈':''}${short(a.window)} · ${short(a.ctx)} used`):L(`${short(a.ctx)} usados, límite desconocido`,`${short(a.ctx)} used, unknown limit`)))
 u.push(a=>{n.title=!a.window?'':a.isEstimate?L('Límite estimado con el tamaño al que este modelo se compactó antes','Limit estimated from the size at which this model compacted before'):L('Tamaño al que se compacta esta conversación','Size at which this conversation compacts')});return n}
// What a session that waits asks for. Its words come from the agent: they are put as text, never as markup.
const brief=a=>a.ask?.brief[EN?'en':'es']??L('Espera tu respuesta.','Waiting for your answer.')
const RISKS={borra:L('Puede borrar','May delete'),fuerza:'push --force',fuera:L('Escribe fuera del proyecto','Writes outside the project')}
function askBox(a){const k=a.ask;if(!k)return null;if(!k.items.length)return el('div','asks',el('p','mut',brief(a)))
 return el('div','asks',k.sure?null:el('p','mut small',L('Parece que es esto, pero su conversación no dice con seguridad qué espera.','It seems to be this, but its conversation does not say for sure what is waiting.')),...k.items.map(i=>el('div','plea'+(i.risks.length?' risky':''),
  k.why?el('p','mut small',L('Lo pide uno de sus subagentes.','One of its subagents asks for it.')):null,el('b','',i.questions.length?L('Te pregunta','It asks you'):i.tool==='ExitPlanMode'?L('Pide que apruebes su plan','Asks you to approve its plan'):L('Pide permiso: ','Asks permission: ')+i.tool),
  i.risks.length?el('div','risks',...i.risks.map(([r,at])=>el('span','risk','⚠ '+(RISKS[r]??r)+(at?': '+tilde(at):'')))):null,
  i.text?el('pre','',i.text):null,i.cut?el('p','bad small',L(`Faltan ${i.cut} caracteres: míralo entero en su sesión.`,`${i.cut} characters are missing: see it whole in its session.`)):null,
  ...i.questions.map(q=>el('div','question',el('p','',q.text),q.many?el('p','mut small',L('Puedes elegir varias','You can pick several')):null,el('ul','',...q.options.map(o=>el('li','',el('b','',o.label),o.about?el('span','mut',' · '+o.about):null)))))))) }
// The same box, drawn again only when what it asks for changes: a long command keeps its scroll.
function askIn(n,a){const s=a&&group(a)==='needs'?JSON.stringify(a.ask??0):'';if(n.dataset.ask===s)return n;n.dataset.ask=s;const b=s&&askBox(a);n.hidden=!b;n.replaceChildren(...b?[b]:[]);return n}
const state=u=>el('span','state',say(u,a=>{const g=group(a);return g==='needs'?L('Te necesita · ','Needs you · '):g==='running'?'● ':a.mark&&a.mark.done===a.mark.total?'✓ ':L('Libre · ','Free · ')}),clock(u,a=>a.since))
const doing=a=>(a.act&&a.act.at>=(a.task?.at??0)?a.act.text:L('Pensando','Thinking'))+(a.subagents?L(` · ${a.subagents} subagentes`,` · ${a.subagents} subagents`):'')
function progress(u,c){const fill=el('i');fill.style.background=c;const part=a=>a.mark?a.mark.done/a.mark.total:0
 u.push(a=>{const s=Math.min(100,Math.max(0,part(a)*100))+'%';if(fill.style.width!==s)fill.style.width=s})
 return[el('div','row',el('span','cut',say(u,a=>a.mark?`${a.mark.done}/${a.mark.total}`+(a.mark.step?' · '+a.mark.step:''):'')),el('b','',say(u,a=>Math.round(part(a)*100)+' %'))),el('div','bar',fill)].map(n=>showIf(u,n,a=>a.mark))}
function card(first){const c=hue(first),u=[],b=el('button','',robot(first,first.id),el('div','',
  el('div','top',el('span','name cut',say(u,a=>a.name+(a.isSelf?L(' · tu sesión',' · your session'):''))),state(u)),
  el('span','task cut',say(u,a=>a.task?.title??L('Sin encargo reciente','No recent task'))),
  showIf(u,el('span','mut small cut',say(u,doing)),a=>group(a)==='running'),showIf(u,el('span','warn small cut',say(u,brief)),a=>group(a)==='needs'),...progress(u,c),el('div','row',context(u))))
 look(u,b,a=>'agent '+group(a));b.type='button';b.dataset.id=first.id;b.style.setProperty('--c',c);b.onclick=()=>office.on?pick(first.id):choose(first.id)
 return{node:b,update:a=>u.forEach(f=>f(a))}}
const cards=new Map()
function kept(a){const key=a.id+hue(a)+a.role+worn(a);if(!cards.has(key))cards.set(key,card(a));const{node,update}=cards.get(key)
 update(a);const on=String(a.id===sel);if(node.getAttribute('aria-current')!==on)node.setAttribute('aria-current',on);return node}
// Titles and folders too: kept while they say the same. Only the nodes that change are taken out or put in.
const lines=new Map()
function line(key,make){if(!lines.has(key))lines.set(key,make());return lines.get(key)}
function place(box,nodes){const keep=new Set(nodes);for(const n of[...box.children])if(!keep.has(n))n.remove()
 nodes.forEach((n,i)=>{if(box.children[i]!==n)box.insertBefore(n,box.children[i]??null)})}
function drawList(){const focus=document.activeElement?.dataset?.id
 if(lines.size>200)lines.clear()
 const out=data.repos.map(r=>line(JSON.stringify(r),()=>el('div','repo',el('span','',el('span','mut',r.name+' '),el('b','',r.branch)),el('span',r.changes?'warn':'ok',r.changes?r.changes+L(' sin commit',' uncommitted'):L('limpio','clean')))))
 for(const[g,title]of[['needs',L('Te necesitan','Need you')],['running',L('En marcha','Working')],['idle',L('Libres','Free')]]){const of=data.agents.filter(a=>group(a)===g).sort((a,b)=>b.since-a.since);if(of.length)out.push(line(title+of.length,()=>el('h2','',`${title} · ${of.length}`)),...of.map(kept))}
 place($('list'),out);if(focus&&document.activeElement?.dataset?.id!==focus)document.querySelector(`[data-id="${CSS.escape(focus)}"]`)?.focus()
 const n=(data.all??data.agents).filter(a=>group(a)==='needs').length;document.title=(n?`(${n}) `:'')+L('Agentes','Agents')}
// Brings the session's own terminal or window to the front: the person writes there, as themselves.
function jump(u,id){const b=showIf(u,el('button','btn go',L('Ir a la sesión','Go to session')),a=>a.place);b.type='button';b.title=L('Trae al frente su terminal o su ventana de VS Code','Brings its terminal or VS Code window to the front')
 b.onclick=async()=>{b.disabled=true;b.textContent=L('Abriendo…','Opening…');let said=L('Ir a la sesión','Go to session');try{const r=await fetch('/focus?'+new URLSearchParams({id}),{method:'POST',headers:{'X-Agentes':'1'}});if(!r.ok)throw 0}catch{said=L('No se pudo abrir','Could not open')}
  b.textContent=said;b.disabled=false;setTimeout(()=>{b.textContent=L('Ir a la sesión','Go to session')},3000)};return b}
let head=null
function drawHead(){const a=data?.agents.find(a=>a.id===sel),h=$('head');if(!a){head=null;return h.replaceChildren(el('span','mut',L('Elige un agente para ver su conversación.','Pick an agent to see its conversation.')))}
 const key=a.id+hue(a)+a.role+worn(a);if(head?.key!==key){head={key,...heading(a)};h.style.setProperty('--c',hue(a));h.replaceChildren(...head.nodes)}
 head.update(a)}
function heading(first){const u=[],back=el('button','btn','←');back.id='back';back.type='button';back.setAttribute('aria-label',L('Volver a la lista','Back to the list'));back.onclick=()=>$('shell').classList.remove('chatting')
 const mid=el('div','mid',el('div','top',el('span','name',say(u,a=>a.name))),el('span','task cut',say(u,a=>a.task?.title??L('Sin encargo reciente','No recent task'))),showIf(u,el('span','mut small',say(u,a=>a.task?L(`Encargo de ${a.task.by}, hace `,`Task from ${a.task.by==='Tú'?'you':a.task.by} · `):''),clock(u,a=>a.task?.at??0)),a=>a.task))
 const files=showIf(u,el('div','mut',say(u,a=>L(a.fileCount===1?'1 archivo editado':`${a.fileCount} archivos editados`,a.fileCount===1?'1 file edited':`${a.fileCount} files edited`))),a=>a.fileCount);u.push(a=>{files.title=a.files.join('\n')})
 const side=look(u,el('div','',state(u),el('div','',context(u)),el('div','mut',say(u,a=>L(`tarea ${short(a.tokens)} tokens · ${a.model}`,`task ${short(a.tokens)} tokens · ${a.model}`))),files),a=>'side '+group(a))
 const go=showIf(u,el('button','btn go',L('Escribirle en Claude','Write to it in Claude')),a=>a.canOpen&&!a.isSelf);go.type='button';go.title=L('Abre la conversación real en la app de Claude: ahí escribes tú','Opens the real conversation in the Claude app, where you write')
 go.onclick=async()=>{go.disabled=true;try{const r=await fetch('/open?'+new URLSearchParams({id:first.id}),{method:'POST',headers:{'X-Agentes':'1'}});if(!r.ok)throw 0;go.textContent=L('Abierta en Claude','Opened in Claude')}catch{go.textContent=L('No se pudo abrir','Could not open')}setTimeout(()=>{go.disabled=false;go.textContent=L('Escribirle en Claude','Write to it in Claude')},3000)}
 const check=button(L('Revisar cambios','Review changes'),'',()=>openReview(first.id));check.title=L('Su diff archivo por archivo, para comentar líneas','Its diff file by file, to comment on lines')
 return{nodes:[back,robot(first,'head'),mid,jump(u,first.id),check,go,side],update:a=>u.forEach(f=>f(a))}}

// A small Markdown: everything enters as text nodes, never as HTML.
function inline(text){const out=[],re=/(`+)([\s\S]+?)\1|\*\*([\s\S]+?)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s<>)`"»]+)/g;let i=0,m
 while((m=re.exec(text))){out.push(text.slice(i,m.index));i=re.lastIndex
  if(m[2]!==undefined)out.push(el('code','',m[2]));else if(m[3]!==undefined)out.push(el('b','',...inline(m[3])))
  else{const href=m[5]??m[6];if(/^https?:\/\//.test(href)){const a=el('a','',m[4]??href);a.href=href;a.target='_blank';a.rel='noopener noreferrer';out.push(a)}else out.push(m[4])}}
 out.push(text.slice(i));return out.filter(x=>x!=='')}
function markdown(text){const box=el('div','box'),L=text.replace(/\r/g,'').split('\n');let i=0
 const cells=r=>r.trim().replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'))
 const item=/^(\s*)([-*•]|\d+[.)])\s+(.*)$/
 while(i<L.length){const l=L[i];let m
  if(!l.trim()){i++;continue}
  if((m=/^\s*(```+|~~~+)/.exec(l))){const body=[];i++;while(i<L.length&&!L[i].trim().startsWith(m[1]))body.push(L[i++]);i++;box.append(el('pre','',body.join('\n')));continue}
  if((m=/^#{1,6}\s+(.*)$/.exec(l))){box.append(el('h3','',...inline(m[1])));i++;continue}
  if(/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)){box.append(el('hr'));i++;continue}
  if(l.includes('|')&&/^\s*\|?[\s:|-]*-[\s:|-]*$/.test(L[i+1]??'')&&(L[i+1]??'').includes('|')){const t=el('table','',el('tr','',...cells(l).map(c=>el('th','',...inline(c)))));i+=2;while(i<L.length&&L[i].includes('|')&&L[i].trim())t.append(el('tr','',...cells(L[i++]).map(c=>el('td','',...inline(c)))));box.append(el('div','tablewrap',t));continue}
  if(/^\s*>/.test(l)){const body=[];while(i<L.length&&/^\s*>/.test(L[i]))body.push(L[i++].replace(/^\s*>\s?/,''));box.append(el('blockquote','',...markdown(body.join('\n')).childNodes));continue}
  if((m=item.exec(l))){const root=[];const stack=[];while(i<L.length){m=item.exec(L[i]);if(!m){if(L[i].trim()&&/^\s{2,}/.test(L[i])&&stack.length){stack.at(-1).li.append(el('br'),...inline(L[i].trim()));i++;continue}break}
    const d=m[1].length;while(stack.length&&stack.at(-1).d>d)stack.pop()
    if(!stack.length||stack.at(-1).d<d){const list=el(/\d/.test(m[2])?'ol':'ul');if(/\d/.test(m[2]))list.start=parseInt(m[2]);(stack.at(-1)?.li??box).append(list);stack.push({d,list,li:null})}
    const li=el('li','',...inline(m[3]));if(/\d/.test(m[2]))li.value=parseInt(m[2]);stack.at(-1).list.append(li);stack.at(-1).li=li;i++}continue}
  const body=[l];i++;while(i<L.length&&L[i].trim()&&!item.test(L[i])&&!/^\s*(```|#{1,6}\s|>|~~~)/.test(L[i]))body.push(L[i++])
  const p=el('p');body.forEach((b,n)=>{if(n)p.append(el('br'));p.append(...inline(b))});box.append(p)}
 return box}
const hour=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleString(LANG,{...(d.toDateString()===new Date().toDateString()?{}:{day:'numeric',month:'short'}),hour:'2-digit',minute:'2-digit'})}
function result(x){const n=calls.get(x.id);if(!n||!x.text)return;n.append(el('div',x.bad?'bad small':'mut small',x.bad?'Error':L('Resultado','Result')),el('pre','',x.text));if(x.bad)n.classList.add('failed')}
function recount(g){const n=g.querySelectorAll('.tool').length,bad=g.querySelectorAll('.failed').length;g.firstChild.replaceChildren(L(`${n} ${n===1?'acción':'acciones'} · ${g.lastChild.firstChild.textContent}`,`${n} ${n===1?'action':'actions'} · ${g.lastChild.firstChild.textContent}`),bad?el('span','bad',L(` · ${bad} con error`,` · ${bad} failed`)):'')}
function build(list,into){for(const x of list){const was=into.lastElementChild
  one(x,into);const n=into.lastElementChild;if(n&&n!==was)n.at=x.at}}
function one(x,into){
  if(x.k==='result'){result(x);const g=calls.get(x.id)?.parentNode;if(g?.classList?.contains('tools'))recount(g);return}
  if(x.k==='tool'){let g=into.lastElementChild;if(!g?.classList.contains('tools')){g=el('details','tools',el('summary'));into.append(g)}
   const t=el('details','tool',el('summary','',x.name),el('pre','',x.text));calls.set(x.id,t);g.append(t);recount(g);return}
  if(x.k==='note'){into.append(x.more?el('details','note',el('summary','',x.text+' · '+hour(x.t)),el('pre','',x.more)):el('div','note',x.text+' · '+hour(x.t)));return}
  const box=markdown(x.text),a=data.agents.find(a=>a.id===sel),m=el('div','msg by-'+x.k,el('div','who',(x.k==='human'?L('Tú','You'):x.k==='peer'?x.who:a?.name??'')+' · '+hour(x.t)),box)
  if(x.k==='peer'&&x.text.length>900){box.classList.add('fold');const b=el('button','btn',L('Ver entero','Show all'));b.type='button';b.onclick=()=>{b.textContent=box.classList.toggle('fold')?L('Ver entero','Show all'):L('Ver menos','Show less')};m.append(b)}
  into.append(m)}
// A conversation left open for hours keeps its last messages alone; the rest come back with «Cargar anteriores».
const KEEP=150
function trim(){const all=$('items').children;let cut=all.length-KEEP;if(cut<50)return
 while(cut<all.length&&all[cut].at===all[cut-1].at)cut++
 if(cut>=all.length)return
 edges.start=all[cut].at;for(const n of[...all].slice(0,cut)){n.remove()}
 for(const[id,n]of calls)if(!n.isConnected)calls.delete(id)
 $('older').hidden=false}
const log=$('log'),atEnd=()=>log.scrollHeight-log.scrollTop-log.clientHeight<80
async function ask(q){const r=await fetch('/chat?'+new URLSearchParams({id:sel,...q}));if(!r.ok)throw new Error(r.status);const c=await r.json();readerItems(c.items??[]);return c}
async function choose(id){if(office.on)show(false);sel=id;const mine=++turn;$('shell').classList.add('chatting');try{sessionStorage.setItem('agente',id)}catch{}
 calls=new Map();edges=null;$('older').hidden=true;$('items').replaceChildren(el('p','mut',L('Leyendo la conversación…','Reading the conversation…')));drawList();drawHead()
 try{const c=await ask({});if(mine!==turn)return;edges=c;const f=el('div');build(c.items,f);$('items').replaceChildren(...f.childNodes);$('older').hidden=c.start===0;log.scrollTop=log.scrollHeight
  if(!c.items.length)$('items').append(el('p','mut',L('Todavía no hay mensajes.','No messages yet.')))}
 catch{if(mine===turn)$('items').replaceChildren(el('p','bad',L('No se pudo leer esta conversación.','This conversation could not be read.')))}}
$('older').onclick=async()=>{if(busy||!edges)return;busy=true;const mine=turn,b=$('older');b.textContent=L('Cargando…','Loading…')
 try{const c=await ask({before:edges.start});if(mine===turn){const tall=log.scrollHeight,top=log.scrollTop,f=el('div');build(c.items,f);$('items').prepend(...f.childNodes);edges.start=c.start;b.hidden=c.start===0;log.scrollTop=top+log.scrollHeight-tall}}catch{}
 b.textContent=L('Cargar anteriores','Load earlier');busy=false}
$('down').onclick=()=>{log.scrollTop=log.scrollHeight}
log.onscroll=()=>{$('down').hidden=!edges||atEnd()}
async function follow(){if(!edges||data.agents.find(a=>a.id===sel)?.size===edges.end)return;const mine=turn,from=edges.end,c=await ask({after:from});if(mine!==turn||edges?.end!==from)return;if(c.reset)return choose(sel);if(!c.items.length){edges.end=c.end;return}
 const end=atEnd();edges.end=c.end;build(c.items,$('items'));if(end){trim();log.scrollTop=log.scrollHeight}log.onscroll()}
