param(
    [Parameter(Mandatory = $true)]
    [string]$KeyName,

    [Parameter(Mandatory = $true)]
    [string]$Namespace,

    [string]$Remote = "https://rpc.latest.testnets.gno.land:443",
    [string]$ChainId = "onyx-1"
)

$ErrorActionPreference = "Stop"
$env:PATH = "$env:PATH;C:\Users\rezar\go\bin"

$root = Split-Path -Parent $PSScriptRoot
$svgDir = Join-Path $root "gno\p\byline\svgcard"
$hubDir = Join-Path $root "gno\r\byline\hub"

$svgPkgPath = "gno.land/p/$Namespace/svgcard"
$hubPkgPath = "gno.land/r/$Namespace/hub"

Write-Host "Deploying svgcard to $svgPkgPath on $ChainId..."
gnokey maketx addpkg `
    -pkgpath $svgPkgPath `
    -pkgdir $svgDir `
    -gas-fee 1000000ugnot `
    -gas-wanted 5000000 `
    -broadcast `
    -chainid $ChainId `
    -remote $Remote `
    $KeyName

Write-Host "Updating hub import to $svgPkgPath..."
$hubGno = Join-Path $hubDir "hub.gno"
$renderGno = Join-Path $hubDir "render.gno"
$hubMod = Join-Path $hubDir "gnomod.toml"
$svgMod = Join-Path $svgDir "gnomod.toml"

(Get-Content $svgMod -Raw) -replace 'module = "gno\.land/p/[^"]+/svgcard"', "module = `"$svgPkgPath`"" | Set-Content $svgMod
(Get-Content $hubMod -Raw) -replace 'module = "gno\.land/r/[^"]+/hub"', "module = `"$hubPkgPath`"" | Set-Content $hubMod
(Get-Content $hubGno -Raw) -replace '"gno\.land/p/[^"]+/svgcard"', "`"$svgPkgPath`"" | Set-Content $hubGno
(Get-Content $renderGno -Raw) -replace '"gno\.land/p/[^"]+/svgcard"', "`"$svgPkgPath`"" | Set-Content $renderGno

Write-Host "Deploying hub to $hubPkgPath on $ChainId..."
gnokey maketx addpkg `
    -pkgpath $hubPkgPath `
    -pkgdir $hubDir `
    -gas-fee 1000000ugnot `
    -gas-wanted 10000000 `
    -broadcast `
    -chainid $ChainId `
    -remote $Remote `
    $KeyName

$envFile = Join-Path $root "web\.env"
@"
VITE_GNO_RPC=$Remote
VITE_REALM_PATH=$hubPkgPath
VITE_GNOWEB_URL=https://onyx.testnets.gno.land
VITE_GNO_CHAIN_ID=$ChainId
"@ | Set-Content $envFile

Write-Host ""
Write-Host "DONE! Deployed live on ${ChainId}:"
Write-Host "  svgcard : https://testnets.gno.land/p/$Namespace/svgcard"
Write-Host "  hub     : https://testnets.gno.land/r/$Namespace/hub"
Write-Host "  web/.env updated automatically."
