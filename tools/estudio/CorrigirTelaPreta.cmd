@echo off
rem Realyz: corrige a tela preta na live pelo computador (Windows).
rem Ajusta qual placa de video o Chrome/Edge usa. Nao precisa de administrador (so mexe no seu usuario).
rem Cada vez que roda, tenta o proximo ajuste: 1) placa integrada  2) placa dedicada
rem 3) sem aceleracao de hardware  4) desliga o MPO do Windows (jogo preto com o mouse aparecendo)
rem 5) volta tudo como era.
chcp 65001 >nul
title Realyz - corrigir tela preta da live
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText('%~f0',[Text.Encoding]::UTF8); $i=$t.IndexOf('#'+'#PS1'); Invoke-Expression $t.Substring($i)"
pause
exit /b
##PS1
[Console]::OutputEncoding = [Text.Encoding]::UTF8
function Diz($t, $c = 'White') { Write-Host $t -ForegroundColor $c }

Diz ''
Diz '  ==============================================' Yellow
Diz '   REALYZ · corrigir tela preta da live' Yellow
Diz '  ==============================================' Yellow
Diz ''

# Placas de vídeo do computador
$placas = @(Get-CimInstance Win32_VideoController -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch 'Basic|Remote|Virtual|Mirror|Parsec|Meta' } | ForEach-Object { $_.Name })
if ($placas.Count -gt 0) {
  Diz '  Placas de vídeo encontradas:'
  $placas | ForEach-Object { Diz "    - $_" }
} else { Diz '  Não consegui ler as placas de vídeo (seguindo mesmo assim).' }
if ($placas.Count -eq 1) {
  Diz ''
  Diz '  Este computador tem uma placa só: trocar de placa não muda nada aqui.' DarkYellow
  Diz '  Vou direto para o ajuste de aceleração de hardware.' DarkYellow
}
Diz ''

