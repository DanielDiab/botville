// The arcade's feats, and what each one unlocks in the office: [game, goal, icon, title, choice, option].
// «partidas» counts the games played, «premios» the other prizes won.
const GNAME={helice:L('Hélice','Propeller'),serpiente:L('Serpiente','Snake'),bichos:L('Caza de bugs','Bug Hunt'),muros:L('Rompemuros','Brick Breaker'),cruce:L('Cruce','Crossing'),bloques:L('Bloques','Blocks'),laberinto:L('Laberinto','Maze'),turno:L('Turno de noche','Night Shift'),golosinas:L('Golosinas','Treats'),rebano:L('Rebaño','Herding'),saltos:L('Saltos','Hops')}
// The garden's games: played with the pets, from their house, and not in the arcade.
const GARDEN=['golosinas','rebano','saltos']
const PRIZES={ficha:['partidas',1,'arcade',L('Primera ficha','First coin')],piloto:['helice',10,'helice',L('Piloto','Pilot'),'hat','helice'],as:['helice',30,'helice',L('As del aire','Flying ace'),'mascota','dron'],
 encantador:['serpiente',20,'serpiente',L('Encantador de serpientes','Snake charmer'),'mascota','serpiente'],anaconda:['serpiente',40,'serpiente','Anaconda','pared','neon'],
 despegue:['bichos',500,'bicho',L('Despegue','Lift-off'),'item','cohete'],cazador:['bichos',1000,'bicho',L('Cazador de bugs','Bug hunter'),'vista','nebulosa'],cero:['bichos',2500,'bicho',L('Cero bugs','Zero bugs'),'hat','antenas'],
 demoledor:['muros',300,'muros',L('Demoledor','Wrecker'),'piso','damero'],sinmuros:['muros',1500,'muros',L('Sin muros','No walls left'),'face','gafas3d'],
 peaton:['cruce',50,'cruce',L('Peatón seguro','Safe walker'),'mascota','tortuga'],pasillo:['cruce',200,'cruce',L('Rey del pasillo','Hallway king'),'hat','casco'],
 apilador:['bloques',150,'bloques',L('Apilador','Stacker'),'alfombra','arcoiris'],bodega:['bloques',500,'bloques',L('Jefe de bodega','Warehouse boss'),'top','pixel'],
 escapista:['laberinto',150,'laberinto',L('Escapista','Escape artist'),'mascota','fantasma'],agenda:['laberinto',500,'laberinto',L('Agenda libre','Clear calendar'),'mapa','salon'],
 ladrillo:['muros',800,'muros',L('Ladrillo a ladrillo','Brick by brick'),'mascota','buho'],bambu:['bloques',1000,'bloques',L('Torre de bambú','Bamboo tower'),'mascota','panda'],
 gloton:['golosinas',25,'hueso',L('Goloso','Sweet tooth'),'mascota','conejo'],festin:['golosinas',60,'hueso',L('Festín','Feast'),'mascota','hamster'],
 pastor:['rebano',8,'rebano',L('Pastor','Shepherd'),'mascota','pato'],granja:['rebano',20,'rebano',L('Gran pastor','Head shepherd'),'mascota','zorro'],
 saltarin:['saltos',15,'salto',L('Saltarín','Bouncy'),'mascota','rana'],canguro:['saltos',40,'salto',L('Canguro','Kangaroo'),'mascota','axolote'],
 jugon:['partidas',30,'joystick',L('Jugón','Gamer'),'item','joystick'],secreto:['turno',6,'luna',L('Seis de la mañana','Six in the morning'),'mascota','pizzabot','secret'],maestro:['premios',0,'logros',L('Maestro del arcade','Arcade master'),'alfombra','arcade']}
PRIZES.maestro[1]=Object.values(PRIZES).filter(q=>q[4]&&!q[6]&&!GARDEN.includes(q[0])).length-1
const prizeName=(k,v)=>{const c=CHOICES[k],w=Object.values(WARDROBE).find(([,key])=>key===k);return c?`${c[0]}: ${c[1][v]}`:`${w[0]}: ${w[2][v]}`}
const played=game=>game==='premios'?Object.keys(PRIZES).filter(id=>id!=='maestro'&&PRIZES[id][4]&&!PRIZES[id][6]&&!GARDEN.includes(PRIZES[id][0])&&feats?.[id]).length:topOf(game)
const goalText=([game,goal])=>game==='partidas'?goal>1?L(`Juega ${goal} partidas en el arcade`,`Play ${goal} arcade games`):L('Juega tu primera partida en el arcade','Play your first arcade game'):game==='premios'?L('Gana los demás premios del arcade','Win every other arcade prize'):game==='turno'?L('Sobrevive una noche entera en la pizzería','Survive a whole night at the pizzeria'):L(`Haz ${goal} puntos en ${GNAME[game]}`,`Score ${goal} in ${GNAME[game]}`)
for(const[id,q]of Object.entries(PRIZES))FEATS[id]=[q[2],q[3],goalText(q)+(q[4]?L(' · premio: ',' · prize: ')+prizeName(q[4],q[5]):''),()=>played(q[0]),q[1]]
// Which feat still keeps this option locked, if any.
const lockOf=(k,v)=>Object.keys(PRIZES).find(id=>PRIZES[id][4]===k&&PRIZES[id][5]===v&&!feats?.[id])
// A secret prize is not even shown until it is won.
const hiddenPrize=(k,v)=>{const id=lockOf(k,v);return Boolean(id&&PRIZES[id][6])}
const unlocked=(k,of)=>Object.keys(of).filter(v=>!lockOf(k,v)),moodLock=m=>Object.entries(m??{}).map(([k,v])=>lockOf(k,v)).find(Boolean)
for(const k in CHOICES)if(lockOf(k,deco[k]))deco[k]=PLAIN[k];settle()
// The arcade: the two machines of the office open seven small games, drawn with the same squares as the room.
// Each keeps its best score in this browser. While one is open, the keys are the game's.
const AW=144,AH=192,DIG=['####.##.##.####','.#.##..#..#.###','###..#####..###','###..####..####','#.##.####..#..#','####..###..####','####..####.####','###..#..#..#..#','####.#####.####','####.####..####']
function digits(g,n,x,y,c,s=1){const t=String(n),l=x??Math.round((AW-t.length*4*s+s)/2);[...t].forEach((d,i)=>[...DIG[d]].forEach((q,j)=>{if(q==='#')box(g,c,l+i*4*s+j%3*s,y+Math.floor(j/3)*s,s,s)}))}
const rnd=(a,b)=>a+Math.random()*(b-a),hit=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h
// A sky from top to foot, and stars that drift `dx` to the left or `dy` down: the near ones faster.
function sky(g,n,dx,dy,top,foot){for(let y=0;y<AH;y+=4)box(g,mix(top,foot,y/AH),0,y,AW,4)
 for(let i=0;i<46;i++){const v=1+i%3,x=((luck(i,1)*AW-n*dx*v)%AW+AW)%AW,y=((luck(i,2)*AH+n*dy*v)%AH+AH)%AH;box(g,i%9?'#c9d2ff':'#ffe27a',Math.floor(x),Math.floor(y),1,1)}}
