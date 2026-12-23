// The garden: through the office's door, where every pet won so far walks free. Only one of the two places is alive
// at a time: they share the canvas, its timer and the buffers of the room and of the light, and whichever is not seen
// is neither walked nor drawn. The hour, the view and the weather are the office's own.
const garden={on:false,floor:null,pets:null,me:null,friend:null}
Object.assign(ICONS9,{jardin:['...ppp...','..ppypp..','...ppp...','....g....','.gg.g....','..ggg.gg.','....ggg..','....g....','ggggggggg'],pata:['..o...o..','.ooo.ooo.','..o...o..','o.......o','oo.ooo.oo','..ooooo..','.ooooooo.','.ooooooo.','..ooooo..'],
 hueso:['.........','ww.....ww','www...www','.wwwwwww.','.wwwwwww.','www...www','ww.....ww','.........','.........'],rebano:['o.o.o.o.o','ooooooooo','o.......o','o.......o','o.yyyy..o','o.yeyy..o','ooo...ooo','o.o...o.o','.........'],
 salto:['...yy....','..yeyy...','..yyyy...','...y.y...','.........','......r..','.....rrr.','.....ooo.','ggggggggg']})
// Each style's pieces: [kind, x (a share of the width when under 1), foot]. The pets' house is in all of them.
const GARDENS={clasico:(W,B)=>[['farol',80,54],['banco',.36,58],['arbol',.62,66],['flores',.24,B],['pajarera',.56,B-14]],
 sakura:(W,B)=>[['linterna',80,56],['cerezo',.36,64],['cerezo',.8,60],['estanque',.56,B-6],['linterna',.2,B-2]],
 europeo:(W,B,mid)=>[['farol',80,54],['seto',.33,56],['seto',.7,56],['fuente',W/2,mid+8],['topiario',W/2-50,mid+8],['topiario',W/2+50,mid+8]],
 tropical:(W,B)=>[['antorcha',80,54],['palmera',.34,62],['hibisco',.62,60],['palmera',.84,58],['antorcha',.5,B-2],['hibisco',.22,B-4]]}
// What each piece takes of the ground: its width and its depth up from the foot.
const SOLID={arbol:[10,6],cerezo:[10,6],palmera:[8,5],banco:[30,7],flores:[44,10],pajarera:[12,5],farol:[6,4],estanque:[70,22],linterna:[12,6],fuente:[44,11],topiario:[14,6],seto:[34,8],antorcha:[5,3],hibisco:[22,8],caseta:[40,14]}
const GLOWS={farol:'#ffe6a8',linterna:'#ffcf8a',antorcha:'#ffb36b',fuente:'#bfe9ff',caseta:'#ffe0b0',cerezo:'#ffd9ec'}
function makeGarden(W,use,T,F){const B=use-4,mid=Math.round((54+B)/2),style=deco.jardin
 const pieces=[...GARDENS[style](W,B,mid),['caseta',W-26,B-2]].map(([kind,x,y])=>{const[w,d]=SOLID[kind];return{kind,x:Math.round(x<1?W*x:x),y:Math.round(y),w,d}})
 garden.pets=null;garden.me=null;office.minute=-1;office.glow='';return{W,H:use+F,use,T,style,B,mid,pieces}}
const fenced=(f,x,y)=>x<6||x>f.W-6||y<54||y>f.use-2||f.pieces.some(e=>Math.abs(e.x-x)<e.w/2+3&&y>e.y-e.d&&y<e.y+3)
function freeSpot(f){for(let i=0;i<30;i++){const x=rnd(10,f.W-10),y=rnd(58,f.use-6);if(!fenced(f,x,y))return[x,y]}return[f.W/2,f.use-10]}
// Going out and coming back: the hot chocolate covers the change, as between maps.
function goGarden(on){if(!office.on||garden.on===on)return;held.clear();if(office.pick)pick(null);if(easel.pick)pickDesk(false);closeNotes();closeMail()
 leafFall(()=>{garden.on=on;garden.floor=null;office.minute=-1;office.glow='';$('office').classList.toggle('garden',on);$('canvas').setAttribute('aria-label',on?L('Jardín con las mascotas','Garden with the pets'):L('Oficina con los agentes','Office with the agents'))
  if(!on&&office.floor)office.me={x:office.floor.door,y:58,left:false,step:0,near:null};run()})}
// Leaves: a gust brings them in from the right until they cover the whole window, the garden changes under them,
// and the next gust carries them off to the left. The petals of the Japanese garden are pink.
const LEAVES={clasico:[['#3f7a42','#57ab6d'],['#c9764f','#e8935a'],['#d9a03f','#f0c544'],['#4f9450','#7bb365']],sakura:[['#d9729a','#f09cbf'],['#f09cbf','#fcd0e2'],['#e886ad','#fde4ee']],
 europeo:[['#2f6b42','#3f8a55'],['#3f7a42','#57ab6d'],['#4f9450','#7bb365']],tropical:[['#2f7a48','#57ab6d'],['#3f8a55','#7bc96f'],['#2f6b42','#57ab6d'],['#4f9a4a','#8cc873'],['#3f8a55','#7bc96f'],['#e0544a','#f08bd0']]}
