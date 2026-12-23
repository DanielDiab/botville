// The desks' own little thing, painted by hand: the pencil picks a desk, and its corner (10 by 12 pixels, right of the
// laptop) opens framed, with a brush, an eraser, a bucket and 16 colours. Each agent keeps its own; erasing the painting
// gives back the one it had.
const PALETTE=['#1b1712','#3a3644','#8d8a84','#eceae4','#a5353a','#e0544a','#e8935a','#ffd34d','#6e4f36','#b0603f','#3f8a55','#57ab6d','#3f6fb5','#8fc7ea','#7a55b0','#e86fa6']
const PW=10,PH=12,CELL=20,paintings=stored('pinturas',{}),easel={on:false,pick:false,a:null,cells:'',tool:'pincel',color:5,undo:[],canvas:null,down:false}
function drawPainting(g,s,x,y){for(let i=0;i<s.length;i++)if(s[i]!=='.')box(g,PALETTE[parseInt(s[i],16)],x+i%PW,y+Math.floor(i/PW),1,1)}
// What the desk shows now, read from a small canvas into the 16 colours.
function deskNow(a,i){const c=board(PW,PH),g=c.getContext('2d'),d=office.floor.desks[i];deskItem(g,-9,10,a,Math.floor(luck(d.x,d.y)*5),true)
 const px4=g.getImageData(0,0,PW,PH).data,rgb=PALETTE.map(h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16)));let s=''
 for(let i=0;i<PW*PH;i++){if(px4[i*4+3]<128){s+='.';continue}const p=[0,1,2].map(k=>px4[i*4+k]);let best=0,far=1e9;rgb.forEach((q,j)=>{const d=q.reduce((n,v,k)=>n+(v-p[k])**2,0);if(d<far){far=d;best=j}});s+=best.toString(16)}return s}
function deskAt(e){const r=$('canvas').getBoundingClientRect(),x=(e.clientX-r.left)/office.k,y=(e.clientY-r.top)/office.k-office.floor.T,i=office.floor.desks.findIndex(d=>Math.abs(d.x-x)<=21&&y>=d.y-12&&y<=d.y+13);return i<0||i>=data.agents.length?null:i}
function pickDesk(on=!easel.pick){easel.pick=on;if(on){if(panel.on)closePanel();if(office.pick)pick(null);toast(L('Elige el escritorio de un agente para pintar su decoración · Esc para cancelar','Pick an agent\'s desk to paint its decoration · Esc to cancel'))}else $('toast').hidden=true;drawHud()}
function openPainting(i){const a=data.agents[i];pickDesk(false);held.clear();easel.on=true;easel.a=a;easel.cells=paintings[a.id]??deskNow(a,i);easel.undo=[];drawPainter();$('lienzo').hidden=false}
function closePainting(){if(!easel.on)return;easel.on=false;easel.canvas=null;$('lienzo').hidden=true;$('lienzo').replaceChildren();document.activeElement?.blur()}
// Each stroke is kept at once, so the desk in the office changes while it is painted.
function keepPaint(cells){easel.cells=cells;paintings[easel.a.id]=cells;store('pinturas',paintings);drawFrame()}
function flood(s,at,to){const from=s[at];if(from===to)return s;const c=[...s],todo=[at];while(todo.length){const i=todo.pop();if(c[i]!==from)continue;c[i]=to;const x=i%PW;if(x>0)todo.push(i-1);if(x<PW-1)todo.push(i+1);if(i>=PW)todo.push(i-PW);if(i<PW*(PH-1))todo.push(i+PW)}return c.join('')}
// A stroke goes through every cell between two moves of the pointer, however fast it went.
function touch(e,first){const c=easel.canvas,r=c.getBoundingClientRect(),x=Math.min(PW-1,Math.max(0,Math.floor((e.clientX-r.left)/r.width*PW))),y=Math.min(PH-1,Math.max(0,Math.floor((e.clientY-r.top)/r.height*PH))),ink=easel.tool==='borrador'?'.':easel.color.toString(16)
 if(easel.tool==='rellenar')return keepPaint(flood(easel.cells,y*PW+x,ink))
 const[x0,y0]=first||!easel.last?[x,y]:easel.last,n=Math.max(Math.abs(x-x0),Math.abs(y-y0)),c2=[...easel.cells];easel.last=[x,y]
 for(let t=0;t<=n;t++){const i=Math.round(y0+(y-y0)*(n?t/n:0))*PW+Math.round(x0+(x-x0)*(n?t/n:0));c2[i]=ink}const next=c2.join('');if(next!==easel.cells)keepPaint(next)}
