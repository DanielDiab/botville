// The mailbox on the office's table: what is new in the page, and a guide to all of it. Each entry can be tried
// from here. What was last read is kept in this browser; until then the table shows a «!».
const NEWS=[
 {id:'buscar',at:'2026-12-24',icon:'lupa',title:L('Buscar en todas las conversaciones','Search every conversation'),
  items:[L('La lupa busca un texto en todas tus conversaciones de Claude Code, también las cerradas, y puedes filtrar por proyecto y por fechas.','The magnifier searches a text in all your Claude Code conversations, closed ones too, and you can filter by project and dates.'),
   L('Lee las transcripciones por partes, así que una de 2 GB no se carga entera. Una conversación cerrada se puede reabrir desde el resultado.','It reads the transcripts in parts, so a 2 GB one is never loaded whole. A closed conversation can be reopened from its result.')],
  act:[L('Buscar','Search'),()=>openSearch()]},
 {id:'resumen',at:'2026-12-24',icon:'correo',title:L('Mientras no estabas','While you were away'),
  items:[L('Si vuelves a la página después de un rato (15 minutos o más), te recibe un resumen: quién terminó y qué archivos cambió, qué falló, quién te espera y qué falta revisar.','If you come back to the page after a while (15 minutes or more), a summary greets you: who finished and which files it changed, what failed, who waits for you and what is left to review.'),
   L('«Qué falló» junta las herramientas que terminaron con error, el CI en rojo y los choques entre ramas. También lo abres desde la bitácora.','«What failed» gathers tools that ended in an error, red CI and clashes between branches. You can also open it from the log.')],
  act:[L('Ver la bitácora','See the log'),()=>openPanel('bitacora')]},
 {id:'ci',at:'2026-12-24',icon:'bicho',title:L('El error del CI, para su agente','The CI error, for its agent'),
  items:[L('Si fallan las pruebas del PR de un agente, la pestaña Repo te deja ver el error: el final del log de cada job que falló en GitHub Actions.','If the tests of an agent\'s PR fail, the Repo tab lets you see the error: the end of the log of each job that failed in GitHub Actions.'),
   L('«Mandárselo» le envía el error al agente que trabaja en esa rama, como un mensaje tuyo. El Radar también avisa del CI en rojo.','«Send it» sends the error to the agent working on that branch, as a message from you. The Radar also tells you about a red CI.')],
  act:[L('Abrir Repo','Open Repo'),()=>openPanel('repo')]},
 {id:'choques',at:'2026-12-24',icon:'choque',title:L('Choques entre ramas','Clashes between branches'),
  items:[L('Si dos agentes del mismo repositorio tocan los mismos archivos en ramas distintas, el Radar te avisa antes de que llegues al merge.','If two agents of one repository touch the same files on different branches, the Radar warns you before you reach the merge.'),
   L('Cuando ambas ramas ya tienen commits, git prueba la unión en memoria y te dice en qué archivos chocarían.','When both branches already hold commits, git tries the merge in memory and tells you which files would conflict.'),
   L('Está en el Radar, en la bitácora y en la pestaña Repo.','It is in the Radar, the log and the Repo tab.')],
  act:[L('Abrir el Radar','Open the Radar'),()=>openPanel('radar')]},
 {id:'cadena',at:'2026-12-24',icon:'misiones',title:L('Misiones encadenadas','Chained missions'),
  items:[L('Al escribir una misión, «Después de» la pone a esperar a otra. Cuando des la anterior por hecha, se entrega sola al mismo agente o a cualquiera libre.','When writing a mission, «After» makes it wait for another. Once you mark the one before as done, it is handed over by itself to the same agent or to any free one.'),
   L('«Agentes a la vez» limita cuántos tienen una misión al mismo tiempo, y «Pausar todo» detiene las entregas hasta que reanudes. Funciona con la página abierta.','«Agents at a time» limits how many hold a mission at once, and «Pause all» stops the handing over until you resume. It works with the page open.')],
  act:[L('Ver las misiones','See the missions'),()=>openPanel('misiones')]},
 {id:'copias',at:'2026-12-24',icon:'rama',title:L('Cada agente en su propia copia','Each agent in its own copy'),
  items:[L('Al crear un agente puedes darle su propia copia del repositorio: un git worktree con su rama, en una carpeta junto al repositorio. Dos agentes ya no se pisan.','When you create an agent you can give it its own copy of the repository: a git worktree with its branch, in a folder beside the repository. Two agents no longer step on each other.'),
   L('Al cerrarlo, o desde la pestaña Repo, puedes borrar su copia. Solo se borra si no tiene cambios sin guardar ni nadie trabajando, y siempre te lo pregunta antes. Su rama se queda con sus commits.','When you close it, or from the Repo tab, you can remove its copy. It is only removed with no uncommitted changes and nobody working in it, and it always asks you first. Its branch stays with its commits.')],
  act:[L('Crear un agente','Create an agent'),()=>hireOne()]},
 {id:'revisar',at:'2026-12-24',icon:'rama',title:L('Revisar el trabajo de un agente','Review an agent\'s work'),
  items:[L('«Revisar cambios» muestra su diff archivo por archivo: los commits de su rama y lo que aún no ha guardado, contra la rama de la que salió.','«Review changes» shows its diff file by file: the commits of its branch and what it has not committed yet, against the branch it came from.'),
   L('Pulsa el número de una línea para comentarla. Todos tus comentarios le llegan juntos al agente, como un mensaje tuyo.','Press a line number to comment on it. All your comments reach the agent together, as a message from you.'),
   L('Está en su conversación, en su ficha y en las misiones por revisar.','It is in its conversation, its card and the missions to review.')],
  act:[L('Ver las misiones','See the missions'),()=>openPanel('misiones')]},
 {id:'pide',at:'2026-12-24',icon:'alerta',title:L('Qué te pide cada agente','What each agent asks for'),
  items:[L('Cuando un agente espera, ves su pregunta con las opciones, o el comando o archivo exactos. Está en el Radar, en su ficha, en la barra y en el aviso.','While an agent waits you see its question with the options, or the exact command or file. It is in the Radar, its card, the bar and the notification.'),
   L('Se resalta lo que puede borrar, un push --force y lo que escribe fuera del proyecto. Que no haya marca no significa que sea seguro.','Whatever may delete, a push --force and anything written outside the project stands out. No mark does not mean it is safe.'),
   L('Avisos de macOS aunque la página esté cerrada. Toca uno para ir a la sesión. Se apagan en las opciones del mod.','macOS notifications with the page closed too. Click one to go to the session. Turn them off in the mod\'s options.')],
  act:[L('Abrir el Radar','Open the Radar'),()=>openPanel('radar')]},
 {id:'jardin',at:'2026-12-23',icon:'jardin',title:L('El jardín de las mascotas','The pets\' garden'),
  items:[L('La puerta de la pared lleva al jardín, donde pasean libres todas las mascotas que has desbloqueado. Acaricia una y te sigue un rato.','The door in the wall leads to the garden, where every pet you have unlocked walks free. Pat one and it follows you for a while.'),
   L('En su casita hay 3 juegos para jugar con ellas: Golosinas, Rebaño y Saltos.','Their house holds 3 games to play with them: Treats, Herding and Hops.'),
   L('8 mascotas nuevas para ganar: conejo, hámster, pato, zorro, rana, ajolote, búho y panda.','8 new pets to win: rabbit, hamster, duck, fox, frog, axolotl, owl and panda.'),
   L('Cuatro estilos en Decorar → Jardín: clásico, japonés con sakuras, europeo y tropical. La vista, la hora y el clima son los de la oficina.','Four styles in Decorate → Garden: classic, Japanese with sakuras, European and tropical. The view, the time and the weather are the office\'s.')],
  act:[L('Ir al jardín','Go to the garden'),()=>goGarden(true)]},
 {id:'lienzo',at:'2026-12-23',icon:'lapiz',title:L('Pinta los escritorios','Paint the desks'),
  items:[L('Con el lápiz, junto al pincel, eliges el escritorio de un agente y pintas la decoración de su derecha, con pincel, borrador, cubo y 16 colores.','With the pencil, next to the brush, you pick an agent\'s desk and paint the decoration on its right, with a brush, an eraser, a bucket and 16 colours.')],
  act:[L('Pintar un escritorio','Paint a desk'),()=>pickDesk(true)]},
 {id:'repo',at:'2026-12-23',icon:'rama',title:L('El repositorio, de un vistazo','The repository at a glance'),
  items:[L('Junto a Stats, la pestaña Repo muestra la rama de cada agente, sus cambios sin commit, si está al día con su remoto y su pull request con el estado del CI.','Next to Stats, the Repo tab shows each agent\'s branch, its uncommitted changes, whether it is up to date with its remote and its pull request with its CI.'),L('Y con «Ver árbol de ramas» se abre el grafo de commits y ramas, como Git Graph.','And «See the branch tree» opens the graph of commits and branches, like Git Graph.')],
  act:[L('Ver el repositorio','See the repository'),()=>openPanel('repo')]},
 {id:'stats',at:'2026-12-23',icon:'stats',title:L('Tus stats de Claude Code','Your Claude Code stats'),
  items:[L('Junto al trofeo hay una pestaña nueva con lo mismo que /stats: tokens totales, modelo favorito, sesiones, rachas, días activos, hora pico y un mapa de actividad.','Next to the trophy there is a new tab with what /stats tells: total tokens, favourite model, sessions, streaks, active days, peak hour and an activity map.')],
  act:[L('Ver mis stats','See my stats'),()=>openPanel('stats')]},
 {id:'pisos',at:'2026-12-23',icon:'ascensor',title:L('Un piso por repositorio','A floor for each repository'),
  items:[L('Arriba, al centro de la oficina, eliges qué repositorio ver: todos, o solo los agentes que viven en uno. Cambiar de piso se hace en ascensor.','At the top of the office, in the middle, you choose which repository to see: all of them, or only the agents living in one. Changing floors takes the lift.')]},
 {id:'pizzeria',at:'2026-12-22',icon:'luna',title:L('Pizzería nocturna','Night pizzeria'),
  items:[L('Un mapa nuevo: una pizzería con su escenario, sus mascotas robot y una mesa de vigilancia que solo existe ahí. Dicen que de noche se oyen pasos.','A new map: a pizzeria with its stage, its robot mascots and a security desk found nowhere else. They say there are footsteps at night.'),
   L('La Oficina estrena fotocopiadora y dispensador de agua.','The Office gets a copier and a water cooler.')],
  act:[L('Ir a la pizzería','Go to the pizzeria'),()=>decorate({mapa:'pizzeria'})]},
 {id:'muebles',at:'2026-12-22',icon:'arcade',title:L('El arcade y el buzón, en todos los mapas','The arcade and the mailbox, in every map'),
  items:[L('Las máquinas y la mesa del buzón están ahora en cada mapa; los muebles propios de cada uno se movieron hacia las paredes.','The machines and the mailbox table are now in every map; each map\'s own furniture moved towards the walls.')]},
 {id:'tablero',at:'2026-12-22',icon:'tablero',title:L('Tablero de notas','Notes board'),
  items:[L('El tablero de la pared de la oficina se abre con un clic o con E: pon notas de colores, escríbelas, muévelas y quítalas.','The board on the office wall opens with a click or E: pin coloured notes, write on them, move them and take them off.')],
  act:[L('Abrir el tablero','Open the board'),()=>openNotes()]},
 {id:'buzon',at:'2026-12-22',icon:'correo',title:L('Buzón, ficha ampliable y firma','Mailbox, wider card and signature'),
  items:[L('Este buzón: las novedades de la página y una guía de todo lo que se puede hacer.','This mailbox: what is new in the page and a guide to everything it does.'),
   L('El cuadro de la ficha de un agente se amplía arrastrando su borde izquierdo; doble clic para alternar.','An agent card\'s box widens by dragging its left edge; double click to switch.'),
   L('La firma de la oficina lleva a sus dos autores.','The office signature links to both of its authors.')]},
 {id:'premios',at:'2026-12-22',icon:'logros',title:L('Logros y premios del arcade','Arcade feats and prizes'),
  items:[L('18 logros nuevos. Casi todos desbloquean algo: mascotas, gorros, ropa, vistas, paredes, pisos, alfombras y un mapa.','18 new feats. Nearly all unlock something: pets, hats, clothes, views, walls, floors, rugs and a map.'),
   L('Lo bloqueado se ve en Decorar y en Ropa, con lo que pide.','What is locked shows in Decorate and Clothes, with what it asks for.')],
  act:[L('Ver los logros','See the feats'),()=>openPanel('logros')]},
 {id:'arcade',at:'2026-12-22',icon:'arcade',title:L('Arcade: 7 juegos','Arcade: 7 games'),
  items:[L('Las máquinas de la oficina se juegan: Hélice, Serpiente, Caza de bugs, Rompemuros, Cruce, Bloques y Laberinto.','The office machines can be played: Propeller, Snake, Bug Hunt, Brick Breaker, Crossing, Blocks and Maze.'),
   L('Cada juego guarda su récord.','Each game keeps its record.')],
  act:[L('Jugar','Play'),()=>openArcade()]},
 {id:'botville',at:'2026-12-22',icon:'lista',title:L('/botville','/botville'),
  items:[L('La página también se abre escribiendo /botville en una sesión, además de /agentes.','The page also opens with /botville in a session, besides /agentes.')]},
 {id:'idiomas',at:'2026-12-22',icon:'bandera',title:L('Inglés y español','English and Spanish'),
  items:[L('Toda la página en los dos idiomas; el cambio está arriba a la derecha.','The whole page in both languages; the switch is at the top right.'),
   L('La oficina cabe también en ventanas pequeñas.','The office also fits small windows.')]},
 {id:'inicio',at:'2026-12-22',icon:'estrella',title:L('Botville','Botville'),
  items:[L('Tus sesiones de Claude Code en una oficina en pixel art: ver, escribir, crear, parar y cerrar agentes desde una sola página.','Your Claude Code sessions in a pixel-art office: see, message, create, stop and close agents from one page.')]}]