const LEAF=[['.bb..','bkbb.','.bkbb','..bb.'],['..bb.','.bkbb','bkbb.','.bb..'],['.bbb.','bkkbb','.bbb.']]
function leafFall(then,style=deco.jardin){if(calm.matches||pouring){then?.();return}const c=el('canvas'),k=Math.max(4,Math.round(innerWidth/300)),W=c.width=Math.ceil(innerWidth/k),H=c.height=Math.ceil(innerHeight/k),g=c.getContext('2d'),t0=performance.now(),IN=800,STAY=220,OUT=850;c.id='pour';document.body.append(c);let done=false
 const P=LEAVES[style]??LEAVES.clasico,leaf=(q,x,y,i,v)=>{const[b,l]=P[i%P.length];LEAF[v%3].forEach((r,j)=>[...r].forEach((ch,n)=>{if(ch!=='.')box(q,ch==='k'?l:b,x+n,y+j,1,1)}))}
 // The heap, drawn once: then each frame only copies the part already covered.
 const heap=board(W,H),h=heap.getContext('2d');box(h,mix(P[0][0],'#1a1020',.35),0,0,W,H);for(let i=0;i<W*H/9;i++)leaf(h,Math.floor(luck(i,1)*(W+4))-4,Math.floor(luck(1,i)*(H+3))-3,i,i)
 const edge=(y,f,t)=>Math.round(-24+f*(W+48)+Math.sin(y/9+t/150)*6+Math.sin(y/4)*2),ease=x=>x<.5?2*x*x:1-(2-2*x)**2/2
 const end=()=>{cancelAnimationFrame(pouring);pouring=0;c.remove();if(!done){done=true;then?.()}}
 const step=now=>{const t=now-t0;if(t>=IN&&!done){done=true;then?.()}if(t>IN+STAY+OUT)return end();g.clearRect(0,0,W,H)
  const coming=t<IN,f=coming?1-ease(t/IN):t<IN+STAY?1:1-ease(Math.min(1,(t-IN-STAY)/OUT))
  for(let y=0;y<H;y+=2){const x=edge(y,f,t),[a,w]=coming?[Math.max(0,x),W-Math.max(0,x)]:[0,Math.min(W,x)];if(w>0)g.drawImage(heap,a,y,w,2,a,y,w,2)}
  if(t<IN||t>IN+STAY)for(let i=0;i<Math.ceil(H/2);i++){const y=Math.floor(luck(i,3)*H),x=edge(y,f,t)-(coming?4+luck(3,i)*34:-4-luck(3,i)*34)+Math.sin(t/90+i)*3;leaf(g,Math.round(x),Math.round(y+Math.sin(t/120+i*2)*3),i,Math.floor(t/70+i))}
  pouring=requestAnimationFrame(step)};pouring=requestAnimationFrame(step);setTimeout(()=>{if(c.isConnected)end()},4000)}
function leaveGarden(){if(!garden.on)return;garden.on=false;garden.floor=null;$('office').classList.remove('garden')}
// The pets: all those not locked, each with its own pace. Patted, one follows the person for a while.
function herd(f){const want=Object.keys(PETS).filter(v=>!lockOf('mascota',v));if(garden.pets?.map(p=>p.v).join()===want.join())return
 garden.pets=want.map((v,i)=>garden.pets?.find(p=>p.v===v)??(([x,y])=>({v,x,y,to:null,wait:Math.random()*80,left:Math.random()<.5,glad:0,follow:0,moving:false,seed:luck(i,7)}))(freeSpot(f)))}
function walkPets(f){const me=garden.me;for(const p of garden.pets){if(p.glad)p.glad--;p.moving=false;if(calm.matches)continue
 let to=p.to,sp=1;if(p.follow>0&&me){p.follow--;to=[me.x+(me.left?1:-1)*(10+p.seed*14),me.y-3+p.seed*8];sp=2;if(Math.hypot(to[0]-p.x,to[1]-p.y)<4)continue}
 if(!to){if(--p.wait<0)p.to=freeSpot(f);continue}
 const dx=to[0]-p.x,dy=to[1]-p.y,d=Math.hypot(dx,dy);if(d<1.2){p.to=null;p.wait=40+Math.random()*220;continue}
 const s=Math.min(sp,d),nx=p.x+dx/d*s,ny=p.y+dy/d*s;p.left=dx<0;p.moving=true
 if(!fenced(f,nx,ny)){p.x=nx;p.y=ny}else if(!fenced(f,nx,p.y))p.x=nx;else if(!fenced(f,p.x,ny))p.y=ny;else{p.moving=false;if(to===p.to){p.to=null;p.wait=10}}}}
const pat=p=>{garden.friend=p.v;Object.assign(p,{glad:30,follow:180,to:null})},petName=v=>CHOICES.mascota[1][v]
// Each pet drawn once per pose and side, then only copied.
const petSprites=new Map()
function petSprite(v,rows,left){const key=v+(left?'<':'>')+rows.join('/');if(petSprites.size>300)petSprites.clear();let c=petSprites.get(key)
 if(!c){c=board(10,rows.length);paint(c.getContext('2d'),rows.map(r=>{const q=v==='negro'?r.replace(/e/g,'g'):r;return left?[...q].reverse().join(''):q}),0,0,PETS[v][0]);petSprites.set(key,c)}return c}
function drawGardenPet(g,p,n){const kind=PETS[p.v][1],rows=petRows(kind,n,p.moving),fly=kind==='drone'||kind==='ghost'?5+Math.round(Math.sin(n/5+p.seed*6)):0,hop=p.glad>15?1:0,x=Math.round(p.x),y=Math.round(p.y)
 box(g,'#0003',x-4,y-1,8,2);g.drawImage(petSprite(p.v,rows,p.left),x-5,y-rows.length-fly-hop)
 if(p.glad)paint(g,['r.r','rrr','.r.'],x-1,y-rows.length-6-fly-((30-p.glad)>>3),'#fff')}
