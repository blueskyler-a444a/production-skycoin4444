import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { iceServersFromEnv, SPRINT95_REPORT_REASONS } from "@shared/sprint95";
import * as inbox from "./private-inbox-store";
import * as messaging from "./sprint81-messaging-store";
import {
  blockFromConversation,
  checkMessagingRate,
  reportConversation,
  setThreadMuted,
} from "./sprint95-safety";
import { isObjectStorageConfigured, storagePut } from "./storage";
import { SPRINT95_MAX_IMAGE_BYTES, SPRINT95_MAX_VOICE_BYTES } from "@shared/sprint95";
import * as friends from "./sprint95-friends-store";

function decodeDataUrl(dataUrl: string) {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  return { mime: match[1]!, buffer: Buffer.from(match[2]!, "base64") };
}

export const sprint95Router = router({
  iceServers: publicProcedure.query(() => iceServersFromEnv()),
  unread: protectedProcedure.query(async ({ ctx }) => {
    const dm = await inbox.unreadInboxCount(ctx.user.id);
    const groups = await messaging.listGroupRooms(ctx.user.id);
    const groupUnread = groups.reduce((sum, room) => sum + (room.unreadCount ?? 0), 0);
    const requests = await inbox.listConversationRequests(ctx.user.id);
    return { count: dm.count + groupUnread, requests: requests.length };
  }),
  requests: protectedProcedure.query(async ({ ctx }) => inbox.listConversationRequests(ctx.user.id)),
  startHandle: protectedProcedure
    .input(z.object({
      handle: z.string().min(1).max(50),
      context: z.enum(["dm", "dating", "lounge"]).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const rate = checkMessagingRate(ctx.user.id, "api:dm.request");
      if (!rate.allowed) return { success: false as const, message: "Conversation request rate limit exceeded." };
      const peer = await messaging.lookupUserByHandle(input.handle);
      if (!peer) return { success: false as const, message: "No user matched that handle." };
      return inbox.ensureThread(ctx.user.id, peer.id, { requestIfStranger: true, context: input.context });
    }),
  respondRequest: protectedProcedure
    .input(z.object({ threadId: z.number().int().positive(), accept: z.boolean() }))
    .mutation(async ({ ctx, input }) => inbox.respondToConversationRequest(ctx.user.id, input.threadId, input.accept)),
  search: protectedProcedure
    .input(z.object({ query: z.string().min(2).max(80) }))
    .query(async ({ ctx, input }) => {
      const [direct, groups] = await Promise.all([
        inbox.searchInboxMessages(ctx.user.id, input.query),
        messaging.searchGroupMessages(ctx.user.id, input.query),
      ]);
      return { direct, groups };
    }),
  muteThread: protectedProcedure
    .input(z.object({ threadId: z.number().int().positive(), muted: z.boolean() }))
    .mutation(async ({ ctx, input }) => setThreadMuted(ctx.user.id, input.threadId, input.muted)),
  muteGroup: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), muted: z.boolean() }))
    .mutation(async ({ ctx, input }) => messaging.setGroupMuted(ctx.user.id, input.roomId, input.muted)),
  report: protectedProcedure
    .input(z.object({
      targetUserId: z.number().int().positive(),
      threadId: z.number().int().positive().optional(),
      roomId: z.number().int().positive().optional(),
      messageId: z.number().int().positive().optional(),
      reason: z.enum(SPRINT95_REPORT_REASONS),
      details: z.string().max(500).optional(),
    }))
    .mutation(async ({ ctx, input }) => reportConversation({ reporterId: ctx.user.id, ...input })),
  block: protectedProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => blockFromConversation(ctx.user.id, input.userId)),
  uploadAttachment: protectedProcedure
    .input(z.object({
      filename: z.string().min(1).max(80),
      contentType: z.string().min(3).max(80),
      dataUrl: z.string().min(8).max(6_000_000),
      kind: z.enum(["image", "voice"]),
    }))
    .mutation(async ({ ctx, input }) => {
      const rate = checkMessagingRate(ctx.user.id, "api:upload");
      if (!rate.allowed) return { success: false as const, message: "Upload rate limit exceeded." };
      const decoded = decodeDataUrl(input.dataUrl);
      if (!decoded) return { success: false as const, message: "Attachment payload is invalid." };
      const max = input.kind === "image" ? SPRINT95_MAX_IMAGE_BYTES : SPRINT95_MAX_VOICE_BYTES;
      if (decoded.buffer.length > max) return { success: false as const, message: "Attachment is too large." };
      if (input.kind === "image" && !/^image\/(png|jpeg|jpg|webp|gif)$/.test(decoded.mime)) {
        return { success: false as const, message: "Only PNG, JPEG, WEBP, or GIF images are allowed." };
      }
      if (input.kind === "voice" && !/^audio\/(webm|ogg|mpeg|mp4|wav)$/.test(decoded.mime) && decoded.mime !== "audio/webm;codecs=opus") {
        return { success: false as const, message: "Unsupported voice note type." };
      }
      if (!isObjectStorageConfigured()) {
        return {
          success: true as const,
          url: input.dataUrl,
          mime: decoded.mime,
          name: input.filename,
          stored: false as const,
          message: "Object storage is not configured, so this attachment stays inline for this session.",
        };
      }
      const safeName = input.filename.replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 80);
      const stored = await storagePut(`messages/${ctx.user.id}/${safeName}`, decoded.buffer, decoded.mime);
      return { success: true as const, url: stored.url, mime: decoded.mime, name: safeName, stored: true as const };
    }),
  friends: protectedProcedure.query(async ({ ctx }) => friends.listFriends(ctx.user.id)),
  friendRequests: protectedProcedure.query(async ({ ctx }) => friends.listFriendRequests(ctx.user.id)),
  sendFriendRequest: protectedProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => friends.sendFriendRequest(ctx.user.id, input.userId)),
  acceptFriendRequest: protectedProcedure
    .input(z.object({ requestId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => friends.acceptFriendRequest(ctx.user.id, input.requestId)),
  declineFriendRequest: protectedProcedure
    .input(z.object({ requestId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => friends.declineFriendRequest(ctx.user.id, input.requestId)),
  cancelFriendRequest: protectedProcedure
    .input(z.object({ requestId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => friends.cancelFriendRequest(ctx.user.id, input.requestId)),
  unfriend: protectedProcedure
    .input(z.object({ userId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => friends.unfriend(ctx.user.id, input.userId)),
  searchPeople: protectedProcedure
    .input(z.object({ query: z.string().min(2).max(50) }))
    .query(async ({ ctx, input }) => friends.searchPeople(ctx.user.id, input.query)),
  friendSuggestions: protectedProcedure.query(async ({ ctx }) => friends.suggestFriends(ctx.user.id)),
  friendInvite: protectedProcedure.query(async ({ ctx }) => friends.getOrCreateInvite(ctx.user.id)),
  resolveFriendInvite: protectedProcedure
    .input(z.object({ token: z.string().min(8).max(32) }))
    .query(async ({ input }) => friends.resolveInvite(input.token)),
  heartbeat: protectedProcedure.mutation(async ({ ctx }) => friends.heartbeatPresence(ctx.user.id)),
  presencePrivacy: protectedProcedure.query(async ({ ctx }) => friends.getPresencePrivacy(ctx.user.id)),
  setPresencePrivacy: protectedProcedure
    .input(z.object({ showOnline: z.boolean().optional(), showLastSeen: z.boolean().optional() }))
    .mutation(async ({ ctx, input }) => friends.setPresencePrivacy(ctx.user.id, input)),
  pinThread: protectedProcedure
    .input(z.object({ threadId: z.number().int().positive(), pinned: z.boolean() }))
    .mutation(async ({ ctx, input }) => inbox.setThreadPinned(ctx.user.id, input.threadId, input.pinned)),
  archiveThread: protectedProcedure
    .input(z.object({ threadId: z.number().int().positive(), archived: z.boolean() }))
    .mutation(async ({ ctx, input }) => inbox.setThreadArchived(ctx.user.id, input.threadId, input.archived)),
  pinGroup: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), pinned: z.boolean() }))
    .mutation(async ({ ctx, input }) => messaging.setGroupPinned(ctx.user.id, input.roomId, input.pinned)),
  archiveGroup: protectedProcedure
    .input(z.object({ roomId: z.number().int().positive(), archived: z.boolean() }))
    .mutation(async ({ ctx, input }) => messaging.setGroupArchived(ctx.user.id, input.roomId, input.archived)),
  editMessage: protectedProcedure
    .input(z.object({ scope: z.enum(["dm", "group"]), messageId: z.number().int().positive(), content: z.string().min(1).max(4000) }))
    .mutation(async ({ ctx, input }) => input.scope === "group"
      ? messaging.editGroupMessage(ctx.user.id, input.messageId, input.content)
      : inbox.editInboxMessage(ctx.user.id, input.messageId, input.content)),
  deleteMessage: protectedProcedure
    .input(z.object({ scope: z.enum(["dm", "group"]), messageId: z.number().int().positive() }))
    .mutation(async ({ ctx, input }) => input.scope === "group"
      ? messaging.deleteGroupMessage(ctx.user.id, input.messageId)
      : inbox.deleteInboxMessage(ctx.user.id, input.messageId)),
  callHistory: protectedProcedure.query(async ({ ctx }) => inbox.listCallHistory(ctx.user.id)),
  partyMembers: protectedProcedure
    .input(z.object({ callId: z.string().min(1).max(64) }))
    .query(async ({ ctx, input }) => messaging.listPartyMembers(ctx.user.id, input.callId)),
});
