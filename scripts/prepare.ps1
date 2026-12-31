$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$local = Join-Path $root ".local"
New-Item -ItemType Directory -Path "$local\tools" -Force | Out-Null

function Get-Archive($url, $filename, $digest) {
    if (!(Test-Path -LiteralPath $filename)) {
        & curl.exe -fsSL --retry 2 -o $filename $url
        if ($LASTEXITCODE) { throw "Download failed for $filename" }
    }
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $filename).Hash -ne $digest) {
        throw "File checksum mismatch for $filename. Inspect the file before proceeding."
    }
}

$nodeDir = "$local\node-v22.24.0-win-x64"
if (!(Test-Path -LiteralPath "$nodeDir\node.exe")) {
    Get-Archive "https://nodejs.org/dist/v22.24.0/node-v22.24.0-win-x64.zip" "$local\node.zip" "4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366"
    & tar.exe -xf "$local\node.zip" -C $local
    if ($LASTEXITCODE) { throw "Could not install project-local Node.js" }
}
$env:Path = "$nodeDir;" + $env:Path
$mongoDir = "mongodb-win32-x86_64-windows-7.0.26"
if (!(Test-Path -LiteralPath "$local\$mongoDir\bin\mongod.exe")) {
    Get-Archive "https://fastdl.mongodb.org/windows/mongodb-windows-x86_64-7.0.26.zip" "$local\mongo.zip" "9ec43d80342ad0c447c62ff2a3f87a1c36258426b0dcd43e8a875b0bc6d60b56"
    & tar.exe -xf "$local\mongo.zip" -C $local "$mongoDir/bin/mongod.exe" "$mongoDir/LICENSE-Community.txt" "$mongoDir/THIRD-PARTY-NOTICES"
    if ($LASTEXITCODE) { throw "Could not install project-local MongoDB" }
}
Copy-Item -Path "$PSScriptRoot\tools\package*.json" -Destination "$local\tools"
foreach ($folder in @($root, "$root\frontend", "$local\tools")) {
    $options = @("ci", "--prefix", $folder, "--no-fund", "--no-audit")
    if ($folder -eq "$root\frontend") { $options += "--legacy-peer-deps" }
    & npm.cmd @options
    if ($LASTEXITCODE) { throw "Dependency installation failed in $folder." }
}
& "$PSScriptRoot\build.ps1"
Write-Host "Setup complete. Open Start Demo.cmd."
