import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { TRADE_ROOM_INTERVALS } from "@shared/trade-room";
import { publicProcedure, router } from "./_core/trpc";
import { rateLimiter } from "./scaling-config";
import { getTradeRoomCandles, getTradeRoomQuotes, getTradingCatalog } from "./shared-price-service";
import {
  addTradeRoomAlert,
  addTradeRoomCustomSymbol,
  askTradeRoomHost,
  cancelTradeRoomOrder,
  closeTradeRoomPosition,
  copyTradeRoomFill,
  explainTradeRoomTopic,
  getTradeRoomAccount,
  getTradeRoomBook,
  getTradeRoomSnapshot,
  heartbeatTradeRoom,
  pickTradeRoomCharity,
  placeTradeRoomOrder,
  reactTradeRoomChat,
  resetTradeRoomAccount,
  sendTradeRoomChat,
  startTradeRoomSession,
  updateTradeRoomWatchlist,
} from "./trade-room-store";

const tokenSchema = z.string().min(20).max(80);
const symbolSchema = z.string().min(2).max(12).regex(/^[A-Za-z0-9]+$/);

function visitorKey(req: { ip?: string; headers?: Record<string, unknown> }) {
  const forwarded = req.headers?.["x-forwarded-for"];
  const raw = typeof forwarded === "string" ? forwarded.split(",")[0]?.trim() : "";
  return raw || req.ip || "unknown";
}

function limitOrThrow(key: string, bucket: string) {
  const limited = rateLimiter.check(key, bucket);
  if (!limited.allowed) {
    throw new TRPCError({ code: "TOO_MANY_REQUESTS", message: "The trade room is cooling down. Try again in a moment." });
  }
}

export const tradeRoomRouter = router({
  snapshot: publicProcedure
    .input(z.object({ token: tokenSchema.optional() }).optional())
    .query(async ({ input }) => getTradeRoomSnapshot(input?.token)),
  catalog: publicProcedure.query(async () => ({ catalog: await getTradingCatalog(), board: await getTradeRoomQuotes() })),
  candles: publicProcedure
    .input(z.object({ symbol: symbolSchema, interval: z.enum(TRADE_ROOM_INTERVALS) }))
    .query(async ({ input }) => getTradeRoomCandles(input.symbol.toUpperCase(), input.interval)),
  book: publicProcedure
    .input(z.object({ symbol: symbolSchema }))
    .query(async ({ input }) => getTradeRoomBook(input.symbol.toUpperCase())),
  start: publicProcedure
    .input(z.object({ token: tokenSchema.optional(), handle: z.string().max(24).optional() }).optional())
    .mutation(async ({ ctx, input }) => {
      limitOrThrow(`trade-room-start:${visitorKey(ctx.req)}`, "api:guest.start");
      return startTradeRoomSession({
        token: input?.token,
        handle: input?.handle,
        userId: ctx.user?.id ?? null,
        userName: ctx.user?.name ?? ctx.user?.username ?? null,
      });
    }),
  account: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .query(async ({ input }) => getTradeRoomAccount(input.token)),
  order: publicProcedure
    .input(z.object({
      token: tokenSchema,
      symbol: symbolSchema,
      side: z.enum(["long", "short"]),
      type: z.enum(["market", "limit", "stop"]),
      qty: z.number().positive().max(1_000_000),
      limitPrice: z.number().positive().optional(),
      stopPrice: z.number().positive().optional(),
      stopLoss: z.number().positive().optional(),
      takeProfit: z.number().positive().optional(),
      copyOf: z.string().max(80).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      limitOrThrow(`trade-room-order:${visitorKey(ctx.req)}`, "api:guest.play");
      return placeTradeRoomOrder({ ...input, symbol: input.symbol.toUpperCase() });
    }),
  close: publicProcedure
    .input(z.object({ token: tokenSchema, positionId: z.string().min(4).max(80) }))
    .mutation(async ({ input }) => closeTradeRoomPosition(input.token, input.positionId)),
  cancel: publicProcedure
    .input(z.object({ token: tokenSchema, orderId: z.string().min(4).max(80) }))
    .mutation(async ({ input }) => cancelTradeRoomOrder(input.token, input.orderId)),
  reset: publicProcedure
    .input(z.object({ token: tokenSchema }))
    .mutation(async ({ input }) => resetTradeRoomAccount(input.token)),
  heartbeat: publicProcedure
    .input(z.object({ visitorId: z.string().min(8).max(80), handle: z.string().max(24) }))
    .mutation(async ({ input }) => heartbeatTradeRoom(input.visitorId, input.handle)),
  chat: publicProcedure
    .input(z.object({ token: tokenSchema, body: z.string().min(1).max(240) }))
    .mutation(async ({ ctx, input }) => {
      limitOrThrow(`trade-room-chat:${visitorKey(ctx.req)}`, "api:guest.play");
      return sendTradeRoomChat(input.token, input.body);
    }),
  react: publicProcedure
    .input(z.object({ messageId: z.string().min(4).max(80), emoji: z.string().min(1).max(8) }))
    .mutation(async ({ input }) => reactTradeRoomChat(input.messageId, input.emoji)),
  copy: publicProcedure
    .input(z.object({ token: tokenSchema, tradeId: z.string().min(4).max(80) }))
    .mutation(async ({ input }) => copyTradeRoomFill(input.token, input.tradeId)),
  ask: publicProcedure
    .input(z.object({ visitorId: z.string().min(8).max(80), question: z.string().min(1).max(280) }))
    .mutation(async ({ ctx, input }) => {
      limitOrThrow(`trade-room-ask:${visitorKey(ctx.req)}`, "api:ai.inference");
      return askTradeRoomHost(input.visitorId, input.question);
    }),
  explain: publicProcedure
    .input(z.object({ visitorId: z.string().min(8).max(80), topic: z.string().min(1).max(280) }))
    .mutation(async ({ ctx, input }) => {
      limitOrThrow(`trade-room-explain:${visitorKey(ctx.req)}`, "api:ai.inference");
      return explainTradeRoomTopic(input.topic, input.visitorId);
    }),
  charityPick: publicProcedure
    .input(z.object({ token: tokenSchema, causeId: z.string().min(2).max(64) }))
    .mutation(async ({ input }) => pickTradeRoomCharity(input.token, input.causeId)),
  watchlist: publicProcedure
    .input(z.object({ token: tokenSchema, symbol: symbolSchema, action: z.enum(["add", "remove"]) }))
    .mutation(async ({ input }) => updateTradeRoomWatchlist(input.token, input.symbol, input.action)),
  customSymbol: publicProcedure
    .input(z.object({ token: tokenSchema, symbol: symbolSchema }))
    .mutation(async ({ input }) => addTradeRoomCustomSymbol(input.token, input.symbol)),
  alert: publicProcedure
    .input(z.object({ token: tokenSchema, symbol: symbolSchema, direction: z.enum(["above", "below"]), price: z.number().positive() }))
    .mutation(async ({ input }) => addTradeRoomAlert(input.token, input.symbol, input.direction, input.price)),
});