# Navegadores instalados (Chrome e Edge)
$pf86 = ${env:ProgramFiles(x86)}
$exes = @(
  (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
  $(if ($pf86) { Join-Path $pf86 'Google\Chrome\Application\chrome.exe' }),
  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'),
  $(if ($pf86) { Join-Path $pf86 'Microsoft\Edge\Application\msedge.exe' }),
  (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -Unique
if (-not $exes) { Diz '  Não achei o Chrome nem o Edge neste computador. Use um dos dois para fazer live no Realyz.' Red; return }

$estados = @(
  (Join-Path $env:LOCALAPPDATA 'Google\Chrome\User Data\Local State'),
  (Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\User Data\Local State')
) | Where-Object { Test-Path $_ }

# Em qual ajuste estamos (guardado no seu usuário do Windows)
$chave = 'HKCU:\Software\Realyz\TelaPreta'
$passo = 0
try { $passo = [int](Get-ItemProperty -Path $chave -Name Passo -ErrorAction Stop).Passo } catch {}
$passo += 1
if ($placas.Count -eq 1 -and $passo -lt 3) { $passo = 3 }
if ($passo -gt 5) { $passo = 1 }

$textos = @{
  1 = 'Ajuste 1 de 4: o navegador vai usar a placa INTEGRADA (a do monitor, geralmente Intel/AMD Radeon Graphics).'
  2 = 'Ajuste 2 de 4: o navegador vai usar a placa DEDICADA (NVIDIA/AMD, a mais forte).'
  3 = 'Ajuste 3 de 4: desligar a aceleração de hardware do navegador.'
  4 = 'Ajuste 4 de 4: desligar o MPO do Windows (camada que deixa o JOGO preto e só o mouse aparecendo). Pede permissão de administrador e precisa reiniciar o computador.'
  5 = 'Nenhum ajuste resolveu: vou deixar tudo como era antes.'
}
Diz "  $($textos[$passo])" Cyan
Diz ''
Diz '  O Chrome e o Edge serão FECHADOS e abertos de novo no Realyz.' Yellow
Diz '  Se você está ao vivo agora, encerre a live antes.' Yellow
Read-Host '  Aperte Enter para continuar (ou feche esta janela para cancelar)' | Out-Null

Get-Process chrome, msedge -ErrorAction SilentlyContinue | ForEach-Object { try { $_.CloseMainWindow() | Out-Null } catch {} }
Start-Sleep -Seconds 3
Get-Process chrome, msedge -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 1

# Placa de vídeo por programa (o mesmo que Configurações › Sistema › Tela › Gráficos)
$gpuKey = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
if (-not (Test-Path $gpuKey)) { New-Item -Path $gpuKey -Force | Out-Null }
foreach ($e in $exes) {
  if ($passo -eq 1) { Set-ItemProperty -Path $gpuKey -Name $e -Value 'GpuPreference=1;' }
  elseif ($passo -eq 2) { Set-ItemProperty -Path $gpuKey -Name $e -Value 'GpuPreference=2;' }
  else { Remove-ItemProperty -Path $gpuKey -Name $e -ErrorAction SilentlyContinue }
}

# Aceleração de hardware (arquivo de configuração do navegador, com cópia de segurança)
foreach ($ls in $estados) {
  try {
    $txt = [IO.File]::ReadAllText($ls)
    if ($passo -eq 3 -and -not (Test-Path "$ls.realyz-copia")) { [IO.File]::WriteAllText("$ls.realyz-copia", $txt) }
    $ligada = $(if ($passo -eq 3) { 'false' } else { 'true' })
    $re = '"hardware_acceleration_mode"\s*:\s*\{\s*"enabled"\s*:\s*(true|false)\s*\}'
    if ($txt -match $re) { $txt = [regex]::Replace($txt, $re, '"hardware_acceleration_mode":{"enabled":' + $ligada + '}') }
    elseif ($passo -eq 3) { $txt = $txt.Substring(0, $txt.IndexOf('{') + 1) + '"hardware_acceleration_mode":{"enabled":false},' + $txt.Substring($txt.IndexOf('{') + 1) }
    [IO.File]::WriteAllText($ls, $txt, (New-Object Text.UTF8Encoding($false)))
  } catch { Diz "  Não consegui mudar a aceleração em $ls (seguindo)." DarkYellow }
}

if (-not (Test-Path $chave)) { New-Item -Path $chave -Force | Out-Null }
Set-ItemProperty -Path $chave -Name Passo -Value $(if ($passo -eq 5) { 0 } else { $passo })

# MPO (Multiplane Overlay): com ele ligado, alguns jogos vão direto para a tela e a captura do navegador
# vê só preto (com o mouse por cima). Desligar é o ajuste que a própria NVIDIA recomenda. Precisa de
# administrador (o Windows pergunta) e vale depois de reiniciar. O passo 5 liga de novo.
$dwm = 'HKLM:\SOFTWARE\Microsoft\Windows\Dwm'
$mpo = $null
if ($passo -eq 4) { $mpo = "New-ItemProperty -Path '$dwm' -Name OverlayTestMode -Value 5 -PropertyType DWord -Force | Out-Null" }
elseif ($passo -eq 5) { $mpo = "Remove-ItemProperty -Path '$dwm' -Name OverlayTestMode -ErrorAction SilentlyContinue" }
if ($mpo) {
  try { Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile', '-Command', $mpo -ErrorAction Stop }
  catch { Diz '  O Windows não deu a permissão de administrador: o ajuste do MPO não foi feito.' Red }
}

Start-Process $exes[0] 'https://realyz.com.br'

Diz ''
Diz '  Pronto! O navegador abriu de novo no Realyz.' Green
if ($passo -eq 4) {
  Diz '  REINICIE o computador para o ajuste valer. Depois entre ao vivo e veja a prévia.' Yellow
  Diz '  Ainda preto? Rode este arquivo de novo: ele desfaz tudo.'
} elseif ($passo -lt 4) {
  Diz '  Entre ao vivo e veja a prévia "O que seus seguidores veem".'
  Diz '  Ainda preto? Rode este arquivo de novo: ele tenta o próximo ajuste.'
} else {
  Diz '  Tudo voltou como era. O problema não é a placa de vídeo neste computador.'
  Diz '  Para jogos em tela cheia ou com antitrapaça, use o "Realyz Estúdio"'
  Diz '  (Ao vivo › Entrar ao vivo › Realyz Estúdio), que transmite pelo OBS.'
}
Diz ''
