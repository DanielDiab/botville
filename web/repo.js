// The repository being worked on, as Claude Code tells it: for each checkout where agents are, its branch against its
// upstream, the changes not committed, and its pull request with its CI. The floor chosen picks the repository; on the
// ground floor, every one. Its branch tree opens apart, as Git Graph draws it.
const gitInfo={of:{},asking:new Set(),timer:0},tree={on:false,repo:'',data:null}
const shownRepos=()=>floor?[floor]:[...new Set((data?.all??data?.agents??[]).map(a=>a.repo).filter(Boolean))].sort((a,b)=>repoName(a).localeCompare(repoName(b)))
async function askGit(){clearTimeout(gitInfo.timer);if(document.hidden)return;const rs=shownRepos().filter(r=>!gitInfo.asking.has(r));if(!rs.length)return
 await Promise.all(rs.map(async r=>{gitInfo.asking.add(r);try{const a=await fetch('/git?repo='+encodeURIComponent(r));gitInfo.of[r]=a.ok?await a.json():null}catch{}gitInfo.asking.delete(r)}))
 if(panel.on&&panel.tab==='repo'){panel.sig='';drawPanel();gitInfo.timer=setTimeout(askGit,30000)}}
const plural=(n,one,many)=>`${n} ${n===1?one:many}`
// Behind another tab nobody reads it: git and gh rest, and are asked again on coming back.
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&panel.on&&panel.tab==='repo')askGit()})
// The pull request in one line, and its CI in another: what Claude Code shows under its prompt.
function prOf(pr){if(!pr)return el('div','mut small',L('Sin pull request','No pull request'))
 const[st,cls]=pr.state==='MERGED'?[L('Fusionado','Merged'),'merged']:pr.state==='CLOSED'?[L('Cerrado','Closed'),'closed']:pr.isDraft?[L('Borrador','Draft'),'draft']:[L('Abierto','Open'),'open']
 const c=pr.checks,ci=c.fail?[L(`CI en rojo · ${c.fail} de ${c.fail+c.pass+c.pending} ${c.fail===1?'falla':'fallan'}`,`CI red · ${c.fail} of ${c.fail+c.pass+c.pending} failing`),'fail']:c.pending?[L(`CI en curso · ${c.pending} por terminar`,`CI running · ${c.pending} to go`),'pending']:c.pass?[L(`CI en verde · ${c.pass} ${c.pass===1?'pasa':'pasan'}`,`CI green · ${c.pass} passing`),'pass']:[L('Sin CI','No CI'),'none']
 const review={APPROVED:L('Aprobado','Approved'),CHANGES_REQUESTED:L('Piden cambios','Changes requested'),REVIEW_REQUIRED:L('Falta revisión','Review required')}[pr.reviewDecision]
 const link=el('a','',`#${pr.number} ${pr.title}`);link.href=pr.url;link.target='_blank';link.rel='noopener'
 const checks=el('div','ci '+ci[1],el('span','dot'),ci[0]);if(pr.checkNames?.length)checks.title=pr.checkNames.map(([n,v])=>({pass:'✓',fail:'✗',pending:'…'}[v]+' '+n)).join('\n')
 return el('div','pr',el('div','line',el('span','state '+cls,st),link),pr.state==='MERGED'?null:checks,review&&pr.state==='OPEN'?el('div','mut small',review):null)}
