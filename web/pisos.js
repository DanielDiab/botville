// The building's floors: one for each repository, and all of them at once. The office shows the agents of the floor
// chosen; the list of conversations, the alerts and the log keep seeing everyone. Going to another floor takes the lift.
let floor=stored('piso',''),lifting=0
const pisos={open:false,sig:''},repoName=r=>r.split('/').filter(Boolean).pop()||r,floorName=r=>r?repoName(r):L('Todos los repositorios','Every repository')
function onFloor(){if(!data)return;data.all??=data.agents;data.agents=office.on&&floor?data.all.filter(a=>a.repo===floor):data.all
 if(office.pick&&!data.agents.some(a=>a.id===office.pick))pick(null);drawFloors()}
// Ordered by name, as floors: going to one further down the list is going up.
const floors=()=>{const all=data.all??data.agents,rs=[...new Set(all.map(a=>a.repo).filter(Boolean))];if(floor&&!rs.includes(floor))rs.push(floor);return rs.sort((a,b)=>repoName(a).localeCompare(repoName(b)))}
function drawFloors(){const box=$('pisos');if(!data||!box)return;const all=data.all??data.agents,rs=floors(),count=r=>all.filter(a=>!r||a.repo===r).length
 const sig=JSON.stringify([floor,pisos.open,rs,rs.map(count),all.length,EN]);if(sig===pisos.sig)return;pisos.sig=sig
 const head=el('button','head',px('ascensor'),el('span','',floorName(floor)),el('b','',String(count(floor))),el('i','','▾'));head.type='button';head.title=floor||L('Filtrar por repositorio','Filter by repository');head.setAttribute('aria-haspopup','true');head.setAttribute('aria-expanded',pisos.open);head.onclick=()=>{pisos.open=!pisos.open;drawFloors()}
 const menu=el('div','menu',...['',...rs].map(r=>{const b=el('button',r===floor?'on':'',el('span','',floorName(r)),el('b','',String(count(r))));b.type='button';b.title=r||L('Todos los agentes','Every agent');b.setAttribute('aria-pressed',r===floor);b.onclick=()=>goFloor(r);return b}));menu.hidden=!pisos.open
 box.replaceChildren(head,menu);if(pisos.open)menu.querySelector('.on')?.focus()}
function goFloor(r){pisos.open=false;if(r===floor)return drawFloors();const rs=['',...floors()],up=rs.indexOf(r)>rs.indexOf(floor)
 lift(floorName(r),up,()=>{floor=r;store('piso',r);onFloor();dock.sig='';drawHud();drawDock();if(office.on)run()});drawFloors()}
addEventListener('pointerdown',e=>{if(pisos.open&&!$('pisos').contains(e.target)){pisos.open=false;drawFloors()}})
addEventListener('keydown',e=>{if(pisos.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();pisos.open=false;drawFloors();$('pisos').querySelector('.head')?.focus()}},true)
// The lift: its doors close, the floor's sign lights up while it moves, and they open on the new floor. As the coffee,
// in the screen's own big pixels.
function lift(text,up,then){if(calm.matches||lifting){then();return}
 const c=el('canvas'),k=Math.max(4,Math.round(innerWidth/300)),W=c.width=Math.ceil(innerWidth/k),H=c.height=Math.ceil(innerHeight/k),g=c.getContext('2d'),t0=performance.now(),CLOSE=650,STAY=800,OPEN=700,top=Math.max(10,Math.round(H*.13))
 const sign=el('div','sign',el('i','',up?'▲':'▼'),el('span','',text)),wrap=el('div','',c,sign);wrap.id='lift';sign.style.top=top*k/2+'px';document.body.append(wrap);let done=false
 const end=()=>{cancelAnimationFrame(lifting);lifting=0;wrap.remove();if(!done){done=true;then()}},ease=x=>x<.5?2*x*x:1-(2-2*x)**2/2
 // Each door is a whole sheet that slides: brushed steel, lighter towards the middle, with two panels and a dark seam.
 const door=(ox,dw,left,shake)=>{const y0=top+shake,h=H-y0,ph=Math.round(h*.43);for(let x=0;x<dw;x+=2)box(g,mix('#727b8d','#b0b9c8',left?x/dw:1-x/dw),ox+x,y0,2,h)
  for(const py of[y0+8,y0+h-ph-10]){box(g,'#5f6879',ox+7,py,dw-14,1);box(g,'#5f6879',ox+7,py,1,ph);box(g,'#d2d9e3',ox+7,py+ph,dw-14,1);box(g,'#d2d9e3',ox+dw-8,py,1,ph+1)}
  box(g,'#c9d1dc',ox,y0,dw,1);box(g,'#3a3f4c',left?ox+dw-2:ox,y0,2,h)}
 const step=now=>{const t=now-t0;if(t>=CLOSE&&!done){done=true;then()}if(t>CLOSE+STAY+OPEN)return end()
  const shut=t<CLOSE?ease(t/CLOSE):t<CLOSE+STAY?1:1-ease(Math.min(1,(t-CLOSE-STAY)/OPEN)),half=Math.ceil(W/2),w=Math.round(half*shut),moving=t>=CLOSE&&t<CLOSE+STAY,shake=moving?Math.round(Math.sin(t/35)*.6):0
  g.clearRect(0,0,W,H);if(w>0){door(w-half,half,true,shake);door(W-w,half,false,shake);box(g,'#2c313d',0,H-3,W,3)}
  g.globalAlpha=Math.min(1,shut*1.4);box(g,'#343946',0,0,W,top);box(g,'#5a6273',0,top-2,W,2);box(g,'#717a8c',0,0,W,1);for(let x=6;x<W;x+=24)box(g,'#8d97a8',x,Math.round(top/2)-1,2,2);g.globalAlpha=1
  sign.style.opacity=Math.min(1,shut*1.4);sign.classList.toggle('moving',moving);lifting=requestAnimationFrame(step)}
 lifting=requestAnimationFrame(step);setTimeout(()=>{if(wrap.isConnected)end()},4000)}
