/**
 * Durable notification router. The previous in-memory Map store was removed.
 * All reads and writes go through server/notification-service.ts.
 */

import { z } from "zod";
import { router, protectedProcedure } from "./_core/trpc";
import {
  createNotification,
  deleteNotification,
  getNotificationPreferences,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadNotificationCount,
  updateNotificationPreferences,
} from "./notification-service";

export const NotificationType = z.enum([
  "feedback_alert",
  "roadmap_update",
  "agent_consensus",
  "competitor_alert",
  "behavioral_insight",
  "experiment_result",
  "narrative_ready",
  "connector_status",
  "playbook_update",
  "simulation_complete",
  "system",
]);

export const NotificationPriority = z.enum(["low", "medium", "high", "critical"]);

export const NotificationPreferencesSchema = z.object({
  inAppEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  emailTypes: z.array(z.string()).optional(),
}).strict();

export const notificationRouter = router({
  getNotifications: protectedProcedure
    .input(z.object({
      limit: z.number().default(20),
      offset: z.number().default(0),
      unreadOnly: z.boolean().default(false),
    }))
    .query(async ({ ctx, input }) => {
      const notifications = await listNotifications(ctx.user.id, input);
      const unreadCount = await unreadNotificationCount(ctx.user.id);
      return {
        notifications,
        total: notifications.length,
        unreadCount,
      };
    }),

  markAsRead: protectedProcedure
    .input(z.object({
      notificationId: z.union([z.string(), z.number()]),
    }))
    .mutation(async ({ ctx, input }) => {
      const id = Number(input.notificationId);
      if (!Number.isFinite(id)) return { success: false };
      await markNotificationRead(ctx.user.id, id);
      return { success: true };
    }),

  markAllAsRead: protectedProcedure
    .mutation(async ({ ctx }) => {
      await markAllNotificationsRead(ctx.user.id);
      return { success: true };
    }),

  deleteNotification: protectedProcedure
    .input(z.object({
      notificationId: z.union([z.string(), z.number()]),
    }))
    .mutation(async ({ ctx, input }) => {
      const id = Number(input.notificationId);
      if (!Number.isFinite(id)) return { success: false };
      await deleteNotification(ctx.user.id, id);
      return { success: true };
    }),

  getPreferences: protectedProcedure
    .query(async ({ ctx }) => getNotificationPreferences(ctx.user.id)),

  updatePreferences: protectedProcedure
    .input(NotificationPreferencesSchema)
    .mutation(async ({ ctx, input }) => updateNotificationPreferences(ctx.user.id, input)),

  getStats: protectedProcedure
    .query(async ({ ctx }) => {
      const notifications = await listNotifications(ctx.user.id, { limit: 100 });
      const unread = await unreadNotificationCount(ctx.user.id);
      const byType = notifications.reduce((acc, n) => {
        acc[n.type] = (acc[n.type] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      return {
        total: notifications.length,
        unread,
        byType,
        byPriority: {},
        lastNotification: notifications[0]?.createdAt || null,
      };
    }),
});

export async function sendNotification(
  userId: string | number,
  type: string,
  title: string,
  message: string,
  _priority: z.infer<typeof NotificationPriority> = "medium",
  engine: string = "system",
  data?: Record<string, unknown>,
  actionUrl?: string,
) {
  return createNotification({
    userId: Number(userId),
    type: "system",
    title,
    message,
    href: actionUrl,
    dedupeKey: typeof data?.dedupeKey === "string" ? data.dedupeKey : `${engine}:${type}:${title}:${userId}`,
  });
}

export const notificationTriggers = {
  async feedbackAlert(userId: string, feedbackCount: number, actionableCount: number) {
    return sendNotification(userId, "feedback_alert", "New Feedback Received", `${feedbackCount} new feedback items, ${actionableCount} are actionable`, "high", "feedback", undefined, "/feedback-hub");
  },
  async roadmapUpdate(userId: string, itemTitle: string, newPriority: number) {
    return sendNotification(userId, "roadmap_update", "Roadmap Updated", `"${itemTitle}" priority changed to ${newPriority}`, "medium", "roadmap", undefined, "/adaptive-roadmap");
  },
  async agentConsensus(userId: string, consensusScore: number, decision: string) {
    return sendNotification(userId, "agent_consensus", "Agent Consensus Reached", `Agents agreed (${(consensusScore * 100).toFixed(0)}%): ${decision}`, consensusScore > 0.9 ? "high" : "medium", "agents", undefined, "/agent-debate");
  },
  async competitorAlert(userId: string, competitorName: string, change: string) {
    return sendNotification(userId, "competitor_alert", "Competitive Alert", `${competitorName} ${change}`, "high", "competitors", undefined, "/competitive-radar");
  },
  async behavioralInsight(userId: string, insight: string, affectedUsers: number) {
    return sendNotification(userId, "behavioral_insight", "Behavioral Insight", `${insight} (affects ${affectedUsers} users)`, "medium", "behavioral", undefined, "/behavioral-intelligence");
  },
  async experimentResult(userId: string, experimentName: string, lift: number, significant: boolean) {
    return sendNotification(userId, "experiment_result", "Experiment Complete", `${experimentName}: ${(lift * 100).toFixed(1)}% lift ${significant ? "(significant)" : "(not significant)"}`, significant ? "high" : "medium", "experiments", undefined, "/experiment-factory");
  },
  async narrativeReady(userId: string, audience: string, variantCount: number) {
    return sendNotification(userId, "narrative_ready", "Narrative Generated", `${variantCount} narrative variants ready for ${audience}`, "medium", "narratives", undefined, "/narrative-engine");
  },
  async connectorStatus(userId: string, connectorName: string, status: string, uptime: number) {
    return sendNotification(userId, "connector_status", `${connectorName} Status`, `${status} (${(uptime * 100).toFixed(2)}% uptime)`, status === "error" ? "critical" : "low", "connectors", undefined, "/connector-intelligence");
  },
  async playbookUpdate(userId: string, playbookName: string, version: number, effectiveness: number) {
    return sendNotification(userId, "playbook_update", "Playbook Updated", `${playbookName} v${version} now ${(effectiveness * 100).toFixed(0)}% effective`, "medium", "productbrain", undefined, "/product-brain");
  },
  async simulationComplete(userId: string, scenario: string, projectedGrowth: number) {
    return sendNotification(userId, "simulation_complete", "Simulation Complete", `${scenario} scenario: ${(projectedGrowth * 100).toFixed(0)}% projected growth`, "high", "simulator", undefined, "/company-simulator");
  },
};
