//go:build windows

package tray

import (
	"runtime"
	"strings"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"
)

const (
	menuTypeOwnerDraw  = 0x0100
	menuTypeSeparator  = 0x0800
	menuStateDisabled  = 0x0003
	menuStateChecked   = 0x0008
	menuInfoBackground = 0x0002
	menuItemAppearance = 0x0121 // MIIM_FTYPE | MIIM_DATA | MIIM_STATE
)

var (
	modGDI = windows.NewLazySystemDLL("gdi32.dll")

	procGetMenuInfo      = modUser32.NewProc("GetMenuInfo")
	procSetMenuInfo      = modUser32.NewProc("SetMenuInfo")
	procGetMenuItemCount = modUser32.NewProc("GetMenuItemCount")
	procGetMenuItemInfo  = modUser32.NewProc("GetMenuItemInfoW")
	procSetMenuItemInfo  = modUser32.NewProc("SetMenuItemInfoW")
	procSystemParameters = modUser32.NewProc("SystemParametersInfoW")
	procFillRect         = modUser32.NewProc("FillRect")
	procDrawText         = modUser32.NewProc("DrawTextW")
	procGetCursorPos     = modUser32.NewProc("GetCursorPos")
	procWindowFromPoint  = modUser32.NewProc("WindowFromPoint")
	procGetDPIForWindow  = modUser32.NewProc("GetDpiForWindow")
	procLoadImage        = modUser32.NewProc("LoadImageW")
	procDrawIcon         = modUser32.NewProc("DrawIconEx")
	procDestroyIcon      = modUser32.NewProc("DestroyIcon")
	procGetClassName     = modUser32.NewProc("GetClassNameW")
	procGetWindowRect    = modUser32.NewProc("GetWindowRect")
	procGetClientRect    = modUser32.NewProc("GetClientRect")
	procClientToScreen   = modUser32.NewProc("ClientToScreen")
	procSetWindowRgn     = modUser32.NewProc("SetWindowRgn")
	procCreateRoundRgn   = modGDI.NewProc("CreateRoundRectRgn")

	procCreateSolidBrush = modGDI.NewProc("CreateSolidBrush")
	procCreateFont       = modGDI.NewProc("CreateFontW")
	procDeleteObject     = modGDI.NewProc("DeleteObject")
	procSaveDC           = modGDI.NewProc("SaveDC")
	procRestoreDC        = modGDI.NewProc("RestoreDC")
	procSelectObject     = modGDI.NewProc("SelectObject")
	procGetStockObject   = modGDI.NewProc("GetStockObject")
	procSetDCBrushColor  = modGDI.NewProc("SetDCBrushColor")
	procSetTextColor     = modGDI.NewProc("SetTextColor")
	procSetBkMode        = modGDI.NewProc("SetBkMode")
	procRoundRect        = modGDI.NewProc("RoundRect")
	procExcludeClipRect  = modGDI.NewProc("ExcludeClipRect")
)

type menuInfo struct {
	size, mask, style, maxHeight uint32
	background                   uintptr
	contextHelpID                uint32
	data                         uintptr
}

type menuItemInfo struct {
	size, mask, kind, state, id uint32
	subMenu, checked, unchecked uintptr
	data                        uintptr
	text                        *uint16
	textLength                  uint32
	bitmap                      uintptr
}

type menuMeasureItem struct {
	controlType, controlID, itemID, width, height uint32
	data                                          uintptr
}

type menuDrawItem struct {
	controlType, controlID, itemID, action, state uint32
	menu, dc                                      uintptr
	rect                                          menuRect
	data                                          uintptr
}

type menuPoint struct{ x, y int32 }
type menuRect struct{ left, top, right, bottom int32 }

func (r menuRect) inset(x, y int32) menuRect {
	return menuRect{r.left + x, r.top + y, r.right - x, r.bottom - y}
}

// Windows accessibility APIs read this name from the item's native data.
// The name and its UTF-16 buffer are pinned for the duration of the popup.
type accessibleMenuName struct {
	signature, length uint32
	text              *uint16
}

type menuRow struct {
	name                     accessibleMenuName
	title, trailing, port    string
	header, separator, info  bool
	leading, ending, submenu bool
}

type menuRowChange struct {
	pos      uintptr
	original menuItemInfo
}

type styledPopup struct {
	original menuInfo
	rows     []menuRowChange
}