// A round crown of leaves, lit from the upper left.
function crown(g,x,y,r,[dark,mid,lit]){for(let j=-r;j<=r;j++){const w=Math.round(Math.sqrt(r*r-j*j)*(1+.12*Math.sin(j*1.9+x)));box(g,dark,x-w,y+j,w*2+1,1);if(w>2)box(g,mid,x-w+1,y+j,Math.round(w*1.3),1);if(j<-r/3&&w>3)box(g,lit,x-Math.round(w*.6),y+j,Math.round(w*.6),1)}
 for(let i=0;i<9;i++)box(g,lit,x+Math.round((luck(i,x)-.5)*r*1.4),y+Math.round((luck(x,i)-.6)*r*1.4),2,1)}
function drawPiece(g,e,n){const{x,y,kind:k}=e
 if(k==='flores'||k==='fuente')return drawExtra(g,{kind:k,x,y})
 if(k==='arbol'||k==='cerezo'){const pink=k==='cerezo';box(g,'#0003',x-15,y-2,30,4);box(g,pink?'#5a3a2e':'#6e4f36',x-3,y-17,6,17);box(g,pink?'#74503f':'#8a6340',x-3,y-17,2,17)
  if(pink){box(g,'#5a3a2e',x+2,y-22,2,6);box(g,'#5a3a2e',x-5,y-21,2,5)}const C=pink?['#d9729a','#f09cbf','#fcd0e2']:SNOW?['#8fa39a','#b9c9c1','#eef4fb']:['#3f7a42','#4f9450','#6fb35f']
  crown(g,x,y-31,16,C);crown(g,x+(pink?11:-10),y-37,9,C)
  // Petals that fall all day, and come to rest on the grass.
  if(pink)for(let i=0;i<6;i++){const t=(n/3+i*17)%44;if(t<30)box(g,i%2?'#fcd0e2':'#f09cbf',x-16+Math.round(luck(i,x)*32+Math.sin(n/9+i)*3),y-22+Math.round(t),1,1)}return}
 if(k==='palmera'){box(g,'#0003',x-6,y-2,20,4);for(let i=0;i<34;i++){const a=x+Math.round((i/34)**2*9);box(g,i%4?'#a07a4f':'#7d5a3a',a-1,y-i,3,1)}const tx=x+9,ty=y-35,sway=calm.matches?0:Math.sin(n/14)*.06
  for(const[dx,dy]of[[-1,-.15],[-1,.35],[-.45,-.55],[1,-.15],[1,.35],[.5,-.55],[-.1,.6]])for(let t=0;t<16;t++){const lx=Math.round(tx+(dx+sway)*t),ly=Math.round(ty+dy*t+t*t*.045);box(g,'#2f7a48',lx,ly,2,2);if(t%3===1)box(g,'#57ab6d',lx,ly-1,2,1)}
  for(const[a,b]of[[-2,1],[1,2],[-1,-1]])box(g,'#6b4128',tx+a,ty+b,2,2);return}
 if(k==='banco'){box(g,'#0003',x-15,y-1,30,3);box(g,'#5d4029',x-13,y-6,2,6);box(g,'#5d4029',x+11,y-6,2,6);box(g,'#a87b50',x-15,y-8,30,3);box(g,'#bd9061',x-15,y-8,30,1);box(g,'#5d4029',x-14,y-17,2,9);box(g,'#5d4029',x+12,y-17,2,9);box(g,'#8d6443',x-15,y-16,30,2);box(g,'#8d6443',x-15,y-12,30,2);return}
 if(k==='pajarera'){box(g,'#0003',x-7,y-1,14,3);box(g,'#a4a8b0',x-2,y-10,4,10);box(g,'#b9bdc4',x-4,y-2,8,2);box(g,'#b9bdc4',x-7,y-13,14,3);box(g,SNOW?'#eef4fb':'#8fc7ea',x-6,y-13,12,1)
  if((n>>5)%5<3){const b=(n>>4)%2;box(g,'#6b4128',x+2,y-17,4,3);box(g,'#6b4128',x+5,y-18,2,2);box(g,'#e8935a',x+7,y-17+b,1,1);box(g,'#c9764f',x+2,y-16,2,1)}return}
 if(k==='farol'){box(g,'#0003',x-3,y-1,7,2);box(g,'#3a3644',x-2,y-2,5,2);box(g,'#3a3644',x-1,y-26,2,25);box(g,'#3a3644',x-3,y-32,7,2);box(g,'#ffe6a8',x-2,y-30,5,4);box(g,'#3a3644',x-3,y-26,7,1);box(g,'#3a3644',x-1,y-34,3,2);return}
 if(k==='linterna'){box(g,'#0003',x-6,y-1,12,3);box(g,'#8d929a',x-5,y-3,10,3);box(g,'#a4a8b0',x-2,y-11,4,8);box(g,'#a4a8b0',x-4,y-17,8,6);box(g,'#ffe6a8',x-2,y-15,4,3);box(g,'#6d7280',x-7,y-20,14,3);box(g,'#6d7280',x-5,y-22,10,2);box(g,'#8d929a',x-1,y-24,2,2);return}
 if(k==='estanque'){const cy=y-11;for(let j=-11;j<=11;j++){const w=Math.round(Math.sqrt(121-j*j)*35/11);box(g,'#8d929a',x-w-2,cy+j,w*2+4,1)}
  for(let j=-9;j<=9;j++){const w=Math.round(Math.sqrt(81-j*j)*32/9);box(g,SNOW?'#cfe3f2':j<-5?'#5aa0c4':'#4f8fb5',x-w,cy+j,w*2,1)}
  if(!SNOW){for(let i=0;i<5;i++)box(g,'#7fb8d6',x-24+Math.round(luck(i,3)*44),cy-6+Math.round(luck(3,i)*12),4,1)
   for(const[a,b]of[[-18,-3],[14,4],[22,-4]]){box(g,'#4f9450',x+a,cy+b,5,3);box(g,'#3f7a42',x+a+2,cy+b+1,1,1)}box(g,'#f08bd0',x+15,cy+4,2,1)
   for(let i=0;i<2;i++){const t=n/24+i*Math.PI,fx=Math.round(x+Math.cos(t)*22),fy=Math.round(cy+Math.sin(t)*5);box(g,i?'#f4f2ec':'#e8935a',fx-2,fy,4,2);box(g,'#e0544a',fx+(Math.sin(t)>0?-2:1),fy,1,1)}}return}
 if(k==='topiario'){box(g,'#0003',x-6,y-1,12,3);box(g,'#b0603f',x-4,y-5,8,5);box(g,'#c9764f',x-5,y-6,10,2);for(let i=0;i<17;i++){const w=Math.round(i*.38);box(g,'#2f6b42',x-w,y-23+i,w*2+1,1);box(g,'#3f8a55',x-w,y-23+i,Math.ceil(w*.8),1)}if(SNOW)box(g,'#f4f8ff',x-1,y-23,3,3);return}
 if(k==='seto'){box(g,'#0003',x-17,y-1,34,3);box(g,'#2f6b42',x-17,y-12,34,12);box(g,SNOW?'#eef4fb':'#3f8a55',x-17,y-12,34,3);for(let i=0;i<14;i++){box(g,luck(i,x)>.5?'#24563a':'#4f9a5a',x-16+Math.floor(luck(i,2)*32),y-9+Math.floor(luck(2,i)*8),1,1);if(i<8)box(g,i%2?'#e0544a':'#f08bd0',x-15+Math.floor(luck(i,5)*30),y-10+Math.floor(luck(5,i)*7),2,2)}return}
 if(k==='antorcha'){box(g,'#0003',x-2,y-1,5,2);box(g,'#b07d4a',x-1,y-22,2,22);for(let j=4;j<22;j+=6)box(g,'#8a6541',x-1,y-j,2,1);box(g,'#6b4128',x-2,y-25,5,3);const f=calm.matches?0:(n>>1)%3
  box(g,'#e0544a',x-2,y-29+f%2,5,4);box(g,'#ff9a3d',x-1,y-31+f,3,5-f);box(g,'#ffd34d',x,y-29,1,2);return}
 if(k==='hibisco'){box(g,'#0003',x-11,y-1,22,3);crown(g,x,y-8,9,['#2f6b42','#3f8a55','#57ab6d']);for(let i=0;i<5;i++){const a=x-8+Math.floor(luck(i,x)*15),b=y-14+Math.floor(luck(x,i)*10),c=i%2?'#e0544a':'#f08bd0';box(g,c,a,b,3,3);box(g,'#ffd34d',a+1,b+1,1,1)}return}
 if(k==='caseta'){box(g,'#0003',x-20,y-1,40,3);box(g,'#c4443c',x-18,y-16,20,16);box(g,'#a5353a',x-18,y-3,20,3);box(g,'#3a1a12',x-12,y-10,8,10);box(g,'#3a1a12',x-11,y-11,6,1);box(g,'#ffd34d',x-10,y-15,4,2)
  for(let i=0;i<9;i++)box(g,i%3?'#6e4f36':'#8a6340',x-20+i,y-16-i,24-2*i,1);if(SNOW)box(g,'#f4f8ff',x-12,y-25,12,2)
  box(g,'#4e9bdc',x+4,y-10,14,10);box(g,'#6fb3ea',x+3,y-11,16,2);box(g,'#e0544a',x+6,y-15,4,4);box(g,'#f4f2ec',x+7,y-14,1,1);box(g,'#f4f2ec',x+12,y-14,5,2);box(g,'#f4f2ec',x+11,y-15,2,1);box(g,'#f4f2ec',x+16,y-15,2,1)
  box(g,'#ffd34d',x-25,y-4,4,4);box(g,'#fff6c9',x-24,y-4,1,1)}}
