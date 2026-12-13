export const USER_ROLE = {
  attendee: "attendee",
  organizer: "organizer",
} as const;

export type Role = (typeof USER_ROLE)[keyof typeof USER_ROLE];