function checkoutOf(c,r){const changes=c.staged+c.unstaged+c.untracked
 return el('div','checkout',el('div','line',px('rama'),el('b','',c.branch||L(`sin rama · ${c.head}`,`detached · ${c.head}`))),
  c.path!==r?el('div','mut small',tilde(c.path)):null,
  el('div','facts',el('span','',changes?L(`${plural(changes,'cambio','cambios')}`,`${plural(changes,'change','changes')}`):L('Sin cambios','No changes')),changes?el('span','plus','+'+c.added):null,changes?el('span','minus','−'+c.removed):null,
   c.upstream?el('span','mut',c.ahead||c.behind?`↑${c.ahead} ↓${c.behind} · ${c.upstream}`:L(`al día con ${c.upstream}`,`up to date with ${c.upstream}`)):el('span','mut',L('sin subir','not pushed'))),
  changes?el('div','mut small',[c.staged&&L(plural(c.staged,'preparado','preparados'),`${c.staged} staged`),c.unstaged&&L(plural(c.unstaged,'modificado','modificados'),`${c.unstaged} modified`),c.untracked&&L(plural(c.untracked,'nuevo','nuevos'),`${c.untracked} new`)].filter(Boolean).join(' · ')):null,
  c.last?el('div','mut small',L('Último commit: ','Last commit: ')+c.last):null,prOf(c.pr),c.pr?.checks?.fail&&c.pr.state==='OPEN'?ciBox(c,r):null,el('div','mut small who',c.agents.join(', ')))}
// Why its CI fails, asked when the person wants to see it: the end of each failed job's log, and who to send it to.
const ciSeen=new Map()
function ciBox(c,r){const key=r+'\n'+c.branch,box=el('div','ci-fail'),seen=ciSeen.get(key)
 if(!seen){box.append(button(L('Ver el error del CI','See the CI error'),'',async()=>{ciSeen.set(key,'…');panel.sig='';drawPanel();let d=null;try{const a=await fetch('/ci?'+new URLSearchParams({repo:r,branch:c.branch}));d=a.ok?await a.json():null}catch{}ciSeen.set(key,d??{failed:[],bad:true});drawPanel2()}));return box}
 if(seen==='…')return box.append(el('p','mut small',L('Leyendo el log en GitHub…','Reading the log on GitHub…'))),box
 if(seen.bad||!seen.failed.length)box.append(el('p','mut small',L('No se pudo leer el error: ábrelo en GitHub.','The error could not be read: open it on GitHub.')))
 const who=data.agents.filter(a=>c.agents.includes(a.real??a.name)&&!a.isSelf)
 for(const f of seen.failed){const link=el('a','',f.workflow?`${f.workflow} · ${f.name}`:f.name);link.href=f.url;link.target='_blank';link.rel='noopener'
  box.append(el('div','job',el('div','line',el('span','dot'),link),
   f.log?.errors?.length?el('div','errs',...f.log.errors.map(e=>el('div','bad small',e))):null,
   f.log?el('pre','',f.log.lines.slice(-30).join('\n')):el('p','mut small',L('No es de GitHub Actions o su log no se pudo leer: míralo en su enlace.','It is not from GitHub Actions or its log could not be read: see it at its link.')),
   f.log&&who.length?el('div','acts',...who.map(a=>button(L(`Mandárselo a ${a.name}`,`Send it to ${a.name}`),'warm',()=>sendCi(a,r,c.branch,f)))):null))}
 return box}
const drawPanel2=()=>{panel.sig='';if(panel.on&&panel.tab==='repo')drawPanel()}
async function sendCi(a,r,branch,f){let res=null;try{res=await post('/ci',{id:a.id,repo:r,branch,job:f.job,en:EN})}catch{}
 if(!res?.how){if(res?.text)try{await navigator.clipboard.writeText(res.text)}catch{}return toast(res?.text?L(`No puedo escribir en la sesión de ${a.name}: copié el error`,`I can't write in ${a.name}'s session: the error was copied`):L('No se pudo enviar el error','The error could not be sent'),button(L('Abrir su sesión','Open its session'),'',()=>leap(a)))}
 toast(res.how==='sent'?L(`✉️ Error del CI enviado a ${a.name}`,`✉️ CI error sent to ${a.name}`):res.how==='queued'?L(`⏳ ${a.name} recibirá el error en cuanto esté libre`,`⏳ ${a.name} will get the error as soon as it is free`):L('Escrito en VS Code: pulsa Enter allí para enviarlo','Written in VS Code: press Enter there to send it'));note('mensaje',a,L(`Error del CI: ${f.name}`,`CI error: ${f.name}`))}
