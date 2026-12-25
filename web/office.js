// The office: the same robots, at their desks while they work and strolling while they are free. One small canvas that
// the browser enlarges: at the window's own size it would hold some 50 times the pixels. It stops when nobody sees it.
// Two floors, and the one whose squares come out larger is used: a wide window's and a narrow panel's.
const desks=(xs,ys)=>ys.flatMap(y=>xs.map(x=>({x,y,via:x-33,desk:true})))
const spots=(lane,all)=>all.map(([x,y,via])=>({x,y:lane+y,via:via??x}))
const SOFA=[[17,22,32],[17,38,32]]
// The floor is made to measure: as many desks and as much lounge as the window holds. `T` cells of wall go over it,
// under the counters, and `foot` cells of floor below, under the dialogue.
// The lounge's furniture: the arcade and the mailbox's table in every map, and each map's own pieces besides. One
// side of the rug each, the shared ones nearer to it, and the left one after the corner of the party's tree; what does
// not fit is left out, the map's own first. Each piece gets its own width and the gaps are even, so that none covers
// another. The small pictures of the menus show the map's own alone, a little tighter.
const SHARED=['juegos','mesa'],WIDTH={juegos:36,mesa:44,barra:48,mesitas:52,estante:44,lectura:44,fuente:44,flores:44,holo:44,capsula:44,impresora:44,agua:44,escenario:52,vigilancia:48}
function furnish(W,lane,rug,wide,peek){const m=(W-rug)/2,sides=[]
 if(W>=400)sides.push({a:wide?68:34,b:m-6,y:lane+44,left:true,put:[]});if(wide&&W>=290)sides.push({a:m+rug+6,b:W-34,y:lane+42,put:[]})
 const own=MAPS[deco.mapa].extras,want=peek&&own.length?own:[...SHARED,...own],gap=peek?2:6,room=(o,k)=>o.put.reduce((n,q)=>n+WIDTH[q],WIDTH[k])+gap*(o.put.length+2)<=o.b-o.a
 want.forEach((k,i)=>{const at=[sides[i%sides.length],sides[(i+1)%sides.length]].find(o=>o&&room(o,k));at?.put.push(k)})
 return sides.flatMap(o=>{const of=o.left?[...o.put].reverse():o.put,free=(o.b-o.a-of.reduce((n,k)=>n+WIDTH[k],0))/(of.length+1);let x=o.a+free;return of.map(kind=>{const e={kind,x:Math.round(x+WIDTH[kind]/2),y:o.y,w:WIDTH[kind]};x+=WIDTH[kind]+free;return e})})}
function makeFloor(W,use,T,foot,wide,peek){const cols=wide?Math.max(3,Math.min(6,Math.floor((W-12)/68))):Math.max(2,Math.min(3,Math.floor(W/84))),pitch=Math.min(Math.floor((W-8)/cols),100),xs=Array.from({length:cols},(_,i)=>Math.round(W/2+(i-(cols-1)/2)*pitch))
 const rows=Math.max(1,Math.min(wide?3:4,1+Math.floor((use-162)/38))),gap=Math.min(54,38+Math.floor(Math.max(0,use-162-(rows-1)*38)/rows/1.6)),ys=Array.from({length:rows},(_,i)=>66+i*gap),lane=ys.at(-1)+22,mid=cols>>1,rug=Math.round(Math.min(W*.36,150)),tree=wide?[50,use-6]:[W-16,use-4]
 const extras=furnish(W,lane,rug,wide,peek),board=Math.round((xs[mid-1]+xs[mid])/2)
 // The garden's door, in the last gap between windows that is not the board's.
 const door=xs.slice(1).map((x,i)=>Math.round((xs[i]+x)/2)).filter(x=>Math.abs(x-board)>=8).at(-1)??W-10
 const lows=[20,46,24,54,28,50,22,58],spots=[...SOFA];for(let x=68,i=0;x<W-34;x+=wide?23:20,i++)if(!extras.some(e=>Math.abs(e.x-x)<e.w/2+7)&&Math.abs(tree[0]-x)>18)spots.push([x,Math.min(lows[i%8],use-lane-6)])
 return{W,H:use+foot,use,T,mapa:deco.mapa,lane,xs,pitch,rug,tree,extras,board,door,plants:wide?[W-12,10,58]:[W-10,46],
  desks:desks(xs,ys).sort((a,b)=>Math.abs(a.x-W/2)-Math.abs(b.x-W/2)+(b.y-a.y)*.4),spots:spots.map(([x,y,via])=>({x,y:lane+y,via:via??x}))}}
const FPS=12,calm=matchMedia('(prefers-reduced-motion:reduce)')
const FLAT={k:'#fff',e:'#161616',r:'#e0544a',w:'#eceae4',l:'#8d8a84',s:'#bdbab3',o:'#b07d4a',p:'#e86fa6',g:'#4fbf85',i:'#8fc7ea',n:'#e8935a'}
const LEGS=[['...b...b...','...b...b...'],['...b...b...','...b.......'],['...b...b...','.......b...']]
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('')
// The hour, the light over the room, and the sky from top to foot.
const DAY=[[0,'#6a76b4','#0d1338','#232c66'],[5,'#6a76b4','#141b48','#343a74'],[6.2,'#d8abaa','#4a5a96','#f0a07a'],[8,'#fff4e4','#6db3ea','#cfe9f7'],[12,'#ffffff','#4fa3e6','#bfe3f8'],[16,'#fff0da','#5fa6de','#f3dcb4'],[17.8,'#f2b78c','#5c5f9e','#f58f56'],[19,'#8f84bd','#2a2f66','#a2577f'],[20.5,'#6a76b4','#0d1338','#232c66'],[24,'#6a76b4','#0d1338','#232c66']]
const HOURS={amanecer:6.6,dia:11,atardecer:17.9,noche:22}
const hourNow=()=>{if(deco.hora in HOURS)return HOURS[deco.hora];const d=new Date();return d.getHours()+d.getMinutes()/60}
function light(h){const i=DAY.findIndex(k=>k[0]>h),a=DAY[i-1],b=DAY[i],t=(h-a[0])/(b[0]-a[0]);return[1,2,3].map(n=>mix(a[n],b[n],t))}
const board=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const office={on:false,timer:0,step:0,floor:null,people:new Map(),room:null,dark:null,minute:-1,glow:'',k:1,scroll:null}
const box=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
function paint(g,rows,ox,oy,c){rows.forEach((r,y)=>[...r].forEach((p,x)=>{if(p!=='.')box(g,p==='b'?c:p==='k'?mix(c,'#ffffff',.4):FLAT[p],ox+x,oy+y,1,1)}))}
const sprites=new Map()
function sprite(a,legs,shut){const key=hue(a)+HATON+legs+(shut?'z':'')+worn(a);if(sprites.size>300)sprites.clear();if(!sprites.has(key)){const s=board(18,15),g=s.getContext('2d');compose(a,legs,shut).forEach((row,y)=>row.forEach((f,x)=>{if(f)box(g,f,x,y,1,1)}));sprites.set(key,s)}return sprites.get(key)}
// How the office looks: chosen by the person and kept in this browser. «auto» follows the date.
const CHOICES={
 mapa:[L('Mapa','Map'),{oficina:L('Oficina','Office'),cafe:L('Cafetería','Café'),biblioteca:L('Biblioteca','Library'),jardin:L('Invernadero','Greenhouse'),nave:L('Nave','Spaceship'),salon:L('Salón arcade','Arcade hall'),pizzeria:L('Pizzería nocturna','Night pizzeria')}],
 vista:[L('Vista','View'),{ciudad:L('Ciudad','City'),playa:L('Playa','Beach'),montana:L('Montañas','Mountains'),bosque:L('Bosque','Forest'),espacio:L('Espacio','Space'),nebulosa:L('Nebulosa','Nebula')}],
 hora:[L('Hora','Time'),{auto:L('La real','Real time'),amanecer:L('Amanecer','Sunrise'),dia:L('Día','Day'),atardecer:L('Atardecer','Sunset'),noche:L('Noche','Night')}],
 clima:[L('Clima','Weather'),{auto:L('Automático','Automatic'),despejado:L('Despejado','Clear'),nieve:L('Nieve','Snow'),lluvia:L('Lluvia','Rain')}],
 pared:[L('Paredes','Walls'),{auto:L('Las del mapa','From the map'),crema:L('Crema','Cream'),azul:L('Azul','Blue'),verde:L('Verde','Green'),rosa:L('Rosa','Pink'),gris:L('Gris','Grey'),ladrillo:L('Ladrillo','Brick'),neon:L('Neón','Neon')}],
 piso:[L('Piso','Floor'),{auto:L('El del mapa','From the map'),madera:L('Madera','Wood'),clara:L('Madera clara','Light wood'),oscura:L('Madera oscura','Dark wood'),gris:L('Tablón gris','Grey planks'),baldosa:L('Baldosas','Tiles'),damero:L('Damero','Checkerboard')}],
 alfombra:[L('Alfombra','Rug'),{auto:L('Automática','Automatic'),morada:L('Morada','Purple'),azul:L('Azul','Blue'),verde:L('Verde','Green'),roja:L('Roja','Red'),naranja:L('Naranja','Orange'),arcade:'Arcade',arcoiris:L('Arcoíris','Rainbow'),ninguna:L('Sin alfombra','No rug')}],
 fiesta:[L('Fiesta','Party'),{auto:L('Según la fecha','By date'),ninguna:L('Ninguna','None'),navidad:L('Navidad','Christmas'),halloween:'Halloween',cumple:L('Cumpleaños','Birthday')}],
 gorro:[L('Gorros','Hats'),{auto:L('Según la fiesta','By party'),ninguno:L('Ninguno','None'),navidad:L('Papá Noel','Santa'),halloween:L('Bruja','Witch'),cumple:L('Fiesta','Party'),corona:L('Corona','Crown')}],
 mascota:[L('Mascota','Pet'),{ninguna:L('Ninguna','None'),gato:L('Gato naranja','Orange cat'),negro:L('Gato negro','Black cat'),perro:L('Perro','Dog'),serpiente:L('Serpiente','Snake'),dron:L('Dron','Drone'),tortuga:L('Tortuga','Turtle'),fantasma:L('Fantasma','Ghost'),pizzabot:'Pizzabot',conejo:L('Conejo','Rabbit'),pato:L('Pato','Duck'),zorro:L('Zorro','Fox'),rana:L('Rana','Frog'),hamster:L('Hámster','Hamster'),axolote:L('Ajolote','Axolotl'),buho:L('Búho','Owl'),panda:'Panda'}],
 jardin:[L('Jardín','Garden'),{clasico:L('Clásico','Classic'),sakura:L('Japonés · sakura','Japanese · sakura'),europeo:L('Europeo','European'),tropical:'Tropical'}]}
