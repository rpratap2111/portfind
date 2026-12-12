export const groups = [
  ['Getting started', [
    ['overview', 'Overview', 'Find and stop local processes by port'],
    ['simulator', 'Playground', 'Try the terminal simulator, JSON output and Windows tray'],
    ['installation', 'Installation', 'Install or uninstall on Windows, macOS or Linux, use Go or build from source'],
    ['why-portfind', 'Why portfind?', 'Compare features with other port tools'],
  ]],
  ['How it works', [
    ['risk-tiers', 'Risk tiers', 'Low, medium and high risk confirmations'],
    ['provenance', 'Project detection', 'Project provenance from package.json, Cargo.toml, go.mod and Git'],
    ['port-fights', 'Port conflicts', 'Find port fights and processes that restart under nodemon or pm2'],
    ['docker', 'Docker containers', 'Inspect published ports and stop containers'],
    ['history', 'Port history', 'Find the local SQLite log of freed ports'],
  ]],
  ['Reference', [
    ['json-scripting', 'JSON output', 'Use the --json CLI flag in scripts and CI'],
    ['scripting-recipes', 'PowerShell and jq', 'Scripting recipes for filtering ports and projects'],
    ['keybindings', 'Keyboard shortcuts', 'Terminal keybindings for navigation, search and kill'],
    ['limitations', 'Platform support', 'Windows, macOS and Linux permissions and limitations'],
    ['guides', 'Troubleshooting guides', 'Port already in use, EADDRINUSE and Docker port allocation errors'],
  ]],
];
