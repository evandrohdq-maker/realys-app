@echo off
rem Realyz Estudio: instala e configura o OBS para transmitir qualquer jogo no Realyz.
rem Pede a permissao do Windows (administrador) uma vez, para instalar e configurar.
chcp 65001 >nul
title Realyz Estudio
net session >nul 2>&1
if errorlevel 1 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText('%~f0',[Text.Encoding]::UTF8); $i=$t.IndexOf('#'+'#PS1'); Invoke-Expression $t.Substring($i)"
pause
exit /b
##PS1
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$API = 'https://api.realyz.com.br'
function Diz($t, $c = 'White') { Write-Host $t -ForegroundColor $c }

Diz ''
Diz '  ==============================================' Yellow
Diz '   REALYZ ESTÚDIO · transmita qualquer jogo' Yellow
Diz '  ==============================================' Yellow
Diz ''
Diz '  Vamos instalar e configurar o OBS (grátis, o programa dos streamers)'
Diz '  e ligar ele à sua conta do Realyz. Leva uns 2 minutos.'
Diz ''

# 1) OBS instalado?
$obsDir = Join-Path $env:ProgramFiles 'obs-studio\bin\64bit'
$obs = Join-Path $obsDir 'obs64.exe'
if (-not (Test-Path $obs)) {
  Diz '  [1/4] Instalando o OBS…' Cyan
  $ok = $false
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    try {
      winget install -e --id OBSProject.OBSStudio --silent --accept-package-agreements --accept-source-agreements | Out-Null
      $ok = Test-Path $obs
    } catch {}
  }
  if (-not $ok) {
    $rel = Invoke-RestMethod 'https://api.github.com/repos/obsproject/obs-studio/releases/latest' -Headers @{ 'User-Agent' = 'RealyzEstudio' }
    $asset = $rel.assets | Where-Object { $_.name -match 'Windows.*Installer\.exe$' -and $_.name -notmatch 'arm64' } | Select-Object -First 1
    if (-not $asset) { throw 'Não achei o instalador do OBS. Baixe em obsproject.com e rode este programa de novo.' }
    $tmp = Join-Path $env:TEMP $asset.name
    Diz "        baixando $($asset.name)…"
    Invoke-WebRequest $asset.browser_download_url -OutFile $tmp -UseBasicParsing
    Start-Process $tmp -ArgumentList '/S' -Wait
  }
  if (-not (Test-Path $obs)) { throw 'O OBS não foi instalado. Tente de novo ou instale pelo site obsproject.com.' }
} else {
  Diz '  [1/4] OBS já instalado.' Green
}

# 2) Ligar à conta do Realyz pelo código de 6 números
Diz ''
Diz '  [2/4] No Realyz: Ao vivo › Entrar ao vivo › "Realyz Estúdio" › Gerar código.' Cyan
$lig = $null
while (-not $lig) {
  $cod = (Read-Host '        Digite o código de 6 números').Trim() -replace '\D', ''
  try {
    $lig = Invoke-RestMethod -Method Post -Uri "$API/estudio/parear" -ContentType 'application/json' -Body (@{ codigo = $cod } | ConvertTo-Json)
  } catch {
    Diz '        Código inválido ou vencido. Gere outro no Realyz e digite de novo.' Red
  }
}
Diz "        Ligado à conta de $($lig.nome)." Green

# 3) Configurar o OBS: perfil, cena (jogo + tela + webcam) e envio para o Realyz
Diz ''
Diz '  [3/4] Configurando a transmissão…' Cyan
Get-Process obs64 -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
$cfg = Join-Path $env:APPDATA 'obs-studio'
$perfil = Join-Path $cfg 'basic\profiles\Realyz'
$cenas = Join-Path $cfg 'basic\scenes'
New-Item -ItemType Directory -Force -Path $perfil, $cenas | Out-Null
Add-Type -AssemblyName System.Windows.Forms
$tela = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$W = $tela.Width; $H = $tela.Height
$utf8 = New-Object System.Text.UTF8Encoding($false)

