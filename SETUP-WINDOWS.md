# Windows Setup Guide

## Prerequisites

- Firebase Cloud Function 已部署 (Step 5)
- 有 `API_SECRET` 的值

---

## Step 1: 設定環境變數

將 `API_SECRET` 儲存為系統環境變數 `CLAUDE_NOTIFY_SECRET`。

### 方法 A: PowerShell (永久設定)

```powershell
# 設定 User 環境變數 (重啟終端後生效)
[Environment]::SetEnvironmentVariable("CLAUDE_NOTIFY_SECRET", "your-secret-key-here", "User")
```

### 方法 B: 系統設定 GUI

1. 按 `Win + R`，輸入 `sysdm.cpl`，按 Enter
2. 點選 **進階** 標籤 → **環境變數**
3. 在 **使用者變數** 區塊，點選 **新增**
4. 變數名稱: `CLAUDE_NOTIFY_SECRET`
5. 變數值: `your-secret-key-here`
6. 確定並關閉

**重要:** 設定後需要重新啟動 Claude Code CLI。

---

## Step 2: 設定 Claude Code Hooks

### 方法 A: 使用 /hooks 指令 (推薦)

```bash
claude
/hooks
```

1. 選擇 **`Notification`**
2. Matcher: 輸入 `idle_prompt|permission_prompt`
3. 選擇 **`+ Add new hook…`**
4. 輸入指令:
   ```
   powershell -ExecutionPolicy Bypass -File "D:\Projects\discord-bot-firebase-cc-notification\scripts\notify.ps1"
   ```
5. 儲存至 **User settings** (全域生效)

### 方法 B: 手動編輯 settings.json

編輯 `%USERPROFILE%\.claude\settings.json`:

```json
{
  "hooks": {
    "Notification": [
      {
        "matcher": "idle_prompt|permission_prompt",
        "hooks": [
          {
            "type": "command",
            "command": "powershell -ExecutionPolicy Bypass -File \"D:\\Projects\\discord-bot-firebase-cc-notification\\scripts\\notify.ps1\"",
            "timeout": 10000
          }
        ]
      }
    ]
  }
}
```

**注意:**
- JSON 中的路徑需要使用 `\\` 雙反斜線
- 如果已有其他設定，需要合併 `hooks` 區塊

---

## Step 3: 測試

### 測試環境變數

```powershell
echo $env:CLAUDE_NOTIFY_SECRET
# 應該顯示你的 secret
```

### 測試腳本

```powershell
'{"notification_type":"idle_prompt","message":"測試通知","session_id":"test-12345678"}' | powershell -ExecutionPolicy Bypass -File "D:\Projects\discord-bot-firebase-cc-notification\scripts\notify.ps1"
```

### 測試 Claude Code

```bash
claude
```

執行一個簡單任務，完成後應收到 Discord 通知。

---

## Troubleshooting

### 沒收到通知

1. **檢查環境變數**
   ```powershell
   echo $env:CLAUDE_NOTIFY_SECRET
   ```

2. **檢查 Hook 設定**
   ```bash
   claude
   /hooks
   ```

3. **手動測試 Cloud Function**
   ```powershell
   $headers = @{
     "Content-Type" = "application/json"
     "Authorization" = "Bearer $env:CLAUDE_NOTIFY_SECRET"
   }
   $body = '{"notification_type":"idle_prompt","message":"手動測試"}'
   Invoke-RestMethod -Uri "https://asia-northeast1-discord-bot-cc-notification.cloudfunctions.net/notifyClaudeComplete" -Method Post -Headers $headers -Body $body
   ```

### PowerShell 執行政策錯誤

如果出現執行政策相關錯誤，確認指令包含 `-ExecutionPolicy Bypass`。

---

## 進階配置

### 僅特定專案啟用

將 hook 設定放在專案的 `.claude/settings.json` 而非全域設定。

### 自訂通知訊息

修改 `notify.ps1` 中的 payload 建構邏輯。
