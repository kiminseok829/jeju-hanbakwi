# 앱을 에뮬레이터에 띄우고, lib/ 의 .dart 파일이 저장될 때마다 자동으로 다시 그립니다(hot reload).
# 왜: "flutter run" 은 터미널에서 r 을 눌러야만 다시 그려서, 고칠 때마다 손으로 누르기 번거롭기 때문.
# 쓰는 법: app\dev.cmd 를 더블클릭하거나, app 폴더에서 .\dev.cmd
# 이 창에서 누를 수 있는 키: r 다시 그리기 · R 처음부터 다시 시작 · q 끝내기

$ErrorActionPreference = 'Stop'
$app = Split-Path $PSScriptRoot          # app 폴더
Set-Location $app

# 1) 켜진 안드로이드 에뮬레이터가 없으면 첫 번째 에뮬레이터를 켭니다.
if (-not ((flutter devices) -match 'emulator-')) {
    $id = ((flutter emulators) -match ' • .* • android') | Select-Object -First 1
    if (-not $id) { throw '안드로이드 에뮬레이터가 없어요. 안드로이드 스튜디오의 Device Manager 에서 하나 만들어 주세요.' }
    $id = ($id -split ' • ')[0].Trim()
    Write-Host "에뮬레이터 켜는 중: $id"
    flutter emulators --launch $id | Out-Null
    while (-not ((flutter devices) -match 'emulator-')) { Start-Sleep -Seconds 3 }
}

# 2) flutter run 을 띄우되, 입력(키)은 이 스크립트가 대신 넣어 줍니다.
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = 'cmd.exe'
$psi.Arguments = '/c flutter run -d emulator --dart-define-from-file=env.json'
$psi.UseShellExecute = $false
$psi.RedirectStandardInput = $true
$run = [System.Diagnostics.Process]::Start($psi)

# 3) lib/ 의 .dart 파일이 바뀌면 "r"(hot reload) 을 보냅니다.
$watch = New-Object System.IO.FileSystemWatcher (Join-Path $app 'lib'), '*.dart'
$watch.IncludeSubdirectories = $true
$any = [System.IO.WatcherChangeTypes]::All
while (-not $run.HasExited) {
    $got = $watch.WaitForChanged($any, 300)
    if (-not $got.TimedOut) {
        # 한 번 저장할 때 바뀜 알림이 여러 번 와서, 조용해질 때까지 기다렸다가 한 번만 보냅니다.
        while (-not $watch.WaitForChanged($any, 400).TimedOut) { }
        Write-Host "`n[자동] $($got.Name) 바뀜 → 다시 그리기(hot reload)" -ForegroundColor Yellow
        $run.StandardInput.WriteLine('r')
    }
    # 이 창에서 누른 키(r · R · q 등)는 그대로 flutter run 에 전달
    while ([Console]::KeyAvailable) {
        $run.StandardInput.WriteLine([Console]::ReadKey($true).KeyChar)
    }
}
