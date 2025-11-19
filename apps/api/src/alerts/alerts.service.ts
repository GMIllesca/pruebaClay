import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export enum AlertLevel {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error',
  CRITICAL = 'critical',
}

export interface AlertPayload {
  level: AlertLevel;
  title: string;
  message: string;
  details?: Record<string, unknown>;
  timestamp?: Date;
}

@Injectable()
export class AlertsService {
  private readonly logger = new Logger(AlertsService.name);
  private readonly webhookUrl: string | undefined;
  private readonly enabled: boolean;

  constructor(private configService: ConfigService) {
    this.webhookUrl = this.configService.get<string>('SLACK_WEBHOOK_URL');
    this.enabled = !!this.webhookUrl;

    if (this.enabled) {
      this.logger.log('Alerts service initialized with Slack webhook');
    } else {
      this.logger.warn('Alerts service running without webhook (SLACK_WEBHOOK_URL not set)');
    }
  }

  async sendAlert(payload: AlertPayload): Promise<void> {
    const alert = {
      ...payload,
      timestamp: payload.timestamp || new Date(),
    };

    // Always log the alert
    this.logAlert(alert);

    // Send to webhook if configured
    if (this.enabled && this.webhookUrl) {
      await this.sendToSlack(alert);
    }
  }

  async info(title: string, message: string, details?: Record<string, unknown>): Promise<void> {
    await this.sendAlert({ level: AlertLevel.INFO, title, message, details });
  }

  async warning(title: string, message: string, details?: Record<string, unknown>): Promise<void> {
    await this.sendAlert({ level: AlertLevel.WARNING, title, message, details });
  }

  async error(title: string, message: string, details?: Record<string, unknown>): Promise<void> {
    await this.sendAlert({ level: AlertLevel.ERROR, title, message, details });
  }

  async critical(title: string, message: string, details?: Record<string, unknown>): Promise<void> {
    await this.sendAlert({ level: AlertLevel.CRITICAL, title, message, details });
  }

  private logAlert(alert: AlertPayload & { timestamp: Date }): void {
    const logMessage = `[${alert.level.toUpperCase()}] ${alert.title}: ${alert.message}`;

    switch (alert.level) {
      case AlertLevel.INFO:
        this.logger.log(logMessage);
        break;
      case AlertLevel.WARNING:
        this.logger.warn(logMessage);
        break;
      case AlertLevel.ERROR:
      case AlertLevel.CRITICAL:
        this.logger.error(logMessage);
        break;
    }
  }

  private async sendToSlack(alert: AlertPayload & { timestamp: Date }): Promise<void> {
    if (!this.webhookUrl) return;

    const color = this.getAlertColor(alert.level);
    const emoji = this.getAlertEmoji(alert.level);

    const slackPayload = {
      attachments: [
        {
          color,
          blocks: [
            {
              type: 'header',
              text: {
                type: 'plain_text',
                text: `${emoji} ${alert.title}`,
                emoji: true,
              },
            },
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: alert.message,
              },
            },
            {
              type: 'context',
              elements: [
                {
                  type: 'mrkdwn',
                  text: `*Level:* ${alert.level.toUpperCase()} | *Time:* ${alert.timestamp.toISOString()}`,
                },
              ],
            },
          ],
        },
      ],
    };

    // Add details if present
    if (alert.details && Object.keys(alert.details).length > 0) {
      slackPayload.attachments[0].blocks.push({
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `\`\`\`${JSON.stringify(alert.details, null, 2)}\`\`\``,
        },
      });
    }

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(slackPayload),
      });

      if (!response.ok) {
        this.logger.error(`Failed to send Slack alert: ${response.statusText}`);
      }
    } catch (error) {
      this.logger.error(`Error sending Slack alert: ${error}`);
    }
  }

  private getAlertColor(level: AlertLevel): string {
    switch (level) {
      case AlertLevel.INFO:
        return '#36a64f'; // Green
      case AlertLevel.WARNING:
        return '#ff9800'; // Orange
      case AlertLevel.ERROR:
        return '#f44336'; // Red
      case AlertLevel.CRITICAL:
        return '#9c27b0'; // Purple
      default:
        return '#607d8b'; // Grey
    }
  }

  private getAlertEmoji(level: AlertLevel): string {
    switch (level) {
      case AlertLevel.INFO:
        return 'ℹ️';
      case AlertLevel.WARNING:
        return '⚠️';
      case AlertLevel.ERROR:
        return '🔴';
      case AlertLevel.CRITICAL:
        return '🚨';
      default:
        return '📢';
    }
  }
}
