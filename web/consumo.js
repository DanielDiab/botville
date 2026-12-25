// What each agent, each project and each day spends: what it read fresh, what it wrote to the cache and what it wrote
// back (cache reads apart). Stats counts it from every transcript, subagents included; the warning goes by what the
// reader follows of each live agent today. The limits are kept in this browser.
const LIMIT={agent:5e6,project:2e7},spendView={by:'agentes'}
{const l=stored('limites',{});for(const k of['agent','project'])if(Number.isFinite(l[k])&&l[k]>=0)LIMIT[k]=l[k]}
const todayOf=a=>a.today??0
// The live agents and projects past their limit today.
function overspent(agents){const out=[],by=new Map()
 for(const a of agents){if(LIMIT.agent&&todayOf(a)>LIMIT.agent)out.push({kind:'agent',a,spent:todayOf(a),limit:LIMIT.agent});if(a.repo)by.set(a.repo,[...by.get(a.repo)??[],a])}
 for(const[repo,of]of by){const spent=of.reduce((n,a)=>n+todayOf(a),0);if(LIMIT.project&&spent>LIMIT.project)out.push({kind:'project',repo,of,spent,limit:LIMIT.project})}
 return out}
const spendTitle=o=>o.kind==='agent'?L('Gasta de más hoy','Spending too much today'):L(`${repoName(o.repo)} gasta de más hoy`,`${repoName(o.repo)} is spending too much today`)
const spendText=o=>L(`Lleva ${short(o.spent)} tokens hoy y el límite es ${short(o.limit)}.`,`${short(o.spent)} tokens today, and the limit is ${short(o.limit)}.`)+(o.kind==='project'?L(` Entre ${o.of.map(a=>a.name).join(', ')}.`,` Between ${o.of.map(a=>a.name).join(', ')}.`):'')
// Told once a day for each one that goes past.
const warned=new Set()
function spendNews(){const day=new Date().toLocaleDateString('sv');for(const o of overspent(data.agents)){const k=day+(o.kind==='agent'?o.a.id:o.repo);if(warned.has(k))continue;warned.add(k)
 note('gasto',o.kind==='agent'?o.a:null,spendTitle(o)+': '+spendText(o));if(office.on)toast(spendTitle(o)+(o.kind==='agent'?' · '+o.a.name:''),button(L('Ver consumo','See spending'),'',()=>openPanel('stats')))}}
function spendBox(s){const sp=s.spend;if(!sp)return null
 const field=(k,t)=>{const i=el('input');i.type='number';i.min='0';i.step='0.5';i.value=String(LIMIT[k]/1e6);i.setAttribute('aria-label',t);i.onchange=()=>{const v=Math.max(0,Number(i.value)||0);LIMIT[k]=v*1e6;store('limites',LIMIT);panel.sig='';drawHud()};return el('label','limit',t,i,el('span','mut','M'))}
 const seg=el('div','tabs chips');tabs(seg,[['agentes',L('Por agente','By agent')],['proyectos',L('Por proyecto','By project')],['dias',L('Por día','By day')]],spendView.by,k=>{spendView.by=k;panel.sig='';drawPanel()})
 const live=new Map(data.agents.map(a=>[a.id,a])),row=(name,sub,parts,share,hot)=>{const i=el('i');i.style.width=Math.max(1,share*100)+'%';return el('div','spend'+(hot?' hot':''),el('div','row',el('b','cut',name),el('span','mut small',parts)),el('div','bar',i),sub?el('div','mut small cut',sub):null)}
 let rows=[]
 if(spendView.by==='agentes'){const max=Math.max(1,...sp.agents.map(r=>r.tokens));rows=sp.agents.map(r=>{const a=live.get(r.sid),hot=LIMIT.agent&&Math.max(r.today,a?todayOf(a):0)>LIMIT.agent
  return row(a?a.name:L(`Conversación del ${hour(r.last*1000)}`,`Conversation of ${hour(r.last*1000)}`),tilde(r.cwd||'')+(a?'':L(' · cerrada',' · closed')),L(`hoy ${short(r.today)} · 7 días ${short(r.week)} · total ${short(r.tokens)}`,`today ${short(r.today)} · 7 days ${short(r.week)} · total ${short(r.tokens)}`),r.tokens/max,hot)})}
 if(spendView.by==='proyectos'){const max=Math.max(1,...sp.projects.map(r=>r.tokens));rows=sp.projects.map(r=>row(tilde(r.cwd),null,L(`hoy ${short(r.today)} · 7 días ${short(r.week)} · total ${short(r.tokens)}`,`today ${short(r.today)} · 7 days ${short(r.week)} · total ${short(r.tokens)}`),r.tokens/max,LIMIT.project&&r.today>LIMIT.project))}
 if(spendView.by==='dias'){const days=Object.entries(sp.days),max=Math.max(1,...days.map(([,t])=>t));rows=days.map(([d,t])=>row(dayName(d),null,short(t),t/max,false))}
 return el('div','spending',el('h3','',L('Consumo','Spending')),el('p','mut small',L('Tokens que gastó: lo que leyó nuevo, lo que escribió en la caché y lo que respondió, subagentes incluidos. Las lecturas de la caché van aparte.','Tokens spent: what it read fresh, what it wrote to the cache and what it answered, subagents included. Cache reads are apart.')),
  el('div','limits',el('span','small',L('Avisar si en un día pasa de','Warn if in one day it goes past')),field('agent',L('un agente','an agent')),field('project',L('un proyecto','a project'))),el('p','mut small',L('0 apaga el aviso. El aviso cuenta la conversación principal de cada agente vivo.','0 turns the warning off. The warning counts each live agent\'s main conversation.')),seg,el('div','rows',...rows.length?rows:[el('p','mut small',L('Todavía no hay consumo que mostrar.','There is no spending to show yet.'))]))}
