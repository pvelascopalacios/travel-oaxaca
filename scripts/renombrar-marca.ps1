<#
  Renombra la marca "Travel Oaxaca" -> "Andanza" en TODO texto visible del proyecto (version 2, mas completa).

  NO toca identificadores tecnicos (sin espacio): mx.com.traveloaxaca, travel_oaxaca_app, travel-oaxaca-web, applicationId,
  bundle id, nombres de base de datos/Docker. Tampoco toca migraciones Flyway ya aplicadas, package-lock ni los LEEME.

  Uso (desde la RAIZ del repo, donde estan las carpetas api, app, web, portal, panel):
     powershell -ExecutionPolicy Bypass -File scripts\renombrar-marca.ps1
  Muestra la lista de cambios y PREGUNTA "Aplicar? (S/N)". Con S escribe los archivos.
     ... -SoloVista    solo muestra la lista y no pregunta ni escribe nada.
  Haz commit de lo que tengas antes: asi puedes ver el cambio con "git diff" o deshacerlo.
#>
param(
  [switch]$SoloVista,
  [string]$Raiz = (Get-Location).Path
)

$ErrorActionPreference = 'Stop'
$Raiz = [System.IO.Path]::GetFullPath($Raiz)
$utf8 = New-Object System.Text.UTF8Encoding($false)

foreach ($c in 'api','app','web','portal','panel') {
  if (-not (Test-Path (Join-Path $Raiz $c))) {
    Write-Host "No encuentro la carpeta '$c' en $Raiz. Ejecuta el script desde la raiz del repo (o usa -Raiz)." -ForegroundColor Red
    exit 1
  }
}

$raices      = @('api','app','web','portal','panel')
$extensiones = @('.ts','.html','.scss','.css','.dart','.java','.json','.yml','.yaml','.properties','.md','.txt','.xml','.kt')
$dirsFuera   = @('node_modules','dist','.angular','build','.dart_tool','.git','Pods','.gradle','.idea','target','.vscode','coverage')
$archivosFuera = @('package-lock.json','package.json','angular.json')

# Variantes del nombre con espacio (tambien con salto de linea o &nbsp;). Los identificadores sin espacio NO coinciden.
$patrones = @(
  @{ Re = 'Travel(?:\s|&nbsp;|&#160;)+Oaxaca'; A = 'Andanza' },
  @{ Re = 'TRAVEL(?:\s|&nbsp;|&#160;)+OAXACA'; A = 'ANDANZA' }
)
# Cambios exactos (nombre bajo el icono / navegador) y logos
$exactos = @(
  @{ Archivo='app\android\app\src\main\AndroidManifest.xml'; De='android:label="travel_oaxaca_app"'; A='android:label="Andanza"' },
  @{ Archivo='app\ios\Runner\Info.plist'; De='<string>Travel Oaxaca App</string>'; A='<string>Andanza</string>' },
  @{ Archivo='app\web\manifest.json'; De='"name": "travel_oaxaca_app"'; A='"name": "Andanza"' },
  @{ Archivo='app\web\manifest.json'; De='"short_name": "travel_oaxaca_app"'; A='"short_name": "Andanza"' },
  @{ Archivo='app\web\manifest.json'; De='"description": "A new Flutter project."'; A='"description": "Andanza: guia de Oaxaca."' },
  @{ Archivo='app\web\index.html'; De='<title>travel_oaxaca_app</title>'; A='<title>Andanza</title>' },
  @{ Archivo='app\web\index.html'; De='name="apple-mobile-web-app-title" content="travel_oaxaca_app"'; A='name="apple-mobile-web-app-title" content="Andanza"' },
  @{ Archivo='app\web\index.html'; De='content="A new Flutter project."'; A='content="Andanza: guia de Oaxaca."' }
)
$logos = @(
  @{ De='logo-emblema-grande.png'; A='logo-andanza-grande.png' },
  @{ De='logo-emblema.png'; A='logo-andanza.png' }
)
$carpetasLogo = @('web\src','portal\src','panel\src')

function Recorrer($dir) {
  Get-ChildItem -LiteralPath $dir -Force | ForEach-Object {
    if ($_.PSIsContainer) {
      if ($dirsFuera -notcontains $_.Name) {
        if ($_.FullName -notlike '*\db\migration*') { Recorrer $_.FullName }
      }
    } else {
      if (($extensiones -contains $_.Extension.ToLower()) -and ($archivosFuera -notcontains $_.Name) -and ($_.Name -notlike 'LEEME*') -and ($_.Length -lt 3MB)) { $_.FullName }
    }
  }
}

function Leer($ruta) {
  $bytes = [System.IO.File]::ReadAllBytes($ruta)
  $bom = ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF)
  return @{ Texto = $utf8.GetString($bytes, $(if ($bom) { 3 } else { 0 }), $bytes.Length - $(if ($bom) { 3 } else { 0 })); Bom = $bom }
}
function Escribir($ruta, $texto, $bom) {
  $enc = New-Object System.Text.UTF8Encoding($bom)
  [System.IO.File]::WriteAllText($ruta, $texto, $enc)
}

