// Reviewing an agent's work without leaving the page: what its checkout changed, file by file, against the branch it
// came from. A line can be commented; the comments go to the agent as one message, as a person would write it.
// What is drafted is kept while the page is open, by agent, also when the diff is read again.
const review={on:false,id:null,data:null,file:null,open:null,drafts:new Map(),reading:false}
const draftsOf=id=>{if(!review.drafts.has(id))review.drafts.set(id,[]);return review.drafts.get(id)}
const lineOf=(path,[kind,old,neu])=>({path,line:kind==='-'?old:neu,gone:kind==='-'})
const sameLine=(c,w)=>c.path===w.path&&c.line===w.line&&Boolean(c.gone)===Boolean(w.gone)
async function openReview(id){if(panel.on)closePanel();if(office.pick)pick(null);Object.assign(review,{on:true,id,data:null,open:null});$('revision').hidden=false;drawReview();await readReview()}
async function readReview(){const id=review.id;review.reading=true;drawReview()
 try{const r=await fetch('/diff?'+new URLSearchParams({id}));review.data=r.ok?await r.json():{gone:true}}catch{review.data={gone:true}}
 review.reading=false;if(!review.on||review.id!==id)return
 const files=review.data.files??[];if(!files.some(f=>f.path===review.file))review.file=files[0]?.path??null;drawReview()}
function closeReview(){if(!review.on)return;review.on=false;$('revision').hidden=true;$('revision').replaceChildren();document.activeElement?.blur()}
const STATUS={A:[L('Nuevo','New'),'plus'],D:[L('Borrado','Deleted'),'minus'],R:[L('Movido','Moved'),'mut'],M:[L('Cambiado','Changed'),'mut']}
function drawReview(){const box=$('revision');if(!review.on)return;const a=data?.agents.find(a=>a.id===review.id),d=review.data,notes=draftsOf(review.id)
 const x=button('×','x',closeReview);x.setAttribute('aria-label',L('Cerrar','Close'))
 const reread=button(review.reading?L('Leyendo…','Reading…'):L('Volver a leer','Read again'),'',readReview);reread.disabled=review.reading
 const top=el('div','top',px('rama'),el('h2','',L(`Cambios de ${a?.name??'…'}`,`${a?.name??'…'}'s changes`)),d?.branch!==undefined?el('span','mut small',d.branch?`${d.branch} · `:'',d.against?L(`desde ${d.against}`,`since ${d.against}`):L(`desde ${d.base}`,`since ${d.base}`)):null,reread,x)
 let body
 if(!d)body=el('p','mut',L('Leyendo sus cambios…','Reading its changes…'))
 else if(d.gone)body=el('p','mut',L('No hay cambios que leer: su carpeta no es un repositorio git o la sesión ya cerró.','There are no changes to read: its folder is not a git repository or the session has closed.'))
 else if(!d.files.length)body=el('p','mut',L(`Sin cambios desde ${d.against||d.base}.`,`No changes since ${d.against||d.base}.`))
 else{const f=d.files.find(f=>f.path===review.file)??d.files[0]
  const list=el('nav','files',...d.files.map(g=>{const n=notes.filter(c=>c.path===g.path).length,cut=g.path.lastIndexOf('/'),b=el('button',g.path===f.path?'on':'',el('span','st '+STATUS[g.status][1],g.status),el('span','name',el('span','mut',g.path.slice(0,cut+1)),g.path.slice(cut+1)),el('span','nums',g.add?el('span','plus','+'+g.add):null,g.del?el('span','minus','−'+g.del):null),n?el('span','count',String(n)):null)
   b.type='button';b.title=STATUS[g.status][0]+' · '+g.path;b.dataset.key='file-'+g.path;b.setAttribute('aria-current',String(g.path===f.path));b.onclick=()=>{review.file=g.path;review.open=null;drawReview()};return b}),
   d.more?el('p','mut small',L(`Y ${d.more} archivos más.`,`And ${d.more} more files.`)):null,
   d.commits.length?el('details','commits',el('summary','',L(`${d.commits.length} commits en la rama`,`${d.commits.length} commits on the branch`)),...d.commits.map(([h,s])=>el('div','small',el('code','',h),' ',s))):null)
  body=el('div','split',list,fileView(f,notes))}
 const send=button(notes.length?L(`Enviar ${notes.length===1?'1 comentario':notes.length+' comentarios'} a ${a?.name??''}`,`Send ${notes.length===1?'1 comment':notes.length+' comments'} to ${a?.name??''}`):L('Comenta una línea para enviarla','Comment a line to send it'),'warm',sendReview);send.disabled=!notes.length||!a
 const foot=el('div','foot',notes.length?el('div','drafts',...notes.map(c=>{const b=button('×','x',()=>{notes.splice(notes.indexOf(c),1);drawReview()});b.setAttribute('aria-label',L('Quitar el comentario','Remove the comment'))
   const go=el('button','where',`${c.path}:${c.line}`);go.type='button';go.onclick=()=>{review.file=c.path;drawReview()};return el('div','draft',go,el('span','',c.text),b)})):el('p','mut small',L('Pulsa el número de una línea para comentarla. Los comentarios le llegan al agente como un mensaje tuyo.','Press a line number to comment on it. The comments reach the agent as a message from you.')),send)
 const keep=box.querySelector('.diff')?.scrollTop,same=box.dataset.file===review.file;box.dataset.file=review.file??''
 box.replaceChildren(el('div','fr box',top,body,foot));if(same&&keep!=null){const v=box.querySelector('.diff');if(v)v.scrollTop=keep}
 box.querySelector('.open textarea')?.focus()}