$ini = @"
[General]
Name=Realyz

[Output]
Mode=Simple

[SimpleOutput]
VBitrate=2500
ABitrate=160
StreamEncoder=x264
Preset=veryfast

[Video]
BaseCX=$W
BaseCY=$H
OutputCX=1280
OutputCY=720
FPSType=0
FPSCommon=30

[Audio]
SampleRate=48000
ChannelSetup=Stereo
"@
[IO.File]::WriteAllText((Join-Path $perfil 'basic.ini'), $ini, $utf8)

$servico = @{ type = 'whip_custom'; settings = @{ server = "$($lig.whip)?token=$([uri]::EscapeDataString($lig.token))"; bearer_token = $lig.token } } | ConvertTo-Json -Depth 5
[IO.File]::WriteAllText((Join-Path $perfil 'service.json'), $servico, $utf8)

# Webcam: a primeira câmera do computador (o OBS reconhece pelo nome e pelo endereço do aparelho).
$camId = ''
$cam = Get-CimInstance Win32_PnPEntity | Where-Object { $_.PNPClass -in @('Camera', 'Image') -and $_.Status -eq 'OK' } | Select-Object -First 1
if ($cam) {
  $caminho = '\\?\' + ($cam.PNPDeviceID.ToLower() -replace '\\', '#') + '#{65e8773d-8f56-11d0-a3b9-00a0c9223196}\global'
  $camId = "$($cam.Name):$caminho"
}
$g = { [guid]::NewGuid().ToString() }
$uTela = & $g; $uJogo = & $g; $uCam = & $g; $uCena = & $g
$camW = [int]($W * 0.22); $camH = [int]($camW * 3 / 4)
function Item($nome, $uuid, $id, $x, $y, $bw, $bh) {
  @{ name = $nome; source_uuid = $uuid; visible = $true; locked = $false; rot = 0.0; id = $id
     pos = @{ x = $x; y = $y }; scale = @{ x = 1.0; y = 1.0 }; align = 5
     bounds_type = 2; bounds_align = 0; bounds = @{ x = $bw; y = $bh }
     crop_left = 0; crop_top = 0; crop_right = 0; crop_bottom = 0; group_item_backup = $false }
}
$colecao = @{
  name = 'Realyz'
  current_scene = 'Realyz'; current_program_scene = 'Realyz'
  scene_order = @(@{ name = 'Realyz' })
  DesktopAudioDevice1 = @{ id = 'wasapi_output_capture'; versioned_id = 'wasapi_output_capture'; name = 'Som do computador'; uuid = (& $g); settings = @{ device_id = 'default' } }
  AuxAudioDevice1 = @{ id = 'wasapi_input_capture'; versioned_id = 'wasapi_input_capture'; name = 'Microfone'; uuid = (& $g); settings = @{ device_id = 'default' } }
  sources = @(
    @{ id = 'scene'; versioned_id = 'scene'; name = 'Realyz'; uuid = $uCena; settings = @{ id_counter = 3; custom_size = $false; items = @(
        (Item 'Tela' $uTela 1 0 0 $W $H),
        (Item 'Jogo' $uJogo 2 0 0 $W $H),
        (Item 'Webcam' $uCam 3 ($W - $camW - [int]($W * 0.02)) ($H - $camH - [int]($H * 0.03)) $camW $camH)
      ) } },
    # Tela inteira por baixo (jogos em janela, como o RubinOT) e o jogo em tela cheia por cima (CS, Valorant…).
    @{ id = 'monitor_capture'; versioned_id = 'monitor_capture'; name = 'Tela'; uuid = $uTela; settings = @{ monitor = 0; capture_cursor = $true } },
    @{ id = 'game_capture'; versioned_id = 'game_capture'; name = 'Jogo'; uuid = $uJogo; settings = @{ capture_mode = 'any_fullscreen'; capture_cursor = $true; allow_transparency = $false } },
    @{ id = 'dshow_input'; versioned_id = 'dshow_input'; name = 'Webcam'; uuid = $uCam; settings = @{ video_device_id = $camId; res_type = 0 } }
  )
}
[IO.File]::WriteAllText((Join-Path $cenas 'Realyz.json'), ($colecao | ConvertTo-Json -Depth 12), $utf8)