const FLYER=['ssss..ssss','...ssss...'],BOT=['....oo....','..bbbbbb..','.bbebbebb.','.bbbbbbbb.','.bpbbbbpb.','..bbbbbb..','..b....b..']
const BUG=[['.b.....b.','..b...b..','.bbbbbbb.','bbebbbebb','bbbbbbbbb','.b.b.b.b.','b.......b'],['.b.....b.','..b...b..','.bbbbbbb.','bbebbbebb','bbbbbbbbb','.b.b.b.b.','.b.....b.']]
const SHIP=['.....s.....','....sws....','....sss....','.r..sbs..r.','.s.sbbbs.s.','sssbbbbbsss','ss.bbbbb.ss','...r...r...'],BUGC=['#a582dd','#e0544a','#4fbf85']
const flyer=(g,x,y,n)=>paint(g,[FLYER[n>>1&1],...BOT],x,y,'#d97757')
const TURN={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}
function freeCell(s){for(;;){const c=[Math.floor(Math.random()*18),Math.floor(Math.random()*22)];if(!s.body.some(([x,y])=>x===c[0]&&y===c[1]))return c}}
function swarm(k){const all=[];for(let r=0;r<3;r++)for(let c=0;c<7;c++)all.push({sx:AW/2+(c-3)*16,sy:30+r*14,x:AW/2,y:-20-r*10,hp:r?1:2,kind:r,mode:'back',t:0});return all}
const burst=(s,x,y,c)=>{for(let i=0;i<12;i++)s.boom.push({x,y,vx:rnd(-1.6,1.6),vy:rnd(-1.6,1.6),life:Math.floor(rnd(8,18)),c})}
const fade=s=>{for(const p of s.boom){p.x+=p.vx;p.y+=p.vy;p.life--}s.boom=s.boom.filter(p=>p.life>0)},sparks=(g,s)=>{for(const p of s.boom)box(g,p.c,Math.round(p.x),Math.round(p.y),2,2)}
// Rompemuros: six rows of bricks; from the second wall on, some take two hits.
const ROWC=['#e0544a','#e8935a','#f0c544','#4fae7b','#4e9bdc','#a582dd']
const bricks=lv=>{const all=[];for(let r=0;r<6;r++)for(let c=0;c<8;c++){const hard=lv>0&&(r*3+c+lv)%5===0;all.push({x:8+c*16,y:26+r*8,w:15,h:6,hp:hard?2:1,hard,c:hard?'#9a9aa8':ROWC[r]})}return all}
// Cruce: twelve lanes of hallway traffic, each its own width, side and speed: chairs, carts, vacuums, mail.
const CARS=[[10,'#4e9bdc'],[22,'#c4443c'],[8,'#9a9aa8'],[30,'#e8935a']]
const lanes=lv=>[2,3,4,5,6,7,9,10,11,12,13,14].map((r,i)=>{const[w,c]=CARS[(i*3+lv)%4],n=w>20?2:3,gap=(AW+40)/n;return{r,w,c,v:(i%2?1:-1)*(.45+(i*7%5)*.13+lv*.1),cars:Array.from({length:n},(_,j)=>j*gap+rnd(0,gap*.4)-20)}})
// Bloques: seven shapes of four boxes, on a board of 10 × 18.
const SHAPES=[[[0,1],[1,1],[2,1],[3,1]],[[1,0],[2,0],[1,1],[2,1]],[[1,0],[0,1],[1,1],[2,1]],[[1,0],[2,0],[0,1],[1,1]],[[0,0],[1,0],[1,1],[2,1]],[[0,0],[0,1],[1,1],[2,1]],[[2,0],[0,1],[1,1],[2,1]]],BOXC=['#5aa9a5','#f0c544','#a582dd','#4fae7b','#e0544a','#4e9bdc','#e8935a']
const fits=(s,cells,x,y)=>cells.every(([a,b])=>{const c=x+a,r=y+b;return c>=0&&c<10&&r<18&&(r<0||!s.grid[r][c])})
const crate=(g,x,y,c,z)=>{box(g,c,x,y,z,z);box(g,mix(c,'#ffffff',.35),x,y,z,1);box(g,mix(c,'#ffffff',.18),x,y,1,z);box(g,mix(c,'#1a1020',.35),x,y+z-1,z,1);box(g,mix(c,'#1a1020',.25),x+z-1,y,1,z)}
// The pieces come out of a shuffled bag of seven: none goes missing for long.
function deal(s){const pull=()=>{if(!s.bag.length){s.bag=[0,1,2,3,4,5,6];for(let i=6;i>0;i--){const j=Math.floor(Math.random()*(i+1));[s.bag[i],s.bag[j]]=[s.bag[j],s.bag[i]]}}return s.bag.pop()}
 const k=s.next??pull();s.next=pull();s.p={k,cells:SHAPES[k],x:3,y:0};if(!fits(s,s.p.cells,3,0))s.over=true}
function landed(s){const p=s.p;for(const[a,b]of p.cells){if(p.y+b<0)return void(s.over=true);s.grid[p.y+b][p.x+a]=BOXC[p.k]}
 const full=s.grid.map((row,r)=>row.every(Boolean)?r:-1).filter(r=>r>=0);for(const r of full){s.grid.splice(r,1);s.grid.unshift(Array(10).fill(null));burst(s,48,32+r*8,'#f2e3c6')}
 s.score+=[0,10,30,50,80][full.length];s.lines+=full.length;deal(s)}
// Laberinto: coffee beans along the corridors; row 9 goes out one side and comes back by the other.
const MAZE=["#################","#.......#.......#","#o##.##.#.##.##o#","#...............#","#.##.#.###.#.##.#","#....#.....#....#","####.#.###.#.####","####.#.....#.####","####.###-###.####","    .##   ##.    ","####.#######.####","####.#.....#.####","####.#.###.#.####","#.......#.......#","#.##.##.#.##.##.#","#o.#.........#.o#","##.#.#.###.#.#.##","#....#.....#....#","#.######.######.#","#...............#","#################"],MX=4,MY=20,DOTS=MAZE.join('').replace(/[^.o]/g,'').length
const cellOf=(c,r)=>r===9&&(c<0||c>16)?' ':MAZE[r]?.[c]??'#',walkable=(c,r,door)=>{const q=cellOf(c,r);return q!=='#'&&(q!=='-'||Boolean(door))}
const on8=e=>e.x%8===0&&e.y%8===0,tileOf=e=>[Math.round(e.x/8),Math.round(e.y/8)],step8=e=>{e.x+=e.dir[0];e.y+=e.dir[1];if(e.x<-8)e.x=136;if(e.x>136)e.x=-8}
const CAL=['.k...k.','bbbbbbb','bwwwwwb','bwewewb','bwwwwwb','bwwwwwb','.bbbbb.'],CHOMP=[['...s...','.bbbbb.','bebbbeb','bbbbbbb','bbbbbbb','bbbbbbb','.b...b.'],['...s...','.bbbbb.','bebbbeb','bbbbbbb','b.rrr.b','bbbbbbb','.b...b.']]
function lobby(s){s.me={x:64,y:120,dir:[0,0],want:[-1,0]};s.ghosts=['#e0544a','#e86fa6','#5aa9a5'].map((c,i)=>({x:(7+i)*8,y:72,dir:[0,-1],mode:'home',wait:30+i*90,c}));s.fright=0}
// Turno de noche: only from the security desk of the night pizzeria. From 12 to 6 the three mascots of its stage walk
// towards the two doors of the guard's room; the cameras show where they are and the one being watched holds still;
// a door closed in time sends it back. Doors, light and cameras spend the battery, and without it everything opens.
const HOUR=900,GLYPH={A:['.#.','#.#','###','#.#','#.#'],M:['#...#','##.##','#.#.#','#...#','#...#'],N:['#..#','##.#','#.##','#..#','#..#'],C:['###','#..','#..','#..','###']}
function word(g,t,x,y,c,s=1){for(const ch of t){const rows=GLYPH[ch];rows.forEach((r,j)=>[...r].forEach((q,i)=>{if(q==='#')box(g,c,x+i*s,y+j*s,s,s)}));x+=(rows[0].length+1)*s}}
// The mascots: robots of the house, each with its own head. Their eyes are drawn last, in the colour given.
const MASCOT_TOP=[['....y....','...yy....','....b....'],['..sssss..','...sss...','....b....'],['..wwwww..','.wwwwwww.','..wwwww..']],MASCOT_C=['#5aa9a5','#e86fa6','#8fbf5a']
const MASCOT_BODY=['.bbbbbbb.','bbbbbbbbb','bbbbbbbbb','b.wwwww.b','bbbbbbbbb','.bbbbbbb.','..b...b..']
function mascot(g,i,x,y,s,tint,eye){const c={b:tint??MASCOT_C[i],w:tint?mix(tint,'#ffffff',.35):'#eceae4',s:tint?mix(tint,'#ffffff',.2):'#bdbab3',y:tint?mix(tint,'#ffffff',.5):'#ffd34d'}
 ;[...MASCOT_TOP[i],...MASCOT_BODY].forEach((r,j)=>[...r].forEach((q,k)=>{if(q!=='.')box(g,c[q],x+k*s,y+j*s,s,s)}));for(const k of[2,6])box(g,eye??'#2b2833',x+k*s,y+4*s,s,s)}
