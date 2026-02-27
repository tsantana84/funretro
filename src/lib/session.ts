import { nanoid } from "nanoid";

const SESSION_KEY = "funretro_session_id";
const NAME_KEY = "funretro_display_name";
const AVATAR_KEY = "funretro_avatar";

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId) {
    sessionId = nanoid();
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  return sessionId;
}

export function getDisplayName(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(NAME_KEY);
}

export function setDisplayName(name: string): void {
  localStorage.setItem(NAME_KEY, name);
}

export function getAvatar(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(AVATAR_KEY);
}

export function setAvatar(avatar: string): void {
  localStorage.setItem(AVATAR_KEY, avatar);
}

export function getSessionInfo() {
  return {
    sessionId: getSessionId(),
    displayName: getDisplayName(),
    avatar: getAvatar(),
  };
}