// What does not move: the sky with the office's view all along it, the fence, the lawn and the office's back.
const LAWN={clasico:['#5b9650','#7bb365'],sakura:['#6a9a55','#88b56b'],europeo:['#5a9a52','#6aaa5e'],tropical:['#489a48','#66b65a']}
function drawGardenBack(g,f){const{W,H,T,style,mid}=f,h=hourNow(),space=spacey(),[,top,foot]=space?[0,'#05060f','#1d1640']:light(h),night=h<6||h>=18.8;g.setTransform(1,0,0,1,0,T)
 for(let y=-T;y<36;y++)box(g,mix(top,foot,Math.floor((y+T)/(36+T)*7)/6),0,y,W,1)
 if(night||space)for(let i=0;i<W/5;i++)box(g,'#dfe6ff',Math.floor(luck(i,9)*W),Math.floor(-T+luck(9,i)*(T+26)),1,1)
 const fr=night?((h+5.2)%24)/11.2:(h-6)/12.8,sx=Math.round(14+fr*(W-30)),sy=Math.round(26-Math.sin(Math.PI*fr)*(18+T*.5));if(!space){const c=night?'#f3f0dc':'#ffe27a';box(g,c,sx,sy,7,5);box(g,c,sx+1,sy-1,5,7)}
 for(let x=0;x<W;x+=50)drawView(g,x,night,foot)
 // The fence of each style.
 if(style==='clasico'){box(g,'#c9c2b4',0,36,W,2);box(g,'#c9c2b4',0,42,W,2);for(let x=0;x<W;x+=6){box(g,'#f4f2ec',x,31,4,15);box(g,'#f4f2ec',x+1,30,2,1);box(g,'#c9c2b4',x+3,31,1,15)}}
 else if(style==='sakura'){for(let x=0;x<W;x+=4){box(g,'#b9b36a',x,24,3,22);box(g,'#8f8a4a',x+2,24,1,22);for(let y=27+(x>>2)%3;y<46;y+=7)box(g,'#8f8a4a',x,y,3,1)}box(g,'#6b4128',0,30,W,1);box(g,'#6b4128',0,40,W,1)}
 else if(style==='europeo'){box(g,'#2f6b42',0,24,W,22);box(g,'#3f8a55',0,24,W,3);for(let i=0;i<W/2;i++)box(g,luck(i,4)>.5?'#24563a':'#4f9a5a',Math.floor(luck(i,6)*W),27+Math.floor(luck(6,i)*18),1,1)}
 else{for(let x=0;x<W;x+=11){const l=Math.round(luck(x,1)*4);box(g,'#3f8a55',x+2,30+l,2,8);box(g,'#57ab6d',x+4,32+l,3,2);box(g,'#57ab6d',x,33+l,3,2)}for(let y=38,j=0;y<46;y+=4,j++)for(let x=-(j%2)*6;x<W;x+=12){box(g,'#b9a77f',x,y,12,4);box(g,'#d2c39b',x,y,11,1);box(g,'#8f7f5c',x+11,y,1,4)}}
 if(SNOW)box(g,'#f4f8ff',0,style==='clasico'?30:style==='tropical'?37:24,W,1)
 // The lawn: plain grass, mown stripes for the European one, petals for the Japanese one.
 let[a,b]=LAWN[style];if(SNOW){a=mix(a,'#f4f8ff',.78);b=mix(b,'#f4f8ff',.78)}
 for(let y=46,j=0;y<H;y+=8,j++)for(let x=0,i=0;x<W;x+=8,i++){const v=luck(i,j),c=style==='europeo'?tint((i>>1)%2?a:b,v):mix(a,b,luck(i>>1,j>>1)*.7);box(g,c,x,y,8,8)
  if(SNOW)continue;if(v>.55){box(g,mix(c,'#1a3020',.25),x+2,y+3,1,3);box(g,mix(c,'#ffffff',.2),x+4,y+2,1,3)}if(v>.95&&style!=='europeo'){box(g,'#ffffff',x+5,y+4,3,1);box(g,'#ffffff',x+6,y+3,1,3);box(g,BULBS[Math.floor(v*400)%5],x+6,y+4,1,1)}if(style==='sakura'&&luck(j,i)>.8)box(g,'#f6b6cf',x+Math.floor(v*7),y+Math.floor(luck(j,i)*7),1,1)}
 // From the door, a way: gravel in a cross, sand, or stepping stones.
 if(style==='europeo'){const G=SNOW?'#e9e4d6':'#d8c9a3';box(g,G,0,mid+2,W,12);box(g,G,W/2-7,46,14,H-46);for(let i=0;i<W/2;i++){box(g,'#c2b38c',Math.floor(luck(i,8)*W),mid+3+Math.floor(luck(8,i)*10),1,1);box(g,'#c2b38c',W/2-6+Math.floor(luck(i,11)*12),46+Math.floor(luck(11,i)*(H-46)),1,1)}}
 else{const[ex,ey]=[W*.4,f.use-18];for(let t=0;t<=1;t+=9/Math.hypot(ex-30,ey-50)){const px=Math.round(30+(ex-30)*t+Math.sin(t*6)*8),py=Math.round(50+(ey-50)*t);if(style==='tropical'){box(g,'#e6d29a',px-6,py-3,13,7);box(g,'#d9c182',px-4,py+2,8,1)}else{box(g,'#b9b4a6',px-3,py-2,7,4);box(g,'#d3cebf',px-2,py-2,5,1)}}}
 // The office's back, with the door one came out of.
 const wall=wallNow();box(g,wall[0],0,-T,60,T+46);box(g,wall[1],0,38,60,8);box(g,wall[2],0,45,60,1);box(g,mix(wall[2],'#000000',.2),59,-T,1,T+46)
 box(g,'#7a5b3e',43,8,14,15);box(g,night?'#ffe0a0':'#cfe9f7',44,9,12,13);box(g,'#7a5b3e',49,9,1,13)
 box(g,'#6e4f36',21,15,18,31);box(g,'#8a6340',22,16,16,30);box(g,'#bfe3f8',25,19,10,9);box(g,'#ffd34d',34,32,2,2);box(g,'#3a3644',13,20,4,5);box(g,'#ffe6a8',14,21,2,3);box(g,'#b9b4a6',19,46,22,3);box(g,'#d3cebf',19,46,22,1)}