$pendientes = New-Object System.Collections.ArrayList

# 1) Texto y logos en todo el codigo
foreach ($r in $raices) {
  foreach ($ruta in (Recorrer (Join-Path $Raiz $r))) {
    $d = Leer $ruta
    $t = $d.Texto
    $n = 0
    foreach ($p in $patrones) {
      $n += ([regex]::Matches($t, $p.Re)).Count
      $t = [regex]::Replace($t, $p.Re, $p.A)
    }
    $nl = 0
    foreach ($cl in $carpetasLogo) {
      if ($ruta.StartsWith((Join-Path $Raiz $cl))) {
        foreach ($lg in $logos) {
          $nl += ([regex]::Matches($t, [regex]::Escape($lg.De))).Count
          $t = $t.Replace($lg.De, $lg.A)
        }
      }
    }
    if ($t -ne $d.Texto) {
      [void]$pendientes.Add(@{ Ruta = $ruta; Texto = $t; Bom = $d.Bom; Info = "$n nombre(s), $nl logo(s)" })
    }
  }
}

# 2) Cambios exactos (se aplican sobre el contenido que ya tenga el archivo, sea nuevo o sin tocar)
foreach ($e in $exactos) {
  $ruta = Join-Path $Raiz $e.Archivo
  if (-not (Test-Path $ruta)) { Write-Host "  (no existe: $($e.Archivo))" -ForegroundColor Yellow; continue }
  $ya = $pendientes | Where-Object { $_.Ruta -eq $ruta } | Select-Object -First 1
  if ($ya) { $t = $ya.Texto; $bom = $ya.Bom } else { $d = Leer $ruta; $t = $d.Texto; $bom = $d.Bom }
  if (-not $t.Contains($e.De)) {
    if (-not $t.Contains($e.A)) { Write-Host "  (distinto en $($e.Archivo), revisalo a mano: $($e.De))" -ForegroundColor Yellow }
    continue
  }
  $t = $t.Replace($e.De, $e.A)
  if ($ya) { $ya.Texto = $t; $ya.Info += ', nombre en telefono/navegador' }
  else { [void]$pendientes.Add(@{ Ruta = $ruta; Texto = $t; Bom = $bom; Info = 'nombre en telefono/navegador' }) }
}

Write-Host ''
Write-Host "Archivos que cambian: $($pendientes.Count)" -ForegroundColor Cyan
foreach ($p in ($pendientes | Sort-Object { $_.Ruta })) {
  Write-Host ("  " + $p.Ruta.Substring($Raiz.Length).TrimStart('\','/') + "  [" + $p.Info + "]")
}

if ($pendientes.Count -eq 0) {
  Write-Host 'Nada que cambiar (ya estaba aplicado, o no se encontro el nombre).' -ForegroundColor Green
} elseif ($SoloVista) {
  Write-Host ''
  Write-Host 'Solo vista: no se escribio nada.' -ForegroundColor Cyan
  exit 0
} else {
  Write-Host ''
  $resp = Read-Host 'Aplicar estos cambios? (S/N)'
  if ($resp -notmatch '^[sSyY]') { Write-Host 'Cancelado. No se escribio nada.' -ForegroundColor Yellow; exit 0 }
  foreach ($p in $pendientes) { Escribir $p.Ruta $p.Texto $p.Bom }
  Write-Host 'Cambios aplicados.' -ForegroundColor Green
}

# 3) Lo que todavia dice "Travel Oaxaca" (con numero de linea) para revisar
Write-Host ''
Write-Host 'Revision final: lugares que aun dicen "Travel Oaxaca" (migraciones viejas, LEEME y package.json se omiten a proposito):' -ForegroundColor Yellow
$quedan = 0
foreach ($r in $raices) {
  foreach ($ruta in (Recorrer (Join-Path $Raiz $r))) {
    $lineas = [System.IO.File]::ReadAllLines($ruta, $utf8)
    for ($i = 0; $i -lt $lineas.Length; $i++) {
      if ($lineas[$i] -match '(?i)travel(\s|&nbsp;|&#160;)+oaxaca') {
        $quedan++
        $corta = $lineas[$i].Trim(); if ($corta.Length -gt 110) { $corta = $corta.Substring(0,110) }
        Write-Host ("  " + $ruta.Substring($Raiz.Length).TrimStart('\','/') + ":" + ($i+1) + "  " + $corta)
      }
    }
  }
}
if ($quedan -eq 0) { Write-Host '  Ninguno.' -ForegroundColor Green }
if ($SoloVista -eq $false -and $pendientes.Count -gt 0) { Write-Host ''; Write-Host 'Si arriba queda algo que si debe cambiar, pegamelo y lo ajusto.' -ForegroundColor Cyan }
