param([switch]$Stop, [switch]$Open)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$local = Join-Path $root ".local"
$node = Join-Path $local "node-v22.24.0-win-x64\node.exe"
$mongo = Join-Path $local "mongodb-win32-x86_64-windows-7.0.26\bin\mongod.exe"
$firebase = Join-Path $local "tools\node_modules\firebase-tools\lib\bin\firebase.js"
$url = "http://127.0.0.1:3000"
$env:PATH = (Split-Path -Parent $node) + ";" + $env:PATH
$env:FIREBASE_CLI_DISABLE_UPDATE_CHECK = "true"
$env:CI = "true"
$env:PORT = "3000"
$env:MONGODB_URI = "mongodb://127.0.0.1:27119/cbit_qa"
$env:FIREBASE_API_KEY = ""

function Get-DemoProcess($name) {
    $file = Join-Path $local "$name.pid"
    if (!(Test-Path -LiteralPath $file)) { return }
    $procId = [int](Get-Content -LiteralPath $file -Raw)
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$procId"
    if ($proc -and $proc.CommandLine -like "*$root*" -and
        ($proc.ExecutablePath -eq $node -or $proc.ExecutablePath -eq $mongo)) { return $proc }
}

function Start-DemoProcess($name, $exe, $arguments, $port) {
    $running = Get-DemoProcess $name
    if ($running) { return }
    $socket = New-Object System.Net.Sockets.TcpClient
    try { $socket.Connect("127.0.0.1", $port) } catch {} finally { $inUse = $socket.Connected; $socket.Dispose() }
    if ($inUse) { throw "Port $port is already in use. Check $name before restarting." }
    Write-Host "Starting $name..."
    $proc = Start-Process -FilePath $exe -ArgumentList $arguments -WindowStyle Hidden -WorkingDirectory $root -PassThru `
        -RedirectStandardOutput "$local\$name.log" -RedirectStandardError "$local\$name.err"
    $proc.Id | Set-Content -LiteralPath "$local\$name.pid"
}

function Wait-DemoEndpoint($name, $endpoint) {
    for ($i = 0; $i -lt 90; $i++) {
        try {
            $response = Invoke-WebRequest -Uri $endpoint -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) { return }
        } catch {}
        $procId = [int](Get-Content -LiteralPath "$local\$name.pid" -Raw)
        if (!(Get-Process -Id $procId -ErrorAction SilentlyContinue)) { break }
        Start-Sleep -Milliseconds 500
    }
    Get-Content -LiteralPath "$local\$name.log","$local\$name.err" -Tail 12
    throw "$name did not start. See $local for logs."
}

if ($Stop) {
    if (Get-DemoProcess "auth") {
        $body = @{ path = "$local\accounts"; initiatedBy = "command"; targets = @("auth") } | ConvertTo-Json
        Invoke-RestMethod -Method Post -Uri "http://127.0.0.1:4400/_admin/export" -ContentType "application/json" -Body $body -TimeoutSec 15 | Out-Null
    }
    foreach ($name in @("app", "auth")) {
        $proc = Get-DemoProcess $name
        if ($proc) { Stop-Process -Id $proc.ProcessId }
    }
    if (Get-DemoProcess "mongo") {
        & $node "$PSScriptRoot\shutdown-db.js"
        if ($LASTEXITCODE) { throw "MongoDB shutdown failed." }
    }
    Write-Host "Local demo stopped."
    exit 0
}

if (!(Test-Path -LiteralPath $firebase)) {
    throw "Run scripts\prepare.ps1 first."
}
New-Item -ItemType Directory -Path "$local\db" -Force | Out-Null
Start-DemoProcess "mongo" $mongo "--bind_ip 127.0.0.1 --port 27119 --dbpath `"$local\db`" --logpath `"$local\mongod.log`" --logappend" 27119
$authArgs = "`"$firebase`" emulators:start --only auth --project demo-cbit --non-interactive"
if (Test-Path -LiteralPath "$local\accounts\firebase-export-metadata.json") { $authArgs += " --import .local/accounts" }
Start-DemoProcess "auth" $node $authArgs 9099
Wait-DemoEndpoint "auth" "http://127.0.0.1:9099/"
Start-DemoProcess "app" $node "`"$root\backend\server.js`"" 3000
Wait-DemoEndpoint "app" "$url/api/health"
& $node "$PSScriptRoot\seed.js"
if ($LASTEXITCODE) { throw "Could not prepare example questions." }
if (!(Test-Path -LiteralPath "$root\frontend\build\index.html")) { throw "Run scripts\prepare.ps1 to build the frontend." }
Write-Host "Ready at $url"
if ($Open) { Start-Process $url }


