$path = "."
$files = Get-ChildItem -Path $path -Recurse -File | Where-Object { 
    $_.Extension -match "\.(js|jsx|ts|tsx|py|vue|html|css|json|md)$" -and 
    $_.FullName -notmatch "node_modules|venv|\.venv|\.git|dist|build|coverage|\.next|package-lock\.json|yarn\.lock|\.vscode" 
}
$total_lines = 0
$backend_lines = 0
$frontend_lines = 0

foreach ($file in $files) {
    try {
        $lines = ([System.IO.File]::ReadAllLines($file.FullName)).Count
        $total_lines += $lines
        if ($file.FullName -match "backend") {
            $backend_lines += $lines
        } elseif ($file.FullName -match "frontend") {
            $frontend_lines += $lines
        }
    } catch {
    }
}
Write-Output "Total lines of code: $total_lines"
Write-Output "Backend lines: $backend_lines"
Write-Output "Frontend lines: $frontend_lines"