type menuPalette struct {
	bg, text, muted, hover, line, accent uintptr
	low, medium, high                    uintptr
}

func menuRGB(rgb uint32) uintptr {
	// Win32 COLORREF stores red in the low byte.
	return uintptr((rgb&0xff)<<16 | (rgb & 0xff00) | rgb>>16)
}

func trayMenuPalette(dark bool) menuPalette {
	if dark {
		return menuPalette{
			bg: menuRGB(0x202020), text: menuRGB(0xf5f3ef), muted: menuRGB(0xb9b5b0),
			hover: menuRGB(0x383430), line: menuRGB(0x45413e), accent: menuRGB(0xff874d),
			low: menuRGB(0x86d5a6), medium: menuRGB(0xecc071), high: menuRGB(0xff968a),
		}
	}
	return menuPalette{
		bg: menuRGB(0xfaf9f6), text: menuRGB(0x211f1c), muted: menuRGB(0x5f5a54),
		hover: menuRGB(0xede6df), line: menuRGB(0xded9d2), accent: menuRGB(0xa83c11),
		low: menuRGB(0x236542), medium: menuRGB(0x79511c), high: menuRGB(0x9c322c),
	}
}

func useNativeMenuColors() bool {
	const (
		spiGetHighContrast = 0x0042
		spiGetScreenReader = 0x0046
	)
	contrast := struct {
		size, flags uint32
		scheme      *uint16
	}{}
	contrast.size = uint32(unsafe.Sizeof(contrast))
	ok, _, _ := procSystemParameters.Call(spiGetHighContrast, uintptr(contrast.size), uintptr(unsafe.Pointer(&contrast)), 0)
	if ok == 0 || contrast.flags&1 != 0 {
		return true
	}
	var screenReader int32
	procSystemParameters.Call(spiGetScreenReader, 0, uintptr(unsafe.Pointer(&screenReader)), 0)
	return screenReader != 0
}

func trayUsesDarkMode() bool {
	key, err := registry.OpenKey(registry.CURRENT_USER, `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`, registry.QUERY_VALUE)
	if err != nil {
		return false
	}
	defer key.Close()
	// Follow the notification area's theme, including Windows' mixed mode.
	light, _, err := key.GetIntegerValue("SystemUsesLightTheme")
	if err != nil {
		light, _, err = key.GetIntegerValue("AppsUseLightTheme")
	}
	return err == nil && light == 0
}

func trayMenuDPI() int32 {
	var point menuPoint
	if procGetDPIForWindow.Find() == nil {
		if ok, _, _ := procGetCursorPos.Call(uintptr(unsafe.Pointer(&point))); ok != 0 {
			packed := uintptr(uint64(uint32(point.x)) | uint64(uint32(point.y))<<32)
			if window, _, _ := procWindowFromPoint.Call(packed); window != 0 {
				if dpi, _, _ := procGetDPIForWindow.Call(window); dpi != 0 {
					return int32(dpi)
				}
			}
		}
	}
	return 96
}

type menuStyle struct {
	palette                                     menuPalette
	dpi                                         int32
	brush, textFont, smallFont, titleFont, icon uintptr
	popups                                      map[uintptr]styledPopup
	items                                       map[uintptr]*menuRow
	rounded                                     map[uintptr]menuRect
	pins                                        runtime.Pinner
}

func (m *menuStyle) px(dips int32) int32 { return (dips*m.dpi + 48) / 96 }

func newMenuStyle() *menuStyle {
	if useNativeMenuColors() {
		return nil
	}
	m := &menuStyle{
		palette: trayMenuPalette(trayUsesDarkMode()), dpi: trayMenuDPI(),
		popups: make(map[uintptr]styledPopup), items: make(map[uintptr]*menuRow),
		rounded: make(map[uintptr]menuRect),
	}
	m.brush, _, _ = procCreateSolidBrush.Call(m.palette.bg)
	m.textFont = m.font(13, 400)
	m.smallFont = m.font(12, 400)
	m.titleFont = m.font(15, 600)
	if m.brush == 0 || m.textFont == 0 || m.smallFont == 0 || m.titleFont == 0 {
		m.close()
		return nil
	}
	// go-winres embeds the same app icon used in Explorer under resource ID 1.
	var module windows.Handle
	if windows.GetModuleHandleEx(windows.GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT, nil, &module) == nil {
		px := uintptr(m.px(16))
		m.icon, _, _ = procLoadImage.Call(uintptr(module), 1, 1, px, px, 0)
	}
	return m
}

