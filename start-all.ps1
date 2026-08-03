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

Write-Host 'Building all apps...' -ForegroundColor Cyan
foreach ($folder in $folders) {
    if ($folder.Name -eq 'backend') {
        continue
    }

    Write-Host "Building $($folder.Name)..." -ForegroundColor Yellow
    Push-Location $folder.Path
    try {
        npm run build
        if ($LASTEXITCODE -ne 0) {
            throw "Build failed in $($folder.Name)"
        }
    }
    finally {
        Pop-Location
    }
}

Write-Host 'Starting production servers...' -ForegroundColor Green
foreach ($folder in $folders) {
    $job = Start-Job -Name "start-$($folder.Name)" -ScriptBlock {
        param($folderPath, $folderName)
        Set-Location $folderPath
        if ($folderName -eq 'backend') {
            npm start
        } else {
            npm start
        }
    } -ArgumentList $folder.Path, $folder.Name

    Write-Host "Started $($folder.Name) in background (Job ID: $($job.Id))" -ForegroundColor Green
}

Write-Host 'Use Get-Job and Receive-Job to view logs.' -ForegroundColor Cyan
