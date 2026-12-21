<p align="center">
  <a href="https://portfind.vercel.app/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset=".github/assets/portfind-dark.png">
      <img src=".github/assets/portfind-light.png" width="410" alt="Portfind">
    </picture>
  </a>
</p>

<p align="center">
  <strong>Know what you’re killing.</strong><br>
  Find the project behind a busy TCP port and stop the right process or Docker container.
</p>

<p align="center">
  <a href="https://github.com/rpratap2111/portfind/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/rpratap2111/portfind?color=ef642d&amp;labelColor=30343b"></a>
  <a href="https://github.com/rpratap2111/portfind/actions/workflows/ci.yml"><img alt="Tests on Windows, macOS and Linux" src="https://img.shields.io/github/actions/workflow/status/rpratap2111/portfind/ci.yml?branch=main&amp;label=tests&amp;labelColor=30343b"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/github/license/rpratap2111/portfind?color=7387bc&amp;labelColor=30343b"></a>
</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> ·
  <a href="https://portfind.vercel.app/#simulator"><strong>Playground</strong></a> ·
  <a href="#windows-tray">Tray</a> ·
  <a href="#json">JSON</a> ·
  <a href="https://portfind.vercel.app/guides/">Guides</a>
</p>

<p align="center">
  <a href="https://portfind.vercel.app/#simulator">
    <img src=".github/assets/demo.gif" width="820" alt="Portfind filters five listeners to two Node servers. The user checks the project and stops storefront on port 3000. The dashboard on 5173 stays running.">
  </a>
  <br>
  <em>Two Node servers. Free port 3000 and keep the dashboard on 5173 running.</em>
</p>

## Install