const MINE={piel:{clara:'#f2c9a5',trigo:'#dba878',canela:'#b97a4d',oscura:'#7a4a30'},pelo:{negro:'#2b2430',cafe:'#6b4128',rubio:'#e0b45a',rojo:'#b5502f',gris:'#a9a7b0',azul:'#4e79c9'},traje:{azul:'#3f6fb5',rojo:'#c4443c',verde:'#3f8f5f',negro:'#35323d',morado:'#7a55b0',blanco:'#e8e4da'}}
CHOICES.piel=[L('Piel','Skin'),{canela:L('Canela','Tan'),clara:L('Clara','Light'),trigo:L('Trigueña','Olive'),oscura:L('Oscura','Dark')}];CHOICES.pelo=[L('Pelo','Hair'),{negro:L('Negro','Black'),cafe:L('Café','Brown'),rubio:L('Rubio','Blond'),rojo:L('Rojizo','Red'),gris:L('Gris','Grey'),azul:L('Azul','Blue')}];CHOICES.traje=[L('Ropa','Clothes'),{azul:L('Azul','Blue'),rojo:L('Roja','Red'),verde:L('Verde','Green'),negro:L('Negra','Black'),morado:L('Morada','Purple'),blanco:L('Blanca','White')}]
const PLAIN=Object.fromEntries(Object.entries(CHOICES).map(([k,[,o]])=>[k,Object.keys(o)[0]]))
const MOODS={'Clásica':{},'Café de playa':{mapa:'cafe',vista:'playa',hora:'atardecer',clima:'despejado',pared:'azul',alfombra:'azul',fiesta:'ninguna',mascota:'perro'},
 'Refugio nevado':{mapa:'biblioteca',vista:'montana',clima:'nieve',alfombra:'roja',fiesta:'ninguna',mascota:'gato'},
 'Lluvia en el bosque':{mapa:'jardin',vista:'bosque',hora:'dia',clima:'lluvia',fiesta:'ninguna',mascota:'gato'},
 'Órbita':{mapa:'nave',vista:'espacio',hora:'noche',clima:'despejado',fiesta:'ninguna',mascota:'negro'},
 'Halloween':{mapa:'biblioteca',vista:'bosque',hora:'noche',clima:'despejado',fiesta:'halloween',mascota:'negro'},
 'Cumpleaños':{mapa:'cafe',hora:'dia',pared:'rosa',fiesta:'cumple',mascota:'perro'},'Medianoche en la pizzería':{mapa:'pizzeria',vista:'ciudad',hora:'noche',clima:'lluvia',fiesta:'ninguna',mascota:'ninguna'}}
const WALLS={crema:['#d9c7a8','#c4ae8b','#8a6a4a'],azul:['#a3bccf','#87a3ba','#566f84'],verde:['#adc2a2','#90a986','#61785a'],rosa:['#e2b9b8','#cb9d9d','#93666a'],gris:['#b9bac2','#9d9ea8','#666773'],ladrillo:['#b5705a','#9c5b48','#5f3a2e'],neon:['#2e2547','#3d3160','#e86fa6']}
const PLANKS={madera:['#b98d5f','#b08457','#a0764c'],clara:['#dcc29a','#d3b88e','#c2a578'],oscura:['#7d5a40','#74533a','#5f422e'],gris:['#a3a6ad','#9a9da5','#878a93'],baldosa:['#dedbd3','#8f98a3','#777f8a'],damero:['#e8d8bd','#a9744f','#e8d8bd']}
const RUGS={arcoiris:[[0,'#e0544a'],[2,'#e8935a'],[4,'#f0c544'],[6,'#4fae7b'],[8,'#4e9bdc'],[10,'#a582dd']],arcade:[[0,'#e86fa6'],[2,'#1d1640'],[4,'#63e6a5'],[5,'#1d1640'],[8,'#2a1d4a']],morada:[[0,'#7d5a86'],[3,'#96719f'],[7,'#7d5a86'],[9,'#8b6694']],azul:[[0,'#2f5f8a'],[3,'#8fb8d8'],[5,'#2f5f8a'],[9,'#3d74a3']],verde:[[0,'#3c6b47'],[3,'#a9c79a'],[5,'#3c6b47'],[9,'#4b8058']],roja:[[0,'#8f2f34'],[3,'#d9a066'],[5,'#8f2f34'],[9,'#a53d42']],naranja:[[0,'#3a2350'],[3,'#e07b28'],[6,'#3a2350'],[9,'#4a2f63']],navidad:[[0,'#a5353a'],[3,'#efe6d6'],[5,'#a5353a'],[9,'#2f6b42'],[11,'#b8434a']],ninguna:[]}
const deco={...PLAIN}
// Each map has its own floors (where they work, where they rest), wall, desks, furniture and lamps.
const MAPS={oficina:{work:'moqueta',rest:'madera',wall:WALLS.crema,desk:['#5d4029','#7a5638','#a87b50','#bd9061'],extras:['impresora','agua'],glow:'#ffe0b0',side:'#ffd3a0',rug:'morada'},
 cafe:{work:'damero',rest:'oscura',wall:WALLS.ladrillo,brick:true,desk:['#4a2c1c','#6b4128','#d9b98c','#ecd3aa'],extras:['barra','mesitas'],glow:'#ffcf8a',side:'#ff9d6b',rug:'naranja'},
 biblioteca:{work:'espiga',rest:'oscura',wall:['#6f8872','#5b725e','#4a3526'],desk:['#3d2417','#57351f','#7d4d2c','#965f38'],extras:['estante','lectura'],glow:'#ffd99a',side:'#a8e0b0',rug:'verde'},
 jardin:{work:'cesped',rest:'tarima',wall:['#cfe3d6','#a9c7b3','#5d7d68'],desk:['#6d5a3a','#8d7549','#c4a76c','#d9bf86'],extras:['fuente','flores'],glow:'#fff0b5',side:'#c4f0a8',rug:'azul'},
 salon:{work:'moqueta',rest:'damero',wall:WALLS.neon,desk:['#2c313d','#414857','#8d97a8','#b4bdcb'],extras:['juegos'],glow:'#ffc2e6',side:'#9fe8ff',rug:'arcade'},
 pizzeria:{work:'cuadros',rest:'oscura',wall:['#4a3a52','#3a2d42','#e0544a'],desk:['#4a1a1e','#6b2a2e','#c4443c','#d8574f'],extras:['escenario','vigilancia'],glow:'#ffcf8a',side:'#d59cff',rug:'roja'},
 nave:{work:'metal',rest:'rejilla',wall:['#717a8c','#5a6273','#343946'],desk:['#2c313d','#414857','#8d97a8','#b4bdcb'],extras:['holo','capsula'],glow:'#8fd8ff',side:'#d59cff',rug:'ninguna'}}
const spacey=()=>deco.vista==='espacio'||deco.vista==='nebulosa',mapNow=()=>MAPS[deco.mapa],wallNow=()=>deco.pared==='auto'?mapNow().wall:WALLS[deco.pared],isBrick=()=>deco.pared==='ladrillo'||deco.pared==='auto'&&mapNow().brick
try{const kept=JSON.parse(localStorage.getItem('decoracion')??'{}');if(!kept.mapa){if(kept.pared==='crema')delete kept.pared;if(kept.piso==='madera')delete kept.piso}for(const k in CHOICES)if(Object.hasOwn(CHOICES[k][1],kept[k]))deco[k]=kept[k]}catch{}
// What the choices come to today.
const today=()=>{const d=new Date();return[d.getMonth()+1,d.getDate()]}
let PARTY='ninguna',HATON='ninguno',SNOW=false,RAIN=false,XMAS=false
function settle(){const[m,d]=today();PARTY=deco.fiesta!=='auto'?deco.fiesta:m===12||m===1&&d<7?'navidad':m===10&&d>23?'halloween':'ninguna'
 HATON=deco.gorro==='auto'?PARTY:deco.gorro;XMAS=PARTY==='navidad';SNOW=deco.clima==='nieve'||deco.clima==='auto'&&XMAS;RAIN=deco.clima==='lluvia'}
function decorate(next){if(next.mapa&&next.mapa!==deco.mapa&&office.on)return pour(()=>{deco.mapa=next.mapa;run();decorate(next)});if(next.jardin&&next.jardin!==deco.jardin&&garden.on)return leafFall(()=>{deco.jardin=next.jardin;run();decorate(next)},next.jardin);Object.assign(deco,next);try{localStorage.setItem('decoracion',JSON.stringify(deco))}catch{}
 if(panel.on&&panel.tab==='decorar')drawPicks();office.minute=-1;office.glow='';settle();if(office.on&&data)frame()}
const BULBS=['#ff5a4f','#ffd34d','#5fd38a','#6db8ff','#f08bd0']
// Drawn over the robot's 11×8 cells: `b` is the piece's own colour and `c` the one chosen for the clothes.
const HATS={navidad:[['...rr...','..rrrr..','.rrrrr.w','wwwwwww.'],'#ffffff'],halloween:[['....b...','...bb...','..ooo...','bbbbbbb.'],'#5b3a80'],cumple:[['...w....','...b....','..bwb...','.bbbbb..'],'#4e9bdc'],corona:[['........','b..b..b.','bb.b.bb.','bbrbibb.'],'#ffd34d'],
 vaquero:[['...bbb...','..bbbbb..','..ooooo..','bbbbbbbbb'],'#8a5530',1],gorra:[['..bbbb..','.bbbbbb.','bbbbbbbbb'],'#d8473f',2,-2],chistera:[['.bbbbb..','.bbbbb..','.rrrrr..','bbbbbbb.'],'#3a3644'],chef:[['.wwwww..','wwwwwww.','.wwwww..','.sssss..'],'#ffffff'],
 audifonos:[['..bbbbb..','.b.....b.','b.......b','b.......b'],'#e86fa6',1,-1],lazo:[['bb.bb','bbwbb','b...b'],'#e86fa6',5,-2],brote:[['g...g','gg.gg','.ggg.','..g..'],'#57ab6d',3,-4],halo:[['.bbbbb.','b.....b','.bbbbb.'],'#ffe27a',2,-5],
 helice:[['yyy.yyy.','...s....','..bbbb..','.bbbbbb.'],'#4e9bdc'],casco:[['..bbbb..','.bbwbbb.','bbbbbbbbb'],'#f0c544',2,-2],antenas:[['y.....y.','.b...b..','..bbb...'],'#3a3644',2,-2]}
const TOPS={camiseta:{4:'..ccccccc..',5:'..ccccccc..'},rayas:{4:'..ccccccc..',5:'..wwwwwww..'},overol:{4:'..c.....c..',5:'..ccccccc..',legs:'c'},traje:{4:'d.ddwrwdd.d',5:'..dddrddd..',legs:'d'},bata:{4:'w.www.www.w',5:'..www.www..'},astronauta:{4:'w.wwwiwww.w',5:'..wrwwwgw..',legs:'w'},
 sueter:{4:'c.cwcwcwc.c',5:'..ccwcwcc..'},bufanda:{4:'..ccccccc..',5:'......cc...',6:'......cc...'},vestido:{4:'..ccccccc..',5:'.ccccccccc.',6:'ccccccccccc'},pixel:{4:'..rryyggi..',5:'..iggyyrr..'},capa:{back:{4:'.ccccccccc.',5:'ccccccccccc',6:'ccccccccccc',7:'.ccccccccc.'},4:'..c..y..c..'}}
