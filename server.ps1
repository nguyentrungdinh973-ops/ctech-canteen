param(
  [int]$Port = 8080,
  [string]$Root = $PSScriptRoot
)

if (-not $Root) {
  $Root = (Get-Location).Path
}

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.ico'  = 'image/x-icon'
}

# Files/folders that must never be served publicly
$blockedExtensions = @('.ps1', '.md', '.env', '.log', '.bak', '.config', '.yml', '.yaml')

$listener = $null
$selectedPort = $Port
foreach ($p in @($Port, 8081, 8082, 3000, 5500)) {
  try {
    $l = New-Object System.Net.HttpListener
    $l.Prefixes.Add("http://127.0.0.1:$p/")
    $l.Start()
    $listener = $l
    $selectedPort = $p
    break
  } catch {
    if ($l) { try { $l.Close() } catch {} }
  }
}

if (-not $listener) {
  Write-Error "Khong the mo cong mang (8080, 8081, 8082, 3000, 5500)."
  exit 1
}

$url = "http://127.0.0.1:$selectedPort/"
Write-Host "CTECH Canteen dang chay tai: $url"
Write-Host "Thu muc phuc vu: $Root"
[Console]::Out.Flush()

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    # Baseline HTTP security headers
    $res.Headers.Add('X-Content-Type-Options', 'nosniff')
    $res.Headers.Add('X-Frame-Options', 'DENY')
    $res.Headers.Add('Referrer-Policy', 'strict-origin-when-cross-origin')
    $res.Headers.Add('Permissions-Policy', 'geolocation=(self), camera=(), microphone=()')
    $res.Headers.Add('X-XSS-Protection', '1; mode=block')

    try {
      if ($req.HttpMethod -ne 'GET' -and $req.HttpMethod -ne 'HEAD') {
        $res.StatusCode = 405
        $bytes = [Text.Encoding]::UTF8.GetBytes('405 Method Not Allowed')
        $res.ContentType = 'text/plain; charset=utf-8'
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
        continue
      }

      $relPath = [Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) {
        $relPath = 'index.html'
      }

      # Block dotfiles (.git, .gitignore, .nojekyll, etc.) and internal scripts
      $segments = $relPath -split '[\\/]'
      $hasHidden = $segments | Where-Object { $_.StartsWith('.') }
      $ext = [IO.Path]::GetExtension($relPath).ToLowerInvariant()
      $fullRoot = [IO.Path]::GetFullPath($Root).TrimEnd('\') + '\'
      $targetPath = [IO.Path]::GetFullPath((Join-Path $Root $relPath))

      if ($hasHidden -or ($blockedExtensions -contains $ext) -or (-not $targetPath.StartsWith($fullRoot, [StringComparison]::OrdinalIgnoreCase))) {
        $res.StatusCode = 403
        $bytes = [Text.Encoding]::UTF8.GetBytes('403 Forbidden')
        $res.ContentType = 'text/plain; charset=utf-8'
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } elseif (Test-Path -Path $targetPath -PathType Leaf) {
        $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
        $bytes = [IO.File]::ReadAllBytes($targetPath)
        $res.ContentLength64 = $bytes.Length
        $res.StatusCode = 200
        $res.Headers.Add('Cache-Control', 'no-cache')
        if ($req.HttpMethod -eq 'GET') {
          $res.OutputStream.Write($bytes, 0, $bytes.Length)
        }
      } else {
        $res.StatusCode = 404
        $bytes = [Text.Encoding]::UTF8.GetBytes('404 Not Found')
        $res.ContentType = 'text/plain; charset=utf-8'
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      }
    } catch {
      try { $res.StatusCode = 500 } catch {}
    } finally {
      try { $res.OutputStream.Close() } catch {}
    }
  }
} finally {
  try { $listener.Stop(); $listener.Close() } catch {}
}