func nativePopupWindow(hwnd uintptr) bool {
	thread, err := windows.GetWindowThreadProcessId(windows.HWND(hwnd), nil)
	if err != nil || thread != windows.GetCurrentThreadId() {
		return false
	}
	var class [16]uint16
	procGetClassName.Call(hwnd, uintptr(unsafe.Pointer(&class[0])), uintptr(len(class)))
	return windows.UTF16ToString(class[:]) == "#32768"
}

// WM_ENTERIDLE supplies the popup window after Windows has sized it.
func (m *menuStyle) roundPopup(hwnd uintptr) {
	if !nativePopupWindow(hwnd) {
		return
	}
	var window, client menuRect
	var origin menuPoint
	if ok, _, _ := procGetWindowRect.Call(hwnd, uintptr(unsafe.Pointer(&window))); ok == 0 {
		return
	}
	if ok, _, _ := procGetClientRect.Call(hwnd, uintptr(unsafe.Pointer(&client))); ok == 0 {
		return
	}
	if ok, _, _ := procClientToScreen.Call(hwnd, uintptr(unsafe.Pointer(&origin))); ok == 0 {
		return
	}
	// Clip to the client area to remove the old raised frame. Some Windows
	// themes draw the frame's edge in the client area, so keep a pixel inset.
	left, top := origin.x-window.left, origin.y-window.top
	bounds := menuRect{
		left:   max(1, left),
		top:    max(1, top),
		right:  min(window.right-window.left-1, left+client.right),
		bottom: min(window.bottom-window.top-1, top+client.bottom),
	}
	diameter := m.px(20)
	if bounds.right-bounds.left <= diameter || bounds.bottom-bounds.top <= diameter || m.rounded[hwnd] == bounds {
		return
	}
	region, _, _ := procCreateRoundRgn.Call(
		uintptr(bounds.left), uintptr(bounds.top), uintptr(bounds.right), uintptr(bounds.bottom),
		uintptr(diameter), uintptr(diameter),
	)
	if region == 0 {
		return
	}
	if ok, _, _ := procSetWindowRgn.Call(hwnd, region, 1); ok != 0 {
		m.rounded[hwnd] = bounds // Windows takes ownership of the region.
	} else {
		procDeleteObject.Call(region)
	}
}

func (m *menuStyle) font(size int32, weight uintptr) uintptr {
	family, _ := windows.UTF16PtrFromString("Segoe UI")
	font, _, _ := procCreateFont.Call(
		uintptr(-m.px(size)), 0, 0, 0, weight, 0, 0, 0, 1, 0, 0, 5, 0,
		uintptr(unsafe.Pointer(family)),
	)
	return font
}

func itemInfoAt(menu, pos uintptr) (menuItemInfo, string, bool) {
	const mask = menuItemAppearance | 0x40 | 4 // MIIM_STRING | MIIM_SUBMENU
	var buffer [512]uint16
	info := menuItemInfo{mask: mask, text: &buffer[0], textLength: uint32(len(buffer))}
	info.size = uint32(unsafe.Sizeof(info))
	ok, _, _ := procGetMenuItemInfo.Call(menu, pos, 1, uintptr(unsafe.Pointer(&info)))
	return info, windows.UTF16ToString(buffer[:]), ok != 0
}