# Perfil e cena do Realyz como os atuais do OBS; pula o assistente da primeira vez.
function GravaIni($arq, $secao, $chaves) {
  $linhas = if (Test-Path $arq) { [IO.File]::ReadAllLines($arq) } else { @() }
  $out = New-Object System.Collections.Generic.List[string]
  $dentro = $false; $feitas = @{}
  foreach ($l in $linhas) {
    if ($l -match '^\[(.+)\]$') {
      if ($dentro) { foreach ($k in $chaves.Keys) { if (-not $feitas[$k]) { $out.Add("$k=$($chaves[$k])"); $feitas[$k] = 1 } } }
      $dentro = ($Matches[1] -eq $secao)
      $out.Add($l); continue
    }
    if ($dentro -and $l -match '^([^=]+)=') { $k = $Matches[1]; if ($chaves.ContainsKey($k)) { $out.Add("$k=$($chaves[$k])"); $feitas[$k] = 1; continue } }
    $out.Add($l)
  }
  if ($dentro) { foreach ($k in $chaves.Keys) { if (-not $feitas[$k]) { $out.Add("$k=$($chaves[$k])"); $feitas[$k] = 1 } } }
  if (-not ($linhas -match "^\[$secao\]$")) { $out.Add("[$secao]"); foreach ($k in $chaves.Keys) { $out.Add("$k=$($chaves[$k])") } }
  [IO.File]::WriteAllLines($arq, $out, $utf8)
}
foreach ($arq in @((Join-Path $cfg 'global.ini'), (Join-Path $cfg 'user.ini'))) {
  GravaIni $arq 'General' @{ FirstRun = 'true' }
  GravaIni $arq 'Basic' @{ Profile = 'Realyz'; ProfileDir = 'Realyz'; SceneCollection = 'Realyz'; SceneCollectionFile = 'Realyz' }
}

# Jogo aberto como administrador (alguns servidores de jogo pedem): o OBS também precisa abrir assim.
Diz ''
$adm = (Read-Host '        Seu jogo abre como administrador? (S/N)').Trim().ToUpper()
$camada = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers'
New-Item -Path $camada -Force | Out-Null
if ($adm -eq 'S') { Set-ItemProperty -Path $camada -Name $obs -Value '~ RUNASADMIN' }
else { Remove-ItemProperty -Path $camada -Name $obs -ErrorAction SilentlyContinue }

# 4) Atalho na área de trabalho: abre o OBS já transmitindo para o Realyz
Diz ''
Diz '  [4/4] Criando o atalho "Realyz Estúdio" na área de trabalho…' Cyan
$ws = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Realyz Estúdio.lnk'))
$lnk.TargetPath = $obs
$lnk.WorkingDirectory = $obsDir
$lnk.Arguments = '--profile Realyz --collection Realyz --startstreaming --disable-shutdown-check'
$lnk.Description = 'Transmitir no Realyz'
$lnk.IconLocation = "$obs,0"
$lnk.Save()

Diz ''
Diz '  Pronto! Para transmitir:' Green
Diz '   1. No Realyz: Ao vivo › Entrar ao vivo › "Realyz Estúdio" › Entrar ao vivo.'
Diz '   2. Abra o atalho "Realyz Estúdio" da área de trabalho e o seu jogo.'
Diz '   3. Quem entrar na sua live vê o jogo (tela cheia ou janela), a webcam e ouve o som.'
Diz ''
Diz '  Para trocar de conta, rode este programa de novo com um código novo.'
Diz ''