// Everything the page does, with how to get there.
const GUIDE=[
 ['todos',L('Los agentes','The agents'),L('Los que trabajan se sientan en su escritorio, los libres pasean y los que te necesitan levantan un «!». Los que llevan horas libres se duermen.','Those working sit at their desk, free ones wander and those who need you raise a «!». Those free for hours fall asleep.')],
 ['correo',L('Hablar con un agente','Talking to an agent'),L('Acércate y pulsa E, haz clic en él o pulsa su número. Su ficha tiene la charla, su estado y su ropa.','Walk up and press E, click it or press its number. Its card has the chat, its state and its clothes.'),'E · 1–9',()=>data.agents[0]&&pick(data.agents[0].id)],
 ['enviar',L('La barra de mando','The command bar'),L('Elige a quién, escribe y pulsa Enter. Si está ocupado, el mensaje espera en su cola. ＋ crea un agente con la tarea que escribas; los dos robots escriben a todos los libres.','Pick who, write and press Enter. If busy, the message waits in its queue. ＋ creates an agent with the task you write; the two robots write to everyone free.'),'Enter · N',()=>field.focus()],
 ['tablero',L('Tablero de notas','Notes board'),L('El tablero de la pared: notas de colores que escribes, mueves por su borde de arriba y quitas con su ×.','The wall board: coloured notes you write, move by their top edge and take off with their ×.'),'E',()=>openNotes()],
 ['misiones',L('Misiones','Missions'),L('Un tablero de tareas para repartir, de pendiente a revisada. Una misión puede esperar a otra y entregarse sola; con un límite de agentes a la vez y una pausa.','A board of tasks to hand out, from pending to reviewed. A mission can wait for another and be handed over by itself; with a limit of agents at a time and a pause.'),'M',()=>openPanel('misiones')],
 ['radar',L('Radar','Radar'),L('Quién te espera y qué pide, quién se queda sin contexto, quién parece atascado, quiénes comparten carpeta y qué ramas tocan los mismos archivos.','Who is waiting for you and what it asks for, who is running out of context, who seems stuck, who shares a folder and which branches touch the same files.'),'R',()=>openPanel('radar')],
 ['bitacora',L('Bitácora','Log'),L('Lo que pasa en la oficina: quién termina, quién te necesita, quién sube de nivel.','What happens at the office: who finishes, who needs you, who levels up.'),'B',()=>openPanel('bitacora')],
 ['logros',L('Logros','Feats'),L('Metas de la oficina y del arcade; muchas desbloquean premios.','Goals for the office and the arcade; many unlock prizes.'),'',()=>openPanel('logros')],
 ['decorar',L('Decorar','Decorate'),L('Mapas, ambientes, vista, hora, clima, paredes, piso, alfombra, fiestas, mascota y tu propio personaje.','Maps, moods, view, time, weather, walls, floor, rug, parties, pet and your own character.'),'',()=>openPanel('decorar')],
 ['camisa',L('Ropa de los robots','Robot clothes'),L('En la ficha de cada agente: sombrero, ropa, cara, algo en la mano, color y un apodo.','In each agent\'s card: hat, clothes, face, something in hand, colour and a nickname.')],
 ['arcade',L('Arcade','Arcade'),L('Las máquinas de la oficina tienen 7 juegos; sus récords ganan logros y premios.','The office machines hold 7 games; their records win feats and prizes.'),'E',()=>openArcade()],
 ['pata',L('Jardín','Garden'),L('Por la puerta de la pared: todas tus mascotas desbloqueadas pasean ahí. Acaricia una y te sigue; en su casita hay 3 juegos que ganan más mascotas.','Through the door in the wall: all your unlocked pets walk there. Pat one and it follows you; their house holds 3 games that win more pets.'),'E',()=>goGarden(true)],
 ['avisos',L('Avisos','Alerts'),L('macOS te avisa cuando un agente te necesita o termina, aunque la página esté cerrada; se apaga en las opciones del mod. Los de la página, con sonido, se encienden en la barra lateral y no se repiten.','macOS tells you when an agent needs you or finishes, with the page closed too; turn it off in the mod\'s options. The page\'s own alerts, with a sound, are turned on in the sidebar, and nothing is told twice.')],
 ['rama',L('Revisar cambios','Review changes'),L('El diff de un agente archivo por archivo. Comenta líneas y envíale los comentarios en un mensaje. Está en su conversación, su ficha y las misiones por revisar.','An agent\'s diff file by file. Comment on lines and send it the comments in one message. It is in its conversation, its card and the missions to review.')],
 ['rama',L('Copias de los agentes','Agents\' copies'),L('Al crear un agente, «Darle su propia copia» lo pone en un git worktree con su rama. La copia se borra al cerrarlo o desde Repo, solo si todo está guardado y tras preguntarte.','When creating an agent, «Give it its own copy» puts it in a git worktree with its branch. The copy is removed when you close it or from Repo, only if everything is committed and after asking you.')],
 ['lupa',L('Buscar','Search'),L('En todas las conversaciones, también las cerradas, por texto, proyecto y fecha. Busca en lo que escribieron tú, los agentes y otras sesiones.','In every conversation, closed ones too, by text, project and date. It searches what you, the agents and other sessions wrote.'),'',()=>openSearch()],
 ['candado',L('Privacidad','Privacy'),L('La pestaña Repo consulta GitHub con gh para ver el pull request y el CI de cada rama. Lo que pide un agente se apunta en la carpeta del mod y se borra al acabar su turno. Todo lo demás se queda en tu equipo.','The Repo tab asks GitHub, through gh, for each branch\'s pull request and CI. What an agent asks for is noted in the mod\'s folder and deleted when its turn ends. Everything else stays on your computer.')],
 ['lista',L('Atajos','Shortcuts'),L('WASD caminar · E usar lo que está cerca · Enter escribir · M misiones · R radar · B bitácora · N nuevo agente · 1–9 elegir agente · Esc cerrar.','WASD walk · E use what is near · Enter write · M missions · R radar · B log · N new agent · 1–9 pick an agent · Esc close.')]]
