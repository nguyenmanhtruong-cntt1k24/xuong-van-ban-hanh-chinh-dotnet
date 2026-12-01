param([string]$Output)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$sourceRoot = [System.IO.Path]::GetFullPath($PSScriptRoot)
if (-not $Output) { $Output = Join-Path $sourceRoot ('source-dotnet-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.zip') }
$archivePath = [System.IO.Path]::GetFullPath($Output)
if (Test-Path -LiteralPath $archivePath) { throw 'Tệp đích đã tồn tại; chọn tên mới.' }
$allowedTop = @('VanBan.sln', 'README.md', 'ARCHITECTURE.md', 'DATABASE.md', 'global.json', 'run-local.ps1', 'chay-web.bat', 'start.ps1', 'Dockerfile', '.dockerignore', '.gitignore', 'package-source.ps1', 'export-neon-snapshot.py')
$allowedDirs = @('backend', 'frontend', 'database')
$deniedDirs = @('node_modules', 'bin', 'obj', 'dist', '.git', 'private', 'verification', 'publish', 'local-runtime')
$files = Get-ChildItem -LiteralPath $sourceRoot -File -Recurse | Where-Object {
    $relative = $_.FullName.Substring($sourceRoot.Length + 1)
    $parts = $relative -split '[\\/]'
    $permittedRoot = ($parts.Count -eq 1 -and $allowedTop -contains $relative) -or ($parts.Count -gt 1 -and $allowedDirs -contains $parts[0])
    $blockedPart = @($parts | Where-Object { $deniedDirs -contains $_ }).Count -gt 0
    $isFrontendEnvExample = $relative.Replace('\', '/') -ceq 'frontend/.env.example'
    $blockedName = ($_.Name -like '.env*' -and -not $isFrontendEnvExample) -or $_.Name -like '*local.json' -or $_.Name -like '*.log' -or $_.Name -like '*.user' -or $_.Name -like '*.zip' -or $_.Name -like 'RIENG-TU*' -or $_.Name -like 'visual-*.png'
    $permittedRoot -and -not $blockedPart -and -not $blockedName
}
if (@($files).Count -eq 0) { throw 'Không tìm thấy mã nguồn để đóng gói.' }
$stream = [System.IO.File]::Open($archivePath, [System.IO.FileMode]::CreateNew)
try {
    $zip = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create, $true)
    try {
        $manifest = @()
        foreach ($file in ($files | Sort-Object FullName)) {
            $relative = $file.FullName.Substring($sourceRoot.Length + 1).Replace('\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.FullName, $relative) | Out-Null
            $manifest += (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant() + '  ' + $relative
        }
        $entry = $zip.CreateEntry('SHA256SUMS.txt')
        $writer = [System.IO.StreamWriter]::new($entry.Open(), [System.Text.UTF8Encoding]::new($false))
        try { $writer.Write(($manifest -join "`n") + "`n") } finally { $writer.Dispose() }
    } finally { $zip.Dispose() }
} finally { $stream.Dispose() }
Get-Item -LiteralPath $archivePath | Select-Object FullName, Length
Get-FileHash -LiteralPath $archivePath -Algorithm SHA256