function repoPage(page){const rs=shownRepos();if(!rs.length)return page.append(nothing('rama',L('Ningún agente trabaja hoy en un repositorio.','No agent is working in a repository right now.')))
 if(!rs.every(r=>r in gitInfo.of))askGit()
 for(const r of rs){const info=gitInfo.of[r],b=button(L('Ver árbol de ramas','See the branch tree'),'',()=>openTree(r))
  page.append(el('div','repo',el('div','line',el('h3','',repoName(r)),b),...info?info.checkouts.map(c=>checkoutOf(c,r)):[el('p','mut small',r in gitInfo.of?L('No se pudo leer este repositorio.','This repository could not be read.'):L('Leyendo…','Reading…'))],info?.copies?.length?copiesOf(info.copies,r):null,clashesIn(r)))}}
function clashesIn(r){const of=(data.clashes??[]).filter(c=>c.repo===r);return of.length?el('div','copies clashes',el('h4','',L(`Choques entre ramas · ${of.length}`,`Clashes between branches · ${of.length}`)),...of.map(c=>el('div','copy'+(c.conflicts.length?' bad':''),el('div','line',px('choque'),el('b','',clashTitle(c))),el('div','small',clashText(c)),el('div','mut small',c.sides.map(s=>`${s.branch}: ${s.agents.join(', ')}`).join(' · ')),c.count>c.files.length?el('div','mut small',L(`Y ${c.count-c.files.length} archivos más en común.`,`And ${c.count-c.files.length} more files in common.`)):null))):null}
// The agents' own copies: each can be removed once nobody works in it and its work is committed. Its branch stays.
function copiesOf(list,r){return el('div','copies',el('h4','',L(`Copias de los agentes · ${list.length}`,`Agents' copies · ${list.length}`)),...list.map(c=>{const why=c.missing?L('Su carpeta ya no existe: git la limpia solo.','Its folder no longer exists: git cleans it up by itself.'):c.agents.length?L(`Trabaja ahí ${c.agents.join(', ')}.`,`${c.agents.join(', ')} works there.`):c.changes?L(`${plural(c.changes,'cambio','cambios')} sin guardar: no se puede borrar.`,`${plural(c.changes,'change','changes')} not committed: it cannot be removed.`):c.locked?L('git la tiene bloqueada.','git has it locked.'):''
  const drop=button(L('Borrar copia','Remove copy'),'',()=>dropCopy(r,c.path,askGit));drop.disabled=Boolean(why);if(why)drop.title=why
  return el('div','copy',el('div','line',px('rama'),el('b','',c.branch||c.head),drop),el('div','mut small',tilde(c.path)),why?el('div','mut small',why):el('div','ok small',L('Todo guardado: se puede borrar.','All committed: it can be removed.')))}))}
// The tree: lanes as Git Graph lays them out, newest first. A lane keeps the commit it waits for; a commit takes the
// lane that waited for it (or a free one), hands it to its first parent and opens one for each other parent. A lane
// goes straight down as long as it waits for the same commit, even when another lane waits for it too.
function lanesOf(commits){const lanes=[];return commits.map(c=>{const before=[...lanes];let i=lanes.indexOf(c.h);if(i<0){i=lanes.indexOf(null);if(i<0)i=lanes.length;lanes[i]=c.h}
 for(let j=0;j<lanes.length;j++)if(j!==i&&lanes[j]===c.h)lanes[j]=null
 const[first,...rest]=c.p;lanes[i]=first??null;for(const p of rest)if(!lanes.includes(p)){const k=lanes.indexOf(null);lanes[k<0?lanes.length:k]=p}
 while(lanes.length&&lanes.at(-1)===null)lanes.pop();return{c,i,before,after:[...lanes]}})}