// apply temporarily styles the existing native menu items. Windows still owns
// selection, focus, submenus, clipping and command dispatch.
func (m *menuStyle) apply(menu uintptr) {
	if _, applied := m.popups[menu]; applied {
		return
	}
	count, _, _ := procGetMenuItemCount.Call(menu)
	if int32(count) <= 0 {
		return
	}
	original := menuInfo{mask: menuInfoBackground}
	original.size = uint32(unsafe.Sizeof(original))
	if ok, _, _ := procGetMenuInfo.Call(menu, uintptr(unsafe.Pointer(&original))); ok == 0 {
		return
	}
	styled := original
	styled.background = m.brush
	if ok, _, _ := procSetMenuInfo.Call(menu, uintptr(unsafe.Pointer(&styled))); ok == 0 {
		return
	}
	popup := styledPopup{original: original}
	for pos := uintptr(0); pos < count; pos++ {
		item, label, ok := itemInfoAt(menu, pos)
		if !ok || item.kind&menuTypeOwnerDraw != 0 {
			continue
		}
		title, trailing, _ := strings.Cut(label, "\t")
		row := &menuRow{
			title: strings.ReplaceAll(title, "&&", "&"), trailing: trailing,
			header: pos == 0 && title == "portfind", separator: item.kind&menuTypeSeparator != 0,
			info:    item.state&menuStateDisabled != 0,
			leading: pos == 0, ending: pos == count-1, submenu: item.subMenu != 0,
		}
		accessibleText := row.title
		if row.submenu {
			if port, process, ok := strings.Cut(row.title, "  "); ok && strings.HasPrefix(port, ":") {
				row.port = port
				row.title = process
			}
		}
		if trailing != "" {
			accessibleText += ", " + trailing
		}
		if row.port != "" && trailing != "" {
			accessibleText += " risk"
		}
		name, _ := windows.UTF16FromString(accessibleText)
		row.name = accessibleMenuName{signature: 0xaa0df00d, length: uint32(len(name) - 1), text: &name[0]}
		m.pins.Pin(row)
		m.pins.Pin(row.name.text)
		data := uintptr(unsafe.Pointer(&row.name))
		m.items[data] = row

		item.mask = menuItemAppearance
		item.text = nil
		replacement := item
		replacement.kind = (item.kind &^ menuTypeSeparator) | menuTypeOwnerDraw
		if row.separator {
			replacement.state |= menuStateDisabled
		}
		replacement.data = data
		if ok, _, _ := procSetMenuItemInfo.Call(menu, pos, 1, uintptr(unsafe.Pointer(&replacement))); ok != 0 {
			popup.rows = append(popup.rows, menuRowChange{pos, item})
		}
	}
	m.popups[menu] = popup
}

func (m *menuStyle) close() {
	if m == nil {
		return
	}
	for hwnd := range m.rounded {
		if nativePopupWindow(hwnd) {
			procSetWindowRgn.Call(hwnd, 0, 0)
		}
	}
	for menu, popup := range m.popups {
		for _, change := range popup.rows {
			original := change.original
			procSetMenuItemInfo.Call(menu, change.pos, 1, uintptr(unsafe.Pointer(&original)))
		}
		original := popup.original
		procSetMenuInfo.Call(menu, uintptr(unsafe.Pointer(&original)))
	}
	m.pins.Unpin()
	for _, handle := range []uintptr{m.brush, m.textFont, m.smallFont, m.titleFont} {
		if handle != 0 {
			procDeleteObject.Call(handle)
		}
	}
	if m.icon != 0 {
		procDestroyIcon.Call(m.icon)
	}
}

func (m *menuStyle) rowHeight(row *menuRow) int32 {
	switch {
	case row.separator:
		return 7
	case row.header:
		return 28
	case row.info:
		return 22
	default:
		return 25
	}
}

func (m *menuStyle) measure(item *menuMeasureItem) bool {
	const odtMenu = 1
	if item == nil || item.controlType != odtMenu {
		return false
	}
	row := m.items[item.data]
	if row == nil {
		return false
	}
	height := m.rowHeight(row)
	if row.leading {
		height += 5
	}
	if row.ending {
		height += 5
	}
	item.width = uint32(m.px(238))
	item.height = uint32(m.px(height))
	return true
}