// The light of the hour over all of it but the sky; by night the lamps and the house open their own.
function gardenShade(f){const h=hourNow(),[tone]=light(h),key=tone+f.style+f.W+'x'+f.H;if(key===office.glow)return;office.glow=key
 const g=office.dark.getContext('2d');g.setTransform(1,0,0,1,0,f.T);g.globalCompositeOperation='source-over';box(g,'#ffffff',0,-f.T,f.W,f.T+22);box(g,tone,0,22,f.W,f.H-22);box(g,tone,0,-f.T,60,f.T+22)
 if(h<6.8||h>=17.6){g.globalCompositeOperation='lighten';glow(g,tone,30,40,30,'#ffe0b0');glow(g,tone,50,24,20,'#ffe0b0');for(const e of f.pieces)if(GLOWS[e.kind])glow(g,tone,e.x,e.y-(e.kind==='cerezo'?28:12),e.kind==='cerezo'?24:34,GLOWS[e.kind]);g.globalCompositeOperation='source-over'}}
// Over the light: fireflies by night, and the weather, which out here falls everywhere.
function gardenAir(g,f,n){const h=hourNow()
 if((h<6||h>=18.8)&&!SNOW&&!RAIN)for(let i=0;i<9;i++){if(((n>>2)+i*5)%9<3)continue;const x=Math.round((luck(i,3)*f.W+Math.sin(n/23+i)*14+f.W)%f.W),y=Math.round(62+luck(i,5)*(f.use-74)+Math.sin(n/17+i*2)*6);g.globalAlpha=.35;box(g,'#fff6a0',x-1,y-1,3,3);g.globalAlpha=1;box(g,'#fff6a0',x,y,1,1)}
 if((SNOW||RAIN)&&!spacey()){const span=f.H+f.T;for(let i=0;i<(SNOW?Math.round(f.W/4):Math.round(f.W/3.4));i++){const x=Math.floor(luck(i,1)*f.W+(SNOW?Math.sin(n/14+i)*3:0)),y=Math.floor((luck(i,2)*span+n*(SNOW?(i%3?.45:.75):3.4))%span)-f.T;if(SNOW)box(g,'#ffffff',x,y,1,1);else box(g,'#b5d3ee',x,y,1,3)}}}
