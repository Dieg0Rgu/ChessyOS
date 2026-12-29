param(
    [string]$KernelSeries = "6.12",
    [int]$Jobs = 2
)

$ErrorActionPreference = "Stop"
$RepoRoot = (Resolve-Path "$PSScriptRoot\..").Path

Write-Host "=== ChessyOS v1.0 — Docker Build Launcher ===" -ForegroundColor Cyan
Write-Host "Kernel LTS series: $KernelSeries | Jobs: $Jobs" -ForegroundColor Gray

# Check Docker daemon
docker info *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "[ERROR] Docker daemon no está en ejecución." -ForegroundColor Red
    Write-Host "En este Acer con ~8 GB RAM, cierra apps pesadas antes de iniciar Docker Desktop." -ForegroundColor Yellow
    Write-Host "Luego vuelve a ejecutar: .\scripts\build-iso.ps1" -ForegroundColor Cyan
    exit 1
}

Write-Host "[1/2] Construyendo imagen builder chessyos-builder..." -ForegroundColor Green
docker build -t chessyos-builder -f "$RepoRoot\build\Dockerfile" "$RepoRoot\build"

Write-Host "[2/2] Descargando kernel.org LTS, compilando bzImage y generando ISO..." -ForegroundColor Green
docker run --rm `
    -v "${RepoRoot}:/workspace" `
    -e "KERNEL_SERIES=$KernelSeries" `
    -e "JOBS=$Jobs" `
    chessyos-builder

Write-Host "[LISTO] Para probar la ISO en una máquina virtual:" -ForegroundColor Green
Write-Host "  .\scripts\run-vm.ps1" -ForegroundColor Cyan
