# Portfind

[![Portfind. Know what you’re killing. An orange pixel-art octopus sits on a terminal.](https://portfind.vercel.app/portfind-social-v2.png)](https://portfind.vercel.app/)

**Port already in use?** Portfind shows which process holds a listening TCP port, which project it belongs to, and what command it’s running. Check the risk level before you stop it.

[Install](#install) · [Try the browser demo](https://portfind.vercel.app/#simulator) · [Troubleshooting guides](https://portfind.vercel.app/guides/) · [GitHub releases](https://github.com/rpratap2111/portfind/releases)

## Install

### Windows

Run the installer in PowerShell on 64-bit Windows 10 or 11.

```powershell
irm https://raw.githubusercontent.com/rpratap2111/portfind/main/install.ps1 | iex
```

This installs `portfind` and the [Windows tray app](#tray-icon-windows) for your user account. Open **portfind** from the Start menu to launch the tray.

### macOS and Linux

Run the installer in your terminal on macOS 12+ or 64-bit Linux.

```sh
curl -fsSL https://raw.githubusercontent.com/rpratap2111/portfind/main/install.sh | sh
```

Both installers choose the archive for your CPU and verify it against the release’s SHA-256 checksum. If your terminal can’t find `portfind` after installation, open a new terminal to pick up the PATH change.

<details>
<summary>Manual download and Go install</summary>

Grab the matching archive from the [latest release](https://github.com/rpratap2111/portfind/releases/latest).

| Platform | x64 / Intel | ARM64 / Apple silicon |
| --- | --- | --- |
| Windows | `portfind_windows_amd64.zip` | `portfind_windows_arm64.zip` |
| macOS | `portfind_darwin_amd64.tar.gz` | `portfind_darwin_arm64.tar.gz` |
| Linux | `portfind_linux_amd64.tar.gz` | `portfind_linux_arm64.tar.gz` |

Extract the archive to a directory on your PATH, or run the binary directly. On Windows, keep `portfind.exe` and `portfind-tray.exe` in the same folder so the tray can launch the terminal and update both programs. Windows and macOS may warn about binaries from a manual download. Use the official release and its `checksums.txt` when installing manually.

With Go 1.26.3 or newer, you can install the terminal app directly.

```sh
go install github.com/rpratap2111/portfind/cmd/portfind@latest
```

The binary goes to `GOBIN` if set, or to the `bin` directory under `GOPATH` by default.

</details>

<details>
<summary>Installer settings and paths</summary>

Set these environment variables before running the installer.

| Variable | Effect |
| --- | --- |
| `PORTFIND_VERSION` | Install a specific release tag, such as `v1.5.5`. |
| `PORTFIND_INSTALL_DIR` | Set the destination directory. |
| `PORTFIND_NO_MODIFY_PATH=1` | Leave persistent PATH settings alone. |
| `PORTFIND_NO_SHORTCUTS=1` | Skip Start menu shortcuts on Windows. |
| `PORTFIND_DOWNLOAD_BASE` | Use a mirror containing the archives and `checksums.txt`. |

The default destination is `%LOCALAPPDATA%\portfind\bin` on Windows and `~/.local/bin` on macOS and Linux. The installers run with your user permissions.

</details>

## Usage

### The terminal UI

```sh
portfind
```

Type a port, process, or project name to filter the list. For example, `node 3000` matches both terms, and `dwa` can find `demo-web-app`.

This example shows two development servers and a database container.

```text
PORT   PID    PROJECT     PROCESS    AGE   RISK    COMMAND
PROCESSES · 2
3000   14208  storefront  node       14m   LOW     node server.js
5173   9812   dashboard   node       42m   LOW     node node_modules/vite/bin/vite.js
DOCKER CONTAINERS · 1
5432   docker shop        shop-db-1  2h    HIGH    docker container · image postgres:16
```

If your server reports `EADDRINUSE` on port `3000`, type `3000` in Portfind and check the **Project** and **Command** columns. If you recognize the listener and want to free the port, select the row and press **Enter**. Review the prompt before confirming.

| Key | Action |
| --- | --- |
| Type | Filter by port, process, project, or Docker image. |
| ↑ / ↓ | Move through the results. |
| Enter | Open the stop confirmation for the selected listener if it can be stopped. |
| Tab | Switch between active ports and local history. |
| Ctrl+R | Rescan immediately. |
| Ctrl+W | Open warnings from the latest scan. |
| Esc | Close a dialog or secondary view, or quit from the port list. |
| Ctrl+C | Quit. |

The list refreshes about every two seconds and preserves your search. [Try the controls in the browser](https://portfind.vercel.app/#simulator).

### Why Portfind?

- **Find the project behind the PID.** Portfind looks for `package.json`, `Cargo.toml`, `go.mod`, or a Git root starting from the process’s working directory. The command line and uptime help distinguish two instances of the same runtime.
- **See what stopping it involves.** Development runtimes, services, databases, and containers get different confirmation prompts. [See the risk tiers](#risk-tiers).
- **Recognize a restart loop.** Portfind flags repeated kills on the same port and records when listeners disappear. [See port fights and history](#port-fights-and-history).
- **Choose how to inspect ports.** Use the [Windows tray](#tray-icon-windows) for quick actions or read [JSON output](#scripting-with---json) from a script.

### Risk tiers

| Tier | Examples | Terminal confirmation |
| --- | --- | --- |
| **LOW** | Recognized development runtimes such as Node, Python, Ruby, Java, and processes started by `go run` | Press `y`. The default is No. |
| **MEDIUM** | Unrecognized processes, many system services, and most Docker containers | Type the process or container name. |
| **HIGH** | Databases, database containers, and processes launched over SSH | Review the warning and type the process or container name. |

Risk tiers are based on process names, parent processes, and container images. Review the project and command before stopping anything important.

Portfind refuses protected system processes and revalidates the target before stopping it. Windows uses a process handle, Linux uses a pidfd when available, and macOS checks the PID and start time. Linux and macOS try a graceful stop before escalating if the process stays up.

### Docker containers

Portfind matches host ports to published ports reported by the Docker engine. You can see the container name, image, and Compose project alongside regular processes. Type `docker` to focus on containers, or filter by an image name such as `postgres`.

Portfind checks that the container still publishes the selected port before requesting a stop through Docker’s API. It uses the local pipe or socket, or a supported `DOCKER_HOST` endpoint. Your user needs access to the engine.

### Tray icon (Windows)

Run `portfind-tray` or open **portfind** from Start. Click the notification-area icon to rescan. The main menu lists up to four ports, with additional entries under **More ports**. **Open terminal** shows the full list.

- **Inspect a port.** Open its submenu for the PID, project, and command. **Kill** takes effect immediately for low-risk entries. **Kill…** asks first for medium- and high-risk entries.
- **Start with Windows.** Launch the tray when you sign in.
- **Check for updates.** Check on demand. The tray also checks in the background and shows **Restart to update** when a newer release is available.

### Scripting with `--json`

```sh
portfind --json
```

This writes the listening TCP ports as JSON to stdout and exits without opening the terminal UI or writing history. The response includes a `ports` array and a `warnings` array. Optional details that Portfind couldn’t read appear as `null`. For Docker entries, `process` is the container name, and `container_id` and `image` identify it. A scan failure prints to stderr and exits with status `1`.

Use **PowerShell** to find port 3000.

```powershell
(portfind --json | ConvertFrom-Json).ports | Where-Object port -eq 3000
```

Use **jq** to list listeners with project information.

```sh
portfind --json | jq '.ports[] | select(.project != null) | {port, process, project}'
```

<details>
<summary>Example JSON response</summary>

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

</details>

### Port fights and history

If Portfind stops listeners on the same port three times within 15 minutes, it flags a possible restart loop. Check which supervisor owns the service, such as `nodemon` or Docker Compose, and stop it there.

Press **Tab** to inspect local history. While the terminal UI is running, it records when processes disappear from a port and whether Portfind stopped them. Tray stop actions are recorded too.

| Platform | Default SQLite history |
| --- | --- |
| Windows | `%LOCALAPPDATA%\portfind\history.db` |
| macOS | `~/Library/Caches/portfind/history.db` |
| Linux | `~/.cache/portfind/history.db` |

## Update and uninstall

| Command | What it does |
| --- | --- |
| `portfind --update` | Fetch and verify the latest release, then update the installed binaries. |
| `portfind --version` or `portfind -v` | Print the running version. |
| `portfind --help` or `portfind -h` | Show CLI options and terminal controls. |

On Windows, **Restart to update** updates both executables and reopens the tray. If you update from the terminal while the tray is open, reopen the tray afterward. For a Go install, rerun `go install` to update it.

Set `PORTFIND_NO_UPDATE_CHECK=1` to skip the terminal app’s startup update check.

<details>
<summary>Uninstall commands</summary>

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

## Limitations

- Portfind reports **listening TCP ports**. UDP sockets and outbound connections are outside the scan.
- OS permissions can limit what Portfind can read. **Ctrl+W** shows the warnings. Use an elevated session when you need to inspect another user’s processes or a system service.
- Project attribution follows the process’s current working directory, with its executable’s directory as a fallback. Moving directories or launching through a supervisor can affect attribution.
- The notification-area app is available on Windows. The terminal and JSON modes run on all supported platforms.

For specific errors, see [ports on Windows](https://portfind.vercel.app/guides/kill-process-on-port-windows/), [Node.js EADDRINUSE](https://portfind.vercel.app/guides/fix-eaddrinuse-address-already-in-use/), or [Docker port conflicts](https://portfind.vercel.app/guides/docker-port-already-allocated/).

## Build from source

Use the Go version in [go.mod](go.mod).

```sh
git clone https://github.com/rpratap2111/portfind.git
cd portfind
go build ./cmd/portfind
go test ./...
go vet ./...
```

On Windows, build the tray app with its GUI subsystem.

```powershell
go generate ./cmd/...
go build -ldflags '-H=windowsgui' ./cmd/portfind-tray
```

The generator adds the Windows icons and manifests. The scanner uses each OS’s interfaces directly, and the SQLite driver is pure Go.

Contributions and bug reports are welcome. For a bug report, include the Portfind version, your OS, and the steps to reproduce it. [Open an issue](https://github.com/rpratap2111/portfind/issues/new)

### Releasing

The [release workflow](.github/workflows/release.yml) runs on `v*` tag pushes. It tests on Windows, macOS, and Linux, then GoReleaser publishes the packages and checksums.

## License

Portfind is released under the [MIT License](LICENSE).