const FACES={redondas:{2:'..s.sss.s..',3:'..s.s.s.s..'},sol:{2:'..ddddddd..',3:'..ddd.ddd..'},corazon:{2:'..rrr.rrr..',3:'...r...r...'},antifaz:{1:'..ddddddd..',2:'..d.ddd.d..'},parche:{1:'..dddd.....',2:'......ddd..',3:'......ddd..'},bigote:{4:'...oo.oo...'},barba:{4:'..wwwwwww..',5:'...wwwww...'},rubor:{4:'..pp...pp..'},gafas3d:{2:'..ddddddd..',3:'..drd.did..'}}
const ITEMS={espada:[['.s.','.s.','.s.','.s.','ooo','.o.'],10,-1],varita:[['.y.','yyy','.y.','.o.','.o.','.o.'],10,-1],taza:[['www.','wrww','www.'],11,2],flor:[['.p.','pyp','.p.','.g.','.g.'],10,0],libro:[['cccc','cwwc','cwwc','cccc'],11,1],globo:[['.cc.','cwcc','cccc','.cc.','.s..','.s..','.s..','s...'],11,-4],pincel:[['.p.','.p.','.s.','.o.','.o.'],10,0],joystick:[['.rr.','.rr.','..s.','dddd','dddd'],10,1],cohete:[['..r..','.www.','.wiw.','.www.','rwwwr','r.y.r','..n..'],11,-2]}
const WARDROBE={sombrero:[L('Sombrero','Hat'),'hat',{'':L('Según la oficina','As the office'),ninguno:L('Ninguno','None'),gorra:L('Gorra','Cap'),vaquero:L('Vaquero','Cowboy'),chistera:L('Chistera','Top hat'),corona:L('Corona','Crown'),halloween:L('Bruja','Witch'),navidad:L('Papá Noel','Santa'),cumple:L('Fiesta','Party'),chef:'Chef',audifonos:L('Audífonos','Headphones'),lazo:L('Lazo','Bow'),brote:L('Brotecito','Sprout'),halo:L('Aureola','Halo'),helice:L('Hélice','Propeller'),casco:L('Casco','Hard hat'),antenas:L('Antenas','Antennae')}],
 ropa:[L('Ropa','Clothes'),'top',{'':L('Sin ropa','No clothes'),camiseta:L('Camiseta','T-shirt'),rayas:L('Rayas','Stripes'),sueter:L('Suéter','Sweater'),overol:L('Overol','Overalls'),traje:L('Traje','Suit'),bata:L('Bata','Lab coat'),vestido:L('Vestido','Dress'),capa:L('Capa','Cape'),bufanda:L('Bufanda','Scarf'),astronauta:L('Astronauta','Astronaut'),pixel:L('Suéter pixel','Pixel sweater')}],
 cara:[L('Cara','Face'),'face',{'':'Natural',redondas:L('Gafas','Glasses'),sol:L('De sol','Sunglasses'),corazon:L('Corazones','Hearts'),antifaz:L('Antifaz','Mask'),parche:L('Pirata','Pirate'),bigote:L('Bigote','Moustache'),barba:L('Barba','Beard'),rubor:L('Rubor','Blush'),gafas3d:L('Gafas 3D','3D glasses')}],
 mano:[L('Mano','Hand'),'item',{'':L('Nada','Nothing'),taza:L('Café','Coffee'),libro:L('Libro','Book'),espada:L('Espada','Sword'),varita:L('Varita','Wand'),pincel:L('Pincel','Brush'),flor:L('Flor','Flower'),globo:L('Globo','Balloon'),joystick:'Joystick',cohete:L('Cohete','Rocket')}]}
const SKINS=[...HUES,'#e8c14d','#6f7bd9','#8fbf5a','#e06b5a','#9a9aa8','#5b5668'],TINTS=['#d8473f','#e8935a','#f0c544','#4fae7b','#4e9bdc','#6a5acd','#e86fa6','#f4f2ec','#3a3644']
try{const kept=JSON.parse(localStorage.getItem('ropa')??'{}'),hex=v=>/^#[0-9a-f]{6}$/.test(v)
 for(const[id,l]of Object.entries(kept)){const o={};if(hex(l?.color))o.color=l.color;if(hex(l?.tint))o.tint=l.tint;if(typeof l?.alias==='string')o.alias=l.alias.slice(0,40);for(const[,k,of]of Object.values(WARDROBE))if(l?.[k]&&Object.hasOwn(of,l[k]))o[k]=l[k];if(Object.keys(o).length)looks[id]=o}}catch{}
const hatOf=(l,party)=>HATS[l?.hat||party]
// The robot dressed: 15 rows of 18 colours, with its body from the cell (2, 7).
function compose(a,legs,shut,party=HATON,look=looks[a.id]??{}){const grid=Array.from({length:15},()=>Array(18).fill(null)),c=look.color??hue(a),tint=look.tint??TINTS[0]
 const ink={...FLAT,d:'#2b2833',y:'#ffd34d',c:tint},put=(rows,x,y,b)=>rows.forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.'&&grid[y+7+j]&&x+i+2<18)grid[y+7+j][x+i+2]=q==='b'?b:q==='k'?mix(c,'#ffffff',.4):ink[q]}))
 const lay=o=>{for(const[y,row]of Object.entries(o??{}))if(+y>=0)put([row],0,+y,c)},top=TOPS[look.top]
 lay(top?.back);put([...BODY.slice(0,6).map((r,y)=>shut&&y===2?r.replace(/e/g,'b'):r),...LEGS[legs].map(r=>top?.legs?r.replace(/b/g,top.legs):r)],0,0,c)
 lay(top);lay(FACES[look.face]);const h=hatOf(look,party);if(h)put(h[0],h[2]??2,h[3]??-3,h[1]);const i=ITEMS[look.item];if(i)put(i[0],i[1],i[2],c);return grid}
const swag=x=>1+Math.round(Math.sin(Math.PI*(x%24)/24)*3)
// What does not move: the garland, and the wreaths between windows.
function drawXmas(g){const{W,xs}=office.floor
 for(let x=0;x<W;x++){box(g,'#2f6b42',x,swag(x)-1,1,3);if(x%3===0)box(g,'#4c9a63',x,swag(x)-1,1,1)}
 for(let i=1;i<xs.length;i++){const x=Math.round((xs[i-1]+xs[i])/2)-4;if(Math.abs(x+4-office.floor.board)<8||Math.abs(x+4-office.floor.door)<8||i%2)continue
  paint(g,['..ggggg..','.ggggrgg.','ggg...ggg','grg...ggg','ggg...grg','ggg...ggg','.ggrrrgg.','..grrrg..','...r.r...'],x,14,'#fff')}}
function drawTree(g){const[x,y]=office.floor.tree
 box(g,'#0003',x-14,y-2,29,3);box(g,'#6e4f36',x-2,y-7,5,6)
 for(const[top,h,w]of[[36,11,7],[28,12,10],[19,13,13]])for(let i=0;i<h;i++){const n=Math.round(1+(w-1)*i/(h-1));box(g,'#2f7a48',x-n,y-top+i,2*n+1,1);box(g,'#43985d',x-n,y-top+i,Math.ceil(n*.6),1);if(i===h-1)for(let j=-n;j<=n;j+=3)box(g,'#f4f8ff',x+j,y-top+i,2,1)}
 for(const[a,w,h,c,b]of[[-14,8,6,'#c93f3f','#ffd34d'],[5,9,7,'#3f7fc9','#f4f8ff'],[-5,7,4,'#8a55b5','#ffd34d']]){box(g,c,x+a,y-h,w,h);box(g,b,x+a+(w>>1),y-h,1,h);box(g,b,x+a+(w>>1)-1,y-h-1,3,1)}}
// What twinkles and falls, over the shade of the hour: it gives its own light.
function drawLights(g){const{W,xs,tree:[tx,ty]}=office.floor,n=calm.matches?0:office.step,on=i=>calm.matches||((n>>3)+i)%4!==0
 for(let x=3,i=0;x<W;x+=6,i++){const y=swag(x)+2;box(g,on(i)?BULBS[i%5]:mix(BULBS[i%5],'#17151c',.6),x,y,2,2)}
 ;[[0,-31],[-3,-27],[4,-25],[-6,-19],[1,-21],[7,-18],[-9,-9],[-3,-12],[3,-10],[9,-9]].forEach(([a,b],i)=>box(g,on(i)?BULBS[i%5]:mix(BULBS[i%5],'#17351f',.7),tx+a,ty+b,2,2))
 box(g,'#ffe27a',tx-2,ty-38,5,1);box(g,'#ffe27a',tx,ty-40,1,5);box(g,'#fff7cf',tx,ty-38,1,1)
}
function drawWeather(g){if(!SNOW&&!RAIN||spacey())return;const n=calm.matches?0:office.step
 for(const x of office.floor.xs.map(x=>x-25))for(let i=0;i<(SNOW?16:22);i++){const a=Math.round((i*19+x+(SNOW?Math.sin(n/14+i)*2:0)+50)%50);if(a===24||a===25||a>49)continue
  if(SNOW)box(g,'#ffffff',x+a,8+Math.floor((i*11+x+n*(i%3?.35:.6))%28),1,1);else{const y=8+Math.floor((i*11+x+n*2.3)%28);box(g,'#b5d3ee',x+a,y,1,Math.min(3,36-y))}}}
