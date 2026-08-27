import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";
import { roomRouter } from "./routers/rooms";
import { staffRouter } from "./routers/staffs";
import { authRouter } from "./routers/auth";
import { guestRouter } from "./routers/guest";
import { amenityRouter } from "./routers/amenity";
import { roomTypeRouter } from "./routers/room-type";
import { ratePlanRouter } from "./routers/rate-plan";
import { promotionRouter } from "./routers/promotion";
import { discountRouter } from "./routers/discount";
import { taxRouter } from "./routers/tax";
import { reservationRouter } from "./routers/reservation";
import { availabilityRouter } from "./routers/availability";
import { chargeRouter } from "./routers/charge";
/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  auth: authRouter,
  room: roomRouter,
  staff: staffRouter,
  guest: guestRouter,
  amenity: amenityRouter,
  roomType: roomTypeRouter,
  ratePlan: ratePlanRouter,
  promotion: promotionRouter,
  discount: discountRouter,
  tax: taxRouter,
  reservation: reservationRouter,
  availability: availabilityRouter,
  charge: chargeRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;

/**
 * Create a server-side caller for the tRPC API.
 * @example
 * const trpc = createCaller(createContext);
 * const res = await trpc.post.all();
 *       ^? Post[]
 */
export const createCaller = createCallerFactory(appRouter);