const mail={on:false,tab:'novedades'},readMail=()=>stored('buzon',null)
const unreadMail=()=>{const at=NEWS.findIndex(n=>n.id===readMail());return at<0?NEWS.length:at}
function onMail(e){if(!office.floor)return false;const r=$('canvas').getBoundingClientRect(),x=(e.clientX-r.left)/office.k,y=(e.clientY-r.top)/office.k-office.floor.T;return office.floor.extras.some(m=>m.kind==='mesa'&&Math.abs(m.x-x)<=22&&y>=m.y-24&&y<=m.y+1)}
// An envelope on the table, and over it a «!» that bobs while something is unread.
function drawEnvelope(g,x,y){box(g,'#f4f2ec',x-15,y-15,9,6);box(g,'#c9c2b4',x-14,y-14,1,1);box(g,'#c9c2b4',x-13,y-13,1,1);box(g,'#c9c2b4',x-12,y-12,3,1);box(g,'#c9c2b4',x-9,y-13,1,1);box(g,'#c9c2b4',x-8,y-14,1,1)
 if(!unreadMail())return;const up=calm.matches?0:(office.step>>3)%2;box(g,'#17151c',x-14,y-26-up,7,9);box(g,'#e0544a',x-13,y-26-up,5,9);box(g,'#e0544a',x-14,y-25-up,7,7);box(g,'#ffffff',x-11,y-24-up,1,4);box(g,'#ffffff',x-11,y-19-up,1,1)}
