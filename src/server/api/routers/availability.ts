import { createTRPCRouter } from "../trpc";
import { permissionProcedure } from "../rbac";
import { checkAvailableRoomsSchema } from "~/server/validations/reservation-validation";
import {
  getAvailableRooms,
  getAvailableRoomCount,
  hasAvailableRooms,
  getAssignableRooms,
  checkAvailability,
} from "~/server/services/availability-service";



export const availabilityRouter = createTRPCRouter({
  getAvailableRooms: permissionProcedure("reservation", "manage")
    .input(checkAvailableRoomsSchema)
    .query(({ input }) => getAvailableRooms(input)),

  getAvailableRoomCount: permissionProcedure("reservation", "manage")
    .input(checkAvailableRoomsSchema)
    .query(({ input }) => getAvailableRoomCount(input)),

  hasAvailableRooms: permissionProcedure("reservation", "manage")
    .input(checkAvailableRoomsSchema)
    .query(({ input }) => hasAvailableRooms(input)),

  getAssignableRooms: permissionProcedure("reservation", "manage")
    .input(checkAvailableRoomsSchema)
    .query(({ input }) => getAssignableRooms(input)),

  checkAvailability: permissionProcedure("reservation", "manage")
    .input(checkAvailableRoomsSchema)
    .query(({ input }) => checkAvailability(input)),
});