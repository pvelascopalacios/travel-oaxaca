# Cambia el nombre visible "Travel Oaxaca" por "Andanza" en web, portal, panel, app y API.
# Corre desde la raíz del repo:  powershell -ExecutionPolicy Bypass -File .\renombrar-andanza.ps1
# NO toca nombres internos (paquetes mx.com.traveloaxaca, travel_oaxaca_app, carpetas, base de datos, bucket).
# Después revisa:  git diff --stat   y   git diff
$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
$cambiados = 0

function Reemplazar([string]$ruta, [string]$de, [string]$a) {
  if (-not (Test-Path $ruta)) { Write-Host "  (no existe) $ruta"; return }
  $t = [IO.File]::ReadAllText((Resolve-Path $ruta), $utf8)
  if ($t.Contains($de)) {
    [IO.File]::WriteAllText((Resolve-Path $ruta), $t.Replace($de, $a), $utf8)
    $script:cambiados++
    Write-Host "  ok  $ruta"
  }
}

# 1) Textos visibles: web, portal, panel (ts/html/scss) y app (dart)
$carpetas = @('web\src', 'portal\src', 'panel\src', 'app\lib')
foreach ($c in $carpetas) {
  if (-not (Test-Path $c)) { continue }
  Get-ChildItem $c -Recurse -File -Include *.ts, *.html, *.scss, *.dart |
    Where-Object { $_.FullName -notmatch '\\node_modules\\' } |
    ForEach-Object { Reemplazar $_.FullName 'Travel Oaxaca' 'Andanza' }
}

# 2) Dominio del portal al que mandan los botones "Para negocios"
Reemplazar 'web\src\app\core\config.ts' 'https://portal.traveloaxaca.mx' 'https://portal.andanzaoaxaca.mx'

# 3) Nombre que se ve bajo el icono del teléfono
Reemplazar 'app\android\app\src\main\AndroidManifest.xml' 'android:label="travel_oaxaca_app"' 'android:label="Andanza"'
Reemplazar 'app\ios\Runner\Info.plist' 'Travel Oaxaca App' 'Andanza'
Reemplazar 'app\pubspec.yaml' 'description: Travel Oaxaca - app' 'description: Andanza - app'

# 4) Nombre en /estado y en la documentación de la API
Reemplazar 'api\src\main\java\mx\com\traveloaxaca\estado\EstadoService.java' '"Travel Oaxaca API"' '"Andanza API"'
Reemplazar 'api\src\main\java\mx\com\traveloaxaca\comun\web\WebConfig.java' '"API Travel Oaxaca"' '"API Andanza"'

Write-Host ""
Write-Host "Archivos cambiados: $cambiados"
Write-Host "Revisa con: git diff --stat"
