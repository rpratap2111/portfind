//go:build windows

package tray

import (
	"fmt"
	"sync"
	"time"

	"github.com/getlantern/systray"

	"github.com/rpratap2111/portfind/assets"
	"github.com/rpratap2111/portfind/internal/history"
	"github.com/rpratap2111/portfind/internal/inspector"
	"github.com/rpratap2111/portfind/internal/kill"
	"github.com/rpratap2111/portfind/internal/risk"
	"github.com/rpratap2111/portfind/internal/scan"
)

// slot is one pre-created port menu item. systray can't remove items, so the
// menu has maxPortItems slots that are retitled and shown or hidden.
//
// Each port is a submenu: clicking the port itself does nothing, and killing
// takes a second, deliberate click on the Kill item beneath its details.
type slot struct {
	item                  *systray.MenuItem // ":3000  node (my-app)   LOW ▸"
	pid, project, command *systray.MenuItem // read-only details
	killItem              *systray.MenuItem // "Kill node" / "Kill postgres…"
	entry                 inspector.PortEntry
	used                  bool
}

type app struct {
	opts Options
	ins  inspector.PortInspector
	hist *history.Store // nil if the database could not be opened
	hwnd uintptr        // systray's hidden window; 0 if not found

	mu    sync.Mutex // guards slots' entries and the menu items' state
	slots []*slot

	summary, fight, more, empty, overflow *systray.MenuItem
	startup                               *systray.MenuItem // "Start with Windows" checkbox

	// Updates (see updates_windows.go).
	updateInfo, updateNow *systray.MenuItem // "vX is available" / "Restart to update"
	latest                string            // newer release found by the last check
	updateCheck           updateCheckState
	updating              bool
	restart               *RestartError // set when an update installed; Run returns it
}

// Options configure Run.
type Options struct {
	Version     string // this build's version without "v", or "dev"
	UpdatedFrom string // set by the previous instance after "Restart to update"
}

// Run shows the tray icon and blocks until the user quits. It returns
// ErrAlreadyRunning if another instance is active, and a *RestartError after
// "Restart to update" installed a new version, which the caller should start
// once Run has returned (and so released the single-instance lock).
func Run(opts Options) error {
	release, err := singleInstance()
	if err != nil {
		return err
	}
	defer release()

	a := &app{opts: opts, ins: inspector.New()}
	var histErr error
	if path, err := history.DefaultPath(); err != nil {
		histErr = err
	} else if a.hist, err = history.Open(path); err != nil {
		histErr = err
	}

	systray.Run(func() { a.onReady(histErr) }, a.onExit)
	if a.restart != nil {
		return a.restart
	}
	return nil
}

