# Công dụng: build React và publish ASP.NET Core thành một website cùng nguồn.
param([string]$OutputPath = (Join-Path $PSScriptRoot 'artifacts/site'))
$ErrorActionPreference = 'Stop'
$siteOutput = [System.IO.Path]::GetFullPath($OutputPath)
# Chỉ ghi vào thư mục mới để tránh trộn asset cũ hoặc ghi đè bản triển khai.
if (Test-Path -LiteralPath $siteOutput) { throw "Thư mục đích đã tồn tại. Hãy chọn OutputPath mới: $siteOutput" }
Push-Location (Join-Path $PSScriptRoot 'frontend')
try {
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Build frontend thất bại.' }
} finally { Pop-Location }
& dotnet publish (Join-Path $PSScriptRoot 'backend/VanBan.Api/VanBan.Api.csproj') -c Release -o $siteOutput
if ($LASTEXITCODE -ne 0) { throw 'Publish backend thất bại.' }
$webRoot = Join-Path $siteOutput 'wwwroot'
New-Item -ItemType Directory -Path $webRoot -Force | Out-Null
Copy-Item -Path (Join-Path $PSScriptRoot 'frontend/dist/*') -Destination $webRoot -Recurse
Write-Output "Website đã được đóng gói: $siteOutput"

