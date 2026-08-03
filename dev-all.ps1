Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = $PSScriptRoot
$folders = @(
    @{ Name = 'backend'; Path = Join-Path $repoRoot 'backend' },
    @{ Name = 'clinic-public'; Path = Join-Path $repoRoot 'clinic-public' },
    @{ Name = 'clinic-staff'; Path = Join-Path $repoRoot 'clinic-staff' }
)

Write-Host 'Installing dependencies in all folders...' -ForegroundColor Cyan
foreach ($folder in $folders) {
    Write-Host "Installing in $($folder.Name)..." -ForegroundColor Yellow
    Push-Location $folder.Path
    try {
        npm install
        if ($LASTEXITCODE -ne 0) {
            throw "npm install failed in $($folder.Name)"
        }
    }
    finally {
        Pop-Location
    }
}

Write-Host 'Starting development servers...' -ForegroundColor Green
foreach ($folder in $folders) {
    $job = Start-Job -Name "dev-$($folder.Name)" -ScriptBlock {
        param($folderPath)
        Set-Location $folderPath
        npm run dev
    } -ArgumentList $folder.Path

    Write-Host "Started $($folder.Name) in background (Job ID: $($job.Id))" -ForegroundColor Green
}

Write-Host 'Use Get-Job and Receive-Job to view logs.' -ForegroundColor Cyan
