//go:build windows

package tray

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"

	"github.com/getlantern/systray"

	"github.com/rpratap2111/portfind/internal/update"
)

const (
	firstUpdateCheck = 30 * time.Second // let sign-in settle first
	updateCheckEvery = 15 * time.Minute
	recheckOnOpen    = 2 * time.Minute
)

// Automatic checks share a cooldown even if GitHub is unreachable. A manual
// check bypasses the cooldown or requests feedback from the check in flight.
type updateCheckState struct {
	mu          sync.Mutex
	lastStarted time.Time
	running     bool
	requested   bool
}

func (s *updateCheckState) start(now time.Time, manual bool) bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	if s.running {
		s.requested = s.requested || manual
		return false
	}
	if !manual && now.Sub(s.lastStarted) < recheckOnOpen {
		return false
	}
	s.lastStarted = now
	s.running, s.requested = true, manual
	return true
}

func (s *updateCheckState) finish() bool {
	s.mu.Lock()
	defer s.mu.Unlock()
	requested := s.requested
	s.running, s.requested = false, false
	return requested
}

// RestartError is returned by Run after "Restart to update" installed a new
// version: the caller should start Path with Args.
type RestartError struct {
	Path string
	Args []string
}

func (e *RestartError) Error() string { return "restart to finish updating" }

// displayVersion adds the "v": "1.2.0" -> "v1.2.0"; "dev" stays "dev".
func displayVersion(v string) string {
	if v == "" || v == "dev" || strings.HasPrefix(v, "v") {
		return v
	}
	return "v" + v
}

// updater returns an Updater for this install. It targets portfind.exe next
// to the tray: that's the program --version can safely be run on (running
// the tray exe would start another tray), and the update replaces every
// portfind executable in the folder, the tray included.
func (a *app) updater() (*update.Updater, error) {
	u, err := update.New(a.opts.Version)
	if err != nil {
		return nil, err
	}
	u.Exe = filepath.Join(filepath.Dir(u.Exe), "portfind.exe")
	if _, err := os.Stat(u.Exe); err != nil {
		return nil, fmt.Errorf("portfind.exe isn't next to the tray app (%s), so it can't be updated in place; reinstall with the installer instead", filepath.Dir(u.Exe))
	}
	return u, nil
}

// checkForUpdates looks for a newer release shortly after start and then
// periodically. Development builds never check.
func (a *app) checkForUpdates() {
	if !a.canCheckForUpdates() {
		return
	}
	time.Sleep(firstUpdateCheck)
	for {
		a.checkOnce(false)
		time.Sleep(updateCheckEvery)
	}
}

func (a *app) canCheckForUpdates() bool {
	return a.opts.Version != "dev" && a.opts.Version != ""
}

func (a *app) checkOnce(manual bool) {
	if !a.canCheckForUpdates() || !a.updateCheck.start(time.Now(), manual) {
		return
	}
	if manual {
		a.mu.Lock()
		if a.latest == "" && !a.updating {
			a.updateInfo.SetTitle("Checking for updates…")
			a.updateInfo.Show()
		}
		a.mu.Unlock()
	}

	u, err := update.New(a.opts.Version)
	var latest string
	var newer bool
	if err == nil {
		latest, newer, err = u.Check()
	}

	a.mu.Lock()
	defer a.mu.Unlock()
	reportResult := a.updateCheck.finish()
	if a.updating {
		return
	}
	if err != nil {
		if a.latest == "" {
			a.updateInfo.SetTitle(escapeMenuText("Couldn't check for updates: " + truncate(err.Error(), 60)))
			a.updateInfo.Show()
		}
		if reportResult {
			go a.notify("Couldn't check for updates", err.Error(), notifyWarning)
		}
		return
	}
	if !newer {
		a.latest = ""
		a.updateInfo.Hide()
		a.updateNow.Hide()
		if reportResult {
			go a.notify("Portfind is up to date", "You're running "+displayVersion(a.opts.Version)+".", notifyInfo)
		}
		return
	}
	announce := a.latest != latest
	a.latest = latest
	a.updateInfo.SetTitle(fmt.Sprintf("portfind %s is available", latest))
	a.updateInfo.Show()
	a.updateNow.SetTitle("Restart to update")
	a.updateNow.Enable()
	a.updateNow.Show()
	if announce || reportResult {
		go a.notify("portfind "+latest+" is available", "Click the tray icon, then Restart to update.", notifyInfo)
	}
}

// installUpdate runs when "Restart to update" is clicked: it installs the new
// version (verified, as for `portfind --update`) and then quits so main can
// start the new tray.
func (a *app) installUpdate() {
	a.mu.Lock()
	if a.updating || a.latest == "" {
		a.mu.Unlock()
		return
	}
	a.updating = true
	target := a.latest
	a.updateInfo.SetTitle(fmt.Sprintf("Downloading portfind %s…", target))
	a.updateNow.Disable()
	a.mu.Unlock()

	res, err := a.install()
	if err != nil {
		a.mu.Lock()
		a.updating = false
		a.updateInfo.SetTitle(fmt.Sprintf("portfind %s is available", target))
		a.updateNow.Enable()
		a.mu.Unlock()
		a.notify("Update failed", err.Error(), notifyError)
		return
	}
	if !res.Updated { // someone else updated in the meantime
		a.mu.Lock()
		a.updating, a.latest = false, ""
		a.updateInfo.Hide()
		a.updateNow.Hide()
		a.mu.Unlock()
		return
	}

	dir := filepath.Dir(res.Path)
	a.restart = &RestartError{
		Path: filepath.Join(dir, "portfind-tray.exe"),
		Args: []string{"--updated-from", a.opts.Version},
	}
	systray.Quit()
}

type installed struct {
	Updated bool
	Path    string // portfind.exe that was updated
}

func (a *app) install() (installed, error) {
	u, err := a.updater()
	if err != nil {
		return installed{}, err
	}
	res, err := u.Run()
	if err != nil {
		return installed{}, err
	}
	return installed{Updated: res.Updated, Path: u.Exe}, nil
}
