// Troubleshooting guides, one page each under /guides/<slug>/. They're
// written for the problem people search for; portfind is the last section,
// not the whole page. Inline `code` and [links](/path) are supported in text.
//
// Each section may have: p (paragraphs), code (blocks), list (bullets),
// table ({ head, rows }), note (a highlighted tip).

// A guide edited since UPDATED sets its own `updated`; it's shown on the page
// and used for the sitemap, so change it only when the content changes.
export const UPDATED = '2026-10-08';

const portfindWindows = 'irm https://raw.githubusercontent.com/rpratap2111/portfind/main/install.ps1 | iex';
const portfindUnix = 'curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | sh';

export const guides = [
  {
    slug: 'kill-process-on-port-windows',
    title: 'How to kill the process using a port on Windows',
    metaTitle: 'How to kill the process using a port on Windows',
    description:
      'Find which process is using a port on Windows and stop it with netstat and taskkill, PowerShell, or portfind. Includes fixes for "Access is denied" and PID 4.',
    intro: [
      'A server won\'t start because the port is taken, and you need to know what is holding it. Windows can tell you the process ID (PID) on any port; this guide shows how to find it and stop it, using port `3000` as the example. Replace it with your port.',
    ],
    sections: [
      {
        heading: 'Quick answer (PowerShell)',
        p: ['Show what is listening on the port, with the process name:'],
        code: [
          {
            title: 'PowerShell',
            code: "Get-NetTCPConnection -LocalPort 3000 -State Listen |\n  Select-Object LocalAddress, LocalPort, OwningProcess,\n    @{n='Name'; e={(Get-Process -Id $_.OwningProcess).ProcessName}}",
          },
          { title: 'PowerShell: stop it (use the PID from above)', code: 'Stop-Process -Id 12345' },
        ],
        note: 'Check the name before you stop it. If it says svchost, System, or a database such as postgres or mysqld, read the sections below first.',
      },
      {
        heading: 'With Command Prompt: netstat and taskkill',
        p: [
          'In Command Prompt, `netstat -ano` lists every connection with its PID in the last column. Filter it for your port and look for the line that says `LISTENING`:',
        ],
        code: [
          { title: 'cmd', code: 'netstat -ano | findstr :3000' },
          { title: 'output', code: '  TCP    0.0.0.0:3000    0.0.0.0:0    LISTENING    12345' },
          { title: 'cmd: stop PID 12345', code: 'taskkill /PID 12345 /F' },
        ],
        list: [
          '`findstr :3000` also matches ports like 30000 and outgoing connections, so make sure you pick the `LISTENING` line for exactly your port.',
          '`/F` forces the process to end. Without it, `taskkill` asks politely, and console programs such as Node often ignore that.',
          'To see the program name for a PID: `tasklist /FI "PID eq 12345"`.',
        ],
      },
      {
        heading: 'One line: free a port (PowerShell)',
        p: ['This stops whatever is listening on the port without showing you what it was first, so use it only when you already know:'],
        code: [
          {
            title: 'PowerShell',
            code: 'Get-NetTCPConnection -LocalPort 3000 -State Listen |\n  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }',
          },
        ],
      },
      {
        heading: '"Access is denied"',
        p: [
          'The process belongs to a Windows service or to a program running as administrator. Open Terminal or Command Prompt with **Run as administrator** and try again.',
          'If it is a service (a database, IIS, a VPN client), stop the service instead of killing the process; otherwise Windows may restart it:',
        ],
        code: [
          { title: 'PowerShell (as administrator)', code: "Get-Service | Where-Object Status -eq 'Running' | Sort-Object DisplayName\nStop-Service -Name 'postgresql-x64-16'" },
        ],
      },
      {
        heading: 'Port 80 or 443 is owned by PID 4 ("System")',
        p: [
          'PID 4 is the Windows kernel. When it holds port 80 or 443, the real owner is the HTTP.sys driver, usually used by IIS or another web service. You can\'t kill PID 4; find and stop the service behind it:',
        ],
        code: [
          { title: 'Command Prompt (as administrator)', code: 'netsh http show servicestate\nnet stop w3svc' },
        ],
      },
      {
        heading: 'See what you are killing first, with portfind',
        p: [
          '[portfind](/) shows every listening port with the process, the project folder it was started from, how long it has been running and a risk level. Type the port to filter, press Enter to kill. Databases and system services need you to type the name to confirm, and core Windows processes are always refused.',
        ],
        code: [
          { title: 'PowerShell: install', code: portfindWindows },
          { title: 'then', code: 'portfind' },
        ],
      },
    ],
    related: ['fix-eaddrinuse-address-already-in-use', 'port-already-in-use-dev-servers', 'docker-port-already-allocated'],
  },

  {
    slug: 'kill-process-on-port-linux',
    title: 'How to kill the process using a port on Linux',
    metaTitle: 'How to kill the process using a port on Linux',
    description:
      'Find and stop the process listening on a port on Linux with ss, lsof or fuser, and what to do when it belongs to root, a systemd service or Docker.',
    intro: [
      'Something is already listening on the port your server needs. On Linux you can find the process with `ss` or `lsof` and stop it with `kill`. The examples use port `3000`.',
    ],
    sections: [
      {
        heading: 'Quick answer',
        code: [
          { title: 'find it', code: "sudo ss -ltnp 'sport = :3000'" },
          { title: 'output', code: 'LISTEN 0  511  *:3000  *:*  users:(("node",pid=4242,fd=19))' },
          { title: 'stop it', code: 'kill 4242' },
        ],
        p: ['The `users:` column shows the program name and its PID.'],
      },
      {
        heading: 'With lsof',
        code: [
          { title: 'find it', code: 'sudo lsof -nP -iTCP:3000 -sTCP:LISTEN' },
          { title: 'stop it in one line', code: 'kill $(sudo lsof -t -iTCP:3000 -sTCP:LISTEN)' },
        ],
        p: ['`-t` prints only PIDs, which is handy in scripts. `-sTCP:LISTEN` skips ordinary connections to that port.'],
      },
      {
        heading: 'With fuser',
        code: [{ title: 'stop whatever listens on TCP port 3000', code: 'sudo fuser -k -TERM 3000/tcp' }],
        p: ['Without `-TERM`, `fuser -k` sends SIGKILL, which gives the program no chance to clean up.'],
      },
      {
        heading: 'kill or kill -9?',
        list: [
          '`kill <PID>` sends SIGTERM: the program can close connections and save state. Try this first.',
          '`kill -9 <PID>` (SIGKILL) ends it immediately. Use it only if the process is still there after a few seconds.',
        ],
      },
      {
        heading: 'Why sudo?',
        p: [
          'Without root, `ss` and `lsof` can\'t see other users\' processes: the port shows up, but the process column is empty. Services such as PostgreSQL and Docker run as other users, so use `sudo` to see and stop them.',
        ],
      },
      {
        heading: 'It comes straight back',
        p: ['Something is restarting it. Find out what owns the process:'],
        list: [
          'A **systemd service**: `systemctl status 4242` names the unit. Stop it with `sudo systemctl stop <unit>`, and `sudo systemctl disable <unit>` to keep it from starting at boot.',
          'A **Docker container**: the port is held by `docker-proxy`. Run `docker ps --filter "publish=3000"` and stop the container (see [Docker port already allocated](/guides/docker-port-already-allocated/)).',
          'A **process manager or file watcher** (pm2, nodemon, supervisord): stop it there, for example `pm2 stop <name>`.',
        ],
      },
      {
        heading: 'See what you are killing first, with portfind',
        p: [
          '[portfind](/) lists every listening port with the process, its project folder, uptime, risk level and Docker container. Type the port, press Enter: it sends SIGTERM, then SIGKILL after 5 seconds if needed. If you kill the same port three times in 15 minutes, it tells you something keeps restarting it.',
        ],
        code: [
          { title: 'install (Linux and macOS)', code: portfindUnix },
          { title: 'then', code: 'portfind' },
        ],
      },
    ],
    related: ['fix-eaddrinuse-address-already-in-use', 'docker-port-already-allocated', 'kill-process-on-port-mac'],
  },

  {
    slug: 'kill-process-on-port-mac',
    title: 'How to kill the process using a port on macOS',
    metaTitle: 'How to kill the process using a port on Mac (macOS)',
    description:
      "Find what's using a port on a Mac with lsof and stop it with kill. Plus why ports 5000 and 7000 are taken by AirPlay Receiver, and how to free them.",
    intro: [
      'On macOS, `lsof` tells you which process is listening on a port, and `kill` stops it. The examples use port `3000`.',
    ],
    sections: [
      {
        heading: 'Quick answer',
        code: [
          { title: 'Terminal: find it', code: 'lsof -nP -iTCP:3000 -sTCP:LISTEN' },
          { title: 'output', code: 'COMMAND  PID  USER  FD  TYPE  ...  NAME\nnode    4242  you   19u IPv6  ...  *:3000 (LISTEN)' },
          { title: 'stop it', code: 'kill 4242' },
        ],
      },
      {
        heading: 'One line',
        code: [{ title: 'Terminal', code: 'kill $(lsof -t -iTCP:3000 -sTCP:LISTEN)' }],
        p: ['If the process ignores it, use `kill -9` with the PID. That ends it immediately without letting it clean up, so only do it when the normal `kill` hasn\'t worked.'],
      },
      {
        heading: 'Ports 5000 and 7000: AirPlay Receiver',
        p: [
          'Since macOS Monterey, the AirPlay Receiver listens on ports 5000 and 7000, the default for Flask and some other dev servers. `lsof` shows it as `ControlCenter`. Don\'t kill it; turn it off instead:',
        ],
        list: [
          '**System Settings → General → AirDrop & Handoff → AirPlay Receiver**: switch it off.',
          'Or run your server on another port, for example `flask run --port 5001`.',
        ],
      },
      {
        heading: 'Nothing shows up, but the port is taken',
        p: [
          'Without `sudo`, `lsof` only shows your own processes. Run `sudo lsof -nP -iTCP:3000 -sTCP:LISTEN` to see processes owned by other users.',
          'If it is a service started by Homebrew, stop it there so it doesn\'t come back: `brew services list`, then `brew services stop postgresql@16`.',
          'If the process is `com.docker.backend`, the port belongs to a Docker container: run `docker ps --filter "publish=3000"`.',
        ],
      },
      {
        heading: 'See what you are killing first, with portfind',
        p: [
          '[portfind](/) shows every listening port with the process, its project folder, uptime, risk level and Docker container, and kills it with a keypress. It refuses to kill processes like `launchd` or `WindowServer` that would end your session.',
        ],
        code: [
          { title: 'install', code: portfindUnix },
          { title: 'then', code: 'portfind' },
        ],
      },
    ],
    related: ['fix-eaddrinuse-address-already-in-use', 'port-already-in-use-dev-servers', 'kill-process-on-port-linux'],
  },

  {
    slug: 'fix-eaddrinuse-address-already-in-use',
    updated: '2026-12-21',
    title: 'Fix "Error: listen EADDRINUSE: address already in use :::3000" in Node.js',
    metaTitle: 'Fix "Error: listen EADDRINUSE: address already in use :::3000"',
    description:
      'Copy one command to free the port on Windows, macOS or Linux, or start Node.js on another one. Works for :::3000, :::3001, :::5000, :::8080 and any other port.',
    intro: [
      'Your Node.js app can\'t start because another process is already using its port, usually an earlier copy of the same app. The number at the end of the error is the port:',
    ],
    introCode: { title: 'error', code: 'Error: listen EADDRINUSE: address already in use :::3000\n    at Server.setupListenHandle [as _listen2] (node:net:1872:16)\n  code: \'EADDRINUSE\',\n  port: 3000' },
    sections: [
      {
        heading: 'Fix 1: free the port',
        p: ['Stop the process that is using the port, then start your app again. Replace `3000` with the port in your error:'],
        code: [
          { title: 'Windows (PowerShell)', code: 'Get-NetTCPConnection -LocalPort 3000 -State Listen |\n  ForEach-Object { Stop-Process -Id $_.OwningProcess }' },
          { title: 'macOS / Linux', code: 'kill $(lsof -t -iTCP:3000 -sTCP:LISTEN)' },
        ],
        note: 'These stop whatever is on the port without asking. Detailed, step-by-step versions: [Windows](/guides/kill-process-on-port-windows/), [macOS](/guides/kill-process-on-port-mac/), [Linux](/guides/kill-process-on-port-linux/).',
      },
      {
        heading: 'What it means',
        p: [
          'Another process is already listening on that port, so your app can\'t. `:::3000` means "port 3000 on all addresses". Most of the time the other process is an earlier copy of your own app.',
        ],
        list: [
          'A dev server is still running in another terminal tab, or in the background after the terminal was closed.',
          'A watcher such as nodemon restarted the app before the old one finished exiting.',
          'Two projects are configured to use the same port.',
          'Another program uses that port, for example AirPlay Receiver on port 5000 on a Mac.',
        ],
      },
      {
        heading: 'What is usually on ports 3000, 3001, 5000 and 8080',
        table: {
          head: ['Error ends with', 'Likely cause', 'What to do'],
          rows: [
            ['`:::3000`', 'An old copy of your app, or another React, Next.js or Express project', 'Free the port (Fix 1)'],
            ['`:::3001`', 'A second dev server: Next.js moves to 3001 by itself when 3000 is busy', 'Check port 3000 too; you may have two old copies running'],
            ['`:::5000`', 'On a Mac, AirPlay Receiver (shown as `ControlCenter`)', '[Turn AirPlay Receiver off](/guides/kill-process-on-port-mac/#ports-5000-and-7000-airplay-receiver) or use another port; don\'t kill it'],
            ['`:::8080`', 'A Java server such as Tomcat or Spring Boot, a proxy, or a Docker container', 'Check what it is before stopping it. For a container, see [Docker port already allocated](/guides/docker-port-already-allocated/)'],
          ],
        },
      },
      {
        heading: 'Fix 2: use another port',
        p: ['If the other program should keep running, start yours on a different port. Most frameworks read the `PORT` environment variable:'],
        code: [
          { title: 'macOS / Linux', code: 'PORT=3001 npm start' },
          { title: 'Windows (PowerShell)', code: '$env:PORT=3001; npm start' },
        ],
        p2: ['Some tools use a flag instead: `next dev -p 3001`, `vite --port 5174`. See [port already in use for React, Next.js and Vite](/guides/port-already-in-use-dev-servers/).'],
      },
      {
        heading: 'Fix 3: a clear message instead of a stack trace',
        p: ['Handle the error in your server so the next person sees what to do:'],
        code: [
          {
            title: 'server.js',
            code: "const PORT = process.env.PORT || 3000;\nconst server = app.listen(PORT);\n\nserver.on('error', (err) => {\n  if (err.code === 'EADDRINUSE') {\n    console.error(`Port ${PORT} is already in use. Stop the other process or set PORT.`);\n    process.exit(1);\n  }\n  throw err;\n});",
          },
        ],
      },
      {
        heading: 'Stop it coming back',
        list: [
          'Stop dev servers with Ctrl+C rather than closing the terminal window, which can leave them running.',
          'If it happens after every file save, the watcher is starting a new copy before the old one exits. Make sure the app closes its server on SIGTERM, or update nodemon.',
          '[portfind](/) shows which project each port belongs to, and warns when the same port keeps coming back after you kill it.',
        ],
      },
    ],
    related: ['port-already-in-use-dev-servers', 'kill-process-on-port-windows', 'kill-process-on-port-mac'],
  },

  {
    slug: 'docker-port-already-allocated',
    updated: '2026-12-21',
    title: 'Fix Docker "port is already allocated" and "ports are not available"',
    metaTitle: 'Fix Docker "port is already allocated" / "not available"',
    description:
      'Fix "Bind for 0.0.0.0:5432 failed: port is already allocated" and "Ports are not available: exposing port TCP": find what holds the port, then free or change it.',
    intro: ['`docker run -p` or `docker compose up` failed with one of these errors:'],
    introCode: {
      title: 'errors',
      code: 'Bind for 0.0.0.0:5432 failed: port is already allocated\n\nlisten tcp4 0.0.0.0:5432: bind: address already in use\n\nError response from daemon: Ports are not available: exposing port TCP 0.0.0.0:5432 -> 127.0.0.1:0: listen tcp 0.0.0.0:5432: bind: ...',
    },
    sections: [
      {
        heading: 'Which error do you have?',
        table: {
          head: ['Error', 'What is holding the port'],
          rows: [
            ['port is already allocated', 'Another **container** publishes the same host port.'],
            ['bind: address already in use', 'A program on your **machine** (not in Docker), for example a locally installed PostgreSQL.'],
            ['Ports are not available: exposing port TCP', 'Docker Desktop couldn\'t open the port on your machine. The end of the message says why; [see below](#ports-are-not-available-exposing-port-tcp).'],
          ],
        },
      },
      {
        heading: 'If another container has it',
        code: [
          { title: 'find the container publishing port 5432', code: 'docker ps --filter "publish=5432"' },
          { title: 'stop it', code: 'docker stop <container-name>' },
        ],
        p: [
          'If it belongs to another Compose project, stop that project from its folder with `docker compose down`, so its other containers stop too.',
          'A container with a restart policy (`restart: always` or `unless-stopped`) starts again when Docker restarts. To stop that: `docker update --restart=no <container-name>`.',
        ],
      },
      {
        heading: 'If a program on your machine has it',
        p: [
          'Find it like any other port and stop it: see the guides for [Windows](/guides/kill-process-on-port-windows/), [macOS](/guides/kill-process-on-port-mac/) and [Linux](/guides/kill-process-on-port-linux/). A database installed as a service should be stopped as a service, not killed.',
        ],
      },
      {
        heading: '"Ports are not available: exposing port TCP"',
        p: ['Docker Desktop shows this when your computer, not another container, refuses the port. Read the last part of the message:'],
        table: {
          head: ['Message ends with', 'Meaning'],
          rows: [
            ['Only one usage of each socket address (protocol/network address/port) is normally permitted', 'Windows: another program is using the port. [Find it and stop it](/guides/kill-process-on-port-windows/).'],
            ['An attempt was made to access a socket in a way forbidden by its access permissions', 'Windows: the port is often reserved by Windows itself, even though nothing is listening on it. See the next section.'],
            ['address already in use', 'macOS or Linux: another program is using the port. [Find it on macOS](/guides/kill-process-on-port-mac/) or [Linux](/guides/kill-process-on-port-linux/).'],
          ],
        },
      },
      {
        heading: 'Windows: the port is reserved, but nothing is using it',
        p: ['Hyper-V, WSL 2 and Docker Desktop can make Windows set aside whole ranges of ports. List them and check whether yours falls between a start and an end port:'],
        code: [
          { title: 'PowerShell', code: 'netsh interface ipv4 show excludedportrange protocol=tcp' },
          { title: 'PowerShell (as administrator): release the ranges', code: 'net stop winnat\nnet start winnat' },
        ],
        p2: ['Restarting `winnat` usually releases the ranges, but Windows can reserve the same port again after a reboot. It can also interrupt networking in WSL 2 and running containers, so stop those first. The lasting fix is to publish on a host port outside the reserved ranges.'],
      },
      {
        heading: 'Or publish on a different host port',
        p: ['The container can keep its port; only the host side changes. Here the database is reachable on `localhost:5433`:'],
        code: [
          { title: 'docker run', code: 'docker run -d -p 5433:5432 postgres:16' },
          { title: 'compose.yaml', code: 'services:\n  db:\n    image: postgres:16\n    ports:\n      - "5433:5432"' },
        ],
      },
      {
        heading: 'See container names instead of com.docker.backend',
        p: [
          'Ordinary port tools show Docker\'s own process (`com.docker.backend`, `docker-proxy`) for every published port, and killing that would stop all of Docker. [portfind](/) asks Docker which container publishes each port, shows the container, image and Compose project, and stops just that container when you choose it.',
        ],
        code: [
          { title: 'Windows (PowerShell)', code: portfindWindows },
          { title: 'Linux / macOS', code: portfindUnix },
        ],
      },
    ],
    related: ['kill-process-on-port-linux', 'kill-process-on-port-windows', 'fix-eaddrinuse-address-already-in-use'],
  },

  {
    slug: 'port-already-in-use-dev-servers',
    updated: '2026-12-21',
    title: '"Port 3000 is already in use": fix it for React, Next.js, Vite and more',
    metaTitle: 'Port 3000 or 5173 already in use: fix for Next.js, Vite, React',
    description:
      'Free port 3000, 5173 or 8080, or change it, in Next.js, Vite, React, Express, Django, Rails and Spring Boot. Includes Vite strictPort and preview port 4173.',
    intro: [
      'Every dev server reports a busy port a little differently. Find your message below, then either free the port or start on another one.',
    ],
    sections: [
      {
        heading: 'The message, by framework',
        table: {
          head: ['Framework', 'Default port', 'Message'],
          rows: [
            ['Create React App', '3000', 'Something is already running on port 3000.'],
            ['Next.js', '3000', 'Port 3000 is in use, trying 3001 instead.'],
            ['Vite', '5173', 'Port 5173 is in use, trying another one...'],
            ['Vite with `strictPort`', '5173', 'Error: Port 5173 is already in use'],
            ['Express / Node.js', 'any', 'Error: listen EADDRINUSE: address already in use :::3000'],
            ['Django', '8000', 'Error: That port is already in use.'],
            ['Rails', '3000', 'Address already in use - bind(2) for "127.0.0.1" port 3000'],
            ['Spring Boot', '8080', 'Web server failed to start. Port 8080 was already in use.'],
          ],
        },
        note: 'Next.js and Vite quietly move to the next free port. That usually means an old copy of your app is still running on the first one, and your browser may still be showing the old version.',
      },
      {
        heading: 'Option 1: free the port',
        p: ['Stop the process that has it. Replace 3000 with your port:'],
        code: [
          { title: 'Windows (PowerShell)', code: 'Get-NetTCPConnection -LocalPort 3000 -State Listen |\n  ForEach-Object { Stop-Process -Id $_.OwningProcess }' },
          { title: 'macOS / Linux', code: 'kill $(lsof -t -iTCP:3000 -sTCP:LISTEN)' },
        ],
        p2: ['Step-by-step guides: [Windows](/guides/kill-process-on-port-windows/), [macOS](/guides/kill-process-on-port-mac/), [Linux](/guides/kill-process-on-port-linux/).'],
      },
      {
        heading: 'Option 2: start on another port',
        table: {
          head: ['Framework', 'How'],
          rows: [
            ['Create React App', '`PORT=3001 npm start` (PowerShell: `$env:PORT=3001; npm start`)'],
            ['Next.js', '`next dev -p 3001`'],
            ['Vite', '`vite --port 5174`, or `server.port` in vite.config ([details](#vite-strictport-and-the-preview-port))'],
            ['Express / Node.js', 'Read `process.env.PORT` and start with `PORT=3001`'],
            ['Django', '`python manage.py runserver 8001`'],
            ['Rails', '`bin/rails server -p 3001`'],
            ['Spring Boot', '`server.port=8081` in application.properties, or `--server.port=8081`'],
          ],
        },
      },
      {
        heading: 'Vite: strictPort and the preview port',
        p: ['By default, Vite tries the next port when 5173 is busy, so your app can end up on 5174 without you noticing. That breaks anything tied to a fixed address, such as OAuth redirects, CORS rules or a proxy. Set `strictPort` to stop with an error instead:'],
        code: [
          {
            title: 'vite.config.js',
            code: "import { defineConfig } from 'vite';\n\nexport default defineConfig({\n  server: {\n    port: 5173,\n    strictPort: true,\n  },\n  preview: {\n    port: 4173,\n    strictPort: true,\n  },\n});",
          },
          { title: 'or for one run', code: 'npx vite --port 5173 --strictPort' },
        ],
        list: [
          '`server` is for `vite` (the dev server, port 5173 by default). `preview` is for `vite preview`, which serves your production build on port 4173.',
          '`preview.strictPort` uses the value of `server.strictPort` unless you set it.',
          'With `strictPort` on, "Port 5173 is already in use" means you need to free the port (Option 1) or choose another one.',
          'All the settings are in the Vite docs: [server options](https://vite.dev/config/server-options) and [preview options](https://vite.dev/config/preview-options).',
        ],
      },
      {
        heading: 'Know which project is on the port',
        p: [
          'With several projects open, the question is usually "which one of mine is that?". [portfind](/) shows the project folder (from package.json, go.mod, Cargo.toml or the git repo) next to every port, so you kill the right dev server.',
        ],
        code: [
          { title: 'Windows (PowerShell)', code: portfindWindows },
          { title: 'Linux / macOS', code: portfindUnix },
        ],
      },
    ],
    related: ['fix-eaddrinuse-address-already-in-use', 'kill-process-on-port-windows', 'kill-process-on-port-mac'],
  },
];

export function guideBySlug(slug) {
  return guides.find((g) => g.slug === slug);
}
