// What happened while you were away. On coming back after AWAY seconds or more: who finished and which files it
// changed, what failed, who waits for you and what is left to review. The page remembers when it was last looked at,
// in this browser; the log has the whole story.
const AWAY=15*60
const seenAt=()=>+(localStorage.getItem('visto')??0)||0
const markSeen=()=>{if(!document.hidden)try{localStorage.setItem('visto',String(now()))}catch{}}
setInterval(markSeen,20000)
// On coming back to the tab, or at the first snapshot of a page opened again.
function comeBack(){if(!data)return;const since=seenAt();markSeen();if(since&&now()-since>=AWAY&&!$('dialog').open)summary(since)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)try{localStorage.setItem('visto',String(now()))}catch{}else comeBack()})
// What counts, apart from the page: who finished since then, who waits, which tools failed since then, what to review.
function whatHappened(agents,missions,since,groupOf){const all=agents.filter(a=>!a.isSelf)
 return{done:all.filter(a=>groupOf(a)==='idle'&&a.since>=since).sort((a,b)=>b.since-a.since),needs:all.filter(a=>groupOf(a)==='needs'),
  fails:all.flatMap(a=>(a.fails??[]).filter(f=>f[0]>=since).map(([at,tool,text])=>({a,at,tool,text}))).sort((x,y)=>x.at-y.at),review:missions.filter(q=>q.state==='revisar')}}
async function summary(since,asked=false){try{localStorage.setItem('resumen',String(since))}catch{}
 const{done,needs,fails,review}=whatHappened(data.agents,quests,since,group),clashes=data.clashes??[]
 // The CI of who finished, as the Repo tab reads it: gh is asked only for those repositories.
 await Promise.all([...new Set(done.map(a=>a.repo).filter(Boolean))].map(async r=>{try{const x=await fetch('/git?repo='+encodeURIComponent(r));if(x.ok)gitInfo.of[r]=await x.json()}catch{}}))
 const red=Object.values(gitInfo.of).flatMap(i=>i?.checkouts??[]).filter(c=>c.pr?.state==='OPEN'&&c.pr.checks?.fail)
 if(!asked&&!done.length&&!needs.length&&!fails.length&&!review.length&&!clashes.length&&!red.length)return
 if($('dialog').open&&!asked)return
 const close=()=>$('dialog').close(),then=f=>()=>{close();f()},desk=f=>then(()=>{if(!office.on)show(true);f()}),row=(a,...kids)=>el('div','sum',a?robotOf(hue(a),a.role):px('alerta'),el('div','',...kids))
 const part=(title,list)=>list.length?el('div','part',el('h3','',`${title} · ${list.length}`),...list):null
 const parts=[
  part(L('Terminaron','Finished'),done.map(a=>row(a,el('b','',a.name),el('div','',a.task?.title??L('Terminó su turno','Finished its turn')),
   el('div','mut small',a.fileCount?L(`Editó ${a.fileCount===1?'1 archivo':a.fileCount+' archivos'}: `,`Edited ${a.fileCount===1?'1 file':a.fileCount+' files'}: `)+a.files.join(', '):L('No editó archivos.','It edited no files.'),' · ',L(`hace ${age(a.since)}`,`${age(a.since)} ago`)),
   el('div','acts',button(L('Revisar cambios','Review changes'),'warm',then(()=>openReview(a.id))),button(L('Ver conversación','See conversation'),'',then(()=>choose(a.id))))))),
  part(L('Te necesitan','Need you'),needs.map(a=>row(a,el('b','',a.name),el('div','warn small',brief(a)),el('div','acts',button(L('Ir a la sesión','Go to session'),'',then(()=>leap(a))))))),
  part(L('Falló','Failed'),[...fails.slice(-8).map(f=>row(f.a,el('b','',`${f.a.name} · ${f.tool||L('herramienta','tool')}`),el('div','mut small',`${f.text} · ${hour(f.at*1000)}`))),
   ...red.map(c=>row(null,el('b','',L(`CI en rojo · PR #${c.pr.number}`,`CI red · PR #${c.pr.number}`)),el('div','mut small',`${c.branch} · ${c.agents.join(', ')}`),el('div','acts',button(L('Ver el error','See the error'),'',desk(()=>openPanel('repo')))))),
   ...clashes.map(c=>row(null,el('b','',clashTitle(c)),el('div','mut small',clashText(c))))]),
  part(L('Falta revisar','Left to review'),review.map(q=>row(agentOf(q)??null,el('b','',agentOf(q)?.name??q.who??''),el('div','',q.text.slice(0,140)),el('div','acts',button(L('Ver misiones','See missions'),'',desk(()=>openPanel('misiones')))))))].filter(Boolean)
 const d=$('dialog');d.classList.add('wide');d.addEventListener('close',()=>d.classList.remove('wide'),{once:true})
 openDialog(L('Mientras no estabas','While you were away'),hero('#4e9bdc','lead',L('Mientras no estabas','While you were away'),L(`Desde hace ${age(since)}, esto es lo que pasó en la oficina.`,`In the last ${age(since)}, this is what happened at the office.`)),
  el('div','body summary',...parts.length?parts:[el('p','mut',L('Nada nuevo: nadie terminó, nada falló y no hay nada por revisar.','Nothing new: nobody finished, nothing failed and there is nothing to review.'))],el('div','ends',button(L('Ver la bitácora','See the log'),'',desk(()=>openPanel('bitacora'))),button(L('Entendido','Got it'),'warm',close))))}