function gardenFrame(){const g=$('canvas').getContext('2d'),minute=new Date().getMinutes(),n=calm.matches?0:office.step;let f=garden.floor
 if(f.style!==deco.jardin)f=garden.floor=makeGarden(f.W,f.use,f.T,f.H-f.use)
 if(minute!==office.minute){office.minute=minute;settle();drawGardenBack(office.room.getContext('2d'),f)}
 if(!garden.pets||office.step%24===0)herd(f);const me=garden.me??={x:30,y:57,left:false,step:0,near:null};stepMe(me,(x,y)=>fenced(f,x,y));walkPets(f)
 const far=(x,y)=>Math.hypot(me.x-x,(me.y-y)*.9),house=f.pieces.at(-1),close=[{d:far(30,52),kind:'door',text:L('Volver a la oficina','Back to the office')},{d:far(house.x-8,house.y+2),kind:'games',text:L('Jugar con las mascotas','Play with the pets')}]
 for(const p of garden.pets)close.push({d:far(p.x,p.y)+4,kind:'pet',p,text:L('Acariciar: ','Pet: ')+petName(p.v)});const best=close.sort((a,b)=>a.d-b.d)[0];me.near=best.d<24?best:null
 g.setTransform(1,0,0,1,0,f.T);g.drawImage(office.room,0,-f.T)
 const things=f.pieces.map(e=>({y:e.y,draw:()=>drawPiece(g,e,n)}));for(const p of garden.pets)things.push({y:p.y,draw:()=>drawGardenPet(g,p,n)});things.push({y:me.y,draw:()=>drawMe(g,me)})
 things.sort((a,b)=>a.y-b.y).forEach(t=>t.draw())
 gardenShade(f);g.globalCompositeOperation='multiply';g.drawImage(office.dark,0,-f.T);g.globalCompositeOperation='source-over';gardenAir(g,f,n);placeMe(me,f)}
function gardenAct(){const n=garden.me?.near;if(!n)return;if(n.kind==='door')goGarden(false);else if(n.kind==='games')openArcade(null,'jardin');else pat(n.p)}
function gardenAt(e){const f=garden.floor;if(!f)return null;const r=$('canvas').getBoundingClientRect(),x=(e.clientX-r.left)/office.k,y=(e.clientY-r.top)/office.k-f.T,house=f.pieces.at(-1)
 const p=garden.pets?.find(p=>Math.abs(p.x-x)<=7&&Math.abs(p.y-4-y)<=7);if(p)return{kind:'pet',p}
 if(Math.abs(x-30)<=9&&y>=15&&y<=48)return{kind:'door'};if(Math.abs(x-house.x+4)<=24&&y>=house.y-26&&y<=house.y+2)return{kind:'games'};return null}
function gardenClick(e){const t=gardenAt(e);if(!t)return;if(t.kind==='door')goGarden(false);else if(t.kind==='games')openArcade(null,'jardin');else pat(t.p)}
// In the office's wall: a door with the garden behind its glass.
function drawGardenDoor(g,x){box(g,'#6e4f36',x-7,18,14,28);box(g,'#8a6340',x-6,19,12,27);box(g,'#bfe3f8',x-4,21,8,9);box(g,'#57ab6d',x-4,26,8,4);box(g,'#3f8a55',x-2,24,2,3);box(g,'#f08bd0',x+1,25,1,1);box(g,'#ffd34d',x+3,34,2,2);box(g,'#5d4029',x-7,45,14,1)
 box(g,'#3f8a55',x-1,12,3,3);box(g,'#57ab6d',x,13,1,1)}
function onDoor(e){if(!office.floor)return false;const r=$('canvas').getBoundingClientRect(),x=(e.clientX-r.left)/office.k,y=(e.clientY-r.top)/office.k-office.floor.T;return Math.abs(x-office.floor.door)<=8&&y>=17&&y<=47}
// The garden of a style, small, for the menu.
function gardenPeek(style){const kept=deco.jardin,{pets,me}=garden;deco.jardin=style;const f=makeGarden(300,204,0,0),c=board(300,204),g=c.getContext('2d');drawGardenBack(g,f);f.pieces.forEach(e=>drawPiece(g,e,0))
 g.globalCompositeOperation='multiply';box(g,mix(light(hourNow())[0],'#ffffff',.45),0,22,300,182);g.globalCompositeOperation='source-over';deco.jardin=kept;Object.assign(garden,{pets,me});office.minute=-1;office.glow='';c.className='mapimg';return c}

