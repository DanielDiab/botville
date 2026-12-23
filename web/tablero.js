// The cork board on the office wall: the person's own notes, pinned where they are dropped. Each one is written on
// in place, dragged by its top edge, recoloured with its dot and taken off with its ×. All of it stays in this
// browser; the board on the wall shows the colours of the last four.
const NOTE=['#f6e27a','#f4a6c0','#9fd7f0','#a8e0a0','#f7b97a'],NOTES_MAX=60
const notes={on:false,z:0,color:NOTE[0],list:list(stored('notas',[])).filter(n=>typeof n.text==='string'&&NOTE.includes(n.color)&&[n.x,n.y,n.r].every(Number.isFinite)).slice(-NOTES_MAX)}
const keepNotes=()=>{store('notas',notes.list);office.minute=-1}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
function onBoard(e){if(!office.floor)return false;const r=$('canvas').getBoundingClientRect(),x=(e.clientX-r.left)/office.k,y=(e.clientY-r.top)/office.k-office.floor.T;return Math.abs(x-office.floor.board)<=8&&y>=9&&y<=33}
function openNotes(){if(office.pick)pick(null);if(panel.on)closePanel();closeArcade();closeMail();held.clear();notes.on=true;drawNotes();$('tablero').hidden=false;$('tablero').querySelector('.add')?.focus()}
function closeNotes(){if(!notes.on)return;notes.on=false;$('tablero').hidden=true;$('tablero').replaceChildren();document.activeElement?.blur()}
// A note: its pin, the strip it is carried by, the text, a dot for its colour and its ×.
function noteOf(n,cork){const t=el('textarea'),grab=el('div','grab',el('i','pin')),dot=el('button','dot2'),x=el('button','x2','×'),node=el('div','note',grab,t,el('div','foot',dot,x))
 t.value=n.text;t.maxLength=280;t.placeholder=L('Escribe aquí…','Write here…');t.setAttribute('aria-label',L('Nota','Note'));t.oninput=()=>{n.text=t.value;keepNotes()};t.onfocus=()=>front(n,node)
 dot.type=x.type='button';dot.setAttribute('aria-label',L('Cambiar el color','Change the colour'));x.setAttribute('aria-label',L('Quitar la nota','Remove the note'));grab.title=L('Arrastra para moverla','Drag to move it')
 const paint=()=>{node.style.setProperty('--n',n.color);node.style.left=n.x*100+'%';node.style.top=n.y*100+'%';node.style.setProperty('--r',n.r+'deg')};paint()
 dot.onclick=()=>{n.color=NOTE[(NOTE.indexOf(n.color)+1)%NOTE.length];paint();keepNotes()}
 x.onclick=()=>{const at=notes.list.indexOf(n);notes.list.splice(at,1);node.remove();keepNotes();empty(cork)
  if(n.text.trim())toast(L('Nota quitada','Note removed'),button(L('Deshacer','Undo'),'',()=>{notes.list.splice(at,0,n);keepNotes();if(notes.on)drawNotes();$('toast').hidden=true}))}
 grab.onpointerdown=e=>{e.preventDefault();grab.setPointerCapture(e.pointerId);front(n,node);node.classList.add('held');const c=cork.getBoundingClientRect(),b=node.getBoundingClientRect(),dx=e.clientX-b.left,dy=e.clientY-b.top
  grab.onpointermove=m=>{n.x=clamp((m.clientX-dx-c.left)/c.width,0,1-(b.width+8)/c.width);n.y=clamp((m.clientY-dy-c.top)/c.height,0,1-(b.height+8)/c.height);paint()}
  grab.onpointerup=grab.onpointercancel=()=>{grab.onpointermove=null;node.classList.remove('held');keepNotes()}}
 return node}
// The one held or written on comes over the others, and is kept last. Only its depth changes: moved in the page,
// it would let go of the pointer that drags it.
function front(n,node){const i=notes.list.indexOf(n);if(i<notes.list.length-1){notes.list.splice(i,1);notes.list.push(n);keepNotes()}node.style.zIndex=String(++notes.z)}
const empty=cork=>{cork.querySelector('.none')?.remove();if(!notes.list.length)cork.append(el('p','none',L('El tablero está vacío. Pon tu primera nota con «＋ Nota».','The board is empty. Pin your first note with «＋ Note».')))}
function addNote(cork){if(notes.list.length>=NOTES_MAX)return toast(L(`Caben ${NOTES_MAX} notas: quita alguna para poner otra.`,`${NOTES_MAX} notes fit: remove one to pin another.`))
 const n={text:'',color:notes.color,x:rnd(.04,.72),y:rnd(.05,.6),r:Math.round(rnd(-4,4)*10)/10,at:now()};notes.list.push(n);keepNotes();const node=noteOf(n,cork);node.style.zIndex=String(++notes.z);cork.append(node);empty(cork);node.querySelector('textarea').focus()}
function drawNotes(){const cork=el('div','cork'),x=button('×','x',closeNotes),add=button(L('＋ Nota','＋ Note'),'warm add',()=>addNote(cork)),inks=el('div','inks')
 x.setAttribute('aria-label',L('Cerrar','Close'));inks.setAttribute('aria-label',L('Color de la nota nueva','Colour of the new note'))
 for(const c of NOTE){const b=el('button','ink');b.type='button';b.style.background=c;b.setAttribute('aria-pressed',c===notes.color);b.setAttribute('aria-label',L('Color','Colour'));b.onclick=()=>{notes.color=c;for(const o of inks.children)o.setAttribute('aria-pressed',o===b)};inks.append(b)}
 notes.z=0;cork.append(...notes.list.map(n=>{const node=noteOf(n,cork);node.style.zIndex=String(++notes.z);return node}));empty(cork)
 $('tablero').replaceChildren(el('div','fr box',el('div','top',el('h2','',L('Tablero','Board')),add,inks,el('span','gap'),button(L('Misiones','Missions'),'',()=>{closeNotes();openPanel('misiones')}),x),cork))}
addEventListener('keydown',e=>{if(notes.on&&e.key==='Escape'){e.preventDefault();closeNotes()}})
