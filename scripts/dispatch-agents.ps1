param(
    [ValidateSet("all", "claude", "opencode", "orca", "freebuff")]
    [string]$Target = "all",
    [switch]$Run
)

$RepoRoot = (Resolve-Path "$PSScriptRoot\..").Path
$Prompts = "$RepoRoot\agents\prompts"

$Agents = @(
    @{
        Name = "claude"
        Bin  = "$env:USERPROFILE\.local\bin\claude.exe"
        Cmd  = "claude -p `"Read agents/prompts/claude.md and complete your assigned ChessyOS v1 slice.`""
        Note = "CLI instalado en ~/.local/bin/claude.exe"
    },
    @{
        Name = "opencode"
        Bin  = (Get-Command opencode -ErrorAction SilentlyContinue).Source
        Cmd  = "opencode run `"Read agents/prompts/opencode.md and complete your assigned ChessyOS v1 slice.`""
        Note = "CLI instalado vía npm (opencode.ps1)"
    },
    @{
        Name = "orca"
        Bin  = (Get-Command orca -ErrorAction SilentlyContinue).Source
        Cmd  = "orca open `"$RepoRoot`""
        Note = "CLI/Desktop instalado (actualmente no en ejecución)"
    },
    @{
        Name = "freebuff"
        Bin  = "$env:LOCALAPPDATA\Programs\@codebufffreebuff-desktop\Freebuff.exe"
        Cmd  = "& `"$env:LOCALAPPDATA\Programs\@codebufffreebuff-desktop\Freebuff.exe`""
        Note = "App de escritorio (sin CLI headless); pega agents/prompts/freebuff.md en su chat"
    }
)

Write-Host "=== ChessyOS v1 — AI Agent Dispatch Kit ===" -ForegroundColor Cyan
Write-Host "Modo: $(if ($Run) { 'EJECUTAR' } else { 'VISTA PREVIA (usa -Run para lanzar)' })" -ForegroundColor Gray
Write-Host ""

foreach ($a in $Agents) {
    if ($Target -ne "all" -and $Target -ne $a.Name) { continue }
    $exists = if ($a.Bin) { Test-Path $a.Bin } else { $false }
    $status = if ($exists) { "ENCONTRADO" } else { "NO ENCONTRADO" }
    Write-Host "[$($a.Name.ToUpper())] $status — $($a.Note)" -ForegroundColor $(if ($exists) { "Green" } else { "Yellow" })
    Write-Host "  Prompt: $Prompts\$($a.Name).md"
    Write-Host "  Cmd:    $($a.Cmd)" -ForegroundColor DarkCyan
    if ($Run -and $exists) {
        Push-Location $RepoRoot
        try {
            if ($a.Name -eq "claude") {
                & $a.Bin -p "Read agents/prompts/claude.md and complete your assigned ChessyOS v1 slice."
            } elseif ($a.Name -eq "opencode") {
                opencode run "Read agents/prompts/opencode.md and complete your assigned ChessyOS v1 slice."
            } elseif ($a.Name -eq "orca") {
                orca open "$RepoRoot"
            } elseif ($a.Name -eq "freebuff") {
                Start-Process $a.Bin
            }
        } finally {
            Pop-Location
        }
    }
    Write-Host ""
}