// The garden's games, at the pets' house. They use the arcade's screen; the pet is the one last patted, else the
// office's own. The sky is the hour's, as outside.
const friend=()=>garden.friend??(PETS[deco.mascota]&&!lockOf('mascota',deco.mascota)?deco.mascota:'gato')
function bigPet(g,v,x,y,n,moving,left,s){const rows=petRows(PETS[v][1],n,moving);g.imageSmoothingEnabled=false;g.drawImage(petSprite(v,rows,left),Math.round(x-5*s),Math.round(y-rows.length*s),10*s,rows.length*s)}
const paintS=(g,rows,x,y,c,s)=>rows.forEach((r,j)=>[...r].forEach((q,i)=>{if(q!=='.')box(g,q==='b'?c:FLAT[q],x+i*s,y+j*s,s,s)}))
function gameSky(g,to){const[,top,foot]=spacey()?[0,'#05060f','#1d1640']:light(hourNow());for(let y=0;y<to;y+=4)box(g,mix(top,foot,y/to),0,y,AW,4)}
const TREATS=[['ww...ww','.wwwww.','ww...ww'],['.ooo.','oeooo','oooeo','.ooo.'],['.iii..i','iieiiii','.iii..i'],['..g..','.bbb.','bebeb','bbbbb','.beb.','..b..']]
const PEN={x:42,y:22,w:60,h:40},PENWALLS=[[42,22,60,2],[42,22,2,40],[100,22,2,40],[42,60,18,2],[84,60,18,2]]
const walled=(x,y,r=3)=>x<4||x>AW-4||y<14||y>AH-4||PENWALLS.some(([a,b,w,h])=>x>a-r&&x<a+w+r&&y>b-r&&y<b+h+r)
const herdRound=({round,score})=>{const kinds=Object.keys(PETS).filter(v=>!lockOf('mascota',v)),k=Math.min(9,2+round);return{round,score,time:(25+k*5)*30,next:0,boom:[],me:{x:72,y:176,left:false,step:0},
 pets:Array.from({length:k},(_,i)=>({v:kinds[Math.floor(Math.random()*kinds.length)],x:rnd(12,AW-12),y:rnd(96,160),vx:0,vy:0,left:false,moving:false,in:false,spot:[PEN.x+9+(i%5)*10,PEN.y+14+Math.floor(i/5)*14]}))}}
