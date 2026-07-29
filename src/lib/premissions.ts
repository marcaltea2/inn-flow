export const permissions = {
  reservation: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK", "HOUSEKEEPING"],
    create: ["ADMIN", "MANAGER", "FRONT_DESK"],
    edit: ["ADMIN", "MANAGER", "FRONT_DESK"],
    cancel: ["ADMIN", "MANAGER"],
    checkIn: ["ADMIN", "MANAGER", "FRONT_DESK"],
    checkOut: ["ADMIN", "MANAGER", "FRONT_DESK"],
    assignRoom: ["ADMIN", "MANAGER", "FRONT_DESK"],
    extendStay: ["ADMIN", "MANAGER", "FRONT_DESK"],
  },
  billing: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    postCharge: ["ADMIN", "MANAGER", "FRONT_DESK"],
    postPayment: ["ADMIN", "MANAGER", "FRONT_DESK"],
    refund: ["ADMIN", "MANAGER"],
    void: ["ADMIN"],
  },
  folio: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    open: ["ADMIN", "MANAGER", "FRONT_DESK"],
    close: ["ADMIN", "MANAGER", "FRONT_DESK"],
  },
  room: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK", "HOUSEKEEPING"],
    manage: ["ADMIN", "MANAGER"],
    setStatus: ["ADMIN", "MANAGER", "HOUSEKEEPING"],
  },
  roomType: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    manage: ["ADMIN", "MANAGER"],
  },
  amenity: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    manage: ["ADMIN", "MANAGER"],
  },
  ratePlan: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    manage: ["ADMIN", "MANAGER"],
  },
  promotion: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    manage: ["ADMIN", "MANAGER"],
  },
  discount: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    manage: ["ADMIN", "MANAGER"],
  },
  tax: {
    manage: ["ADMIN"], // reverted — legal/compliance config, Admin-only per earlier decision
  },
  housekeeping: {
    view: ["ADMIN", "MANAGER", "HOUSEKEEPING"],
    assignTask: ["ADMIN", "MANAGER"],
    updateTask: ["ADMIN", "MANAGER", "HOUSEKEEPING"],
    markRoomClean: ["ADMIN", "MANAGER", "HOUSEKEEPING"],
  },
  guest: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK"],
    manage: ["ADMIN", "MANAGER", "FRONT_DESK"],
    merge: ["ADMIN", "MANAGER"],
  },
  staff: {
    view: ["ADMIN", "MANAGER"],
    manage: ["ADMIN"],
  },
  reports: {
    view: ["ADMIN", "MANAGER"],
  },
  dashboard: {
    view: ["ADMIN", "MANAGER", "FRONT_DESK", "HOUSEKEEPING"],
  },
} as const;

export type Resource = keyof typeof permissions;
export type Action<R extends Resource> = keyof (typeof permissions)[R];