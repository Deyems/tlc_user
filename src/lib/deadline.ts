import { DEFAULT_CLOSES_AT } from "./options";

export function closesAt(): Date {
  return new Date(process.env.REGISTRATION_CLOSES_AT || DEFAULT_CLOSES_AT);
}

export function isRegistrationOpen(now = new Date()): boolean {
  return now < closesAt();
}

export function formatDeadline(d = closesAt()): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Africa/Lagos",
    timeZoneName: "short",
  }).format(d);
}
