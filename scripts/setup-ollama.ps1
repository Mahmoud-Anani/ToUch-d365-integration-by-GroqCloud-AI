param(
  [string]$BaseUrl = 'http://127.0.0.1:11434',
  [string]$ModelDirectory = 'C:\Users\localadmin\Desktop\ollama'
)

$ErrorActionPreference = 'Stop'
$ollama = Get-Command ollama -ErrorAction SilentlyContinue
if (-not $ollama) {
  throw 'Ollama CLI was not found on PATH. Install Ollama, then reopen PowerShell.'
}

$BaseUrl = $BaseUrl.TrimEnd('/')
try {
  Invoke-RestMethod -Uri "$BaseUrl/api/tags" -TimeoutSec 4 | Out-Null
} catch {
  Write-Host 'Ollama is not responding; starting the local daemon.'
  Start-Process -FilePath $ollama.Source -ArgumentList 'serve' -WindowStyle Hidden
  $ready = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    Start-Sleep -Seconds 1
    try {
      Invoke-RestMethod -Uri "$BaseUrl/api/tags" -TimeoutSec 2 | Out-Null
      $ready = $true
      break
    } catch {}
  }
  if (-not $ready) { throw "Ollama did not become ready at $BaseUrl within 30 seconds." }
}

$models = (Invoke-RestMethod -Uri "$BaseUrl/api/tags" -TimeoutSec 5).models
$names = @($models | ForEach-Object { $_.name })
$profiles = @(
  @{ Name = 'd365-local'; File = 'Modelfile'; Required = @('Qwen3.5-4B-Q4_K_M.gguf', 'mmproj-F16.gguf') },
  @{ Name = 'd365-phi'; File = 'Modelfile.phi'; Required = @('Phi-4-mini-instruct.Q8_0.gguf') }
)

foreach ($profile in $profiles) {
  $present = $names | Where-Object { (($_ -split ':')[0]) -eq $profile.Name }
  if ($present) {
    Write-Host "Model $($profile.Name) is registered."
    continue
  }
  $missing = @($profile.Required | Where-Object { -not (Test-Path -LiteralPath (Join-Path $ModelDirectory $_)) })
  if ($missing.Count -gt 0) {
    throw "Cannot create $($profile.Name); missing model file(s) under ${ModelDirectory}: $($missing -join ', '). Install these files or register the model manually."
  }
  Write-Host "Registering $($profile.Name) from $($profile.File)."
  & $ollama.Source create $profile.Name -f (Join-Path (Get-Location) $profile.File)
  if ($LASTEXITCODE -ne 0) { throw "ollama create $($profile.Name) failed with exit code $LASTEXITCODE." }
}

$tags = Invoke-RestMethod -Uri "$BaseUrl/api/tags" -TimeoutSec 5
$qwen = $tags.models | Where-Object { ($_.name -split ':')[0] -eq 'd365-local' } | Select-Object -First 1
if (-not $qwen) { throw 'd365-local is still missing after setup.' }
$details = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/show" -ContentType 'application/json' -Body (@{ model = $qwen.name } | ConvertTo-Json) -TimeoutSec 10
if ($details.capabilities -notcontains 'vision') { throw 'd365-local is installed but Ollama does not report vision capability. Recreate it with the Qwen Modelfile and projector.' }

$body = @{
  model = 'd365-local'; stream = $false; think = $false
  messages = @(@{ role = 'user'; content = 'Reply with one word: ready.' })
  options = @{ num_ctx = 32768; num_predict = 24; temperature = 0.2 }
} | ConvertTo-Json -Depth 6
$reply = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/chat" -ContentType 'application/json' -Body $body -TimeoutSec 180
if (-not $reply.message.content.Trim()) { throw 'Qwen returned an empty response.' }

Write-Host "Ollama is ready at $BaseUrl. Qwen vision: available. Text profile: $(if ($names -contains 'd365-phi:latest' -or $names -contains 'd365-phi') { 'available' } else { 'check model list' })."
Write-Host 'Restart the app server after running setup so its AI availability check refreshes.'
