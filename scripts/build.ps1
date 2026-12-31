$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$env:Path = "$root\.local\node-v22.24.0-win-x64;" + $env:Path
# react-scripts 4 uses Webpack 4, which needs the legacy OpenSSL provider at build time.
$env:NODE_OPTIONS = '--openssl-legacy-provider'
$env:GENERATE_SOURCEMAP = 'false'
$env:REACT_APP_FIREBASE_API_KEY = ''
& npm.cmd run build --prefix frontend
if ($LASTEXITCODE) { throw 'React build failed.' }
