# Botville

**Your Claude Code sessions, living in a cozy pixel-art office.** See what each agent is doing, message it, give it a task, stop it or hire a new one, all from one local page. The interface is in Spanish; macOS only for now.

**Tus sesiones de Claude Code, en una oficina en pixel art.** Mira qué hace cada agente, escríbele, dale una tarea, páralo o contrata a otro, todo desde una página en tu propio equipo.

Mod de Claude Code para ver de un vistazo qué hace cada una de tus sesiones locales: su tarea, su avance, su contexto y si te necesita. Tiene un panel junto al chat y una página con las conversaciones y una oficina en pixel art.

![La oficina con agentes de ejemplo](docs/oficina.png)

![El radar y el mapa de cafetería](docs/radar.png)

## Requisitos

- Claude Code 2.1.275 o posterior.
- Python 3 (`python3` en la terminal).
- macOS. No está probado en Windows ni en Linux.
- Para crear agentes, enviarles mensajes, pararlos o ir a su sesión: [Ghostty](https://ghostty.org) (probado con la 1.4) o VS Code con la extensión de Claude Code. La primera vez, macOS pide permiso para controlar Ghostty.

## Instalar

Desde la terminal, con el repositorio de GitHub o con la ruta de esta carpeta:

```bash
claude plugin install agentes --marketplace DanielDiab/botville
```

En la app de escritorio, si está en GitHub: **+** junto al cuadro de texto → Plugins → Add marketplace → `DanielDiab/botville` → Add plugin.

## Usar

1. Escribe `/agentes` en **una** de tus sesiones. Esa sesión lee a las demás; las otras no gastan nada.
2. Se abre el panel. La página está en <http://localhost:4777>.
3. `/agentes` otra vez cierra el panel. La página sigue viva mientras lo esté esa sesión.

## En la oficina

- Pulsa un robot para verlo de cerca: su estado y su vestuario (color, sombrero, ropa, cara, objeto y apodo). Con ← y → pasas al siguiente. La ropa se guarda en el navegador.
- **Tu personaje** camina con WASD o las flechas; `E` usa lo que tiene cerca. `M` misiones, `R` radar, `B` bitácora, `N` nuevo agente, `1`-`9` ver un agente.
- **Barra de mando:** elige un agente, escribe y Enter lo envía. Si está ocupado, espera en su cola (se pierde si cierras la sesión que mantiene la página). Con ＋, lo que escribas crea un agente con esa tarea; con el icono de los dos robots va a todos los libres. Con el cuadro vacío y el agente trabajando, el mismo botón lo para. Compactar, abrir su sesión y cerrarlo están en su pestaña «Estado». Solo en Ghostty: en VS Code el texto queda escrito y Enter lo pulsas tú, o puedes pasar la conversación a Ghostty.
- **Misiones:** se envían igual. Después pasan solas a «En curso» y «Por revisar».
- **Nivel y habilidades** salen de lo que hay en la conversación leída (hasta 40 MB). **Radar**, **Bitácora** y **Logros** se guardan en el navegador; la bitácora solo anota con la página abierta o al volver a abrirla.
- **Ir a la sesión** trae al frente su terminal de Ghostty o su ventana de VS Code. No escribe nada en ella. Con otras terminales el botón no aparece.
- **＋ Nuevo agente**, o un escritorio vacío, abre una sesión en Ghostty o en VS Code. Empieza con la tarea que le des; en VS Code la envías tú.
- **Cerrar agente** termina la sesión; su conversación queda guardada y se puede reabrir. Los que duermen se cierran juntos.
- Señales: `!` te necesita, `✓` acaba de terminar, `Zzz` lleva más de dos horas libre.
- **Decorar la oficina** cambia el mapa (oficina, cafetería, biblioteca, invernadero o nave), la vista, la hora, el clima, las paredes, el piso, la fiesta, los gorros, la mascota y tu personaje. Se guarda en el navegador.
- **Avisos** enciende un sonido y una notificación del navegador mientras la página esté abierta.

## Para sacarle partido

- **Avance:** el porcentaje sale solo si el agente lo declara. Pon esto en tu `~/.claude/CLAUDE.md`:

  > En tareas de varios pasos, declara tu avance al terminar cada uno con un comando de Bash: `: avance 2/5 nombre del paso`.

- **Coordinador:** si una sesión reparte trabajo a las demás, escribe su nombre exacto en la opción «Sesión coordinadora» del mod. Los títulos de las tareas saldrán de sus mensajes. Sin ella, salen de lo que tú escribes a cada agente. Un mensaje suyo que empiece por «Aviso:» no cambia la tarea.
- **Nombres:** el dibujo de cada robot depende del nombre de la sesión (`dev`, `design`, `spec`, `backend`, `review`, `qa`…).
- Los puestos dependen del tamaño de la ventana: con más agentes, los que sobran pasean aunque trabajen.

## Privacidad

Lee los archivos de Claude Code de tu equipo (`~/.claude`), no escribe en ellos y no envía nada fuera. La página solo se abre desde tu propio equipo y otra web no puede usarla. **Otro programa de tu equipo sí podría**: lo que llega desde la página a un agente cuenta como escrito por ti. Los mensajes que envías a tus agentes gastan tokens como cualquier otro.

## Autor

Hecho por [Daniel Diab](https://danieldiab.github.io/).

Licencia [MIT](LICENSE): puedes usarlo y modificarlo si conservas el aviso de autoría.

Proyecto independiente, sin relación oficial con Anthropic. Claude es una marca de Anthropic.