func (a *app) onReady(histErr error) {
	systray.SetIcon(assets.Icon)
	systray.SetTooltip("portfind")

	disabledItem("portfind\t" + displayVersion(a.opts.Version))
	a.summary = disabledItem("Checking listening ports…")
	a.fight = hiddenItem()
	systray.AddSeparator()
	for i := 0; i < maxPortItems; i++ {
		var item *systray.MenuItem
		if i < quickPortItems {
			item = systray.AddMenuItem("", "")
		} else {
			if a.more == nil {
				a.more = systray.AddMenuItem("More ports", "Show additional listening ports")
			}
			item = a.more.AddSubMenuItem("", "")
		}
		// Sub-items must be added while the parent is visible (systray
		// converts it to a submenu then); hiding keeps the submenu attached.
		s := &slot{item: item}
		s.pid = s.item.AddSubMenuItem("", "")
		s.project = s.item.AddSubMenuItem("", "")
		s.command = s.item.AddSubMenuItem("", "")
		for _, info := range []*systray.MenuItem{s.pid, s.project, s.command} {
			info.Disable()
		}
		s.killItem = s.item.AddSubMenuItem("", "")
		s.item.Hide()
		a.slots = append(a.slots, s)
		go a.watchSlot(s)
	}
	a.more.Hide()
	a.empty = hiddenItem()
	a.overflow = hiddenItem()
	systray.AddSeparator()
	a.updateInfo = hiddenItem()
	a.updateNow = systray.AddMenuItem("Restart to update", "Download the new version, verify it, and restart")
	a.updateNow.Hide()
	openTUI := systray.AddMenuItem("Open terminal", "Open portfind in a new terminal window")
	if a.canCheckForUpdates() {
		checkUpdate := systray.AddMenuItem("Check for updates", "Look for the latest Portfind release on GitHub")
		go a.watch(checkUpdate, func() { a.checkOnce(true) })
	}
	a.startup = systray.AddMenuItemCheckbox("Start with Windows", "Start the portfind tray icon when you sign in", false)
	systray.AddSeparator()
	quit := systray.AddMenuItem("Quit Portfind", "Close the portfind tray icon")
	go a.watch(openTUI, func() {
		if err := launchTUI(); err != nil {
			a.notify("Couldn't open the terminal UI", err.Error(), notifyError)
		}
	})
	go a.watch(a.startup, a.toggleStartup)
	go a.watch(a.updateNow, a.installUpdate)
	go a.watch(quit, systray.Quit)

	hwnd, err := findTrayWindow()
	if err == nil {
		a.hwnd = hwnd
		err = installClickHook(hwnd, &a.mu, func() {
			a.refresh()
			go a.checkOnce(false)
		})
	}
	if err != nil {
		// Without the hook the menu still works, but only reflects the scan
		// from startup; say so rather than silently showing stale data.
		ShowError(fmt.Errorf("portfind can't refresh its menu when clicked (%v). The port list will only update when the tray app restarts.", err))
	}

	a.refresh()
	if histErr != nil {
		a.notify("portfind history unavailable", histErr.Error(), notifyWarning)
	}
	if opts := a.opts; opts.UpdatedFrom != "" {
		a.notify("portfind updated to "+displayVersion(opts.Version), "Updated from "+displayVersion(opts.UpdatedFrom)+".", notifyInfo)
	}
	go a.checkForUpdates()
}

func (a *app) onExit() {
	if a.hist != nil {
		a.hist.Close()
	}
}

// watch runs fn for every click on item. systray drops clicks that arrive
// while nobody is receiving, so the handler runs on its own goroutine and the
// loop goes straight back to listening.
func (a *app) watch(item *systray.MenuItem, fn func()) {
	for range item.ClickedCh {
		go fn()
	}
}

func (a *app) watchSlot(s *slot) {
	for range s.killItem.ClickedCh {
		a.mu.Lock()
		e, ok := s.entry, s.used
		a.mu.Unlock()
		if ok {
			go a.kill(e)
		}
	}
}

// refresh rescans and rebuilds the menu. It runs on the tray's UI thread
// right before the menu opens (see installClickHook), and once at startup.
func (a *app) refresh() {
	res, err := scan.Run(a.ins)

	a.mu.Lock()
	defer a.mu.Unlock()

	if err != nil {
		a.summary.SetTitle(escapeMenuText("Scan failed: " + err.Error()))
		for _, s := range a.slots {
			s.used = false
			s.item.Hide()
		}
		for _, item := range []*systray.MenuItem{a.fight, a.more, a.empty, a.overflow} {
			item.Hide()
		}
		return
	}

	shown, hidden, overflow := menuPorts(res.Entries, len(a.slots))
	summary := listeningPortsLabel(len(res.Entries))
	if hidden > 0 {
		a.summary.SetTitle(fmt.Sprintf("%s · %d hidden", summary, hidden))
	} else {
		a.summary.SetTitle(summary)
	}
	systray.SetTooltip("portfind: " + summary)

	for i, s := range a.slots {
		if i >= len(shown) {
			s.used = false
			s.item.Hide()
			continue
		}
		s.entry, s.used = shown[i], true
		pid, project, command := portDetails(shown[i])
		s.item.SetTitle(menuLabel(shown[i]))
		s.pid.SetTitle(pid)
		s.project.SetTitle(project)
		s.command.SetTitle(command)
		s.killItem.SetTitle(killLabel(shown[i]))
		s.item.Show()
	}

	if count := len(shown) - quickPortItems; count > 0 {
		a.more.SetTitle(fmt.Sprintf("More ports\t%d", count))
		a.more.Show()
	} else {
		a.more.Hide()
	}
	setInfo(a.empty, len(shown) == 0, "No manageable ports")
	setInfo(a.overflow, overflow > 0, fmt.Sprintf("%d more in the terminal", overflow))

	label := ""
	if a.hist != nil {
		fights, err := a.hist.PortFights(time.Now().Add(-history.FightWindow), history.FightThreshold)
		if err != nil {
			label = "History error: " + err.Error()
		} else {
			label = fightLabel(fights)
		}
	}
	setInfo(a.fight, label != "", escapeMenuText(label))
	a.syncStartupCheck()
}

