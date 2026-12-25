// Chained missions: one can wait for another and is handed over by itself once that one is approved (marked done).
// Only while the page is open, never while paused, and never to more agents at a time than the limit.
// What is decided here touches nothing: the page does the handing over, the same way as by hand.
const CHAIN={max:3,paused:false}
// The chained missions that can start now, each with who takes it, oldest first. «mismo» waits for the agent that did
// the mission before, unless it is gone or cannot be written to; «libre» takes the free agent with most context left.
function nextUp(quests,agents,cfg,isBusy,load,at){if(cfg.paused)return[]
 const active=quests.filter(q=>q.state==='asignada'||q.state==='curso'),held=new Set(active.map(q=>q.agent)),out=[]
 const free=a=>Boolean(a)&&!a.isSelf&&a.place==='ghostty'&&!held.has(a.id)&&!isBusy(a)
 let room=cfg.max-active.length
 for(const q of quests.filter(q=>q.state==='pendiente'&&q.after&&!(q.retry>at)).sort((a,b)=>a.made-b.made)){if(room<=0)break
  const prev=quests.find(p=>p.id===q.after)
  // A mission before that is gone was removed once done: it holds nothing back.
  if(prev&&prev.state!=='hecha')continue
  const same=agents.find(a=>a.id===prev?.agent&&a.place==='ghostty'&&!a.isSelf)
  const who=q.to!=='libre'&&same?free(same)?same:null:agents.filter(free).sort((a,b)=>load(a)-load(b))[0]
  if(!who)continue;held.add(who.id);room--;out.push([q,who])}
 return out}
// What a chained mission waits for, in words.
function waitsFor(q,quests,cfg){const prev=quests.find(p=>p.id===q.after)
 if(prev&&prev.state!=='hecha')return L(`Empieza cuando apruebes «${prev.text.slice(0,70)}»`,`Starts when you approve “${prev.text.slice(0,70)}”`)
 if(cfg.paused)return L('Lista para empezar: las misiones están en pausa.','Ready to start: missions are paused.')
 return q.to==='libre'?L('Lista para empezar: espera un agente libre.','Ready to start: waiting for a free agent.'):L('Lista para empezar: espera a su agente.','Ready to start: waiting for its agent.')}