const OBST=[{w:10,h:12,c:'#b0603f'},{w:14,h:17,c:'#2f6b42'},{w:22,h:3,c:'#4f8fb5'}]
Object.assign(GAMES,{
 golosinas:{name:GNAME.golosinas,icon:'hueso',where:'jardin',help:L('← → mover · atrapa las golosinas, esquiva las piñas','← → move · catch the treats, dodge the pine cones'),
  start:()=>({x:AW/2,v:friend(),items:[],t:0,score:0,lives:3,hurt:0,left:false,moving:false,boom:[]}),
  step(s,i){s.t++;const dx=(i.held.has('right')?1:0)-(i.held.has('left')?1:0);s.x=Math.max(10,Math.min(AW-10,s.x+dx*2.6));if(dx)s.left=dx<0;s.moving=dx!==0;if(s.hurt)s.hurt--
   if(s.t%Math.max(13,38-Math.floor(s.score/2))===0)s.items.push({x:rnd(8,AW-8),y:-8,bad:Math.random()<Math.min(.4,.15+s.score/150),v:rnd(1,1.6)+s.score/50,k:Math.floor(rnd(0,3))})
   for(const o of s.items){o.y+=o.v;if(o.y>150&&o.y<172&&Math.abs(o.x-s.x)<12){o.done=true;if(!o.bad){s.score++;burst(s,o.x,o.y,'#ffd34d')}else if(!s.hurt){s.hurt=30;burst(s,o.x,o.y,'#8a6541');if(--s.lives<=0)s.over=true}}}
   s.items=s.items.filter(o=>!o.done&&o.y<AH);fade(s)},
  draw(g,s,n){gameSky(g,168);for(let x=0;x<AW;x+=2)box(g,'#4b8058',x,150+Math.round(Math.sin(x/19)*5+Math.sin(x/7)*2),2,20);box(g,'#5b9650',0,168,AW,24);box(g,'#7bb365',0,168,AW,2)
   for(const o of s.items)paintS(g,TREATS[o.bad?3:o.k],Math.round(o.x)-6,Math.round(o.y)-4,'#8a6541',2)
   if(!(s.hurt&&(n>>1)%2))bigPet(g,s.v,s.x,172,n,s.moving,s.left,2);sparks(g,s);for(let i=0;i<s.lives;i++)paint(g,['r.r','rrr','.r.'],5+i*5,6,'#fff');digits(g,s.score,null,6,'#ffffff',1)}},
 rebano:{name:GNAME.rebano,icon:'rebano',where:'jardin',help:L('Flechas: caminar · huyen de ti: llévalas al corral','Arrows: walk · they run from you: lead them into the pen'),
  start:()=>herdRound({round:1,score:0}),
  step(s,i){if(s.next){if(--s.next===0)Object.assign(s,herdRound({round:s.round+1,score:s.score}));return}if(--s.time<=0){s.over=true;return}
   const dx=(i.held.has('right')?1:0)-(i.held.has('left')?1:0),dy=(i.held.has('down')?1:0)-(i.held.has('up')?1:0),me=s.me
   if(dx||dy){const v=dx&&dy?1.3:1.8;if(!walled(me.x+dx*v,me.y,2))me.x+=dx*v;if(!walled(me.x,me.y+dy*v,2))me.y+=dy*v;if(dx)me.left=dx<0;me.step++}else me.step=0
   for(const p of s.pets){if(p.in){const ax=p.spot[0]-p.x,ay=p.spot[1]-p.y,d=Math.hypot(ax,ay);p.moving=d>1;if(d>1){p.x+=ax/d*.7;p.y+=ay/d*.7;p.left=ax<0}continue}
    const ex=p.x-me.x,ey=p.y-me.y,d=Math.hypot(ex,ey)||1;if(d<36){p.vx+=ex/d*.32;p.vy+=ey/d*.32}else if(Math.random()<.04){p.vx+=rnd(-.7,.7);p.vy+=rnd(-.7,.7)}
    p.vx*=.9;p.vy*=.9;const sp=Math.hypot(p.vx,p.vy);if(sp>1.6){p.vx*=1.6/sp;p.vy*=1.6/sp}
    const nx=p.x+p.vx,ny=p.y+p.vy;if(!walled(nx,ny)){p.x=nx;p.y=ny}else if(!walled(nx,p.y)){p.x=nx;p.vy*=-.6}else if(!walled(p.x,ny)){p.y=ny;p.vx*=-.6}else{p.vx*=-.6;p.vy*=-.6}
    p.moving=sp>.25;if(Math.abs(p.vx)>.1)p.left=p.vx<0
    if(p.x>PEN.x+3&&p.x<PEN.x+PEN.w-3&&p.y>PEN.y+4&&p.y<PEN.y+PEN.h-5){p.in=true;s.score++;burst(s,p.x,p.y-4,'#ffd34d')}}
   if(s.pets.every(p=>p.in))s.next=50;fade(s)},
  draw(g,s,n){for(let x=0;x<AW;x+=12)box(g,(x/12)%2?'#5b9650':'#64a058',x,0,12,AH);for(let i=0;i<40;i++)box(g,'#4b8058',Math.floor(luck(i,1)*AW),Math.floor(luck(1,i)*AH),1,2)
   box(g,'#7bb365',PEN.x,PEN.y,PEN.w,PEN.h);for(const[a,b,w,h]of PENWALLS){box(g,'#8a6340',a,b,w,h);for(let q=0;q<Math.max(w,h);q+=6)box(g,'#5d4029',w>h?a+q:a,w>h?b-1:b+q,2,3)}box(g,'#ffd34d',PEN.x+18,PEN.y+PEN.h-1,1,1);box(g,'#ffd34d',PEN.x+42,PEN.y+PEN.h-1,1,1)
   const all=[...s.pets.map(p=>({y:p.y,draw:()=>{box(g,'#0003',Math.round(p.x)-4,Math.round(p.y)-1,8,2);bigPet(g,p.v,p.x,p.y,n,p.moving,p.left,1)}})),{y:s.me.y,draw:()=>drawMe(g,s.me)}];all.sort((a,b)=>a.y-b.y).forEach(t=>t.draw())
   sparks(g,s);const full=(25+Math.min(9,2+s.round)*5)*30;box(g,'#0b0912',4,4,AW-8,4);box(g,s.time<300&&(n>>2)%2?'#e0544a':'#ffd34d',5,5,Math.round((AW-10)*s.time/full),2);digits(g,s.score,null,12,'#ffffff',1)
   if(s.next)digits(g,s.round+1,null,AH/2-8,'#ffd34d',3)}},
 saltos:{name:GNAME.saltos,icon:'salto',where:'jardin',help:L('Espacio o ↑: saltar','Space or ↑: jump'),
  start:()=>({v:friend(),y:0,vy:0,t:0,score:0,obs:[],gap:50,speed:2.2,boom:[]}),
  step(s,i){s.t++;s.speed=Math.min(5,2.2+s.score/14);if((i.press.includes('fire')||i.press.includes('up'))&&s.y===0)s.vy=-4.6
   if(s.y<0||s.vy<0){s.vy+=.26;s.y=Math.min(0,s.y+s.vy);if(s.y===0)s.vy=0}
   if(--s.gap<=0){s.obs.push({x:AW+8,...OBST[Math.floor(rnd(0,s.score<4?2:3))]});s.gap=Math.round(rnd(95,175)/s.speed)}
   const rows=petRows(PETS[s.v][1],0,true).length*2,me={x:24,y:164+s.y-rows+3,w:14,h:rows-3}
   for(const o of s.obs){o.x-=s.speed;if(!o.past&&o.x+o.w<24){o.past=true;s.score++}if(hit(me,{x:o.x+1,y:164-o.h,w:o.w-2,h:o.h})){s.over=true;burst(s,30,164-rows/2,'#ffd34d')}}
   s.obs=s.obs.filter(o=>o.x>-30);fade(s)},
  draw(g,s,n){gameSky(g,164);for(let x=0;x<AW;x+=2){const q=x+s.t*.4;box(g,'#4b8058',x,138+Math.round(Math.sin(q/23)*7+Math.sin(q/9)*2),2,30)}box(g,'#5b9650',0,164,AW,28);box(g,'#7bb365',0,164,AW,2)
   for(let i=0;i<10;i++){const x=Math.round(((i*37-s.t*s.speed)%AW+AW)%AW);box(g,'#3f7a42',x,170+(i*7)%16,1,3)}
   for(const o of s.obs){const x=Math.round(o.x),t=164-o.h;if(o.h===3){box(g,o.c,x,t,o.w,o.h);box(g,'#8fc7ea',x+3,t,6,1)}else if(o.w===10){box(g,o.c,x,t+4,o.w,o.h-4);box(g,'#c9764f',x-1,t+3,o.w+2,2);box(g,'#3f8a55',x+3,t,2,4);box(g,'#e0544a',x+2,t-2,4,3)}else{box(g,o.c,x,t,o.w,o.h);box(g,'#3f8a55',x,t,o.w,3)}}
   bigPet(g,s.v,31,164+Math.round(s.y),n,s.y===0,false,2);sparks(g,s);digits(g,s.score,null,8,'#ffffff',1)}}})