function fileView(f,notes){const view=el('div','diff')
 view.append(el('div','path',el('b','',f.path),f.old!==f.path?el('span','mut small',L(` · antes ${f.old}`,` · was ${f.old}`)):null))
 if(f.binary)return view.append(el('p','mut',L('Archivo binario: no se muestra su contenido.','Binary file: its content is not shown.'))),view
 if(!f.hunks.length)view.append(el('p','mut',L('Sin líneas que mostrar: solo cambió su modo o su nombre.','No lines to show: only its mode or its name changed.')))
 for(const h of f.hunks){view.append(el('div','hunk','@@ '+h.head))
  for(const l of h.lines){const w=lineOf(f.path,l),[kind,old,neu,code]=l,key=`${f.path}:${kind}:${old}:${neu}`,open=review.open===key
   const pin=el('button','pin',String(neu||old));pin.type='button';pin.setAttribute('aria-label',L(`Comentar la línea ${w.line}`,`Comment on line ${w.line}`));pin.onclick=()=>{review.open=open?null:key;drawReview()}
   view.append(el('div','ln '+(kind==='+'?'add':kind==='-'?'del':'ctx'),el('span','o',old?String(old):''),pin,el('span','c',kind+code)))
   for(const c of notes.filter(c=>sameLine(c,w)))view.append(el('div','said',el('b','',L('Tu comentario: ','Your comment: ')),el('span','',c.text)))
   if(open){const t=el('textarea');t.maxLength=1000;t.rows=3;t.placeholder=L('¿Qué debería cambiar aquí?','What should change here?');const add=()=>{if(!t.value.trim())return t.focus();notes.push({...w,code,text:t.value.trim()});review.open=null;drawReview()}
    t.onkeydown=e=>{if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();add()}}
    view.append(el('div','open',t,el('div','acts',button(L('Agregar comentario','Add comment'),'warm',add),button(L('Cancelar','Cancel'),'',()=>{review.open=null;drawReview()}),el('span','mut small',L('⌘ Enter para agregar','⌘ Enter to add')))))}}}
 if(f.cut)view.append(el('p','mut small',L(`Faltan ${f.cut} líneas de este archivo: míralo entero en su carpeta.`,`${f.cut} lines of this file are left out: see it whole in its folder.`)))
 return view}
async function sendReview(){const a=data?.agents.find(a=>a.id===review.id),notes=draftsOf(review.id);if(!a||!notes.length)return
 let r=null;try{r=await post('/review',{id:a.id,en:EN,comments:notes.map(({path,line,gone,code,text})=>({path,line,gone,code,text}))})}catch{}
 if(r?.how==='long')return toast(L('Son demasiados comentarios para un solo mensaje: quita algunos y envíalos en dos veces.','Too many comments for one message: remove some and send them in two goes.'))
 if(!r?.how){try{if(r?.text)await navigator.clipboard.writeText(r.text);toast(r?.text?L(`No puedo escribir en la sesión de ${a.name}: copié tus comentarios`,`I can't write in ${a.name}'s session: your comments were copied`):L('No se pudieron enviar los comentarios','The comments could not be sent'),button(L('Abrir su sesión','Open its session'),'',()=>leap(a)))}catch{toast(L('No se pudieron enviar los comentarios','The comments could not be sent'))}return}
 toast(r.how==='sent'?L(`✉️ Comentarios enviados a ${a.name}`,`✉️ Comments sent to ${a.name}`):r.how==='queued'?L(`⏳ ${a.name} recibirá tus comentarios en cuanto esté libre`,`⏳ ${a.name} will get your comments as soon as it is free`):L('Escrito en VS Code: pulsa Enter allí para enviarlo','Written in VS Code: press Enter there to send it'))
 note('mensaje',a,L(`Revisión: ${notes.length} comentarios`,`Review: ${notes.length} comments`));notes.length=0;drawReview()}
// Escape closes what is open in it first: a comment being written, then the review. Before the office takes the key.
addEventListener('keydown',e=>{if(!review.on||e.key!=='Escape')return;e.preventDefault();e.stopImmediatePropagation();if(review.open){review.open=null;drawReview()}else closeReview()},true)