// syncStartupCheck makes the checkbox match the registry, which the user can
// also change from Task Manager or the uninstaller.
func (a *app) syncStartupCheck() {
	on, err := autostartEnabled()
	if err != nil {
		a.startup.SetTitle(escapeMenuText("Start with Windows (unavailable: " + err.Error() + ")"))
		a.startup.Disable()
		return
	}
	if on {
		a.startup.Check()
	} else {
		a.startup.Uncheck()
	}
}

func (a *app) toggleStartup() {
	a.mu.Lock()
	want := !a.startup.Checked()
	a.mu.Unlock()

	if err := setAutostart(want); err != nil {
		a.notify("Couldn't change Start with Windows", err.Error(), notifyError)
		return
	}
	a.mu.Lock()
	a.syncStartupCheck()
	a.mu.Unlock()
	if want {
		a.notify("portfind will start with Windows", "The tray icon will appear when you sign in.", notifyInfo)
	} else {
		a.notify("portfind won't start with Windows", "Start it from the Start menu when you need it.", notifyInfo)
	}
}

// kill runs the risk-tiered kill flow for an entry picked from the menu:
// LOW kills straight away, MEDIUM and HIGH ask first. Every outcome ends in
// a notification.
func (a *app) kill(e inspector.PortEntry) {
	if e.RiskTier != risk.Low {
		ok, err := confirmDialog("portfind: confirm kill", confirmText(e), e.RiskTier == risk.High)
		if err != nil {
			a.notify(killFailedTitle(e), "Couldn't show the confirmation dialog: "+err.Error(), notifyError)
			return
		}
		if !ok {
			return
		}
	}

	if err := kill.Terminate(a.ins, kill.TargetOf(e)); err != nil {
		a.notify(killFailedTitle(e), err.Error(), notifyError)
		return
	}
	if a.hist != nil {
		err := a.hist.Record(history.Event{
			At: time.Now(), Port: e.Port, PID: e.PID, Process: e.Process,
			Project: e.ProjectName, KilledViaPortfind: true,
		})
		if err != nil {
			a.notify(killedTitle(e), killedBody(e)+" (not saved to history: "+err.Error()+")", notifyWarning)
			return
		}
	}
	a.notify(killedTitle(e), killedBody(e), notifyInfo)
}

// notify shows a toast, falling back to a dialog so a result is never lost.
func (a *app) notify(title, body string, kind notifyKind) {
	if err := showBalloon(a.hwnd, title, body, kind); err != nil {
		if kind == notifyInfo {
			ShowInfo(title + "\n\n" + body)
		} else {
			ShowError(fmt.Errorf("%s\n\n%s", title, body))
		}
	}
}

func disabledItem(title string) *systray.MenuItem {
	item := systray.AddMenuItem(title, "")
	item.Disable()
	return item
}

func hiddenItem() *systray.MenuItem {
	item := disabledItem("")
	item.Hide()
	return item
}

// setInfo shows a disabled informational item with title, or hides it.
func setInfo(item *systray.MenuItem, show bool, title string) {
	if !show {
		item.Hide()
		return
	}
	item.SetTitle(title)
	item.Show()
}
