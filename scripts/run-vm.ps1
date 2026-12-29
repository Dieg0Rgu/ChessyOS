param(
    [string]$IsoPath = "$PSScriptRoot\..\dist\ChessyOS-v1.0-x86_64.iso",
    [int]$MemoryMB = 1024,
    [int]$Cpus = 2
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path $IsoPath)) {
    Write-Host "[ERROR] No se encontró la ISO: $IsoPath" -ForegroundColor Red
    Write-Host "Compílala primero ejecutando:" -ForegroundColor Yellow
    Write-Host "  .\scripts\build-iso.ps1" -ForegroundColor Cyan
    exit 1
}

$qemu = Get-Command qemu-system-x86_64 -ErrorAction SilentlyContinue
if (-not $qemu) {
    $candidates = @(
        "C:\Program Files\qemu\qemu-system-x86_64.exe",
        "C:\Program Files (x86)\qemu\qemu-system-x86_64.exe"
    )
    $found = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($found) {
        $qemu = $found
    } else {
        Write-Host "[ERROR] QEMU no está instalado en este equipo." -ForegroundColor Red
        Write-Host "Instálalo con winget:" -ForegroundColor Yellow
        Write-Host "  winget install --id SoftwareFreedomConservancy.QEMU -e" -ForegroundColor Cyan
        exit 1
    }
} else {
    $qemu = $qemu.Source
}

Write-Host "[ChessyOS] Arrancando $IsoPath en QEMU ($MemoryMB MB RAM, $Cpus vCPU)..." -ForegroundColor Cyan
& $qemu `
    -m $MemoryMB `
    -smp $Cpus `
    -cdrom $IsoPath `
    -boot d `
    -vga std `
    -display gtk `
    -serial stdio `
    -name "ChessyOS v1.0 (Blue Cheese)"