// What each window looks out on, kept inside its frame.
function drawView(g,x,night,foot){const c=(v,t=.12)=>night?mix(v,'#0a0f2a',.62):mix(v,foot,t);g.save();g.beginPath();g.rect(x,8,50,28);g.clip()
 if(deco.vista==='playa'){box(g,c('#2583b5'),x,25,50,8);for(let i=0;i<9;i++)box(g,c('#9fdcf0'),x+(i*13+x)%46,26+i%6,4,1);box(g,c('#ecd8a2'),x,33,50,3)
  box(g,c('#f7f3ea'),x+37,19,1,6);box(g,c('#f7f3ea'),x+38,20,3,4);box(g,c('#a5473f'),x+34,25,8,2)
  for(let i=0;i<14;i++)box(g,c('#8a6541'),x+9+Math.round(i*i/60),33-i,2,1);for(const[a,b,w]of[[4,20,6],[2,21,4],[12,20,7],[17,21,3],[6,17,5],[12,17,5],[10,18,4]])box(g,c('#3f9a58'),x+a,b,w,1)}
 else if(deco.vista==='montana'){for(const[p,t,v]of[[6,17,'#8d9ab5'],[42,20,'#8d9ab5'],[24,24,'#6d7b99']])for(let i=-t;i<=t;i++){const h=t-Math.abs(i);box(g,c(v,.25),x+p+i,36-h,1,h);if(h>t-6)box(g,c('#f7faff'),x+p+i,36-h,1,Math.min(h,h-(t-6)+(i&1)))}
  box(g,c(SNOW?'#eef4fb':'#5d8f5a'),x,33,50,3);for(let i=0;i<7;i++){const a=x+2+i*8;box(g,c('#2f5f42'),a,30,3,4);box(g,c('#2f5f42'),a+1,28,1,2)}}
 else if(deco.vista==='bosque'){for(const[row,v]of[[0,'#6fa37a'],[1,'#2f6b45']])for(let i=0;i<8;i++){const a=x+row*3+i*7,h=(row?11:17)+(i*5+x+row*3)%7;for(let j=0;j<h;j++){const w=Math.floor(j%5/2+j/h*2);box(g,c(SNOW&&j<3?'#f4f8ff':v),a-w,36-h+j,w*2+1,1)}}}
 else if(deco.vista==='nebulosa'){for(const[a,b,r,v]of[[14,19,9,'#7a3f9e'],[35,26,10,'#2f5f9e'],[26,14,6,'#c2477a']]){g.globalAlpha=.6;for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*(1+.25*Math.sin(j*1.7+x)));box(g,v,x+a-w,b+j,w*2,1)}g.globalAlpha=1}
  for(let i=0;i<14;i++)box(g,i%5?'#dfe6ff':'#ffe27a',x+(i*13+x*7)%50,9+(i*11+x)%27,1,1);box(g,'#ffffff',x+30,17,1,1);box(g,'#9fe3ff',x+29,17,3,1);box(g,'#9fe3ff',x+30,16,1,3)}
 else if(deco.vista==='espacio'){const big=(x/66|0)%2,v=big?'#d98a5a':'#6f8fe0',px=x+(big?36:13),r=big?7:5;for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j));box(g,v,px-w,18+j,w*2+1,1);box(g,mix(v,'#000000',.3),px,18+j,w+1,1)}
  if(big)box(g,'#f0d9a8',px-12,18,25,1);box(g,'#8c8c9a',x,32,50,4);for(let i=0;i<5;i++)box(g,'#6b6b79',x+(i*11+x)%46,33+i%2,4,1)}
 else for(let i=0;i<7;i++){const t=6+(i*5+x)%11,a=x+i*7+(i?1:0);box(g,night?'#0a0f2a':mix(foot,'#3f5570',.55),a,36-t,7,t);if(SNOW)box(g,'#f4f8ff',a,36-t,7,1)
  if(night)for(let j=0;j<3;j++)if((i+j+x)%3&&t>3+j*3)box(g,'#f5cf6b',x+i*7+2+(j%2)*2,38-t+j*3,1,1)}
 g.restore()}
// Bunting along the wall, for the parties without a garland.
function drawBunting(g,colors){for(let x=0,i=0;x<office.floor.W;x+=8,i++){box(g,'#5b4a3a',x,0,8,1);const c=colors[i%colors.length];box(g,c,x+1,1,6,2);box(g,c,x+2,3,4,1);box(g,c,x+3,4,2,1)}}
const PUMPKIN=['....g....','..ooooo..','.obobobo.','ooooooooo','oobooobob','ooobbbooo','.ooooooo.']
function drawExtra(g,e){const n=calm.matches?0:office.step,{x,y}=e;if(e.kind==='juegos'){[[-17,'#b8434a'],[1,'#3f6fb5']].forEach(([a,c],i)=>{const l=x+a;box(g,'#0003',l-1,y-1,18,3);box(g,mix(c,'#1a1020',.35),l,y-30,16,30);box(g,c,l+1,y-30,14,29);box(g,'#f2e6cf',l+2,y-28,12,3);box(g,'#101522',l+3,y-23,10,8);const t=(n>>2)+i*7;box(g,BULBS[(t>>3)%5],l+4+t%8,y-22+(t>>1)%6,1,1);box(g,'#9fe3ff',l+4+(t*3)%8,y-17,2,1);box(g,mix(c,'#ffffff',.25),l+1,y-14,14,3);box(g,'#1d1722',l+4,y-14,1,2);box(g,'#ffd34d',l+9,y-13,1,1);box(g,'#ff5a4f',l+11,y-13,1,1)});return}
 box(g,'#0003',x-22,y-1,44,3);const k=e.kind
 if(k==='impresora'){box(g,'#bdbab3',x-15,y-20,30,20);box(g,'#d9d6cf',x-15,y-23,30,4);box(g,'#9a9aa8',x-15,y-6,30,2);box(g,'#3a3644',x-11,y-17,10,4);box(g,(n>>4)%3?'#4fbf85':'#1f3a34',x+6,y-17,3,2);box(g,'#f4f2ec',x-12,y-25,18,2);box(g,'#f4f2ec',x+15,y-13,5,3);box(g,'#c9c2b4',x+15,y-11,5,1);return}
 if(k==='agua'){box(g,'#e8e4da',x-6,y-20,12,20);box(g,'#bdbab3',x-6,y-20,12,1);box(g,'#3a3644',x-3,y-15,6,3);box(g,'#4e9bdc',x-2,y-14,1,1);box(g,'#e0544a',x+1,y-14,1,1);box(g,'#8fc7ea',x-5,y-33,10,13);box(g,'#b8dff5',x-4,y-33,2,12);box(g,'#6fa8cf',x-2,y-35,4,2)
  for(let i=0;i<2;i++){const t=(n/6+i*5)%11;box(g,'#e8f6ff',x-1+i*2,y-21-Math.round(t),1,1)}box(g,'#f4f2ec',x-14,y-6,4,6);box(g,'#d9d6cf',x-14,y-3,4,1)
  box(g,'#b0603f',x+10,y-8,8,8);box(g,'#c9764f',x+9,y-9,10,2);for(const[a,b]of[[-1,-16],[3,-19],[6,-15],[2,-13]]){box(g,'#3f8a55',x+10+a,y+b,3,6);box(g,'#57ab6d',x+11+a,y+b,1,2)}return}
 if(k==='escenario'){box(g,'#2a1418',x-24,y-34,48,26);box(g,'#a5353a',x-24,y-36,48,4);for(let i=0;i<6;i++)box(g,'#8f2f34',x-23+i*8,y-32,4,2);box(g,'#a5353a',x-24,y-32,7,24);box(g,'#a5353a',x+17,y-32,7,24);box(g,'#c4443c',x-22,y-32,2,24);box(g,'#c4443c',x+19,y-32,2,24)
  // Now and then one of them looks at you.
  MASCOT_C.forEach((c,i)=>mascot(g,i,x-14+i*10,y-19,1,null,(n>>4)%23===i*7?'#ff5a4f':'#2b2833'));box(g,'#6b3a24',x-24,y-8,48,8);box(g,'#8d5a36',x-24,y-8,48,2);for(let i=0;i<5;i++)box(g,(n>>3)%5===i?'#fff6c9':'#ffd34d',x-20+i*10,y-5,2,2);return}
 if(k==='vigilancia'){box(g,'#2c313d',x-20,y-12,40,4);box(g,'#414857',x-20,y-13,40,1);box(g,'#22262f',x-18,y-8,3,8);box(g,'#22262f',x+15,y-8,3,8)
  for(const a of[-17,1]){box(g,'#3a3644',x+a,y-27,16,14);box(g,'#1f3a34',x+a+2,y-25,12,9);for(let i=0;i<5;i++)box(g,'#3f6a5e',x+a+2+Math.floor(luck(i+a,n>>2)*12),y-25+Math.floor(luck(n>>2,i)*9),1,1);box(g,'#8fcfb8',x+a+3,y-24+((n>>1)%9),10,1)}
  box(g,(n>>3)%2?'#ff5a4f':'#7a2a24',x+15,y-29,2,2);box(g,'#e8c98a',x-6,y-16,12,3);return}
 if(k==='barra'){box(g,'#3b2015',x-23,y-15,46,15);box(g,'#6b4128',x-22,y-13,44,12);for(let i=0;i<5;i++)box(g,'#54301d',x-20+i*9,y-11,6,8);box(g,'#ecd3aa',x-24,y-17,48,3);box(g,'#b9bcc4',x-19,y-31,18,14);box(g,'#80848e',x-19,y-31,18,3);box(g,'#33363f',x-16,y-24,12,5);box(g,'#f4f2ec',x-12,y-20,4,3);box(g,'#5a3220',x-10,y-23,1,3);box(g,'#d8473f',x-5,y-28,2,2);if(n>=0)for(let i=0;i<3;i++){const t=(n/7+i*3)%9;box(g,'#ffffff88',x-11+Math.round(Math.sin(t+i)*1.5),y-23-Math.round(t),1,1)}for(let i=0;i<3;i++){box(g,'#f4f2ec',x+5+i*6,y-20,4,3);box(g,'#5a3220',x+5+i*6,y-20,4,1)}return}
 if(k==='mesitas'){for(const[a,c]of[[-13,'#c4443c'],[12,'#4e8f6a']]){box(g,'#33241a',x+a-1,y-9,2,8);box(g,'#33241a',x+a-4,y-1,9,1);box(g,'#d9b98c',x+a-9,y-13,18,5);box(g,'#ecd3aa',x+a-9,y-14,18,3);box(g,'#f4f2ec',x+a-5,y-17,4,3);box(g,'#5a3220',x+a-5,y-17,4,1);box(g,'#e8a055',x+a+2,y-16,5,2);box(g,c,x+a-13,y-7,4,7);box(g,c,x+a+9,y-7,4,7)}return}
 if(k==='estante'){box(g,'#3d2417',x-21,y-38,42,38);for(let j=0;j<3;j++){box(g,'#1f120b',x-19,y-36+j*12,38,10);for(let i=0;i<18;i++){const q=5+Math.floor(luck(i,j+2)*5);if(luck(i+5,j)>.1)box(g,['#a5353a','#3f6fb5','#4b8058','#d9a066','#7a55b0','#e8e4da'][Math.floor(luck(i,j)*6)],x-19+i*2,y-26+j*12-q,2,q)}}return}
 if(k==='lectura'){box(g,'#7a3038',x-20,y-20,18,18);box(g,'#9c434b',x-17,y-17,12,9);box(g,'#b5575f',x-18,y-9,14,4);box(g,'#3d2417',x-19,y-2,2,2);box(g,'#3d2417',x-5,y-2,2,2);box(g,'#c9a24b',x+11,y-12,2,11);box(g,'#c9a24b',x+7,y-2,10,2);const t=Math.floor(n/6)%12;for(let j=-6;j<=6;j++){const w=Math.round(Math.sqrt(42-j*j));box(g,'#3f7fb5',x+12-w,y-19+j,w*2,1)}for(const[a,b,w]of[[0,-3,4],[5,1,3],[9,-1,3]]){const q=(a+t)%12-6;if(Math.abs(q)<5)box(g,'#6fb56a',x+12+q-1,y-19+b,w,3)}return}
 if(k==='fuente'){box(g,'#8d929a',x-21,y-9,42,9);box(g,'#b9bdc4',x-21,y-11,42,4);box(g,'#4fa3c9',x-18,y-10,36,3);box(g,'#a4a8b0',x-2,y-23,4,14);box(g,'#b9bdc4',x-9,y-24,18,3);for(let i=0;i<10;i++){const t=(n/9+i/10)%1,d=i%2?1:-1;box(g,'#d4f1ff',Math.round(x+d*(2+t*12)),Math.round(y-27-Math.sin(t*3.1)*5+t*16),1,2)}return}
 if(k==='flores'){box(g,'#6f4d31',x-22,y-8,44,8);box(g,'#8a6340',x-22,y-8,44,2);box(g,'#4a3020',x-20,y-10,40,2);for(let i=0;i<10;i++){const a=x-19+i*4,h=6+Math.floor(luck(i,8)*8),w=calm.matches?0:Math.round(Math.sin(n/10+i));box(g,'#3f8a55',a+1,y-10-h,1,h);box(g,BULBS[i%5],a+w,y-13-h,3,3);box(g,'#fff6c9',a+1+w,y-12-h,1,1)}return}
 if(k==='holo'){box(g,'#22262f',x-18,y-8,36,8);box(g,'#5a6273',x-20,y-11,40,4);box(g,'#7fe3ff',x-15,y-10,30,1);g.globalAlpha=.75;for(let j=-9;j<=9;j+=2){const w=Math.sqrt(81-j*j),q=Math.sin(n/8+j/3)*w;box(g,'#7fe3ff',Math.round(x-w),y-23+j,1,1);box(g,'#7fe3ff',Math.round(x+w),y-23+j,1,1);box(g,'#d59cff',Math.round(x+q),y-23+j,2,1)}box(g,'#7fe3ff',x-9,y-23,18,1);g.globalAlpha=1;return}
 if(k==='capsula'){for(const[a,c]of[[-13,'#63e6a5'],[11,'#d59cff']]){box(g,'#343946',x+a-9,y-5,18,5);box(g,'#343946',x+a-9,y-36,18,5);box(g,mix(c,'#0f1722',.6),x+a-7,y-31,14,26);box(g,mix(c,'#ffffff',.3),x+a-6,y-30,1,24);for(let i=0;i<5;i++){const t=(n/22+i/5+a)%1;box(g,c,Math.round(x+a-3+luck(i,a+20)*7),Math.round(y-7-((t+1)%1)*22),2,2)}}return}
 box(g,'#5d4029',x-16,y-8,3,8);box(g,'#5d4029',x+13,y-8,3,8);box(g,'#8d6443',x-21,y-14,42,8);box(g,'#a87b50',x-21,y-15,42,6);box(g,'#bd9061',x-21,y-15,42,1);box(g,'#f4f2ec',x-14,y-14,7,4);box(g,'#c9c2b4',x-13,y-13,5,1);box(g,'#eceae4',x+9,y-17,4,4);box(g,'#8a5530',x+10,y-17,2,1);box(g,'#b0603f',x-2,y-18,5,4);box(g,'#57ab6d',x-3,y-23,3,5);box(g,'#3f8a55',x+1,y-22,3,4);if(k==='mesa')drawEnvelope(g,x,y)}
