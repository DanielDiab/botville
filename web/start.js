// Going in and out of the office, and the one connection that keeps the page live.
function show(on){held.clear();if(!on){leaveGarden();closeArcade();closeMail();closeNotes();closeTree();closePainting();if(easel.pick)pickDesk(false)}if(!on&&office.pick)pick(null);if(!on&&panel.on)closePanel();if(on)office.scroll=atEnd()?null:log.scrollTop
 office.on=on;onFloor();if(!on&&data)drawList();try{localStorage.setItem('inicio',on?'oficina':'lista')}catch{}$('shell').classList.toggle('in-office',on);dock.sig='';if(on)drawHud();$('toggle').textContent=L('Ir a la oficina','Go to the office');run()
 if(!on){log.scrollTop=office.scroll??log.scrollHeight;if(data)follow().catch(()=>{})}}
$('toggle').onclick=()=>show(!office.on)
document.addEventListener('visibilitychange',run);addEventListener('resize',()=>{if(office.timer)run()})

// One connection that brings each change: asking every 2 s left thousands of answers in memory.
// Behind another tab the list alone comes, and less often, to keep the title's «(1)» true.
let source=null,lost=0
function listen(){source?.close();source=new EventSource('/events?'+new URLSearchParams({...document.hidden?{slow:1}:{},...notifies()?{avisa:1}:{}}));const live=$('live')
 source.onerror=()=>{
  // The reader renews the connection every few minutes: only one that does not come back is told.
  lost||=setTimeout(()=>{live.textContent=L('Sin conexión: la sesión «Agentes» está cerrada','Offline: the session that keeps this page is closed');live.className='off'},2500)
  // Closed for good (a refusal), the browser does not try again by itself.
  if(source.readyState===2)setTimeout(listen,3000)}
 source.onmessage=e=>{clearTimeout(lost);lost=0;const first=!data;data=JSON.parse(e.data);for(const a of data.agents){if(a.act)a.act.text=toolText(a.act.text,a.act.tool);if(EN&&a.task?.by==='Tú')a.task.by='you';a.real=a.name;a.name=looks[a.id]?.alias||(a.isSelf?L('Central','Headquarters'):a.name)}live.textContent=L('En vivo','Live');live.className='';newcomers();chronicle();watch();onFloor();drawDoor();drawList();drawHead();drawPanel();drawHud();drawDock();if(office.pick)drawCard();if(office.on&&!office.timer)run()
  if(first)setTimeout(comeBack,1500)
  if(first&&localStorage.getItem('inicio')!=='lista'){show(true);pour(null,true)}
  else if(first&&innerWidth>860){let id=null;try{id=sessionStorage.getItem('agente')}catch{}
   const a=data.agents.find(a=>a.id===id)??data.agents.find(a=>!a.isSelf&&group(a)==='running')??data.agents[0];if(a)choose(a.id)}
  else if(!document.hidden&&!office.on)follow().catch(()=>{})}}
document.addEventListener('visibilitychange',listen)
setInterval(()=>{if(!document.hidden)document.querySelectorAll('[data-t]').forEach(n=>{const s=age(+n.dataset.t);if(n.textContent!==s)n.firstChild.data=s})},1000);listen()
