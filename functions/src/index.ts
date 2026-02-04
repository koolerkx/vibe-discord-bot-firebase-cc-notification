import {onRequest} from "firebase-functions/v2/https";
import {defineSecret} from "firebase-functions/params";
import * as logger from "firebase-functions/logger";

// Define Secrets (automatically fetched from Secret Manager on deployment)
const DISCORD_WEBHOOK_URL = defineSecret("DISCORD_WEBHOOK_URL");
const API_SECRET = defineSecret("API_SECRET");

// Discord Webhook message format
interface DiscordWebhookPayload {
  content?: string;
  username?: string;
  avatar_url?: string;
  embeds?: Array<{
    title?: string;
    description?: string;
    color?: number;
    timestamp?: string;
    footer?: { text: string };
  }>;
}

// Request body format
interface NotifyRequest {
  message?: string;
  // "idle_prompt" | "permission_prompt" | "stop_event"
  notification_type?: string;
  session_id?: string;
  project_path?: string;
}

export const notifyClaudeComplete = onRequest(
  {
    secrets: [DISCORD_WEBHOOK_URL, API_SECRET],
    cors: true,
    timeoutSeconds: 10,
    memory: "128MiB",
    region: "asia-northeast1",
  },
  async (req, res) => {
    // Validate request method
    if (req.method !== "POST") {
      res.status(405).send("Method Not Allowed");
      return;
    }

    // Validate API Secret (from header or query)
    const providedSecret =
      req.headers.authorization?.replace("Bearer ", "") ||
      req.query.secret;

    if (providedSecret !== API_SECRET.value()) {
      logger.warn("Unauthorized request", {ip: req.ip});
      res.status(401).send("Unauthorized");
      return;
    }

    // Parse request body
    const body: NotifyRequest = req.body;
    const notificationType = body.notification_type || "unknown";
    const message = body.message || "Claude Code 任務完成";
    const sessionId = body.session_id || "N/A";
    const projectPath = body.project_path || "N/A";

    // Build Discord embed message
    let embedColor = 0x32b883; // Green (default)
    let embedTitle = "✅ Claude Code 任務完成";

    if (notificationType === "permission_prompt") {
      embedColor = 0xf59e0b; // Orange
      embedTitle = "🔒 Claude Code 需要權限";
    } else if (notificationType === "stop_event") {
      embedColor = 0xef4444; // Red
      embedTitle = "⏹️ Claude Code 已停止";
    }

    const discordPayload: DiscordWebhookPayload = {
      username: "Claude Code Notifier",
      avatar_url:
        "https://avatars.githubusercontent.com/u/154946713?s=200&v=4",
      embeds: [
        {
          title: embedTitle,
          description: message,
          color: embedColor,
          timestamp: new Date().toISOString(),
          footer: {
            text: `Session: ${sessionId.substring(0, 8)}`,
          },
        },
      ],
    };

    // Send to Discord Webhook
    try {
      const response = await fetch(DISCORD_WEBHOOK_URL.value(), {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(discordPayload),
      });

      if (!response.ok) {
        throw new Error(`Discord API error: ${response.status}`);
      }

      logger.info("Notification sent", {
        type: notificationType,
        sessionId,
        projectPath,
      });

      res.status(200).json({success: true, message: "Notification sent"});
    } catch (error) {
      logger.error("Failed to send Discord notification", {error});
      res.status(500).json({success: false, error: "Failed to send"});
    }
  }
);
