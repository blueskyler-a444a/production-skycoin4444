/**
 * Compatibility wrappers around the canonical notification service.
 * Persistence errors propagate; they are not swallowed.
 */

import { notifyOwner } from "./_core/notification";
import {
  createNotification,
  listNotifications,
  markNotificationRead as markReadCanonical,
  unreadNotificationCount,
  type CreateNotificationInput,
} from "./notification-service";

export interface CreateNotificationParams {
  userId: number;
  type: "follow" | "like" | "comment" | "mention" | "repost" | "donation" | "achievement" | "stream_live" | "tournament" | "system";
  title: string;
  message: string;
  actorId?: number;
  targetType?: string;
  targetId?: number;
  dedupeKey?: string;
}

export async function createUserNotification(params: CreateNotificationParams) {
  return createNotification({
    userId: params.userId,
    type: params.type,
    title: params.title,
    message: params.message,
    actorId: params.actorId,
    targetType: params.targetType,
    targetId: params.targetId,
    dedupeKey: params.dedupeKey ?? defaultDedupe(params),
  });
}

function defaultDedupe(params: CreateNotificationParams): string | undefined {
  if (params.type === "like" && params.actorId && params.targetId) {
    return `like:${params.actorId}:${params.targetId}`;
  }
  if (params.type === "follow" && params.actorId) {
    return `follow:${params.actorId}:${params.userId}`;
  }
  if (params.type === "comment" && params.actorId && params.targetId) {
    return `comment:${params.actorId}:${params.targetId}:${params.userId}`;
  }
  return undefined;
}

export async function getUserNotifications(userId: number, limit = 50) {
  return listNotifications(userId, { limit });
}

export async function markNotificationReadInDB(notificationId: number, userId: number) {
  const row = await markReadCanonical(userId, notificationId);
  return Boolean(row);
}

export async function getUnreadCount(userId: number): Promise<number> {
  return unreadNotificationCount(userId);
}

export async function notifyTipReceived(recipientId: number, senderId: number, amount: number) {
  await createUserNotification({
    userId: recipientId,
    type: "donation",
    title: "Tip Received!",
    message: `You received ${amount} SKY444`,
    actorId: senderId,
    dedupeKey: `tip:${senderId}:${recipientId}:${amount}:${Date.now()}`,
  });
}

export async function notifyNewFollower(userId: number, followerId: number, followerName: string) {
  await createUserNotification({
    userId,
    type: "follow",
    title: "New Follower",
    message: `${followerName} started following you`,
    actorId: followerId,
  });
}

export async function notifyLike(userId: number, actorId: number, actorName: string, postId: number) {
  await createUserNotification({
    userId,
    type: "like",
    title: "New Like",
    message: `${actorName} liked your post`,
    actorId,
    targetType: "post",
    targetId: postId,
  });
}

export async function notifyAchievementUnlocked(userId: number, achievementName: string) {
  await createUserNotification({
    userId,
    type: "achievement",
    title: "Achievement Unlocked!",
    message: `You earned: ${achievementName}`,
    dedupeKey: `achievement:${userId}:${achievementName}`,
  });
}

export async function notifyStreamLive(userId: number, streamerName: string, streamId: number) {
  await createUserNotification({
    userId,
    type: "stream_live",
    title: "Stream Live!",
    message: `${streamerName} is now live`,
    targetType: "stream",
    targetId: streamId,
    dedupeKey: `stream_live:${streamId}:${userId}`,
  });
}

export async function alertOwner(title: string, content: string) {
  return notifyOwner({ title, content });
}

export async function notifyComment(userId: number, actorId: number, postId: number) {
  return createUserNotification({
    userId,
    type: "comment",
    title: "New comment on your post",
    message: `Someone commented on your post`,
    actorId,
    targetType: "post",
    targetId: postId,
  });
}

export async function notifyNewSubscriber(creatorId: number, subscriberId: number, tier: string) {
  return createUserNotification({
    userId: creatorId,
    type: "donation",
    title: "New subscriber!",
    message: `You have a new ${tier} subscriber`,
    actorId: subscriberId,
    dedupeKey: `subscriber:${subscriberId}:${creatorId}:${tier}`,
  });
}

export async function notifyStreamDonation(streamerId: number, donorId: number, amount: number) {
  return createNotification({
    userId: streamerId,
    type: "donation",
    title: "Stream donation received",
    message: `You received a ${amount} SKY444 donation`,
    actorId: donorId,
    targetType: "stream",
    dedupeKey: `stream_donation:${donorId}:${streamerId}:${amount}:${Date.now()}`,
  } satisfies CreateNotificationInput);
}
