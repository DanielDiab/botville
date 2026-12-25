# Botville

[Read it in English](README.md)

Para quien tiene varias sesiones de Claude Code abiertas a la vez.

**Tus sesiones de Claude Code, en una oficina en pixel art.** Mira qué hace cada agente, escríbele, dale una tarea, páralo o contrata a otro, todo desde una página en tu propio equipo.

Mod de Claude Code para ver de un vistazo qué hace cada una de tus sesiones locales: su tarea, su avance, su contexto y si te necesita. Tiene un panel junto al chat y una página con las conversaciones y una oficina en pixel art.

![Un recorrido por la oficina](docs/botville.gif)

## Requisitos

- Claude Code 2.1.292 o posterior para instalarlo desde la terminal; 2.1.275 desde dentro de una sesión.
- Python 3 (`python3` en la terminal).
- macOS. No está probado en Windows ni en Linux.
- Para crear agentes, enviarles mensajes o ir a su sesión: [Ghostty](https://ghostty.org) (probado con la 1.4) o VS Code con la extensión de Claude Code. La primera vez, macOS pide permiso para controlar Ghostty.

## Instalar

Desde la terminal, con el repositorio de GitHub o con la ruta de esta carpeta:

```bash
claude plugin install agentes --marketplace DanielDiab/botville
```

Dentro de una sesión de Claude Code:

```
/plugin install agentes --marketplace DanielDiab/botville
```

En la app de escritorio, si está en GitHub: **+** junto al cuadro de texto → Plugins → Add marketplace → `DanielDiab/botville` → Add plugin.

**Antes de instalarlo:** Botville lee archivos internos de Claude Code. Su formato puede cambiar con cualquier actualización y dejarlo sin funcionar hasta que se corrija. Mira [Privacidad](#privacidad).

**Para desinstalarlo:**

```bash
claude plugin uninstall agentes@mod-agentes
claude plugin marketplace remove mod-agentes
```

Y borra la carpeta `~/Library/Application Support/Botville`, donde está la miniapp de los avisos.

## Usar

1. Escribe `/botville` (o `/agentes`) en **una** de tus sesiones. Esa sesión lee a las demás; las otras no gastan nada.
2. Se abre el panel. La página está en [http://localhost:4777](http://localhost:4777).
3. `/agentes` otra vez cierra el panel. La página sigue viva mientras lo esté esa sesión.

## En la oficina

- **Qué te pide cada agente:** cuando uno espera, ves la pregunta con sus opciones, o la herramienta con el comando o el archivo exactos, en el Radar, su ficha, la barra y el aviso. Se resalta lo que puede borrar, un `push --force` y lo que escribe fuera del proyecto. Es una ayuda que sale de leer el texto: que no haya marca no significa que sea seguro. Se responde en su sesión. Si no se puede saber qué pide, lo dice; pasa sobre todo con sesiones abiertas antes de instalar o actualizar Botville.
- **Revisar cambios:** en la conversación de un agente, en su ficha o en una misión por revisar. Muestra su diff archivo por archivo (los commits de su rama y lo que aún no ha guardado, contra la rama de la que salió). Pulsa el número de una línea para comentarla; los comentarios le llegan juntos como un mensaje tuyo. Solo lee: no toca su índice de git.
- **Su propia copia:** al crear un agente, «Darle su propia copia del repositorio» lo abre en un git worktree con una rama nueva, en `<repositorio>-agentes/<rama>`, junto al repositorio. Así dos agentes no se pisan. Al cerrarlo desde la página, o en la pestaña Repo, puedes borrar su copia. Solo se borra si nadie trabaja en ella y no tiene cambios sin guardar, y siempre te pregunta antes; la rama se queda con sus commits. Los archivos que git ignora (como dependencias) se borran con ella, y te avisa cuántos son.
- **Choques entre ramas:** si dos agentes del mismo repositorio tocan los mismos archivos en ramas distintas (sus commits o lo que aún no han guardado), el Radar, la bitácora y la pestaña Repo te avisan antes del merge. Si las dos ramas ya tienen commits, `git merge-tree` prueba la unión en memoria, sin tocar ninguna copia, y dice en qué archivos chocarían. Se mira cada 20 segundos.
- **Repo:** la rama de cada agente, sus cambios sin commit, si está al día con su remoto y su pull request con el CI. Si el CI está en rojo, «Ver el error del CI» trae el final del log de cada job que falló en GitHub Actions (con `gh run view --log-failed`) y «Mandárselo» se lo envía al agente de esa rama. El Radar también avisa del CI en rojo de lo que ya leyó la pestaña. También dibuja el árbol de ramas. El pull request y el CI necesitan [`gh`](https://cli.github.com) con tu sesión iniciada.
- **Stats:** lo mismo que `/stats`: tokens, modelo favorito, sesiones, rachas, hora pico y un mapa de actividad. Su sección **Consumo** muestra los tokens que gastó cada agente, cada proyecto y cada día (hoy, 7 días y total, subagentes incluidos; las lecturas de la caché van aparte). Con un límite diario por agente y por proyecto (5 M y 20 M por defecto, 0 lo apaga), el Radar y la bitácora avisan cuando alguno lo pasa. El aviso cuenta la conversación principal de cada agente vivo.
- **Un piso por repositorio:** mira a todos los agentes o solo a los que trabajan en un repositorio.
- Pulsa un robot para verlo de cerca: su estado y su vestuario (color, sombrero, ropa, cara, objeto y apodo). Con ← y → pasas al siguiente. La ropa se guarda en el navegador.
- **Tu personaje** camina con WASD o las flechas; `E` usa lo que tiene cerca. `M` misiones, `R` radar, `B` bitácora, `N` nuevo agente, `1`-`9` ver un agente.
- **Barra de mando:** elige un agente, escribe y Enter lo envía. Si está ocupado, espera en su cola (se pierde si cierras la sesión que mantiene la página). Con ＋, lo que escribas crea un agente con esa tarea; con el icono de los dos robots va a todos los libres. Con el cuadro vacío y el agente trabajando, el mismo botón lo para. Compactar, abrir su sesión y cerrarlo están en su pestaña «Estado». Solo en Ghostty: en VS Code el texto queda escrito y Enter lo pulsas tú, o puedes pasar la conversación a Ghostty.
- **Buscar:** la lupa (o «Buscar en las conversaciones» en la lista) busca un texto en todas tus conversaciones de Claude Code, también las cerradas, por proyecto y por fechas. Busca en lo que escribieron tú, los agentes y otras sesiones, no en lo que devolvieron las herramientas. Lee las transcripciones por bloques, así que nunca carga entera una de más de 1 GB, y va mostrando lo que encuentra. Una conversación viva se abre en la página; una cerrada se reabre en Ghostty o VS Code.
- **Mientras no estabas:** si vuelves a la página tras 15 minutos o más, un resumen te dice quién terminó y qué archivos editó, qué falló (herramientas que terminaron con error, CI en rojo, choques entre ramas), quién te espera y qué misiones faltan por revisar. También se abre desde la bitácora. Para el CI consulta con `gh` solo los repositorios de quienes terminaron.
- **Misiones:** se envían igual. Después pasan solas a «En curso» y «Por revisar». Con «Después de», una misión espera a otra: cuando des la anterior por hecha, se entrega sola al mismo agente o a cualquiera libre en Ghostty. «Agentes a la vez» limita cuántos tienen una misión al mismo tiempo, y «Pausar todo» detiene las entregas sin tocar las que ya están en curso. Todo esto pasa mientras la página está abierta.
- **Nivel y habilidades** salen de lo que hay en la conversación leída (hasta 40 MB). **Radar**, **Bitácora** y **Logros** se guardan en el navegador; la bitácora solo anota con la página abierta o al volver a abrirla.
- **Ir a la sesión** trae al frente su terminal de Ghostty o su ventana de VS Code. No escribe nada en ella. Con otras terminales el botón no aparece.
- **＋ Nuevo agente**, o un escritorio vacío, abre una sesión en Ghostty o en VS Code. Empieza con la tarea que le des; en VS Code la envías tú.
- **Cerrar agente** termina la sesión; su conversación queda guardada y se puede reabrir. Los que duermen se cierran juntos.
- Señales: `!` te necesita, `✓` acaba de terminar, `Zzz` lleva más de dos horas libre.
- **Decorar la oficina** cambia el mapa (siete: oficina, cafetería, biblioteca, invernadero, nave, pizzería nocturna y un salón arcade que se gana jugando), la vista, la hora, el clima, las paredes, el piso, la fiesta, los gorros, la mascota y tu personaje. Se guarda en el navegador.
- **Idioma:** el botón EN/ES, arriba a la derecha, cambia la página. El del panel está en las opciones del mod.
- **Avisos de macOS:** te avisan cuando un agente te necesita o termina, aunque la página esté cerrada, mientras siga abierta la sesión que la mantiene. Al tocar uno vas a esa sesión; si no se puede traer al frente, se abre la página. La primera vez, macOS pregunta si «Botville» puede avisarte. Si se te pasó la pregunta, actívalo en Ajustes del Sistema → Notificaciones → Botville. Hasta entonces, o si tu Mac no tiene las herramientas de desarrollo de Apple (`xcode-select --install`), el aviso sale a nombre del Editor de Scripts y al tocarlo no te lleva a la sesión. Se apagan en la opción «Avisos de macOS» del mod o en Ajustes del Sistema → Notificaciones.
- **Avisos** de la página enciende un sonido y una notificación del navegador. Mientras esa página avisa, los de macOS callan para no repetirse.
- **Juegos:** siete en el arcade y tres con las mascotas en el jardín; sus récords desbloquean premios.

## Ghostty y VS Code

|                                            | Ghostty                                                                            | VS Code (extensión de Claude Code)                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Ver su tarea, su avance y su conversación | Sí                                                                                | Sí                                                            |
| Abrir su sesión                           | Sí, su terminal exacta                                                            | Sí, la ventana de la carpeta y después la conversación      |
| Escribirle                                 | Sí, se envía solo                                                                | Solo si está libre: el texto queda escrito y tú pulsas Enter |
| Cola de mensajes                           | Sí, hasta 20 por agente, mientras siga abierta la sesión que mantiene la página | No                                                             |
| Pararlo                                    | Sí, mientras trabaja                                                              | No                                                             |
| Compactar su contexto                      | Sí, cuando está libre                                                            | No                                                             |
| Crear un agente                            | Sí, empieza con su tarea                                                          | Sí, la tarea queda escrita y tú pulsas Enter                 |
| Cerrarlo                                   | Sí, salvo la sesión que mantiene la página                                      | Sí, salvo la sesión que mantiene la página                  |

Un `claude` abierto en la terminal integrada de VS Code se puede ver y cerrar, y se puede abrir su ventana, pero no escribirle.

## Para sacarle partido

- **Avance:** el porcentaje sale solo si el agente lo declara. Pon esto en tu `~/.claude/CLAUDE.md`:

  > En tareas de varios pasos, declara tu avance al terminar cada uno con un comando de Bash: `: avance 2/5 nombre del paso`.
  >
- **Coordinador:** si una sesión reparte trabajo a las demás, escribe su nombre exacto en la opción «Sesión coordinadora» del mod. Los títulos de las tareas saldrán de sus mensajes. Sin ella, salen de lo que tú escribes a cada agente. Un mensaje suyo que empiece por «Aviso:» no cambia la tarea.
- **Nombres:** el dibujo de cada robot depende del nombre de la sesión (`dev`, `design`, `spec`, `backend`, `review`, `qa`…).
- Los puestos dependen del tamaño de la ventana: con más agentes, los que sobran pasean aunque trabajen.

## Privacidad

Lee los archivos de Claude Code de tu equipo (`~/.claude`) y no los modifica. En tus repositorios solo escribe cuando se lo pides: crea la copia de un agente al contratarlo con esa opción y la borra cuando lo confirmas. Mientras un agente espera, el mod apunta qué pide en su propia carpeta (`~/.claude/plugins/data`) y lo borra al acabar el turno; nunca responde por ti. Los avisos muestran ese texto, también con la pantalla bloqueada si tu Mac enseña ahí las previsualizaciones. **La pestaña Repo consulta GitHub** con `gh` y tu cuenta para ver el pull request y el CI de las ramas de tus agentes. Todo lo demás se queda en tu equipo. La página solo se abre desde tu propio equipo y otra web no puede usarla. **Otro programa de tu equipo sí podría**: lo que llega desde la página a un agente cuenta como escrito por ti. Los mensajes que envías a tus agentes gastan tokens como cualquier otro.

## Para colaborar

Sube `version` en `.claude-plugin/plugin.json` en cada entrega. Claude Code compara ese número: si no cambia, quien ya tiene Botville instalado no recibe la actualización.

## Autor

Hecho por [Daniel Diab](https://danieldiab.github.io/) y [Jeronimo Lopez](https://github.com/Jeringa5).

Licencia [MIT](LICENSE): puedes usarlo y modificarlo si conservas el aviso de autoría.

Proyecto independiente, sin relación oficial con Anthropic. Claude es una marca de Anthropic.