**Windows** · PowerShell · Includes the [tray app](#windows-tray)

```powershell
irm https://raw.githubusercontent.com/rpratap2111/portfind/main/install.ps1 | iex
```

**macOS and Linux** · Terminal

```sh
curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | sh
```

Run **`portfind`** to see what’s listening. If your shell can’t find it yet, open a new terminal.

The [PowerShell](install.ps1) and [shell](install.sh) installers pick the right archive for your CPU and verify its SHA-256 checksum. You can also [download a release](https://github.com/rpratap2111/portfind/releases/latest) directly.

<details>
<summary>Direct downloads and Go install</summary>

| Platform | x64 / Intel | ARM64 / Apple silicon |
| --- | --- | --- |
| Windows 10 or 11 | [ZIP](https://github.com/rpratap2111/portfind/releases/latest/download/portfind_windows_amd64.zip) | [ZIP](https://github.com/rpratap2111/portfind/releases/latest/download/portfind_windows_arm64.zip) |
| macOS 12+ | [tar.gz](https://github.com/rpratap2111/portfind/releases/latest/download/portfind_darwin_amd64.tar.gz) | [tar.gz](https://github.com/rpratap2111/portfind/releases/latest/download/portfind_darwin_arm64.tar.gz) |
| Linux | [tar.gz](https://github.com/rpratap2111/portfind/releases/latest/download/portfind_linux_amd64.tar.gz) | [tar.gz](https://github.com/rpratap2111/portfind/releases/latest/download/portfind_linux_arm64.tar.gz) |

Verify the archive against [checksums.txt](https://github.com/rpratap2111/portfind/releases/latest/download/checksums.txt) and extract it to a directory on your PATH. Windows and macOS may warn about manually downloaded binaries. Keep `portfind.exe` and `portfind-tray.exe` together so the tray can launch the terminal and update both programs.

With Go 1.26.3 or newer, install the terminal app with the following command. Run it again to update.

```sh
go install github.com/rpratap2111/portfind/cmd/portfind@latest
```

</details>

<details>
<summary>Install paths, version pinning and other options</summary>

The default install directory is `%LOCALAPPDATA%\portfind\bin` on Windows and `~/.local/bin` on macOS and Linux. Set these environment variables before running the installer.

| Variable | Effect |
| --- | --- |
| `PORTFIND_VERSION` | Choose a release tag, such as `v1.5.5`. |
| `PORTFIND_INSTALL_DIR` | Change the destination directory. |
| `PORTFIND_NO_MODIFY_PATH=1` | Leave persistent PATH settings alone. |
| `PORTFIND_NO_SHORTCUTS=1` | Skip Windows Start menu shortcuts. |
| `PORTFIND_DOWNLOAD_BASE` | Use a mirror containing the archives and `checksums.txt`. |

</details>

## Free port 3000

Your dev server exits with `EADDRINUSE`. You have two projects open, and both run as `node`.

1. Run `portfind` and type `node` to see both servers, or search for `3000` directly.
2. Check **Project**, **Age**, and **Command**. In the demo, `storefront` is running `node server.js` on 3000. The Vite server belongs to `dashboard`.
3. Select the row with <kbd>↑</kbd> <kbd>↓</kbd> and press <kbd>Enter</kbd> to review it. Press <kbd>y</kbd> to stop this low-risk server or <kbd>Esc</kbd> to leave it running.

[Try it with sample data in the playground →](https://portfind.vercel.app/#simulator)

<details>
<summary>Keyboard shortcuts and search</summary>

The list refreshes about every two seconds. Search stays active across scans. In the terminal, combine terms like `node 3000` to match both. Port numbers match by substring. Process and project names also support fuzzy matching, so `dsh` finds `dashboard`. Type `docker` to show containers or `nginx` to search by image.

| Key | Action |
| --- | --- |
| <kbd>↑</kbd> <kbd>↓</kbd> | Select a listener. |
| <kbd>Enter</kbd> | Review the selected target before stopping it. |
| <kbd>Tab</kbd> | Switch between listeners and history. |
| <kbd>Ctrl</kbd> + <kbd>R</kbd> | Rescan immediately. |
| <kbd>Ctrl</kbd> + <kbd>W</kbd> | Show scan warnings. |
| <kbd>Esc</kbd> | Cancel, return to the list, or quit from the list. |
| <kbd>Ctrl</kbd> + <kbd>C</kbd> | Quit. |

Run `portfind --help` for a quick reference.

</details>

### What happens when you press Enter?

Portfind checks the process name, parent process, and container image to choose a confirmation prompt. The risk label is a hint. Always check the command and project before confirming.

| Risk | Example | Terminal confirmation |
| --- | --- | --- |
| `LOW` | Node, Python, Ruby, Java, or a child of `go run` | Press <kbd>y</kbd>. Enter cancels. |
| `MEDIUM` | An unfamiliar service or an nginx container | Type the process or container name and press Enter. |
| `HIGH` | PostgreSQL, Redis, or a process started directly by SSH | Review the warning, type the name, and press Enter. |

Portfind refuses to stop protected system processes and rechecks the target before acting. For a published Docker port, it verifies the mapping and asks Docker to stop the named container. **This stops everything in that container.**

<details>
<summary>How Portfind finds projects and handles missing details</summary>

Portfind starts at the process’s working directory and looks for `package.json`, `Cargo.toml`, `go.mod`, or a Git root. It can fall back to the executable’s directory. A supervisor or a change of directory can affect the result.

The scan covers listening TCP ports. UDP sockets and outbound connections are outside its scope. If a command is missing, press <kbd>Ctrl</kbd> + <kbd>W</kbd> to check for permission errors. Container details require access to the Docker engine through its local pipe, socket, or a supported `DOCKER_HOST` endpoint.

Windows uses a process handle, Linux uses a pidfd when available, and macOS checks the PID and start time. On Linux and macOS, Portfind tries a graceful stop before escalating.

</details>

### Why does the port keep coming back?

A watcher like `nodemon` can restart a server as soon as it exits. After three stops on the same port within 15 minutes, Portfind shows a warning like this.

```text
⚡ :3000 killed 3× in 15m (node · storefront): something keeps restarting it
```

Press <kbd>Tab</kbd> and search for `3000` to see which processes left that port. If the same project keeps returning under a new PID, check the watcher, service manager, or Compose stack that started it.

<details>
<summary>What gets saved locally?</summary>

While the terminal UI is running, Portfind records when a listener disappears and whether Portfind stopped it. The tray also records stop actions. You can search the most recent 500 events.

| Platform | SQLite history |
| --- | --- |
| Windows | `%LOCALAPPDATA%\portfind\history.db` |
| macOS | `~/Library/Caches/portfind/history.db` |
| Linux | `~/.cache/portfind/history.db` |

</details>

## Windows tray

Open **portfind** from the Start menu or run `portfind-tray`. Click the tray icon to rescan, then open a port’s submenu to see its PID, project, and command.

<p align="center">
  <img src=".github/assets/tray.png" width="560" alt="Portfind’s dark and light Windows tray menus with Node, Python, and PostgreSQL listeners, risk labels, and update controls">
</p>

> [!IMPORTANT]
> In the tray, **Kill** stops a low-risk process immediately. **Kill…** and **Stop container…** ask for confirmation.

The menu shows up to four ports. **More ports** lists up to eight more. Choose **Open terminal** for the full list or **Start with Windows** to launch the tray at sign-in.

## JSON

`portfind --json` scans once, writes JSON to stdout, and exits without opening the UI or writing history. Use the parent process to find out what launched a server.

**PowerShell** · Inspect port 3000

```powershell
(portfind --json | ConvertFrom-Json).ports | Where-Object port -eq 3000
```

**jq** · Show the project and parent of each listener on port 3000

```sh
portfind --json | jq '.ports[] | select(.port == 3000) | {project, process, parent_process}'
```

<details>
<summary>Example response and exit codes</summary>

```json
{
  "ports": [
    {
      "port": 3000,
      "pid": 14208,
      "process": "node",
      "project": "storefront",
      "age_seconds": 840,
      "risk": "LOW",
      "command": "node server.js",
      "parent_pid": 1204,
      "parent_process": "pwsh",
      "container_id": null,
      "image": null
    }
  ],
  "warnings": []
}
```

Unknown values are `null`. For a Docker row, `process` is the container name and `pid` belongs to the Docker process. Use `container_id` and `image` to identify the container.

A successful scan returns `0`, even if some details are missing. Check `warnings` for partial results. A failed scan writes to stderr and returns `1`.

</details>

## Updates and removal

Run `portfind --version` to check your version and `portfind --update` to install the latest release. Set `PORTFIND_NO_UPDATE_CHECK=1` to skip the terminal’s startup update check.

The Windows tray checks in the background. Choose **Check for updates** to check now or **Restart to update** to update both programs and reopen the tray. If you update from the terminal while the tray is open, reopen it afterward.

<details>
<summary>Uninstall Portfind</summary>

Quit the terminal UI and Windows tray before uninstalling.

**Windows PowerShell**

```powershell
irm https://raw.githubusercontent.com/rpratap2111/portfind/main/uninstall.ps1 | iex
```

**macOS and Linux**

```sh
curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/uninstall.sh | sh
```

The uninstaller keeps your local history by default. Set `PORTFIND_PURGE_HISTORY=1` before uninstalling if you want it removed. If you used a custom install directory, set `PORTFIND_INSTALL_DIR` to the same value. For a manual or Go install, remove the binary from where you put it.

</details>

## Contributing

Found a bug? [Open an issue](https://github.com/rpratap2111/portfind/issues/new) with your OS, the output of `portfind --version`, and steps to reproduce it. Redact secrets and private paths from commands or JSON before sharing.

To build and test locally, use the Go version in [go.mod](go.mod).

```sh
git clone https://github.com/rpratap2111/portfind.git
cd portfind
go build ./cmd/portfind
go test ./...
go vet ./...
```

<details>
<summary>Windows tray build and release workflow</summary>

Generate the icons and manifests on Windows, then build the tray with the GUI subsystem.

```powershell
go generate ./cmd/...
go build -ldflags '-H=windowsgui' ./cmd/portfind-tray
```

Pushing a `v*` tag starts the [release workflow](.github/workflows/release.yml). It runs tests on Windows, macOS, and Linux before [GoReleaser](.goreleaser.yaml) publishes the archives and checksums.

</details>

## License

[MIT](LICENSE) © [rpratap2111](https://github.com/rpratap2111)
