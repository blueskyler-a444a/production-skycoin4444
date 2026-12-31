import { NOT_ADMIN_ERR_MSG, UNAUTHED_ERR_MSG } from '@shared/const';
import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { codeFromTrpc } from "@shared/api-error";
import type { TrpcContext } from "./context";
import { skySchoolPublicErrorMessage } from "@shared/sky-school-error";

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        code: error.code,
        apiCode: codeFromTrpc(error.code),
        httpStatus: shape.data.httpStatus,
      },
      message: path.startsWith("skySchoolAcademy.")
        ? skySchoolPublicErrorMessage(error.code, shape.message)
        : shape.message,
    };
  },
});

export const router = t.router;

const PUBLIC_MUTATIONS = new Set([
  "auth.logout",
  "boards.createThread",
  "boards.reply",
  "boards.report",
  "boards.react",
  "boards.toggleLittyRotation",
  "boards.heartbeatLittyRotation",
  "guest.start",
  "guest.spin",
  "guestPlay.start",
  "guestPlay.setLimits",
  "guestPlay.play",
  "guestPlay.dealBlackjack",
  "guestPlay.actBlackjack",
  "guestPlay.resetBlackjack",
  "guestPlay.refillChips",
  "guestPlay.startCrash",
  "guestPlay.cashOutCrash",
  "guestPlay.dealVideoPoker",
  "guestPlay.drawVideoPoker",
  "guestPlay.collectVideoPoker",
  "guestPlay.doubleVideoPoker",
  "guestPlay.spinRoulette",
  "guestPlay.spinSlots",
  "guestPlay.joinTournament",
  "guestPlay.startMines",
  "guestPlay.revealMine",
  "guestPlay.cashoutMines",
  "guestPlay.playLimbo",
  "guestPlay.startHilo",
  "guestPlay.guessHilo",
  "guestPlay.cashoutHilo",
  "guestPlay.playKeno",
  "guestPlay.startTowers",
  "guestPlay.climbTowers",
  "guestPlay.cashoutTowers",
  "guestPlay.playWheel",
  "guestPlay.playDiamonds",
  "tradeRoom.start",
  "tradeRoom.order",
  "tradeRoom.close",
  "tradeRoom.cancel",
  "tradeRoom.reset",
  "tradeRoom.heartbeat",
  "tradeRoom.chat",
  "tradeRoom.react",
  "tradeRoom.copy",
  "tradeRoom.ask",
  "tradeRoom.charityPick",
  "tradeRoom.explain",
  "tradeRoom.watchlist",
  "tradeRoom.customSymbol",
  "tradeRoom.alert",
  "translation.translateText",
  "translation.batchTranslate",
  "translation.translateWithMetrics",
  "hopeAI.chat",
  "sprint105.hubChat",
  "sprint105.hubSetPrefs",
  "sprint105.hubDeleteHistory",
  "sprint105.hubConfirmCart",
  "sprint105.onboardingSave",
  "easterEggs.unlock",
  "casualPlay.startGuest",
  "casualPlay.startRun",
  "casualPlay.submitScore",
  "shopCheckout.checkout",
]);

const requireAuthForMutations = t.middleware(async opts => {
  const { ctx, next, type, path } = opts;

  if (type === "mutation" && !PUBLIC_MUTATIONS.has(path) && !ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next();
});

export const publicProcedure = t.procedure.use(requireAuthForMutations);

const requireUser = t.middleware(async opts => {
  const { ctx, next } = opts;

  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.user,
    },
  });
});

export const protectedProcedure = t.procedure.use(requireUser);

export const adminProcedure = t.procedure.use(
  t.middleware(async opts => {
    const { ctx, next } = opts;

    if (!ctx.user) {
      throw new TRPCError({ code: "UNAUTHORIZED", message: UNAUTHED_ERR_MSG });
    }

    if (ctx.user.role !== 'admin') {
      throw new TRPCError({ code: "FORBIDDEN", message: NOT_ADMIN_ERR_MSG });
    }

    if ((ctx.user.loginMethod ?? "") !== "pgp") {
      throw new TRPCError({ code: "FORBIDDEN", message: "Admin access is PGP-only." });
    }

    return next({
      ctx: {
        ...ctx,
        user: ctx.user,
      },
    });
  }),
);