// Rooms: 0 stage, 1 dining room, 2 and 3 the halls, 4 and 5 the left and right doors.
const shift=({night,score})=>({t:0,night,score,power:100,doorL:false,doorR:false,cam:false,light:false,view:0,dark:0,darkAt:Math.round(rnd(150,450)),scare:0,dawn:0,who:0,
 bots:[0,1,2].map(j=>({room:0,wait:0,cool:Math.round(rnd(200,400)),agg:Math.max(0,[4,3,-1][j]+(night-1)*3)}))})
const caught=(s,j)=>{Object.assign(s,{scare:36,who:j,cam:false})}
function doorway(g,s,side,n){const x0=side?110:6,w=28,y0=44,h=106,closed=s[side?'doorR':'doorL'],there=s.bots.findIndex(b=>b.room===(side?5:4))
 box(g,'#3a3644',x0-3,y0-3,w+6,h+3);box(g,'#05040a',x0,y0,w,h)
 if(s.light){for(let i=0;i<h;i+=2)box(g,mix('#1d1a28','#5a5470',i/h),x0,y0+i,w,2);if(there>=0)mascot(g,there,x0+1,y0+h-32,3,null,'#fff6c9')}
 else if(there>=0&&n%48<3)for(const k of[2,6])box(g,'#fff6c9',x0+1+k*3,y0+h-20,3,3)
 if(closed){box(g,'#6b6f7a',x0,y0,w,h);for(let y=y0+5;y<y0+h-8;y+=7)box(g,'#565a65',x0,y,w,2);for(let x=x0;x<x0+w;x+=6){box(g,'#f0c544',x,y0+h-6,3,6);box(g,'#2b2833',x+3,y0+h-6,3,6)}}
 const bx=side?x0-10:x0+w+4;box(g,'#2b2833',bx-1,84,7,22);box(g,closed?'#ff5a4f':'#7a2a24',bx,86,5,8);box(g,s.light?'#fff6c9':'#5a5650',bx,96,5,8)}
function guardRoom(g,s,n){box(g,'#14111b',0,0,AW,150);for(let y=0;y<150;y+=6)box(g,'#17141f',0,y,AW,3)
 for(let y=150,j=0;y<172;y+=6,j++)for(let x=0,i=0;x<AW;x+=8,i++)box(g,(i+j)%2?'#2b2833':'#4a4752',x,y,8,6)
 const lit=n%113>3;box(g,'#3a3644',70,0,4,6);box(g,lit?'#ffe9a8':'#3a3644',66,6,12,3);if(lit){g.globalAlpha=.06;for(let i=0;i<40;i++)box(g,'#ffe9a8',72-i,9+i*3,i*2,3);g.globalAlpha=1}
 box(g,'#2b2833',62,30,20,26);box(g,'#e8c98a',63,31,18,24);for(let j=0;j<12;j++)box(g,'#f0c544',65+(j>>1),34+j,14-j,1);box(g,'#c4443c',69,37,3,3);box(g,'#c4443c',73,41,2,2)
 doorway(g,s,0,n);doorway(g,s,1,n)
 box(g,'#2a1e16',30,136,84,4);box(g,'#3b2a20',30,140,84,14);box(g,'#2a1e16',34,154,4,14);box(g,'#2a1e16',106,154,4,14)
 const f=(n>>1)%2;box(g,'#565a65',44,124,10,10);box(g,'#3a3644',47,132,4,4);box(g,'#9a9aa8',f?44:48,f?128:124,f?10:2,f?2:10)
 box(g,'#e8c98a',84,131,20,5);box(g,'#c4443c',90,132,8,2);box(g,'#eceae4',66,128,6,8);box(g,'#c4443c',66,130,6,1);box(g,'#22262f',58,136,24,2)
 if(s.power<=0){g.globalAlpha=.88;box(g,'#000000',0,0,AW,172);g.globalAlpha=1;if(s.dark>s.darkAt-150&&(n>>2)%2)for(const k of[2,6])box(g,'#fff6c9',7+k*3,110,3,3)}}
function feed(g,s,n){const P=['#0b1614','#1f3a34','#3f6a5e','#8fcfb8'],v=s.view,in_=s.bots.map((b,j)=>[b,j]).filter(([b])=>b.room===v);box(g,P[0],0,0,AW,172)
 if(v===0){box(g,P[1],0,24,AW,96);box(g,P[2],0,18,AW,8);box(g,P[1],0,0,26,140);box(g,P[1],118,0,26,140);for(let y=0;y<140;y+=10){box(g,P[2],22,y,2,6);box(g,P[2],120,y,2,6)}box(g,P[2],0,120,AW,18);box(g,P[3],0,120,AW,1);for(let i=0;i<6;i++)box(g,P[3],30+i*16,126,2,2)
  for(const[,j]of in_)mascot(g,j,34+j*28,98,2,P[2],'#e8ffef')}
 else if(v===1){box(g,P[1],0,100,AW,72);for(const[x,c]of[[24,P[2]],[112,P[3]]]){box(g,c,x,26,8,10);box(g,c,x+1,25,6,12);box(g,P[2],x+4,37,1,22)}
  for(const[x,y]of[[8,128],[50,146],[70,116]]){box(g,P[2],x,y,32,4);box(g,P[1],x+3,y+4,2,10);box(g,P[1],x+27,y+4,2,10);for(let i=0;i<3;i++)for(let j=0;j<5;j++)box(g,P[3],x+5+i*10-(j>>1),y-6+j,1+2*(j>>1),1)}
  in_.forEach(([,j],o)=>mascot(g,j,[18,62,104][o],[82,96,80][o],2,P[2],'#e8ffef'))}
 else{const flip=v===3;for(let i=0;i<5;i++){const x=i*11,top=i*8,low=172-i*10;box(g,P[1],flip?AW-x-11:x,top,11,low-top);box(g,P[2],flip?AW-1-x:x,top,1,low-top)}
  box(g,P[0],52,40,40,80);box(g,P[2],52,40,40,1);box(g,P[2],52,120,40,1);for(let y=122;y<172;y+=6)box(g,P[2],52-(y-120),y,40+2*(y-120),1);box(g,P[2],flip?102:28,62,12,16);box(g,n%61<2?P[0]:P[3],70,44,4,2)
  in_.forEach(([,j],o)=>mascot(g,j,56+o*14,86,2,P[2],'#e8ffef'))}
 g.globalAlpha=.28;for(let i=0;i<80;i++)box(g,Math.random()<.5?'#ffffff':'#000000',Math.floor(Math.random()*AW),Math.floor(Math.random()*172),1,1);box(g,'#ffffff',0,(n*3)%172,AW,2);g.globalAlpha=1
 word(g,'CAM',6,6,P[3]);digits(g,v+1,26,6,P[3]);if((n>>3)%2)box(g,'#ff5a4f',AW-10,6,4,4)
 ;[[118,134],[118,144],[106,154],[130,154]].forEach(([x,y],k)=>{box(g,k===v?P[3]:P[2],x,y,10,8);digits(g,k+1,x+4,y+2,P[0],1)})}