func (m *menuStyle) draw(item *menuDrawItem) bool {
	const (
		odtMenu     = 1
		odsSelected = 0x0001
		odsDisabled = 0x0006 // ODS_GRAYED | ODS_DISABLED
		odsChecked  = 0x0008
	)
	if item == nil || item.controlType != odtMenu {
		return false
	}
	row := m.items[item.data]
	if row == nil {
		return false
	}
	dc, rect, colors := item.dc, item.rect, m.palette
	procFillRect.Call(dc, uintptr(unsafe.Pointer(&rect)), m.brush)
	saved, _, _ := procSaveDC.Call(dc)
	if saved == 0 {
		return true
	}
	defer func() {
		procRestoreDC.Call(dc, saved)
		if row.submenu {
			// Windows draws its own submenu arrow after WM_DRAWITEM. Exclude
			// only the arrow gutter so it can't draw a second one over ours.
			area := item.rect
			procExcludeClipRect.Call(dc, uintptr(area.right-m.px(22)), uintptr(area.top), uintptr(area.right), uintptr(area.bottom))
		}
	}()

	if row.leading {
		rect.top += m.px(5)
	}
	if row.ending {
		rect.bottom -= m.px(5)
	}
	if row.separator {
		line := rect.inset(m.px(11), 0)
		line.top = (rect.top + rect.bottom) / 2
		line.bottom = line.top + m.px(1)
		m.fill(dc, line, colors.line)
		return true
	}
	color, font := colors.text, m.textFont
	if item.state&odsDisabled != 0 {
		color, font = colors.muted, m.smallFont
	} else if item.state&odsSelected != 0 {
		m.round(dc, rect.inset(m.px(5), m.px(1)), colors.hover)
	}

	text := rect.inset(m.px(17), 0)
	// Keep labels clear of the submenu chevron.
	text.right -= m.px(3)
	if row.trailing != "" {
		label := text
		label.left = label.right - m.px(56)
		text.right = label.left - m.px(5)
		value := row.trailing
		trailingColor := colors.muted
		switch value {
		case "LOW":
			value = "Low"
			trailingColor = colors.low
		case "MEDIUM":
			value = "Medium"
			trailingColor = colors.medium
		case "HIGH":
			value = "High"
			trailingColor = colors.high
		}
		m.text(dc, label, value, m.smallFont, trailingColor, true)
	}
	if row.header {
		color, font = colors.text, m.titleFont
		if m.icon != 0 {
			size := m.px(16)
			y := (rect.top + rect.bottom - size) / 2
			procDrawIcon.Call(dc, uintptr(text.left), uintptr(y), m.icon, uintptr(size), uintptr(size), 0, 0, 3)
			text.left += m.px(23)
		}
	}
	if row.submenu {
		arrow := rect
		arrow.right -= m.px(7)
		arrow.left = arrow.right - m.px(10)
		m.text(dc, arrow, "›", m.titleFont, colors.muted, true)
	}
	if row.port != "" {
		port := text
		port.right = port.left + m.px(43)
		text.left = port.right + m.px(5)
		portColor := colors.muted
		if item.state&odsSelected != 0 {
			portColor = colors.accent
		}
		m.text(dc, port, row.port, m.smallFont, portColor, false)
	}
	if item.state&odsChecked != 0 {
		check := rect
		check.left += m.px(4)
		check.right = text.left
		m.text(dc, check, "✓", m.smallFont, colors.accent, false)
	}
	m.text(dc, text, row.title, font, color, false)
	return true
}

func (m *menuStyle) fill(dc uintptr, rect menuRect, color uintptr) {
	brush, _, _ := procGetStockObject.Call(18) // DC_BRUSH
	procSetDCBrushColor.Call(dc, color)
	procFillRect.Call(dc, uintptr(unsafe.Pointer(&rect)), brush)
}

func (m *menuStyle) round(dc uintptr, rect menuRect, color uintptr) {
	brush, _, _ := procGetStockObject.Call(18) // DC_BRUSH
	pen, _, _ := procGetStockObject.Call(8)    // NULL_PEN
	procSelectObject.Call(dc, brush)
	procSelectObject.Call(dc, pen)
	procSetDCBrushColor.Call(dc, color)
	radius := uintptr(m.px(8))
	procRoundRect.Call(dc, uintptr(rect.left), uintptr(rect.top), uintptr(rect.right), uintptr(rect.bottom), radius, radius)
}

func (m *menuStyle) text(dc uintptr, rect menuRect, label string, font, color uintptr, right bool) {
	const (
		drawRight = 0x0002
		drawLine  = 0x0004 | 0x0020 | 0x0800 | 0x8000 // VCENTER | SINGLELINE | NOPREFIX | END_ELLIPSIS
	)
	if label == "" || rect.left >= rect.right {
		return
	}
	wide, err := windows.UTF16PtrFromString(label)
	if err != nil {
		return
	}
	flags := uintptr(drawLine)
	if right {
		flags |= drawRight
	}
	procSelectObject.Call(dc, font)
	procSetBkMode.Call(dc, 1) // TRANSPARENT
	procSetTextColor.Call(dc, color)
	procDrawText.Call(dc, uintptr(unsafe.Pointer(wide)), ^uintptr(0), uintptr(unsafe.Pointer(&rect)), flags)
}