const LANE=['#4e9bdc','#e86fa6','#4fbf85','#f0c544','#b07de0','#e8935a','#5fd0d0','#e0544a']
function rowArt(r,width,head){const d=devicePixelRatio,H=28,c=el('canvas'),g=c.getContext('2d'),X=j=>9+j*14;c.width=width*d;c.height=H*d;c.style.width=width+'px';c.style.height=H+'px';g.scale(d,d);g.lineWidth=2
 const line=(x1,y1,x2,y2,col)=>{g.strokeStyle=col;g.beginPath();g.moveTo(x1,y1);if(x1===x2)g.lineTo(x2,y2);else{const m=(y1+y2)/2;g.bezierCurveTo(x1,m,x2,m,x2,y2)}g.stroke()}
 r.before.forEach((h,j)=>{if(h===null)return;if(h===r.c.h)return line(X(j),0,X(r.i),H/2,LANE[j%LANE.length]);const k=r.after[j]===h?j:r.after.indexOf(h);if(k>=0)line(X(j),0,X(k),H,LANE[j%LANE.length])})
 // The first parent goes on down the commit's own lane; another parent, to the lane that waits for it.
 r.c.p.forEach((p,n)=>{const k=n===0&&r.after[r.i]===p?r.i:r.after.indexOf(p);if(k>=0)line(X(r.i),H/2,X(k),H,LANE[k%LANE.length])})
 const col=LANE[r.i%LANE.length];g.fillStyle=head?'#14111b':col;g.strokeStyle=col;g.beginPath();g.arc(X(r.i),H/2,4.5,0,7);g.fill();g.stroke();return c}
// Names as Git Graph shows them: a local branch with its remote twin in one badge, then remotes alone and tags.
function refsOf(refs){const local=[],remote=[],tags=[];let head='';for(const x of refs){if(x.startsWith('HEAD -> ')){head=x.slice(8);local.push(head)}else if(x==='HEAD'||x.endsWith('/HEAD'))continue;else if(x.startsWith('tag: '))tags.push(x.slice(5));else if(/^(origin|upstream)\//.test(x))remote.push(x);else local.push(x)}
 const out=local.map(b=>{const twin=remote.find(r=>r.replace(/^[^/]+\//,'')===b);if(twin)remote.splice(remote.indexOf(twin),1);return el('span','ref local'+(b===head?' head':''),el('b','',b),twin?el('i','',twin.split('/')[0]):null)})
 return[...out,...remote.map(r=>el('span','ref remote',r)),...tags.map(t=>el('span','ref label',t))]}
async function openTree(r){if(panel.on)closePanel();tree.on=true;tree.repo=r;tree.data=null;drawBranches();$('arbol').hidden=false;try{const a=await fetch('/graph?repo='+encodeURIComponent(r));tree.data=a.ok?await a.json():{commits:[]}}catch{tree.data={commits:[]}}if(tree.on&&tree.repo===r)drawBranches()}
function closeTree(){if(!tree.on)return;tree.on=false;$('arbol').hidden=true;$('arbol').replaceChildren();document.activeElement?.blur()}
function drawBranches(){const x=button('×','x',closeTree),page=el('div','page');x.setAttribute('aria-label',L('Cerrar','Close'))
 if(!tree.data)page.append(el('p','mut',L('Leyendo las ramas…','Reading the branches…')))
 else{const rows=lanesOf(tree.data.commits),width=9+14*Math.max(1,...rows.map(r=>Math.max(r.before.length,r.after.length,r.i+1)))
  page.append(...rows.map(r=>el('div','commit',rowArt(r,width,r.c.h===tree.data.head),el('div','what',...refsOf(r.c.refs),el('span','subj',r.c.s)),el('span','when',new Date(r.c.t*1000).toLocaleString(EN?'en':'es',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})),el('span','who',r.c.a),el('code','',r.c.h.slice(0,7)))))
  if(!rows.length)page.append(el('p','mut',L('Este repositorio no tiene commits.','This repository has no commits.')))}
 $('arbol').replaceChildren(el('div','fr box',el('div','top',px('rama'),el('h2','',L(`Ramas de ${repoName(tree.repo)}`,`Branches of ${repoName(tree.repo)}`)),x),page));x.focus()}
addEventListener('keydown',e=>{if(tree.on&&e.key==='Escape'){e.preventDefault();closeTree()}})