function drawFrame(){const c=easel.canvas;if(!c)return;const g=c.getContext('2d');for(let i=0;i<PW*PH;i++){const x=i%PW,y=Math.floor(i/PW),q=easel.cells[i];g.fillStyle=q==='.'?((x+y)%2?'#2a2238':'#231c2e'):PALETTE[parseInt(q,16)];g.fillRect(x*CELL,y*CELL,CELL,CELL)}
 g.fillStyle='#ffffff12';for(let x=1;x<PW;x++)g.fillRect(x*CELL,0,1,PH*CELL);for(let y=1;y<PH;y++)g.fillRect(0,y*CELL,PW*CELL,1)}
const TOOLS2=[['pincel','decorar',L('Pincel','Brush'),'B'],['borrador','borrador',L('Borrador','Eraser'),'E'],['rellenar','cubo',L('Rellenar','Fill'),'G']]
function drawPainter(){const x=button('×','x',closePainting),c=board(PW*CELL,PH*CELL);x.setAttribute('aria-label',L('Cerrar','Close'));easel.canvas=c;c.className='canvas';c.setAttribute('role','img');c.setAttribute('aria-label',L('La decoración, para pintar','The decoration, to paint'))
 c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);easel.down=true;easel.undo.push(easel.cells);if(easel.undo.length>50)easel.undo.shift();touch(e,true)}
 c.onpointermove=e=>{if(easel.down&&easel.tool!=='rellenar')touch(e)};c.onpointerup=c.onpointercancel=()=>{easel.down=false}
 const tools=el('div','tools',...TOOLS2.map(([k,i,t,key])=>{const b=el('button','',px(i),el('span','',t),el('kbd','',key));b.type='button';b.setAttribute('aria-pressed',easel.tool===k);b.onclick=()=>{easel.tool=k;drawPainter()};return b}))
 const colors=el('div','colors',...PALETTE.map((h,j)=>{const b=el('button','');b.type='button';b.style.background=h;b.setAttribute('aria-label',L('Color ','Colour ')+(j+1));b.setAttribute('aria-pressed',easel.color===j);b.onclick=()=>{easel.color=j;if(easel.tool==='borrador')easel.tool='pincel';drawPainter()};return b}))
 const acts=el('div','acts',button(L('Deshacer','Undo'),'',undo),button(L('Limpiar','Clear'),'',()=>{easel.undo.push(easel.cells);keepPaint('.'.repeat(PW*PH))}),button(L('Volver al original','Back to the original'),'',()=>{const i=data.agents.findIndex(b=>b.id===easel.a.id);delete paintings[easel.a.id];store('pinturas',paintings);easel.undo.push(easel.cells);easel.cells=i<0?'.'.repeat(PW*PH):deskNow(easel.a,i);drawFrame()}))
 $('lienzo').replaceChildren(el('div','fr box',el('div','top',px('lapiz'),el('h2','',L(`El escritorio de ${easel.a.name}`,`${easel.a.name}'s desk`)),x),
  el('div','easel',el('div','frame',c),el('div','side',el('h3','',L('Herramientas','Tools')),tools,el('h3','',L('Colores','Colours')),colors,acts))));drawFrame()}
function undo(){const s=easel.undo.pop();if(s!==undefined)keepPaint(s)}
addEventListener('keydown',e=>{if(easel.pick&&e.key==='Escape'){e.preventDefault();return pickDesk(false)}if(!easel.on)return;const k=e.key.toLowerCase()
 if(e.key==='Escape'){e.preventDefault();return closePainting()}if((e.metaKey||e.ctrlKey)&&k==='z'){e.preventDefault();return undo()}if(typing(e))return
 const t={b:'pincel',e:'borrador',g:'rellenar'}[k];if(t&&!e.metaKey&&!e.ctrlKey){e.preventDefault();easel.tool=t;drawPainter()}})