function nightHud(g,s){box(g,'#05040a',0,172,AW,20);const h=Math.min(5,Math.floor(s.t/HOUR)),hr=String(h||12);digits(g,hr,4,176,'#f2e3c6',2);word(g,'AM',6+hr.length*8,181,'#f2e3c6')
 word(g,'N',52,181,'#9a9aa8');digits(g,s.night,57,181,'#9a9aa8',1)
 const p=Math.ceil(s.power);box(g,'#f2e3c6',76,177,16,9);box(g,'#05040a',77,178,14,7);box(g,'#f2e3c6',92,179,2,5);box(g,p>20?'#4fbf85':'#e0544a',78,179,Math.round(12*s.power/100),5);digits(g,p,98,179,'#f2e3c6',1)
 const use=1+s.doorL+s.doorR+s.light+s.cam;for(let i=0;i<use;i++)box(g,['#4fbf85','#4fbf85','#f0c544','#e8935a','#e0544a'][i],120+i*4,178,3,8)}
const GAMES={
 helice:{name:GNAME.helice,icon:'helice',help:L('Espacio, ↑ o clic: subir','Space, ↑ or click: fly up'),
  start:()=>({y:86,v:0,cols:[],go:false,score:0,far:0}),
  step(s,i){const up=i.press.some(k=>k==='fire'||k==='up');if(!s.go){if(!up)return;s.go=true}
   if(up)s.v=-3.2;s.v=Math.min(4,s.v+.2);s.y+=s.v;s.far+=1.4
   if(!s.cols.length||s.cols.at(-1).x<AW-76)s.cols.push({x:AW+4,gap:Math.round(rnd(34,AH-84)),passed:false})
   const me={x:28,y:s.y-3,w:8,h:7}
   for(const c of s.cols){c.x-=1.4;if(!c.passed&&c.x+18<28){c.passed=true;s.score++}if(hit(me,{x:c.x,y:-50,w:18,h:c.gap+50})||hit(me,{x:c.x,y:c.gap+52,w:18,h:AH}))s.over=true}
   s.cols=s.cols.filter(c=>c.x>-24);if(s.y>AH-18||s.y<-12)s.over=true},
  draw(g,s,n){sky(g,s.far,.08,0,'#1b1f4a','#7a5a96')
   for(let i=0;i<8;i++){const x=((i*22-s.far*.35)%176+176)%176-22,h=26+Math.floor(luck(i,3)*40);box(g,'#2a2350',x,AH-14-h,20,h);for(let j=6;j<h-4;j+=7)if(luck(i,j)>.4)box(g,'#f5cf6b',x+4+(j%3)*5,AH-14-h+j,2,2)}
   for(const c of s.cols)for(const[t,b]of[[0,c.gap],[c.gap+52,AH-14]]){box(g,'#2c313d',c.x,t,18,b-t);box(g,'#414857',c.x+1,t,16,b-t);for(let y=t+4;y<b-6;y+=6){box(g,'#22262f',c.x+3,y,12,3);box(g,((y+n)>>3)%3?'#63e6a5':'#7fe3ff',c.x+12,y+1,1,1)}const cap=t?t:b-5;box(g,'#8d97a8',c.x-2,cap,22,5);box(g,'#b4bdcb',c.x-2,cap,22,1)}
   box(g,'#6b4128',0,AH-14,AW,14);box(g,'#ecd3aa',0,AH-14,AW,2);for(let x=-(s.far%12);x<AW;x+=12)box(g,'#54301d',Math.round(x),AH-11,1,11)
   flyer(g,27,Math.round(s.go?s.y:86+Math.sin(n/6)*2)-4,n);digits(g,s.score,null,10,'#ffffff',2)}},
 serpiente:{name:GNAME.serpiente,icon:'serpiente',help:L('Flechas o WASD: girar','Arrows or WASD: turn'),
  start(){const s={body:[[6,11],[5,11],[4,11]],dir:[1,0],turns:[],wait:0,every:5,score:0,go:false};s.food=freeCell(s);return s},
  step(s,i){for(const k of i.press){const d=TURN[k];if(!d)continue;s.go=true;const last=s.turns.at(-1)??s.dir;if(d[0]+last[0]||d[1]+last[1])if((d[0]!==last[0]||d[1]!==last[1])&&s.turns.length<3)s.turns.push(d)}
   if(!s.go||++s.wait<s.every)return;s.wait=0;if(s.turns.length)s.dir=s.turns.shift()
   const x=s.body[0][0]+s.dir[0],y=s.body[0][1]+s.dir[1],eat=x===s.food[0]&&y===s.food[1],body=eat?s.body:s.body.slice(0,-1)
   if(x<0||y<0||x>=18||y>=22||body.some(([a,b])=>a===x&&b===y))return void(s.over=true)
   s.body=[[x,y],...body];if(eat){s.score++;if(s.score%4===0)s.every=Math.max(2,s.every-1);s.food=freeCell(s)}},
  draw(g,s,n){box(g,'#120f0c',0,0,AW,16);for(let y=0;y<22;y++)for(let x=0;x<18;x++)box(g,(x+y)%2?'#1f2b22':'#223026',x*8,16+y*8,8,8)
   const[fx,fy]=s.food,up=(n>>3)%2;box(g,'#0004',fx*8+2,16+fy*8+6,5,2);box(g,'#ffd34d',fx*8+2,16+fy*8+1-up,4,6);box(g,'#ffd34d',fx*8+1,16+fy*8+2-up,6,4);box(g,'#fff6c9',fx*8+2,16+fy*8+2-up,1,2)
   s.body.forEach(([x,y],i)=>{box(g,'#2f7a48',x*8,16+y*8,8,8);box(g,i?i%2?'#4fae7b':'#5fd38a':'#8fe0a8',x*8+1,16+y*8+1,6,6)})
   const[hx,hy]=s.body[0],d=s.dir,eyes=d[0]?[[d[0]>0?5:2,2],[d[0]>0?5:2,5]]:[[2,d[1]>0?5:2],[5,d[1]>0?5:2]];for(const[a,b]of eyes)box(g,'#161616',hx*8+a,16+hy*8+b,1,1)
   digits(g,s.score,null,5,'#f2e3c6',1)}},
 bichos:{name:GNAME.bichos,icon:'bicho',help:L('← → mover · Espacio: disparar','← → move · Space: fire'),
  start:()=>({x:AW/2,shots:[],bolts:[],bugs:swarm(0),wave:0,lives:3,safe:40,cool:0,score:0,boom:[],t:0}),
  step(s,i){s.t++;s.x=Math.max(8,Math.min(AW-8,s.x+((i.held.has('right')?1:0)-(i.held.has('left')?1:0))*2.2));if(s.cool)s.cool--
   if((i.held.has('fire')||i.press.includes('fire'))&&!s.cool&&s.shots.length<2&&s.safe<50){s.shots.push({x:s.x-1,y:AH-24,w:2,h:5});s.cool=9}
   for(const b of s.shots)b.y-=4.5;for(const b of s.bolts)b.y+=2.2
   const sway=Math.sin(s.t/40)*14,every=Math.max(28,90-s.wave*12)
   if(s.t%every===0){const free=s.bugs.filter(b=>b.mode==='form'),b=free[Math.floor(Math.random()*free.length)];if(b){b.mode='dive';b.t=0}}
   for(const b of s.bugs){if(b.mode==='form'){b.x=b.sx+sway;b.y=b.sy}
    else if(b.mode==='dive'){b.t++;b.y+=1.4+s.wave*.15;b.x+=Math.sign(s.x-b.x)*.6+Math.sin(b.t/9)*1.6;if(b.t%40===18&&s.bolts.length<6)s.bolts.push({x:b.x,y:b.y+4,w:2,h:4});if(b.y>AH+8){b.mode='back';b.y=-10}}
    else{const tx=b.sx+sway;b.x+=(tx-b.x)*.08;b.y+=(b.sy-b.y)*.08;if(Math.abs(tx-b.x)+Math.abs(b.sy-b.y)<1)b.mode='form'}}
   if(s.t%70===35){const near=s.bugs.filter(b=>b.mode==='form'&&Math.abs(b.x-s.x)<24),b=near[Math.floor(Math.random()*near.length)];if(b&&s.bolts.length<6)s.bolts.push({x:b.x,y:b.y+4,w:2,h:4})}
   for(const sh of s.shots)for(const b of s.bugs)if(b.hp>0&&!sh.gone&&hit(sh,{x:b.x-5,y:b.y-4,w:10,h:8})){sh.gone=true;if(--b.hp===0){s.score+=(b.kind?10:30)*(b.mode==='dive'?2:1);burst(s,b.x,b.y,BUGC[b.kind])}}
   s.shots=s.shots.filter(b=>!b.gone&&b.y>-6);s.bolts=s.bolts.filter(b=>b.y<AH+4)
   for(const p of s.boom){p.x+=p.vx;p.y+=p.vy;p.life--}s.boom=s.boom.filter(p=>p.life>0)
   if(s.safe)s.safe--;else{const me={x:s.x-5,y:AH-18,w:10,h:8},bug=s.bugs.find(b=>b.mode==='dive'&&hit(me,{x:b.x-4,y:b.y-3,w:8,h:6}))
    if(bug||s.bolts.some(b=>hit(b,me))){if(bug){bug.hp=0;burst(s,bug.x,bug.y,BUGC[bug.kind])}burst(s,s.x,AH-14,'#ffd34d');s.bolts=[];s.lives--;s.safe=70;if(!s.lives)s.over=true}}
   s.bugs=s.bugs.filter(b=>b.hp>0);if(!s.bugs.length){s.wave++;s.bugs=swarm(s.wave);s.t=0}},
  draw(g,s,n){sky(g,n,0,.5,'#06050d','#1d1640')
   for(const b of s.bugs)paint(g,BUG[(n>>3)%2],Math.round(b.x)-4,Math.round(b.y)-3,b.kind||b.hp>1?BUGC[b.kind]:mix(BUGC[0],'#ffffff',.4))
   for(const b of s.shots)box(g,'#ffe27a',Math.round(b.x),Math.round(b.y),2,5);for(const b of s.bolts){box(g,'#ff5a4f',Math.round(b.x),Math.round(b.y),2,4);box(g,'#ffd0c9',Math.round(b.x),Math.round(b.y)+1,1,2)}
   for(const p of s.boom)box(g,p.c,Math.round(p.x),Math.round(p.y),2,2)
   if(!s.over&&!(s.safe&&(n>>2)%2))paint(g,SHIP,Math.round(s.x)-5,AH-18,'#d97757')
   for(let i=0;i<s.lives-1;i++){box(g,'#d97757',4+i*8,5,5,3);box(g,'#bdbab3',6+i*8,3,1,2)}digits(g,s.score,null,4,'#ffffff',1)}},
 muros:{name:GNAME.muros,icon:'muros',help:L('← → mover · Espacio: lanzar','← → move · Space: launch'),
  start:()=>({x:AW/2,ball:{x:AW/2,y:AH-17,vx:0,vy:0},stuck:true,bricks:bricks(0),level:0,lives:3,score:0,boom:[]}),
  step(s,i){fade(s);s.x=Math.max(12,Math.min(AW-12,s.x+((i.held.has('right')?1:0)-(i.held.has('left')?1:0))*3.5));const b=s.ball,v=2.2+s.level*.25
   if(s.stuck){b.x=s.x-1;b.y=AH-17;if(i.press.some(k=>k==='fire'||k==='up')){s.stuck=false;const a=rnd(-.6,.6);b.vx=Math.sin(a)*v;b.vy=-Math.cos(a)*v}return}
   // Two half steps, one axis at a time: the ball bounces off the side of a brick it hits.
   for(let h=0;h<2;h++){for(const ax of['x','y']){const d='v'+ax;b[ax]+=b[d]/2
     if(ax==='x'&&(b.x<0||b.x>AW-3)){b.x=Math.max(0,Math.min(AW-3,b.x));b.vx*=-1}
     if(ax==='y'&&b.y<16){b.y=16;b.vy*=-1}
     const k=s.bricks.find(k=>hit({x:b.x,y:b.y,w:3,h:3},k));if(k){b[ax]-=b[d]/2;b[d]*=-1;if(--k.hp<=0){s.score+=k.hard?20:10;burst(s,k.x+7,k.y+3,k.c);s.bricks.splice(s.bricks.indexOf(k),1)}else k.c=mix(k.c,'#ffffff',.3)}}
    // Where it lands on the keyboard sets the angle it leaves at.
    if(b.vy>0&&hit({x:b.x,y:b.y,w:3,h:3},{x:s.x-12,y:AH-14,w:24,h:4})){const t=Math.max(-1,Math.min(1,(b.x+1.5-s.x)/12));b.vx=t*v*.85;b.vy=-Math.sqrt(v*v-b.vx*b.vx);b.y=AH-17}
    if(b.y>AH){s.lives--;s.stuck=true;if(!s.lives)s.over=true;return}}
   if(!s.bricks.length){s.level++;s.bricks=bricks(s.level);s.stuck=true}},
  draw(g,s,n){sky(g,n,0,.1,'#120f1f','#2a1d4a');box(g,'#120f0c',0,0,AW,16)
   for(const k of s.bricks){box(g,k.c,k.x,k.y,k.w,k.h);box(g,mix(k.c,'#ffffff',.35),k.x,k.y,k.w,1);box(g,mix(k.c,'#1a1020',.35),k.x,k.y+k.h-1,k.w,1)}
   sparks(g,s);const x=Math.round(s.x)-12;box(g,'#3a3644',x,AH-14,24,5);box(g,'#565a65',x,AH-14,24,1);for(let i=0;i<5;i++)box(g,'#eceae4',x+2+i*4,AH-12,3,1)
   if(!s.over)box(g,'#fff6ea',Math.round(s.ball.x),Math.round(s.ball.y),3,3)
   for(let i=0;i<s.lives-1;i++)box(g,'#eceae4',4+i*6,6,4,4);digits(g,s.score,null,5,'#ffffff',1)}},
 cruce:{name:GNAME.cruce,icon:'cruce',help:L('Flechas o WASD: saltar','Arrows or WASD: hop'),
  start:()=>({c:5,r:15,far:15,lanes:lanes(0),level:0,lives:3,score:0,boom:[],hurt:0}),
  step(s,i){fade(s);for(const l of s.lanes)l.cars=l.cars.map(x=>{x+=l.v;return l.v>0&&x>AW+4?x-AW-l.w-8:l.v<0&&x<-l.w-4?x+AW+l.w+8:x})
   if(s.hurt){if(--s.hurt===0)Object.assign(s,{c:5,r:15,far:15});return}
   for(const k of i.press){const d=TURN[k];if(d){s.c=Math.max(0,Math.min(11,s.c+d[0]));s.r=Math.max(1,Math.min(15,s.r+d[1]))}}
   // A point for each row never reached before, ten for each desk: the hallway gets busier every time.
   if(s.r<s.far){s.score+=s.far-s.r;s.far=s.r}
   if(s.r===1){s.score+=10;s.level++;burst(s,s.c*12+6,18,'#ffd34d');Object.assign(s,{c:5,r:15,far:15,lanes:lanes(s.level)});return}
   const l=s.lanes.find(l=>l.r===s.r),me=s.c*12+2;if(l?.cars.some(x=>me<x+l.w&&x<me+8)){burst(s,me+4,s.r*12+6,'#d97757');s.lives--;s.hurt=20;if(!s.lives)s.over=true}},
  draw(g,s,n){box(g,'#120f0c',0,0,AW,12)
   for(let r=1;r<16;r++){const y=r*12;if(r===1){box(g,'#5d4029',0,y,AW,12);for(let x=4;x<AW;x+=36){box(g,'#a87b50',x,y+4,28,7);box(g,'#bd9061',x,y+4,28,1);box(g,'#3b3d45',x+11,y+1,6,4);box(g,'#9fe3ff',x+12,y+2,4,2)}}
    else if(r===8||r===15){box(g,'#7d5a86',0,y,AW,12);box(g,'#96719f',0,y+2,AW,1);box(g,'#96719f',0,y+9,AW,1)}
    else{box(g,r%2?'#8d6443':'#a87b50',0,y,AW,12);for(let x=(r*7)%20;x<AW;x+=20)box(g,'#6e4f36',x,y,1,12)}}
   for(const l of s.lanes)for(const x0 of l.cars){const x=Math.round(x0),y=l.r*12,back=l.v>0?0:l.w-2
    if(l.w===10){box(g,'#0003',x,y+10,10,2);box(g,l.c,x,y+4,10,4);box(g,mix(l.c,'#1a1020',.3),x+back,y+1,2,7);box(g,'#2b2833',x+1,y+9,2,2);box(g,'#2b2833',x+7,y+9,2,2)}
    else if(l.w===8){box(g,'#0003',x,y+9,8,2);box(g,l.c,x,y+4,8,5);box(g,'#bdbab3',x+1,y+4,6,1);box(g,(n>>2)%2?'#ff5a4f':'#7a2a24',x+3,y+6,2,1)}
    else{box(g,'#0003',x,y+10,l.w,2);box(g,l.c,x,y+2,l.w,7);for(let i=10;i<l.w;i+=10)box(g,mix(l.c,'#1a1020',.3),x+i,y+2,1,7);box(g,'#eceae4',x+2,y+3,6,2);box(g,'#2b2833',x+2,y+9,3,2);box(g,'#2b2833',x+l.w-5,y+9,3,2)}}
   sparks(g,s);if(!s.hurt&&!s.over)paint(g,BOT,s.c*12+1,s.r*12+3,'#d97757')
   for(let i=0;i<s.lives-1;i++)box(g,'#d97757',4+i*6,4,4,4);digits(g,s.score,null,3,'#ffffff',1)}},
 bloques:{name:GNAME.bloques,icon:'bloques',help:L('← → mover · ↑ girar · ↓ bajar · Espacio: soltar','← → move · ↑ turn · ↓ drop · Space: slam'),
  start(){const s={grid:Array.from({length:18},()=>Array(10).fill(null)),bag:[],next:null,lines:0,score:0,fall:0,das:0,boom:[]};deal(s);return s},
  step(s,i){fade(s);const p=s.p,to=(cells,x,y)=>fits(s,cells,x,y)&&(Object.assign(p,{cells,x,y}),true)
   for(const k of i.press){if(k==='left'||k==='right'){to(p.cells,p.x+(k==='left'?-1:1),p.y);s.das=0}
    // A turn that hits a wall or a box tries one or two cells to each side.
    if(k==='up'&&p.k!==1)[0,-1,1,-2,2].some(d=>to(p.cells.map(([a,b])=>[(p.k?2:3)-b,a]),p.x+d,p.y))
    if(k==='fire'){while(fits(s,p.cells,p.x,p.y+1))p.y++;return landed(s)}}
   const side=(i.held.has('right')?1:0)-(i.held.has('left')?1:0);if(side){if(++s.das>6&&s.das%2===0)to(p.cells,p.x+side,p.y)}else s.das=0
   if(++s.fall>=(i.held.has('down')?2:Math.max(3,20-Math.floor(s.lines/8)*2))){s.fall=0;if(!to(p.cells,p.x,p.y+1))landed(s)}},
  draw(g,s,n){box(g,'#120f0c',0,0,AW,AH);const X=8,Y=28;box(g,'#5a4c3c',X-2,Y-2,84,148);box(g,'#1d1813',X,Y,80,144)
   for(let r=0;r<18;r++)for(let c=0;c<10;c++)if((r+c)%2)box(g,'#211b16',X+c*8,Y+r*8,8,8)
   s.grid.forEach((row,r)=>row.forEach((c,x)=>{if(c)crate(g,X+x*8,Y+r*8,c,8)}))
   if(!s.over){const p=s.p;let low=p.y;while(fits(s,p.cells,p.x,low+1))low++;g.globalAlpha=.22;for(const[a,b]of p.cells)if(low+b>=0)box(g,BOXC[p.k],X+(p.x+a)*8,Y+(low+b)*8,8,8);g.globalAlpha=1
    for(const[a,b]of p.cells)if(p.y+b>=0)crate(g,X+(p.x+a)*8,Y+(p.y+b)*8,BOXC[p.k],8)}
   // What comes next, centred in its box, and the rows cleared under it.
   box(g,'#5a4c3c',96,26,44,32);box(g,'#1d1813',97,27,42,30);const nx=SHAPES[s.next],xs=nx.map(c=>c[0]),ys=nx.map(c=>c[1]),ox=97+(42-(Math.max(...xs)-Math.min(...xs)+1)*6)/2-Math.min(...xs)*6,oy=27+(30-(Math.max(...ys)-Math.min(...ys)+1)*6)/2-Math.min(...ys)*6
   for(const[a,b]of nx)crate(g,Math.round(ox+a*6),Math.round(oy+b*6),BOXC[s.next],6)
   for(let i=0;i<4;i++)crate(g,100+i*9,72,BOXC[i+2],8);digits(g,s.lines,118-String(s.lines).length*4+1,86,'#f2e3c6',2);sparks(g,s);digits(g,s.score,null,8,'#ffffff',2)}},
 laberinto:{name:GNAME.laberinto,icon:'laberinto',help:L('Flechas o WASD: moverte · huye de las reuniones','Arrows or WASD: move · run from the meetings'),
  start(){const s={dots:MAZE.map(r=>[...r]),left:DOTS,lives:3,score:0,level:0,t:0,combo:0,boom:[]};lobby(s);return s},
  step(s,i){fade(s);s.t++;const m=s.me;for(const k of i.press)if(TURN[k])m.want=TURN[k]
   if(m.want[0]===-m.dir[0]&&m.want[1]===-m.dir[1])m.dir=m.want
   if(on8(m)){const[c,r]=tileOf(m),q=s.dots[r]?.[c];if(q==='.'||q==='o'){s.dots[r][c]=' ';s.left--;s.score+=q==='o'?5:1
     // The big coffee: for a while the meetings run, and each one caught is worth twice the last.
     if(q==='o'){s.fright=Math.max(60,200-s.level*25);s.combo=0;for(const g of s.ghosts)if(g.mode==='chase')g.dir=[-g.dir[0],-g.dir[1]]}}
    if(walkable(c+m.want[0],r+m.want[1]))m.dir=m.want;if(!walkable(c+m.dir[0],r+m.dir[1]))m.dir=[0,0]}
   step8(m);if(s.fright)s.fright--
   s.ghosts.forEach((g,k)=>{if(g.wait>0)return void g.wait--;const scared=s.fright&&g.mode==='chase';if(g.mode!=='eaten'&&(scared?s.t%2:s.t%(s.level?7:5)===0))return
    if(on8(g)){const[c,r]=tileOf(g);if(g.mode==='eaten'&&c===8&&r===9){g.mode='home';g.wait=40;return}if(g.mode==='home'&&r<=7)g.mode='chase'
     const door=g.mode!=='chase',ways=[[0,-1],[-1,0],[0,1],[1,0]].filter(d=>(d[0]!==-g.dir[0]||d[1]!==-g.dir[1])&&walkable(c+d[0],r+d[1],door)),all=ways.length?ways:[[-g.dir[0],-g.dir[1]]]
     // Each meeting its own way: one comes straight, one cuts ahead, one wanders off when it is close.
     const[mc,mr]=tileOf(m),far=Math.hypot(mc-c,mr-r)>6,t=g.mode==='home'?[8,7]:g.mode==='eaten'?[8,9]:k===0?[mc,mr]:k===1?[mc+m.dir[0]*4,mr+m.dir[1]*4]:far?[mc,mr]:[1,19]
     g.dir=scared?all[Math.floor(Math.random()*all.length)]:all.reduce((a,d)=>Math.hypot(c+d[0]-t[0],r+d[1]-t[1])<Math.hypot(c+a[0]-t[0],r+a[1]-t[1])?d:a)}
    step8(g)})
   for(const g of s.ghosts)if(g.mode==='chase'&&Math.abs(g.x-m.x)<6&&Math.abs(g.y-m.y)<6){if(s.fright){g.mode='eaten';s.score+=20<<s.combo;s.combo=Math.min(3,s.combo+1);burst(s,MX+g.x+4,MY+g.y+4,g.c)}
    else{burst(s,MX+m.x+4,MY+m.y+4,'#d97757');s.lives--;if(!s.lives)s.over=true;else lobby(s);return}}
   if(!s.left){s.level++;s.dots=MAZE.map(r=>[...r]);s.left=DOTS;lobby(s)}},
  draw(g,s,n){box(g,'#0b0912',0,0,AW,AH)
   MAZE.forEach((row,r)=>[...row].forEach((q,c)=>{const x=MX+c*8,y=MY+r*8
    if(q==='#'){box(g,'#1f2a5a',x,y,8,8);if(walkable(c,r-1,true))box(g,'#6db8ff',x,y,8,1);if(walkable(c,r+1,true))box(g,'#6db8ff',x,y+7,8,1);if(walkable(c-1,r,true))box(g,'#6db8ff',x,y,1,8);if(walkable(c+1,r,true))box(g,'#6db8ff',x+7,y,1,8)}
    else if(q==='-')box(g,'#e86fa6',x,y+3,8,2)
    const d=s.dots[r][c];if(d==='.')box(g,'#e8c79a',x+3,y+3,2,2);else if(d==='o'&&(n>>3)%2){box(g,'#ffd34d',x+2,y+2,4,4);box(g,'#fff6c9',x+2,y+2,1,1)}}))
   for(const v of s.ghosts){const x=MX+Math.round(v.x),y=MY+Math.round(v.y)+(v.mode==='home'?Math.round(Math.sin(n/5+v.x)):0)
    if(v.mode==='eaten'){box(g,'#ffffff',x+1,y+2,2,3);box(g,'#ffffff',x+4,y+2,2,3);box(g,'#2b2833',x+1+(v.dir[0]>0?1:0),y+3,1,2);box(g,'#2b2833',x+4+(v.dir[0]>0?1:0),y+3,1,2);continue}
    const scared=s.fright&&v.mode==='chase';paint(g,CAL,x,y,scared?s.fright<40&&(n>>2)%2?'#eceae4':'#3f6fb5':v.c)}
   if(!s.over)paint(g,CHOMP[(s.me.dir[0]||s.me.dir[1])&&(n>>2)%2?1:0],MX+s.me.x,MY+s.me.y,'#d97757')
   sparks(g,s);for(let i=0;i<s.lives-1;i++)box(g,'#d97757',4+i*6,7,4,4);digits(g,s.score,null,7,'#ffffff',1)}},
 turno:{name:GNAME.turno,icon:'luna',where:'pizzeria',help:L('← → puertas · ↑ cámaras, y ← → para cambiarlas · Espacio: luces','← → doors · ↑ cameras, then ← → to switch · Space: lights'),
  start:()=>shift({night:1,score:0}),
  step(s,i){if(s.scare){if(--s.scare===0)s.over=true;return}
   if(s.dawn){if(--s.dawn===0)Object.assign(s,shift({night:s.night+1,score:s.score}));return}
   s.t++;s.score=(s.night-1)*6+Math.min(6,Math.floor(s.t/HOUR));if(s.t>=6*HOUR){s.dawn=100;s.cam=false;if(s.score>topOf('turno')){records.turno=s.score;store('arcade',records)}honours();return}
   for(const k of i.press){if(s.power<=0)break;if(k==='up')s.cam=!s.cam;else if(k==='down')s.cam=false;else if(k==='left'||k==='right'){const d=k==='left'?'doorL':'doorR';if(s.cam)s.view=(s.view+(k==='left'?3:1))%4;else s[d]=!s[d]}}
   s.light=i.held.has('fire')&&!s.cam&&s.power>0
   s.power=Math.max(0,s.power-(.005+(s.doorL?.016:0)+(s.doorR?.016:0)+(s.light?.03:0)+(s.cam?.008:0)))
   if(s.power<=0){Object.assign(s,{doorL:false,doorR:false,cam:false,light:false});if(++s.dark>=s.darkAt)caught(s,0);return}
   // Each one moves when its turn comes and the dice say so; at a door it waits a moment, then goes in or back to the stage.
   for(const[j,b]of s.bots.entries()){if(b.room>=4){if(--b.wait<=0){if(s[b.room===4?'doorL':'doorR']){b.room=0;b.cool=Math.round(rnd(120,220))}else return caught(s,j)}continue}
    if(--b.cool>0)continue;b.cool=Math.round(rnd(90,170));if(s.cam&&s.view===b.room||rnd(0,20)>=b.agg)continue
    b.room=b.room===0?1:b.room===1?(j===0?2:j===1?3:Math.random()<.5?2:3):b.room===2?4:5;if(b.room>=4)b.wait=Math.round(rnd(75,135))}},
  draw(g,s,n){if(s.scare){box(g,'#1a0306',0,0,AW,AH);mascot(g,s.who,AW/2-54+Math.round(rnd(-4,4)),30+Math.round(rnd(-4,4)),12,null,'#ff5a4f');return}
   if(s.dawn){for(let y=0;y<AH;y+=4)box(g,mix('#2a1d4a','#f2b78c',y/AH*(1-s.dawn/100)),0,y,AW,4);digits(g,6,null,62,'#ffd34d',6);word(g,'AM',57,104,'#ffd34d',3);return}
   if(s.cam&&s.power>0)feed(g,s,n);else guardRoom(g,s,n);nightHud(g,s)}}}

