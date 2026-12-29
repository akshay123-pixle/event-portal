import type { Role } from '../../generated/prisma/enums.js';

export interface PublicUser {
  id: string;
  username: string;
  name: string;
  role: Role;
  timezone: string;
}

export interface AuthContext {
  sessionId: string;
  user: PublicUser;
}

/** Tells connected browsers what happened to their session. */
export interface SessionNotifier {
  /** The account was logged in from another browser. */
  replaced(sessionId: string, at: Date): void;
  /** The session ended for another reason, such as logging out in a different tab. */
  ended(sessionId: string): void;
}
