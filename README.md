# EduPanel · Taller de Node.js

Vas a escribir el servidor local de un tablero académico. La primera sesión termina con el tablero consultando sus datos en Node. En la segunda vas a marcar una tarea y guardar su estado. Trabaja en la misma carpeta en ambas sesiones. `server/index.js` trae cuatro TODO.

## Antes de la primera sesión

1. Instala Git y Node.js LTS. Para una instalación nueva, elige Node **22.12 o posterior**. Si ya usas la rama 20, la plantilla funciona desde **20.19**. [Instalar Git](https://git-scm.com/install/) · [Descargar Node.js](https://nodejs.org/en/download)
2. Abre una terminal nueva y verifica `git --version`, `node -v` y `npm -v`.
3. Clona el repositorio y abre la carpeta `EduPanel` en tu editor. Si recibiste el ZIP, extráelo y abre la carpeta que contiene `package.json`.

```sh
git clone https://github.com/nammSC/EduPanel.git
cd EduPanel
git status
```

Abre dos terminales en la misma carpeta. En la **terminal 1**, instala las dependencias y arranca Vite.

```sh
npm ci
npm run dev
```

Abre la dirección que imprime Vite. El tablero debe indicar **Modo de práctica**. En este modo, la interfaz trae datos de muestra y los cambios en tareas duran hasta que recargas la página. Conserva la **terminal 2** para Node.

## Sesión 1 · Consulta desde Node

| Paso | Qué haces | Cómo compruebas |
| --- | --- | --- |
| Funciones | Crea `funciones.js` junto a `package.json` y escribe el ejemplo de clase. | `node funciones.js` imprime el resultado. |
| TODO 1 | Abre `server/index.js` y crea un servidor con `node:http`. Ejecuta `npm run server` en la terminal 2. | `http://127.0.0.1:3000/` muestra tu primer mensaje. |
| TODO 2 | En ese mismo archivo, lee `docs/datos-ejemplo.json` y responde a `GET /api/dashboard`. | `http://127.0.0.1:3000/api/dashboard` muestra los datos en JSON. |
| Conexión | Deja Node activo. En la terminal 1, detén Vite con `Ctrl+C` y arráncalo con `npm run dev:lectura`. | El tablero muestra **Modo conectado · Solo lectura** y carga los datos de tu servidor. |

Después de cada edición en `server/index.js`, guarda, detén Node con `Ctrl+C` en la terminal 2 y ejecuta otra vez `npm run server`. Guarda la carpeta para retomarla en la segunda sesión.

## Sesión 2 · Cambia y guarda una tarea

En la misma carpeta, arranca Node y comprueba que la ruta de consulta sigue devolviendo JSON.

| Paso | Qué haces | Cómo compruebas |
| --- | --- | --- |
| TODO 3 | Agrega `PATCH /api/tasks/:id` en `server/index.js` y valida que `done` sea `true` o `false`. Reinicia Node. En la terminal 1, cambia Vite a `npm run dev:api`. | Al marcar «Prototipo de interfaz» ves 3 pendientes, 70% y 7 en la última barra. Al desmarcarla vuelven 4 pendientes, 60% y 6. |
| TODO 4 | Guarda el nuevo estado en un archivo JSON local en `server/` y léelo al arrancar Node. | La tarea sigue marcada después de reiniciar Node y recargar el tablero. |

Para comprobar la compilación conectada, deja Node activo, detén Vite en la terminal 1 y ejecuta lo siguiente.

```sh
npm run build:api
npm run preview
```

Abre la dirección que imprime Vite. También puedes compilar el modo de práctica en cualquier momento con `npm run build`.

## Si algo falla

- Si `node` o `git` no se reconoce, revisa la instalación y abre una terminal nueva.
- Si npm no encuentra `package.json`, vuelve a la carpeta que lo contiene.
- Si Node muestra `EADDRINUSE`, detén el servidor anterior con `Ctrl+C` desde su terminal.
- Si el tablero muestra **Reintentar**, abre primero `http://127.0.0.1:3000/api/dashboard` y comprueba que Node responda.
- Si las casillas están deshabilitadas, estás en el modo de consulta de la sesión 1. Cambia a `npm run dev:api` después de completar PATCH.