const arcade={on:false,game:null,where:null,s:null,timer:0,n:0,wait:0,fresh:false,held:new Set(),press:[]}
let records=stored('arcade',{});if(typeof records!=='object'||Array.isArray(records))records={}
const topOf=k=>Number.isFinite(records[k])?records[k]:0
const PADS={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'up',w:'up',ArrowDown:'down',s:'down',' ':'fire',Enter:'fire'}
function onArcade(e){if(!office.floor)return false;const r=$('canvas').getBoundingClientRect(),x=(e.clientX-r.left)/office.k,y=(e.clientY-r.top)/office.k-office.floor.T;return office.floor.extras.some(c=>c.kind==='juegos'&&Math.abs(c.x-x)<=17&&y>=c.y-31&&y<=c.y+1)}
const listed=()=>Object.keys(GAMES).filter(k=>(GAMES[k].where??null)===arcade.where)
function onGuard(e){if(!office.floor)return false;const r=$('canvas').getBoundingClientRect(),x=(e.clientX-r.left)/office.k,y=(e.clientY-r.top)/office.k-office.floor.T;return office.floor.extras.some(c=>c.kind==='vigilancia'&&Math.abs(c.x-x)<=22&&y>=c.y-30&&y<=c.y+1)}
function openArcade(only,where=null){if(arcade.on)return;arcade.where=where;held.clear();if(office.pick)pick(null);if(panel.on)closePanel();if(mail.on)closeMail();if(notes.on)closeNotes();arcade.on=true;arcade.game=null;arcade.s=null;arcade.only=only??null
 const c=arcade.canvas=board(AW,AH),x=button('×','x',closeArcade);c.tabIndex=0;c.setAttribute('role','img');c.setAttribute('aria-label',L('La pantalla de la máquina','The arcade screen'));x.setAttribute('aria-label',L('Cerrar','Close'))
 c.onpointerdown=e=>{e.preventDefault();c.focus();if(arcade.game)arcade.press.push('fire')}
 arcade.top=el('span','topOf');arcade.note=el('p','note');arcade.menu=el('div','games')
 $('arcade').replaceChildren(el('div','fr cab',el('div','top',el('h2','',only?GAMES[only].name:where==='jardin'?L('Juegos del jardín','Garden games'):'Arcade'),arcade.top,x),c,arcade.menu,arcade.note));$('arcade').hidden=false
 drawArcade();clearInterval(arcade.timer);arcade.timer=setInterval(playTick,1000/30);if(only)play(only);playTick()}