function drawCorner(g){const[x,y]=office.floor.tree
 if(XMAS)return drawTree(g)
 if(PARTY==='halloween'){for(const[a,b]of[[-13,0],[3,0],[-5,3]]){box(g,'#0003',x+a,y+b-1,9,2);PUMPKIN.forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.')box(g,q==='g'?'#3f8a55':q==='b'?'#3a1a08':'#e07b28',x+a+i,y+b-7+j,1,1)}))}return}
 const n=calm.matches?0:office.step;box(g,'#0003',x-9,y-1,20,2);[['#ff5a4f',-9],['#ffd34d',0],['#6db8ff',9]].forEach(([c,a],i)=>{const up=Math.round(Math.sin(n/9+i*2)*1.5),t=y-34-i%2*6+up;for(let j=t+9;j<y-6;j++)box(g,'#cfc9bd',x+Math.round(a*(y-6-j)/(y-6-t)),j,1,1);box(g,c,x+a-3,t,7,8);box(g,c,x+a-2,t-1,5,10);box(g,'#ffffff',x+a-2,t+1,1,2)})
 box(g,'#e86fa6',x-6,y-8,13,8);box(g,'#f7f3ea',x-6,y-8,13,2);box(g,'#ffd34d',x,y-8,2,8)}
// Over the shade of the hour: candles in the pumpkins, and a bat or two along the wall.
function drawSpooky(g){const[x,y]=office.floor.tree,n=calm.matches?0:office.step,c=(n>>2)%5?'#ffd34d':'#ff9a3d'
 for(const[a,b]of[[-13,0],[3,0],[-5,3]])PUMPKIN.forEach((r,j)=>[...r].forEach((q,i)=>{if(q==='b')box(g,c,x+a+i,y+b-7+j,1,1)}))
 for(const[v,o]of[[1.1,0],[.8,130]]){const bx=Math.round((n*v+o)%(office.floor.W+20))-10,by=Math.round(14+Math.sin(n/8+o)*6),up=(n>>1)%2;box(g,'#1d1428',bx,by,3,2);box(g,'#1d1428',bx-4,by-(up?1:-1),4,1);box(g,'#1d1428',bx+3,by-(up?1:-1),4,1)}}
// The pet strolls around the rug, where there is no furniture. Clicked, it is glad.
const PETS={gato:['#e8a055','cat'],negro:['#66647a','cat'],perro:['#96603a','dog'],serpiente:['#4fae7b','snake'],dron:['#9a9aa8','drone'],tortuga:['#6e8f3a','turtle'],fantasma:['#eceae4','ghost'],pizzabot:['#5aa9a5','pizzabot'],
 conejo:['#d9cbb8','rabbit'],pato:['#f0c544','duck'],zorro:['#d9773a','fox'],rana:['#5fbf6a','frog'],hamster:['#e0b07a','hamster'],axolote:['#f29ab5','axolotl'],buho:['#8a6541','owl'],panda:['#2b2833','panda']}
const petRows=(kind,n,moving)=>kind==='snake'?SNAKE[moving?(n>>2)%2:0]:kind==='drone'?[(n>>1)%2?'sss....sss':'.s......s.',...PELTS.drone]:kind==='pizzabot'?[...PELTS.pizzabot,!moving?'..bb..bb..':(n>>1)%2?'..b....b..':'...b..b...']:kind==='ghost'?[...PELTS.ghost,(n>>2)%2?'.b.bb.bb.b':'b.bb.bb.b.']:[...PELTS[kind],!moving?'..bb..bb..':(n>>1)%2?'..b.b.b.b.':'...bb.bb..']
const SNAKE=[['..........','......bbb.','.....bbebr','b..bkbb...','.bb.......'],['..........','......bbb.','.....bbebr','.bb.bkb...','b..b......']]
const PELTS={rabbit:['......b.b.','......b.b.','.....bbbb.','.....bbebp','k.bbbbbbb.','.bbbbbbbb.'],duck:['.....bbb..','.....bbebn','.....bbbnn','b...bbbb..','bbbbbkkbb.','.bbbbbbbb.'],fox:['.......b.b','......bbbb','ww....bebe','.bbbbbbbw.','..bbbbbb..'],
 frog:['..ww..ww..','..we..we..','.bbbbbbbb.','bbbbbbbbbb','bkkkkkkkkb'],hamster:['.....b.b..','....bbbbb.','.bbbbbbebp','bbbbbwwbb.','.bbbwwwbb.'],axolotl:['......r.r.','.....rbbbr','.....bbebb','bbbbbbbbb.','.kbbbbkb..'],owl:['.b......b.','.bbbbbbbb.','.bwebbewb.','.bbbnnbbb.','.bkkkkkkb.','..bkkkkb..'],panda:['.bb....bb.','.bwwwwwwb.','.wbbwwbbw.','.wwwbbwww.','bbwwwwwwbb','.bwwwwwwb.'],
 pizzabot:['....r.....','....l.....','..bbbbbb..','.bbbbbbbb.','.bbebbebb.','.bbwwwwbb.','..bbbbbb..'],turtle:['..........','...bbbb...','..bkbbkb..','.bbbbbbbgg','.bbbbbbbge'],ghost:['..bbbbbb..','.bbbbbbbb.','.bebbbbeb.','.bbbbbbbb.','.bbbbbbbb.'],drone:['..bbbbbb..','.bbieeibb.','.bbbbbbbb.','..bbbbbb..','...r..r...'],cat:['b.....b.b.','b.....bbb.','b.....ebe.','.bbbbbbbb.','..bbbbbb..'],dog:['......bbb.','b....obeb.','b....obbbe','.bbbbbbb..','.bbbbbbb..']}
function walkPet(){if(!PETS[deco.mascota]){office.pet=null;return}const{W,lane,rug}=office.floor,place=()=>[W/2+(Math.random()-.5)*rug*1.15,lane+16+Math.random()*40]
 const p=office.pet??=(([x,y])=>({x,y,to:null,wait:30,left:false,glad:0}))(place());if(p.glad)p.glad--
 if(calm.matches)return
 if(!p.to){if(--p.wait<0)p.to=place();return}
 const dx=p.to[0]-p.x,dy=p.to[1]-p.y,d=Math.hypot(dx,dy);if(d<1.2){p.to=null;p.wait=50+Math.random()*200}else{p.left=dx<0;p.x+=dx/d*1.2;p.y+=dy/d*1.2}}
function drawPet(g){const p=office.pet,[c,kind]=PETS[deco.mascota],rows=petRows(kind,office.step,Boolean(p.to)),x=Math.round(p.x)-5,y=Math.round(p.y)-rows.length-(kind==='drone'||kind==='ghost'?5+Math.round(Math.sin(office.step/5)):0)
 box(g,'#0003',x+1,Math.round(p.y)-1,8,2);paint(g,rows.map(r=>{const q=deco.mascota==='negro'?r.replace(/e/g,'g'):r;return p.left?[...q].reverse().join(''):q}),x,y,c)}
function drawLove(g){const p=office.pet;if(p?.glad)paint(g,['r.r','rrr','.r.'].map(r=>r),Math.round(p.x)-1,Math.round(p.y)-12-((30-p.glad)>>3),'#fff')}
const luck=(a,b)=>{const n=Math.sin(a*127.1+b*311.7)*43758.5453;return n-Math.floor(n)}
const tint=(c,n)=>mix(c,n>.5?'#ffffff':'#1a1020',Math.abs(n-.5)*.22)
// No two boards alike: the tone and the length of each come from where it is.
function ground(g,kind,x0,y0,w,h){const x1=x0+w,y1=y0+h,put=(c,x,y,a,b)=>{const l=Math.max(x,x0),t=Math.max(y,y0),rr=Math.min(x+a,x1),bb=Math.min(y+b,y1);if(rr>l&&bb>t)box(g,c,l,t,rr-l,bb-t)}
 if(kind==='baldosa'||kind==='damero'||kind==='cuadros'){const[a,b]=kind==='baldosa'?PLANKS.baldosa:kind==='cuadros'?['#d9d6cf','#2b2833']:['#e8d8bd','#a9744f'];for(let y=y0,j=0;y<y1;y+=12,j++)for(let x=x0,i=0;x<x1;x+=12,i++){const c=tint((i+j)%2?b:a,luck(i,j));put(c,x,y,12,12);put(mix(c,'#ffffff',.2),x,y,12,1);if(luck(i+9,j)>.93)put(mix(c,'#1a1020',.2),x+4,y+5,4,1)}return}
 if(kind==='moqueta'){for(let y=y0,j=0;y<y1;y+=16,j++)for(let x=x0,i=0;x<x1;x+=16,i++){const v=luck(i,j),c=tint(v>.88?'#7d8f86':(i+j)%2?'#66758a':'#5f6d82',luck(j,i));put(c,x,y,16,16);for(let q=0;q<5;q++)put(mix(c,'#ffffff',.12),x+Math.floor(luck(i*7+q,j)*15),y+Math.floor(luck(i,j*7+q)*15),1,1);put(mix(c,'#1a1020',.12),x,y+15,16,1)}return}
 if(kind==='espiga'){for(let y=y0,j=0;y<y1;y+=12,j++)for(let x=x0,i=0;x<x1;x+=12,i++)for(let q=0;q<3;q++){const c=tint('#8d5a36',luck(i*3+q,j));(i+j)%2?(put(c,x,y+q*4,12,4),put('#6b4226',x,y+q*4+3,12,1)):(put(c,x+q*4,y,4,12),put('#6b4226',x+q*4+3,y,1,12))}return}
 if(kind==='cesped'){for(let y=y0,j=0;y<y1;y+=8,j++)for(let x=x0,i=0;x<x1;x+=8,i++){const v=luck(i,j),c=mix('#5b9650','#7bb365',luck(i>>1,j>>1)*.7);put(c,x,y,8,8);if(v>.55){put('#3f7a42',x+2,y+3,1,3);put('#8cc873',x+4,y+2,1,3)}if(v>.93){put('#ffffff',x+5,y+4,3,1);put('#ffffff',x+6,y+3,1,3);put(BULBS[Math.floor(v*400)%5],x+6,y+4,1,1)}}
  for(let x=x0+4,i=0;x<x1;x+=17,i++){const y=y1-9+Math.round(luck(i,3)*3);put('#b9b4a6',x,y,12,6);put('#d3cebf',x+1,y,10,2)}return}
 if(kind==='tarima'){for(let x=x0,i=0;x<x1;x+=10,i++){const cut=Math.floor(luck(i,5)*40);for(let y=y0-cut,j=0;y<y1;y+=40,j++){put(tint('#b5875a',luck(i,j)),x,y,10,40);put('#8a6340',x,y,10,1);put('#6f4d31',x+4,y+2,1,1)}put('#8a6340',x+9,y0,1,h)}return}
 if(kind==='metal'||kind==='rejilla'){const[a,b]=kind==='metal'?['#646d7e','#4b5261']:['#4a5160','#363c49'];for(let y=y0,j=0;y<y1;y+=16,j++)for(let x=x0-(j%2)*12,i=0;x<x1;x+=24,i++){const v=luck(i,j+4),c=tint(a,luck(i,j));put(c,x,y,24,16);put(mix(c,'#ffffff',.16),x,y,24,1);put(b,x+23,y,1,16);put(b,x,y+15,24,1);for(const[p,q]of[[2,2],[20,2],[2,12],[20,12]])put(b,x+p,y+q,1,1)
   if(kind==='rejilla'&&v>.6)for(let q=4;q<12;q+=2)put(b,x+5,y+q,13,1);if(v>.94)for(let q=0;q<5;q++)put('#e6b63f',x+4+q*3,y+7,2,3);if(v<.06)put('#7fe3ff',x+8,y+7,8,1)}return}
 const[a,b,line]=PLANKS[kind]??PLANKS.madera;for(let y=y0,j=0;y<y1;y+=8,j++)for(let x=x0-Math.floor(luck(j,1)*30),i=0;x<x1;i++){const n=20+Math.floor(luck(i,j)*28),c=tint(luck(j,i)>.5?a:b,luck(i+3,j));put(c,x,y,n,8);put(line,x,y,1,8);put(line,x,y+7,n,1);if(luck(i,j+7)>.86){put(line,x+8,y+3,3,1);put(line,x+9,y+2,1,3)}x+=n}}
// Between the windows, what each map hangs on its wall.
function drawHangings(g){const{xs,board:at}=office.floor;for(let i=1;i<xs.length;i++){const x=Math.round((xs[i-1]+xs[i])/2);if(Math.abs(x-at)<8||Math.abs(x-office.floor.door)<8||XMAS&&i%2===0)continue;const m=deco.mapa
 if(m==='oficina'){if(i%2){box(g,'#3a3644',x-5,14,11,11);box(g,'#f4f2ec',x-4,15,9,9);box(g,'#3a3644',x,17,1,3);box(g,'#3a3644',x,19,3,1)}else{box(g,'#6e4f36',x-6,13,12,16);box(g,'#8fc7ea',x-5,14,10,14);box(g,'#57ab6d',x-5,22,10,6);box(g,'#ffd34d',x+1,16,3,3)}}
 else if(m==='cafe')for(const y of[17,28]){box(g,'#4a2c1c',x-6,y,12,2);for(let q=0;q<3;q++){box(g,['#f4f2ec','#d8473f','#ffd34d'][(q+i+y)%3],x-5+q*4,y-4,3,4)}}
 else if(m==='biblioteca'){box(g,'#3d2417',x-6,8,12,30);for(let y=10,j=0;y<36;y+=9,j++){box(g,'#1f120b',x-5,y,10,7);for(let q=0;q<5;q++){const n=4+Math.floor(luck(q+i,j)*3);box(g,['#a5353a','#3f6fb5','#4b8058','#d9a066','#7a55b0'][Math.floor(luck(q,j+i)*5)],x-5+q*2,y+7-n,2,n)}}}
 else if(m==='pizzeria'){box(g,'#2b2833',x-6,12,12,16);if(i%2){box(g,'#e8c98a',x-5,13,10,14);for(let j=0;j<8;j++)box(g,'#f0c544',x-4+(j>>1),15+j,8-j,1);box(g,'#c4443c',x-2,17,2,2);box(g,'#c4443c',x,20,2,2)}else{box(g,'#5a1f24',x-5,13,10,14);mascot(g,i%3,x-4,15,1)}}
 else if(m==='jardin'){box(g,'#8a6340',x,8,1,7);box(g,'#b0603f',x-3,15,7,5);for(const[a,b,n]of[[-5,17,9],[-2,20,12],[2,20,8],[5,17,11]]){box(g,'#3f8a55',x+a,b,2,n);box(g,'#7bc96f',x+a,b+n-2,2,2)}}
 else{box(g,'#22262f',x-6,12,12,18);box(g,'#0f2a38',x-5,13,10,16);for(let q=0;q<5;q++)box(g,q%2?'#7fe3ff':'#63e6a5',x-4+q*2,27-Math.floor(luck(q,i)*11),1,3+Math.floor(luck(q,i)*8))}}}
function drawRoom(){const{W,H,lane,xs,rug,plants}=office.floor,h=hourNow(),space=spacey(),[,top,foot]=space?[0,'#05060f','#1d1640']:light(h),wall=wallNow(),g=office.room.getContext('2d'),T=office.floor.T,night=h<6||h>=18.8,panes=xs.map(x=>x-25)
 g.setTransform(1,0,0,1,0,T);box(g,wall[0],0,-T,W,46+T);if(isBrick())for(let y=-Math.ceil(T/10)*10;y<40;y+=5){box(g,wall[1],0,y+4,W,1);for(let x=Math.abs(y/5)%2*6;x<W;x+=12)box(g,wall[1],x,y,1,4)}
 box(g,wall[1],0,40,W,6);box(g,wall[2],0,46,W,2)
 const M=mapNow(),mine=deco.piso!=='auto',edge=lane+4;ground(g,mine?deco.piso:M.work,0,48,W,edge-48);ground(g,mine?deco.piso:M.rest,0,edge,W,H-edge);if(!mine){box(g,M.desk[0],0,edge-1,W,3);box(g,M.desk[2],0,edge-1,W,1)}
 for(const x of panes){box(g,'#7a5b3e',x-2,6,54,32);for(let i=0;i<28;i++)box(g,mix(top,foot,Math.floor(i/4)/6),x,8+i,50,1)
  if(night||space)for(let i=0;i<9;i++)box(g,'#dfe6ff',x+(i*17+x)%49,9+(i*7+x)%16,1,1)}
 // Sun or moon, across the windows with the hour, behind the skyline.
 const f=night?((h+5.2)%24)/11.2:(h-6)/12.8,sx=Math.round(14+f*(W-30)),sy=Math.round(26-Math.sin(Math.PI*f)*14)
 if(!space&&panes.some(x=>sx>x+1&&sx<x+44)){const c=night?'#f3f0dc':'#ffe27a';box(g,c,sx,sy,5,3);box(g,c,sx+1,sy-1,3,5)}
 for(const x of panes){drawView(g,x,night,foot)
  box(g,'#7a5b3e',x+24,8,2,28);box(g,'#9c7a56',x-3,38,56,2);if(SNOW&&!space){box(g,'#f4f8ff',x-3,37,56,1);for(let i=0;i<8;i++)box(g,'#f4f8ff',x-2+i*7,36,4,1)}}
 // Sunlight on the floor, slanted as the day goes.
 if(!night){g.globalAlpha=.16;for(const x of panes)for(let i=0;i<34;i++)box(g,'#fff3c4',Math.round(x+(12-h)*i*.32),50+i,50,1);g.globalAlpha=1}
 drawHangings(g);drawGardenDoor(g,office.floor.door)
 const L=lane,m=(W-rug)/2;for(const[i,c]of RUGS[deco.alfombra!=='auto'?deco.alfombra:deco.mapa!=='oficina'?mapNow().rug:XMAS?'navidad':PARTY==='halloween'?'naranja':'morada'])box(g,c,m+i,L+12+i,rug-2*i,50-2*i)
 box(g,'#3f6b73',4,L+10,8,40);box(g,'#558a93',12,L+12,14,36);box(g,'#467781',4,L+8,24,5);box(g,'#467781',4,L+46,24,5);box(g,'#467781',12,L+29,14,1)
 const r=W-26;box(g,'#6e4f36',r,L+10,22,34);box(g,'#8a6748',r,L+6,22,5);box(g,'#3a3a3e',r+5,L-6,12,13);box(g,'#e0544a',r+7,L-4,2,2);box(g,'#5b5b61',r+7,L+1,8,5);box(g,'#eceae4',r+9,L+3,3,3)
 if(XMAS)drawXmas(g);if(PARTY==='halloween')drawBunting(g,['#e07b28','#5b3a80','#2a2333']);if(PARTY==='cumple')drawBunting(g,BULBS)
 const wx=office.floor.board-6;box(g,'#6e4f36',wx,11,12,20);box(g,'#c99a62',wx+1,12,10,18);const pinned=notes.list.slice(-4).map(n=>n.color);[[2,14,'#fff6ec'],[7,13,'#ffe27a'],[3,20,'#9fdcf0'],[7,22,'#fff6ec']].forEach(([a,b,c],i)=>{if(!notes.list.length||pinned[i])box(g,pinned[i]??c,wx+a,b,3,4)})
 for(const x of plants){if(PARTY!=='ninguna'&&Math.abs(x-office.floor.tree[0])<15)continue;const y=office.floor.use-3;box(g,'#b0603f',x-4,y-8,8,8);box(g,'#c9764f',x-5,y-9,10,2);for(const[a,b]of[[-6,-15],[-2,-19],[3,-16],[-4,-12],[1,-13]]){box(g,'#3f8a55',x+a,y+b,4,5);box(g,'#57ab6d',x+a+1,y+b,2,2)}}}
function drawDesk(g,{x,y},a,busy){const D=mapNow().desk,own=Math.floor(luck(x,y)*5);box(g,D[0],x-20,y+5,40,8);box(g,D[1],x-19,y+5,38,6);box(g,D[2],x-21,y-1,42,6);box(g,D[3],x-21,y-1,42,1)
 // The lid of the laptop hides the robot's body, not its eyes.
 box(g,'#3b3d45',x-6,y-5,12,7);box(g,'#565a65',x-6,y-5,12,1);box(g,busy?'#9fe3ff':'#4a4d57',x-1,y-2,2,2);box(g,'#eceae4',x-15,y-1,3,3);box(g,'#bdbab3',x-12,y,1,1)
 deskItem(g,x,y,a,own)}
// Right of the laptop: the agent's own painting, else the tool of its role, else one of the desk's own things.
function deskItem(g,x,y,a,own,raw){const art=!raw&&a&&paintings[a.id];if(art)return drawPainting(g,art,x+9,y-10)
if(!(a&&TOOLS[a.role].p.length)){if(own===0){box(g,'#b0603f',x+12,y-3,4,4);box(g,'#57ab6d',x+11,y-7,2,4);box(g,'#3f8a55',x+14,y-8,2,5)}if(own===1){box(g,'#a5353a',x+10,y-1,8,2);box(g,'#3f6fb5',x+11,y-3,7,2);box(g,'#ffd34d',x+10,y-5,7,2)}if(own===2){box(g,'#3a3644',x+13,y-6,1,7);box(g,'#3a3644',x+11,y,5,1);box(g,'#ffd34d',x+10,y-9,7,3);box(g,'#fff3c4',x+11,y-6,5,1)}if(own===3){box(g,'#6e4f36',x+11,y-6,7,7);box(g,'#8fc7ea',x+12,y-5,5,5);box(g,'#57ab6d',x+12,y-2,5,2)}}
 const t=a&&TOOLS[a.role];if(t&&a.role!=='code')paint(g,t.p,x+10,y+2-t.p.length,'#fff');else if(t){box(g,'#bdbab3',x+9,y,10,3);for(let i=0;i<4;i++)box(g,'#eceae4',x+10+i*2,y+1,1,1)}}
const works=a=>group(a)!=='idle'
// Free for this long, it goes to sleep. The session that draws this page never does: closing it closes the page.
const FORGOTTEN=2*3600,asleep=a=>!a.isSelf&&!works(a)&&now()-a.since>FORGOTTEN
// Just finished: until it is looked at, or for ten minutes.
const looked=new Map(),fresh=a=>!a.isSelf&&!works(a)&&a.task&&now()-a.since<600&&looked.get(a.id)!==a.since
const bed=()=>{const taken=new Set([...office.people.values()].map(p=>p.to));return office.floor.spots.slice(0,2).find(s=>!taken.has(s))}
function spot(){const taken=new Set([...office.people.values()].map(p=>p.to)),all=office.floor.spots,free=all.filter(s=>!taken.has(s));return free[Math.floor(Math.random()*free.length)]??all[0]}
function person(a,i){const desk=office.floor.desks[i]??null;let p=office.people.get(a.id)
 if(!p){const at=works(a)&&desk?desk:asleep(a)&&bed()||spot();p={at,to:at,x:at.x,y:at.y,path:[],wait:20+Math.random()*80,seen:null,...tag()};p.node.type='button';p.node.onclick=()=>pick(a.id);office.people.set(a.id,p);$('tags').append(p.node)}
 if(p.seen!==a){p.seen=a;p.c=hue(a);p.update(a);p.w=p.node.offsetWidth;p.h=p.node.offsetHeight}
 p.desk=desk
 if(works(a)&&desk){if(p.to!==desk)go(p,desk)}else if(p.to.desk)go(p,asleep(a)&&bed()||spot())
 else if(asleep(a)&&!p.path.length&&office.floor.spots.indexOf(p.to)>1){const b=bed();if(b)go(p,b)}
 p.node.classList.toggle('picked',office.pick===a.id)
 // On the way, the name alone: the numbers come up once it sits.
 const full=sits(p)||!desk;if(p.full!==full){p.full=full;p.node.classList.toggle('short',!full);p.w=p.node.offsetWidth;p.h=p.node.offsetHeight}
 return p}
// Every place opens on its own column, and every column on the lane between desks and lounge: nobody crosses furniture.
function go(p,to){p.to=to;p.path=[[p.at.via,null],[null,office.floor.lane],[to.via,null,to],[null,to.y],[to.x,null]]
 if(calm.matches){p.path=[];p.at=to;p.x=to.x;p.y=to.y}}
function walk(p){let left=works(p.seen)?3:1.5
 while(p.path.length&&left>0){const[x,y,at]=p.path[0],k=x===null?'y':'x',goal=x??y,d=goal-p[k];if(at)p.at=at
  if(Math.abs(d)<=left){p[k]=goal;left-=Math.abs(d);p.path.shift();if(!p.path.length)p.wait=60+Math.random()*180}else{p[k]+=Math.sign(d)*left;left=0}}
 if(!p.path.length&&!works(p.seen)&&!calm.matches&&!asleep(p.seen)&&--p.wait<0)go(p,spot())}
function tag(){const u=[],node=el('button','tag',el('b','',say(u,a=>a.name.replace(/ Agent$/,''))),
  showIf(u,el('span','',say(u,a=>{if(group(a)==='needs')return L('Te necesita','Needs you');const t=(a.mark?Math.round(a.mark.done/a.mark.total*100)+' % · ':'')+doing(a);return t.length>26?t.slice(0,25)+'…':t})),works))
 u.push(a=>{node.dataset.w=doing(a);node.classList.toggle('needs',group(a)==='needs');const c=hue(a);if(node.dataset.c!==c){node.dataset.c=c;node.style.setProperty('--c',c)}});return{node,update:a=>u.forEach(f=>f(a))}}
// Each name over its robot; who walks past another's rises above it, so that no two cover each other.
function placeTags(all){const{k,floor}=office,put=[],wide=floor.W*k
 for(const p of[...all].sort((a,b)=>sits(b)-sits(a))){const x=Math.round(Math.min(wide-p.w,Math.max(0,p.x*k-p.w/2)));let y=Math.round((p.y-(hatOf(looks[p.seen.id],HATON)?14:10))*k-p.h)
  for(let hit,n=0;n<20&&(hit=put.find(o=>x<o.x+o.w&&o.x<x+p.w&&y<o.y+o.h&&o.y<y+p.h));n++)y=hit.y-p.h-1
  put.push({x,y,w:p.w,h:p.h});const s=`translate(${x}px,${Math.round(y+floor.T*k)}px)`;if(p.node.style.transform!==s)p.node.style.transform=s}}
const sits=p=>!p.path.length&&Boolean(p.at.desk)
// What the light of the hour covers. The windows keep their own; from dusk on, lamps and laptops open a way.
function shade(busy){const{W,H,lane,xs}=office.floor,h=hourNow(),[tone]=light(h),key=tone+deco.mapa+busy.map(p=>p.seen.id+hue(p.seen));if(key===office.glow)return;office.glow=key
 const g=office.dark.getContext('2d'),T=office.floor.T;g.setTransform(1,0,0,1,0,T);g.globalCompositeOperation='source-over';box(g,tone,0,-T,W,H+T)
 if(h<6.8||h>=17.6){g.globalCompositeOperation='lighten';const disc=(x,y,r,c)=>glow(g,tone,x,y,r,c)
  const M=mapNow(),own={vigilancia:'#9fe8ff',escenario:'#ffcf8a',agua:'#cfe9ff',juegos:'#c9d8ff',fuente:'#bfe9ff',flores:'#ffd9ec',holo:'#9fe8ff',capsula:'#c7ffd9',estante:'#ffcf8a'};disc(W/2,lane+36,Math.min(W*.24,96),M.glow);disc(18,lane+30,34,M.side);disc(W-20,lane+20,34,M.side);xs.forEach((x,i)=>{if(i%2===0)disc(x+30,54,26,i%4?M.side:M.glow)});for(const e of office.floor.extras)disc(e.x,e.y-12,38,own[e.kind]??M.glow);if(PARTY!=='ninguna')disc(office.floor.tree[0],office.floor.tree[1]-18,32,'#ffe6b8');for(const p of busy)disc(p.desk.x,p.desk.y-4,30,mix('#ffffff',hue(p.seen),.3));g.globalCompositeOperation='source-over'}
 for(const x of xs)box(g,'#ffffff',x-25,8,24,28),box(g,'#ffffff',x+1,8,24,28)}
const glow=(g,tone,x,y,r,c)=>{for(const[n,t]of[[1,.25],[.78,.45],[.56,.65],[.34,.85]]){g.fillStyle=mix(tone,c,t);g.beginPath();g.ellipse(x,y,r*n,r*n*.7,0,0,7);g.fill()}}
// Over the light of the hour, so that they are seen at night too: who waits for the person, who is done, who sleeps.
const SIGNS={needs:['#e2a63c',['..#..','..#..','..#..','.....','..#..']],low:['#ee7a70',['.###.','.#.#.','.#.#.','.###.','.###.']],done:['#4fbf85',['....#','...##','#.##.','###..','.#...']]},ZED=['###','..#','.#.','#..','###']
const ink=(g,rows,x,y,c)=>rows.forEach((r,j)=>[...r].forEach((q,i)=>{if(q==='#')box(g,c,x+i,y+j,1,1)}))
function drawSign(g,p){const a=p.seen,x=Math.round(p.x),y=Math.round(p.y),n=calm.matches?0:office.step
 if(asleep(a)&&!p.path.length){const t=(n>>3)%4;if(!calm.matches&&t===3)return;ink(g,ZED,x+7+t*2,y-6-t*2,'#f4f2ec');return}
 const s=group(a)==='needs'?SIGNS.needs:fresh(a)?SIGNS.done:share(a)>=.8?SIGNS.low:null;if(!s)return
 const up=s===SIGNS.needs&&(n>>2)%2,l=x-16,t=y-11-up;box(g,'#17151c',l,t,9,9);box(g,s[0],l+1,t,7,9);box(g,s[0],l,t+1,9,7);box(g,s[0],l+8,t+6,2,2);ink(g,s[1],l+2,t+2,'#17151c')}
// The person's own character: it walks with the keys, and what is near can be used.
const held=new Set(),WAYS={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]}
function blocked(x,y){const{W,H,lane,desks,tree}=office.floor;return x<7||x>W-7||y<56||y>office.floor.use-2||office.floor.extras.some(e=>Math.abs(e.x-x)<e.w/2+4&&y>e.y-9&&y<e.y+3)||desks.some(d=>Math.abs(d.x-x)<25&&y>d.y-3&&y<d.y+16)||x<32&&y>lane+8&&y<lane+55||x>W-31&&y>lane+4&&y<lane+48||PARTY!=='ninguna'&&Math.abs(tree[0]-x)<17&&Math.abs(tree[1]-y)<6}
function stepMe(me,stop){let dx=0,dy=0;for(const k of held){dx+=WAYS[k][0];dy+=WAYS[k][1]}
 if(dx||dy){const v=dx&&dy?2.1:3,x=me.x+Math.sign(dx)*v,y=me.y+Math.sign(dy)*v;if(!stop(x,me.y))me.x=x;if(!stop(me.x,y))me.y=y;if(dx)me.left=dx<0;me.step++}else me.step=0}
function walkMe(){const me=office.me??={x:office.floor.W/2+14,y:office.floor.lane,left:false,step:0,near:null}
 stepMe(me,blocked)
 const far=(x,y)=>Math.hypot(me.x-x,(me.y-y)*.9),close=[...office.people].map(([id,p])=>({d:far(p.x,p.y),kind:'agent',id,text:L('Hablar con ','Talk to ')+p.seen.name,x:p.x,y:p.y}))
 close.push({d:far(office.floor.board,56)-4,kind:'board',text:L('Ver el tablero','See the board')},{d:far(office.floor.door,56)-4,kind:'garden',text:L('Ir al jardín','Go to the garden')});if(office.pet)close.push({d:far(office.pet.x,office.pet.y)+6,kind:'pet',text:L('Acariciar','Pet it')})
 for(const e of office.floor.extras)if(e.kind==='juegos')for(const a of[-9,9])close.push({d:far(e.x+a,e.y+2),kind:'arcade',text:L('Jugar en el arcade','Play the arcade')})
 for(const e of office.floor.extras)if(e.kind==='vigilancia')close.push({d:far(e.x,e.y+2),kind:'turno',text:L('Vigilar la pizzería','Watch over the pizzeria')})
 for(const e of office.floor.extras)if(e.kind==='mesa')close.push({d:far(e.x,e.y+2),kind:'mail',text:unreadMail()?L('Leer el buzón · hay novedades','Read the mailbox · something new'):L('Abrir el buzón','Open the mailbox')})
 office.floor.desks.forEach((d,i)=>{if(i>=data.agents.length&&data.apps?.length)close.push({d:far(d.x,d.y+16)+8,kind:'desk',text:L('Contratar un agente','Hire an agent')})})
 const best=close.sort((a,b)=>a.d-b.d)[0];me.near=best&&best.d<26?best:null}
function act(){if(garden.on)return gardenAct();const n=office.me?.near;if(!n)return;if(n.kind==='garden')return goGarden(true);if(n.kind==='agent')pick(n.id);else if(n.kind==='board')openNotes();else if(n.kind==='desk')aim('+');else if(n.kind==='arcade')openArcade();else if(n.kind==='mail')openMail();else if(n.kind==='turno')openArcade('turno');else Object.assign(office.pet,{glad:30,to:null,wait:40})}
function drawMe(g,me){const x=Math.round(me.x)-4,y=Math.round(me.y)-13,k=MINE.piel[deco.piel],h=MINE.pelo[deco.pelo],t=MINE.traje[deco.traje],w=(me.step>>1)%2
 box(g,'#0003',x,y+12,8,2);box(g,h,x+1,y,6,3);box(g,k,x+1,y+2,6,4);box(g,h,me.left?x+6:x+1,y+2,1,3);const e=me.left?0:1;box(g,'#1d1722',x+2+e,y+3,1,2);box(g,'#1d1722',x+4+e,y+3,1,2)
 box(g,t,x+1,y+6,6,4);box(g,mix(t,'#1a1020',.25),x+1,y+9,6,1);box(g,k,x,y+6,1,3);box(g,k,x+7,y+6,1,3);box(g,'#33303c',x+2,y+10,1+(w?0:1),me.step&&w?2:3);box(g,'#33303c',x+5,y+10,1+(w?1:0),me.step&&!w?2:3)
 const hat=HATS[HATON];if(hat)paint(g,hat[0].map(r=>r.replace(/[^rwobpgsik.]/g,'b')),x+(hat[2]??2)-2,y-3,hat[1])}
function placeMe(me=office.me,f=office.floor){const n=$('me'),to=me?.near;n.hidden=!to;if(!to)return;if(n.dataset.t!==to.text){n.dataset.t=to.text;n.replaceChildren(el('kbd','','E'),to.text)}
 const k=office.k,x=Math.min(f.W*k-n.offsetWidth,Math.max(0,me.x*k-n.offsetWidth/2));n.style.transform=`translate(${Math.round(x)}px,${Math.round((me.y+4+f.T)*k)}px)`}
const typing=e=>e.metaKey||e.ctrlKey||e.altKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
addEventListener('keydown',e=>{if(!office.on||office.pick||arcade.on||mail.on||notes.on||tree.on||easel.on||review.on||hunt.on||$('dialog').open||typing(e))return;const k=e.key.length===1?e.key.toLowerCase():e.key
 if(k==='Escape'&&panel.on)return closePanel();if(WAYS[k]){e.preventDefault();held.add(k);return}if(e.repeat)return
 if(k==='e'){e.preventDefault();act()}else if(k==='m'){e.preventDefault();openPanel('misiones')}else if(k==='r')openPanel('radar');else if(k==='b')openPanel('bitacora');else if(k==='n'&&data.apps?.length){e.preventDefault();aim('+')}else if(k==='Enter'&&(e.target===document.body||e.target===$('office'))){e.preventDefault();field.focus()}
 else if(/^[1-9]$/.test(k)&&!garden.on&&data.agents[k-1]){e.preventDefault();aim(data.agents[k-1].id)}})
addEventListener('keyup',e=>{held.delete(e.key);held.delete(e.key.toLowerCase())});addEventListener('blur',()=>held.clear())
function frame(){office.step++;if(garden.on)return void(arcade.on||gardenFrame());const g=$('canvas').getContext('2d'),minute=new Date().getMinutes()
 if(minute!==office.minute){office.minute=minute;settle();drawRoom()}
 for(const[id,p]of office.people)if(!data.agents.some(a=>a.id===id)){p.node.remove();office.people.delete(id)}
 const all=data.agents.map(person);all.forEach(walk);const T=office.floor.T;g.setTransform(1,0,0,1,0,T);g.drawImage(office.room,0,-T)
 const things=office.floor.desks.map((d,i)=>({y:d.y+1,draw(){const p=all[i];drawDesk(g,d,p?.seen,p&&works(p.seen)&&sits(p))}}))
 for(const p of all)things.push({y:p.y,draw(){const moving=p.path.length>0,hop=sits(p)&&!calm.matches&&(office.step>>2)%3===0?1:0,x=Math.round(p.x),y=Math.round(p.y)
  box(g,'#0003',x-4,y-1,8,2);g.drawImage(sprite(p.seen,moving?1+(office.step>>1)%2:0,!moving&&asleep(p.seen)),x-7,y-15-hop)}})
 if(PARTY!=='ninguna')things.push({y:office.floor.tree[1],draw(){drawCorner(g)}})
 for(const e of office.floor.extras)things.push({y:e.y,draw(){drawExtra(g,e)}})
 walkPet();if(office.pet)things.push({y:office.pet.y,draw(){drawPet(g)}})
 walkMe();const me=office.me;things.push({y:me.y,draw(){drawMe(g,me)}})
 things.sort((a,b)=>a.y-b.y).forEach(t=>t.draw())
 shade(all.filter(p=>works(p.seen)&&p.desk&&sits(p)));g.globalCompositeOperation='multiply';g.drawImage(office.dark,0,-T);g.globalCompositeOperation='source-over'
 // By night whoever walks keeps some light of its own; the desk in front still hides the feet.
 g.globalAlpha=.45;for(const p of all)if(!sits(p))g.drawImage(sprite(p.seen,0,!p.path.length&&asleep(p.seen)),0,0,18,13,Math.round(p.x)-7,Math.round(p.y)-15,18,13);g.globalAlpha=1
 drawWeather(g);if(XMAS)drawLights(g);if(PARTY==='halloween')drawSpooky(g);drawLove(g)
 all.forEach(p=>drawSign(g,p))
 const d=office.floor.desks[office.over??-1];if(d){box(g,'#17151c',d.x-5,d.y-17,11,11);box(g,'#f3b58f',d.x-4,d.y-16,9,9);box(g,'#2b1a10',d.x,d.y-14,1,5);box(g,'#2b1a10',d.x-2,d.y-12,5,1)}
 placeTags(all);placeMe();if(office.step%2===0)for(const c of document.querySelectorAll('canvas.mug'))stir(c);if(shown)drawStage()}
// Whole device pixels to each square, or the art would come out uneven.
function fit(){const r=$('office').getBoundingClientRect(),d=devicePixelRatio,w=r.width*d,h=r.height*d,top=50*d,foot=dockTall()*d,size=(mw,mh)=>Math.max(1,Math.floor(Math.min(w/mw,(h-top-foot)/mh))),least=Math.floor(2*d);let a=size(280,200),b=size(176,238);if(Math.max(a,b)<least){a=Math.min(least,size(230,160));b=Math.min(least,size(150,170))}const wide=a>=b,k=Math.max(a,b)
 const W=Math.ceil(w/k),T=Math.ceil(top/k),F=Math.ceil(foot/k),use=Math.max(150,Math.ceil(h/k)-T-F),old=office.floor
 if(!old||old.W!==W||old.use!==use||old.T!==T||old.H!==use+F||old.mapa!==deco.mapa){office.floor=makeFloor(W,use,T,F,wide);office.room=board(W,T+use+F);office.dark=board(W,T+use+F);$('canvas').width=W;$('canvas').height=T+use+F;for(const p of office.people.values())p.node.remove();office.people.clear();office.pet=null;office.me=null}
 if(garden.on&&(!garden.floor||garden.floor.W!==W||garden.floor.H!==use+F||garden.floor.T!==T))garden.floor=makeGarden(W,use,T,F)
 office.k=k/d;office.minute=-1;office.glow='';const s=$('scene'),{pitch}=office.floor;s.style.width=W*office.k+'px';s.style.height=(T+use+F)*office.k+'px'
 s.classList.toggle('tight',pitch*office.k<196);s.classList.toggle('tiny',pitch*office.k<142);for(const p of office.people.values())p.seen=null}
const dockTall=()=>office.on?$('dock').offsetHeight+24:0
function run(){clearInterval(office.timer);if(office.on&&data)drawDock();document.documentElement.style.setProperty('--dock',dockTall()+'px');office.timer=0;if(office.on&&!document.hidden&&data){fit();frame();office.timer=setInterval(frame,1000/FPS)}}
