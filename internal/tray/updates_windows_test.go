package tray

import (
	"testing"
	"time"
)

func TestDisplayVersion(t *testing.T) {
	for in, want := range map[string]string{"1.2.0": "v1.2.0", "v1.2.0": "v1.2.0", "dev": "dev", "": ""} {
		if got := displayVersion(in); got != want {
			t.Errorf("displayVersion(%q) = %q, want %q", in, got, want)
		}
	}
}

func TestUpdateCheckCooldown(t *testing.T) {
	var check updateCheckState
	now := time.Unix(1000, 0)
	if !check.start(now, false) || check.finish() {
		t.Fatal("the first automatic check should run without requesting feedback")
	}
	if check.start(now.Add(time.Minute), false) {
		t.Fatal("automatic checks should respect the cooldown")
	}
	if !check.start(now.Add(recheckOnOpen), false) || check.finish() {
		t.Fatal("an automatic check should run once the cooldown expires")
	}
	if !check.start(now.Add(recheckOnOpen+time.Second), true) || !check.finish() {
		t.Fatal("a manual check should bypass the cooldown and request feedback")
	}
}

func TestManualUpdateCheckJoinsBackgroundCheck(t *testing.T) {
	var check updateCheckState
	now := time.Unix(1000, 0)
	if !check.start(now, false) {
		t.Fatal("the background check should start")
	}
	if check.start(now.Add(time.Second), true) {
		t.Fatal("a manual check should join the check in flight")
	}
	if !check.finish() {
		t.Fatal("the check should report its result to the user")
	}
	if !check.start(now.Add(recheckOnOpen), false) || check.finish() {
		t.Fatal("the next automatic check should not inherit the feedback request")
	}
}