function closeArcade(){if(!arcade.on)return;arcade.on=false;clearInterval(arcade.timer);arcade.timer=0;arcade.held.clear();$('arcade').hidden=true;$('arcade').replaceChildren();document.activeElement?.blur()}
function play(k){arcade.game=k;arcade.s=GAMES[k].start();arcade.wait=0;arcade.fresh=false;arcade.press=[];drawArcade();arcade.canvas.focus()}
// What changes only between games: the menu, the record and what the keys do.
function drawArcade(){const k=arcade.game,s=arcade.s;arcade.menu.hidden=Boolean(k);arcade.top.textContent=k?L('Récord ','Best ')+topOf(k):''
 arcade.note.textContent=!k?L('Elige un juego · Esc para salir','Pick a game · Esc to leave'):s?.over?L(`Fin · ${s.score} puntos${arcade.fresh?' · ¡nuevo récord!':''} · Espacio para otra`,`Game over · ${s.score} points${arcade.fresh?' · new best!':''} · Space to play again`):GAMES[k].help+(arcade.only?L(' · Esc: salir',' · Esc: leave'):L(' · Esc: menú',' · Esc: menu'))
 if(!k){arcade.menu.replaceChildren(...listed().map(id=>[id,GAMES[id]]).map(([id,G],i)=>{const b=button(el('span','key',px(G.icon),el('kbd','',String(i+1))),'tile',()=>play(id));b.append(el('b','',G.name),el('span','',L('Récord ','Best ')+topOf(id)));return b}));arcade.menu.firstChild.focus()}}