function openMail(tab){if(office.pick)pick(null);if(panel.on)closePanel();closeArcade();held.clear();mail.on=true;mail.tab=tab??(unreadMail()?'novedades':mail.tab);drawMailbox();$('buzon').hidden=false;$('buzon').querySelector('.tabs [aria-pressed=true]')?.focus()}
function closeMail(){if(!mail.on)return;mail.on=false;$('buzon').hidden=true;$('buzon').replaceChildren();document.activeElement?.blur()}
// Going somewhere from the mailbox closes it first.
const fromMail=f=>()=>{closeMail();f()}
function drawMailbox(){const fresh=unreadMail(),bar=el('div','tabs chips'),x=button('×','x',closeMail),page=el('div','page');x.setAttribute('aria-label',L('Cerrar','Close'))
 tabs(bar,[['novedades',L('Novedades','What\'s new')+(fresh?` · ${fresh}`:'')],['guia',L('Guía','Guide')]],mail.tab,k=>{mail.tab=k;drawMailbox();$('buzon').querySelector('.tabs [aria-pressed=true]')?.focus()})
 if(mail.tab==='novedades'){page.append(...NEWS.map((n,i)=>el('div','quest letter',px(n.icon),el('div','',el('div','head',el('b','',n.title),i<fresh?el('span','new',L('Nuevo','New')):null,el('time','',n.at)),el('ul','',...n.items.map(t=>el('li','',t))),n.act?el('div','acts',button(n.act[0],'warm',fromMail(n.act[1]))):null))));store('buzon',NEWS[0].id)}
 else page.append(...GUIDE.map(([icon,title,text,keys,go])=>el('div','quest letter',px(icon),el('div','',el('div','head',el('b','',title),keys?el('kbd','',keys):null),el('p','',text),go?el('div','acts',button(L('Ir','Go'),'',fromMail(go))):null))))
 $('buzon').replaceChildren(el('div','fr box',el('div','top',el('h2','',L('Buzón','Mailbox')),x),bar,page))}
addEventListener('keydown',e=>{if(mail.on&&e.key==='Escape'){e.preventDefault();closeMail()}})
