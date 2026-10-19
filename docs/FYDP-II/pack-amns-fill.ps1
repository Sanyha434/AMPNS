$ErrorActionPreference = "Continue"
$Desktop = [Environment]::GetFolderPath("Desktop")
$Root = Join-Path $Desktop "AMNS-fill"
$Zip = Join-Path $Desktop "AMNS-fill.zip"
$Src = "D:\USP"

if (Test-Path $Root) { Remove-Item $Root -Recurse -Force }
if (Test-Path $Zip) { Remove-Item $Zip -Force }

New-Item -ItemType Directory -Path $Root | Out-Null
$Report = Join-Path $Root "FYDP-II-Final-Report"
$Code = Join-Path $Root "Source-Code"
$Db = Join-Path $Root "Database-Dataset"
New-Item -ItemType Directory -Path $Report, $Code, $Db | Out-Null

Copy-Item "$Src\docs\FYDP-II\USB-ROOT-README.md" (Join-Path $Root "README.md")
Copy-Item "$Src\docs\FYDP-II\FYDP-II_Final_Report.md" (Join-Path $Report "FYDP-II_Final_Report.md")
if (Test-Path "$Src\docs\FYDP-II\downloads\FYDP-II_Final_Report.html") {
  Copy-Item "$Src\docs\FYDP-II\downloads\FYDP-II_Final_Report.html" (Join-Path $Report "FYDP-II_Final_Report.html")
}

Copy-Item "$Src\docs\FYDP-II\ampns-schema.sql" (Join-Path $Db "ampns-schema.sql")
Copy-Item "$Src\docs\FYDP-II\SEED_AND_DATASET.txt" (Join-Path $Db "SEED_AND_DATASET.txt")

$dumpExe = "C:\Program Files\MariaDB 12.3\bin\mysqldump.exe"
$mysqladmin = "C:\Program Files\MariaDB 12.3\bin\mysqladmin.exe"
$mysqld = "C:\Program Files\MariaDB 12.3\bin\mysqld.exe"
$serverUp = $false
if (Test-Path $mysqladmin) {
  cmd /c "`"$mysqladmin`" ping -u root --password= 1>nul 2>nul"
  if ($LASTEXITCODE -eq 0) { $serverUp = $true }
}
if (-not $serverUp -and (Test-Path $mysqld)) {
  Start-Process $mysqld -ArgumentList "--console" -WindowStyle Hidden
  Start-Sleep -Seconds 10
  cmd /c "`"$mysqladmin`" ping -u root --password= 1>nul 2>nul"
  if ($LASTEXITCODE -eq 0) { $serverUp = $true }
}
if ($serverUp -and (Test-Path $dumpExe)) {
  $dumpOut = Join-Path $Db "ampns-live-dump.sql"
  cmd /c "`"$dumpExe`" -u root --password= --databases ampns --routines --events --single-transaction" | Set-Content -Path $dumpOut -Encoding utf8
  if (-not (Test-Path $dumpOut) -or (Get-Item $dumpOut).Length -lt 200) {
    if (Test-Path $dumpOut) { Remove-Item $dumpOut -Force }
  }
}

$sheet = "https://docs.google.com/spreadsheets/d/1tFIe8NCm7osu-5IAsP5rerHNe-Ms3y9eFb87_WT9wcc/export?format=csv"
try {
  Invoke-WebRequest -Uri $sheet -OutFile (Join-Path $Db "university-records.csv") -UseBasicParsing
} catch {
  "Sheet export failed: $_" | Set-Content (Join-Path $Db "university-records-EXPORT-FAILED.txt")
}

Copy-Item "$Src\docker-compose.yml" (Join-Path $Code "docker-compose.yml")
Copy-Item "$Src\.env.example" (Join-Path $Code ".env.example")
New-Item -ItemType Directory -Path (Join-Path $Code "mysql") | Out-Null
Copy-Item "$Src\mysql\init.sql" (Join-Path $Code "mysql\init.sql")

$apiDest = Join-Path $Code "apps\api"
$webDest = Join-Path $Code "apps\web"
New-Item -ItemType Directory -Path $apiDest, $webDest | Out-Null

robocopy "$Src\apps\api\src" "$apiDest\src" /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
Copy-Item "$Src\apps\api\package.json" "$apiDest\"
Copy-Item "$Src\apps\api\package-lock.json" "$apiDest\"
Copy-Item "$Src\apps\api\tsconfig.json" "$apiDest\"
if (Test-Path "$Src\apps\api\Dockerfile") { Copy-Item "$Src\apps\api\Dockerfile" "$apiDest\" }
if (Test-Path "$Src\apps\api\.dockerignore") { Copy-Item "$Src\apps\api\.dockerignore" "$apiDest\" }
if (Test-Path "$Src\apps\api\.env.example") { Copy-Item "$Src\apps\api\.env.example" "$apiDest\" }

robocopy "$Src\apps\web\app" "$webDest\app" /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null
if (Test-Path "$Src\apps\web\components") { robocopy "$Src\apps\web\components" "$webDest\components" /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null }
if (Test-Path "$Src\apps\web\lib") { robocopy "$Src\apps\web\lib" "$webDest\lib" /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null }
if (Test-Path "$Src\apps\web\public") { robocopy "$Src\apps\web\public" "$webDest\public" /E /NFL /NDL /NJH /NJS /nc /ns /np | Out-Null }
Copy-Item "$Src\apps\web\package.json" "$webDest\"
Copy-Item "$Src\apps\web\package-lock.json" "$webDest\"
Copy-Item "$Src\apps\web\tsconfig.json" "$webDest\"
Copy-Item "$Src\apps\web\next.config.ts" "$webDest\"
if (Test-Path "$Src\apps\web\next-env.d.ts") { Copy-Item "$Src\apps\web\next-env.d.ts" "$webDest\" }
if (Test-Path "$Src\apps\web\Dockerfile") { Copy-Item "$Src\apps\web\Dockerfile" "$webDest\" }
if (Test-Path "$Src\apps\web\.dockerignore") { Copy-Item "$Src\apps\web\.dockerignore" "$webDest\" }

Compress-Archive -Path $Root -DestinationPath $Zip -Force
Get-ChildItem $Root -Recurse -File | Select-Object FullName, Length | Format-Table -AutoSize
Write-Host "ZIP=$Zip"
Write-Host "ZIP_SIZE=$((Get-Item $Zip).Length)"