// The screen's own menu: each game's icon, bobbing, over its key.
function drawMenu(g,n){sky(g,n,0,.15,'#0b0912','#2a1d4a');const all=listed().map(k=>GAMES[k]),ink={...FLAT,d:'#1b1712',y:'#ffd34d'}
 all.forEach((G,i)=>{const row=i<4?0:1,per=row?all.length-4:Math.min(4,all.length),x=Math.round(AW*((row?i-4:i)+.5)/per)-9,y=44+row*62+Math.round(Math.sin(n/7+i*1.7)*2)
  ICONS9[G.icon].forEach((r,j)=>[...r].forEach((q,k)=>{if(q!=='.')box(g,ink[q],x+k*2,y+j*2,2,2)}));digits(g,i+1,x+7,y+24,'#f2e3c6',2)})}
function playTick(){if(document.hidden||!arcade.on)return;arcade.n++;const g=arcade.canvas.getContext('2d'),k=arcade.game,G=GAMES[k],s=arcade.s
 if(!G){arcade.press=[];return drawMenu(g,arcade.n)}
 if(!s.over){G.step(s,arcade);if(s.over){arcade.fresh=s.score>topOf(k);if(arcade.fresh)records[k]=s.score;records.partidas=topOf('partidas')+1;store('arcade',records);drawArcade();honours();if(panel.on)drawPanel()}}
 else if(++arcade.wait>15&&arcade.press.includes('fire'))return play(k)
 arcade.press=[];G.draw(g,s,arcade.n);if(s.over){g.globalAlpha=.6;box(g,'#0b0912',0,0,AW,AH);g.globalAlpha=1;digits(g,s.score,null,AH/2-10,arcade.fresh?'#ffd34d':'#f2e3c6',4)}}
addEventListener('keydown',e=>{if(!arcade.on||typing(e))return;const k=e.key.length===1?e.key.toLowerCase():e.key
 if(k==='Escape'){e.preventDefault();if(!arcade.game||arcade.only)return closeArcade();arcade.game=null;arcade.s=null;return drawArcade()}
 if(!arcade.game){if(/^[1-9]$/.test(k)&&listed()[k-1]){e.preventDefault();play(listed()[k-1])}return}
 const p=PADS[k];if(!p)return;e.preventDefault();if(!e.repeat)arcade.press.push(p);arcade.held.add(p)})
addEventListener('keyup',e=>{const p=PADS[e.key.length===1?e.key.toLowerCase():e.key];if(p)arcade.held.delete(p)});addEventListener('blur',()=>arcade.held.clear())
