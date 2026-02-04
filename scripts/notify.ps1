# Claude Code Notification Hook - Windows PowerShell
# Sends notification to Discord via Firebase Cloud Function

param(
    [Parameter(ValueFromPipeline = $true)]
    [string]$InputJson
)

# Configuration
$FUNCTION_URL = "https://asia-northeast1-discord-bot-cc-notification.cloudfunctions.net/notifyClaudeComplete"
$API_SECRET = $env:CLAUDE_NOTIFY_SECRET

# Read from stdin if not provided as parameter
if (-not $InputJson) {
    $InputJson = $input | Out-String
}

# Exit silently if no input
if (-not $InputJson.Trim()) {
    exit 0
}

# Exit silently if no API secret configured
if (-not $API_SECRET) {
    exit 0
}

try {
    # Parse input JSON
    $data = $InputJson | ConvertFrom-Json

    # Build request payload
    $payload = @{
        notification_type = if ($data.notification_type) { $data.notification_type } else { "unknown" }
        message           = if ($data.message) { $data.message } else { "Claude Code 任務完成" }
        session_id        = if ($data.session_id) { $data.session_id } else { "N/A" }
        project_path      = if ($data.cwd) { $data.cwd } else { "N/A" }
    } | ConvertTo-Json -Compress

    # Send POST request
    $headers = @{
        "Content-Type"  = "application/json"
        "Authorization" = "Bearer $API_SECRET"
    }

    $null = Invoke-RestMethod -Uri $FUNCTION_URL -Method Post -Headers $headers -Body $payload -TimeoutSec 5 -ErrorAction SilentlyContinue
}
catch {
    # Fail silently to not interrupt Claude Code
}

exit 0
