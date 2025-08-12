import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cookies } from 'next/headers';
import { prisma } from '@/server/db';
import {
  getOrCreateSessionId,
  getSession,
  getCurrentUser,
  attachSessionToUser,
  SESSION_COOKIE_CONFIG,
} from '../session';

// Mock Next.js cookies
vi.mock('next/headers', () => ({
  cookies: vi.fn(),
}));

// Mock Prisma
vi.mock('@/server/db', () => ({
  prisma: {
    session: {
      create: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
    savedDropzone: {
      findMany: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

const mockCookies = vi.mocked(cookies);
const mockPrisma = vi.mocked(prisma);

describe('Session Management', () => {
  let mockCookieJar: any;

  beforeEach(() => {
    vi.clearAllMocks();

    mockCookieJar = {
      get: vi.fn(),
      set: vi.fn(),
      delete: vi.fn(),
    };

    mockCookies.mockResolvedValue(mockCookieJar);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getOrCreateSessionId', () => {
    it('should return existing session ID from cookie', async () => {
      const existingSessionId = 'existing-session-123';
      mockCookieJar.get.mockReturnValue({ value: existingSessionId });

      const result = await getOrCreateSessionId();

      expect(result).toEqual({ sessionId: existingSessionId });
      expect(mockCookieJar.get).toHaveBeenCalledWith('skydrop_session');
      expect(mockPrisma.session.create).not.toHaveBeenCalled();
    });

    it('should create new session when no cookie exists', async () => {
      const newSessionId = 'new-session-456';
      mockCookieJar.get.mockReturnValue(undefined);
      mockPrisma.session.create.mockResolvedValue({ id: newSessionId });

      const result = await getOrCreateSessionId();

      expect(result).toEqual({
        sessionId: newSessionId,
        shouldSetCookie: true,
      });
      expect(mockPrisma.session.create).toHaveBeenCalledWith({ data: {} });
    });

    it('should handle database errors gracefully', async () => {
      mockCookieJar.get.mockReturnValue(undefined);
      mockPrisma.session.create.mockRejectedValue(new Error('Database error'));

      await expect(getOrCreateSessionId()).rejects.toThrow('Database error');
    });
  });

  describe('getSession', () => {
    it('should return existing session from database', async () => {
      const sessionId = 'session-123';
      const mockSession = { id: sessionId, userId: 'user-123' };

      mockCookieJar.get.mockReturnValue({ value: sessionId });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);

      const result = await getSession();

      expect(result).toEqual({ session: mockSession });
      expect(mockPrisma.session.findUnique).toHaveBeenCalledWith({
        where: { id: sessionId },
      });
    });

    it('should create new session when no cookie exists', async () => {
      const newSession = { id: 'new-session-789', userId: null };

      mockCookieJar.get.mockReturnValue(undefined);
      mockPrisma.session.create.mockResolvedValue(newSession);

      const result = await getSession();

      expect(result).toEqual({
        session: newSession,
        shouldSetCookie: true,
      });
      expect(mockPrisma.session.create).toHaveBeenCalledWith({ data: {} });
    });

    it('should recreate session when cookie references non-existent session', async () => {
      const invalidSessionId = 'invalid-session';
      const newSession = { id: 'recreated-session', userId: null };

      mockCookieJar.get.mockReturnValue({ value: invalidSessionId });
      mockPrisma.session.findUnique.mockResolvedValue(null);
      mockPrisma.session.create.mockResolvedValue(newSession);

      const result = await getSession();

      expect(result).toEqual({
        session: newSession,
        shouldSetCookie: true,
      });
      expect(mockPrisma.session.create).toHaveBeenCalledWith({ data: {} });
    });

    it('should handle database connection errors', async () => {
      mockCookieJar.get.mockReturnValue({ value: 'session-123' });
      mockPrisma.session.findUnique.mockRejectedValue(
        new Error('Connection failed')
      );

      await expect(getSession()).rejects.toThrow('Connection failed');
    });
  });

  describe('getCurrentUser', () => {
    it('should return user when session has userId', async () => {
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const mockSession = { id: 'session-123', userId: 'user-123' };

      mockCookieJar.get.mockReturnValue({ value: 'session-123' });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);

      const result = await getCurrentUser();

      expect(result).toEqual(mockUser);
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-123' },
      });
    });

    it('should return null when session has no userId', async () => {
      const mockSession = { id: 'session-123', userId: null };

      mockCookieJar.get.mockReturnValue({ value: 'session-123' });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);

      const result = await getCurrentUser();

      expect(result).toBeNull();
      expect(mockPrisma.user.findUnique).not.toHaveBeenCalled();
    });

    it('should return null when user not found', async () => {
      const mockSession = { id: 'session-123', userId: 'user-123' };

      mockCookieJar.get.mockReturnValue({ value: 'session-123' });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await getCurrentUser();

      expect(result).toBeNull();
    });
  });

  describe('attachSessionToUser', () => {
    it('should return existing session if already attached to user', async () => {
      const userId = 'user-123';
      const mockSession = { id: 'session-123', userId };

      mockCookieJar.get.mockReturnValue({ value: 'session-123' });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);

      const result = await attachSessionToUser(userId);

      expect(result).toEqual(mockSession);
      expect(mockPrisma.session.update).not.toHaveBeenCalled();
    });

    it('should attach session to user and migrate saved items', async () => {
      const userId = 'user-123';
      const sessionId = 'session-456';
      const mockSession = { id: sessionId, userId: null };
      const updatedSession = { id: sessionId, userId };
      const savedItems = [
        { id: '1', sessionId, dropzoneId: 'dz-1' },
        { id: '2', sessionId, dropzoneId: 'dz-2' },
      ];

      mockCookieJar.get.mockReturnValue({ value: sessionId });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);
      mockPrisma.session.update.mockResolvedValue(updatedSession);
      mockPrisma.savedDropzone.findMany.mockResolvedValue(savedItems);
      mockPrisma.$transaction.mockResolvedValue([]);

      const result = await attachSessionToUser(userId);

      expect(result).toEqual(updatedSession);
      expect(mockPrisma.session.update).toHaveBeenCalledWith({
        where: { id: sessionId },
        data: { userId },
      });
      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });

    it('should handle session with no saved items', async () => {
      const userId = 'user-123';
      const sessionId = 'session-456';
      const mockSession = { id: sessionId, userId: null };
      const updatedSession = { id: sessionId, userId };

      mockCookieJar.get.mockReturnValue({ value: sessionId });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);
      mockPrisma.session.update.mockResolvedValue(updatedSession);
      mockPrisma.savedDropzone.findMany.mockResolvedValue([]);

      const result = await attachSessionToUser(userId);

      expect(result).toEqual(updatedSession);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('should handle database transaction errors', async () => {
      const userId = 'user-123';
      const sessionId = 'session-456';
      const mockSession = { id: sessionId, userId: null };

      mockCookieJar.get.mockReturnValue({ value: sessionId });
      mockPrisma.session.findUnique.mockResolvedValue(mockSession);
      mockPrisma.session.update.mockRejectedValue(new Error('Update failed'));

      await expect(attachSessionToUser(userId)).rejects.toThrow(
        'Update failed'
      );
    });
  });

  describe('SESSION_COOKIE_CONFIG', () => {
    it('should have correct cookie configuration', () => {
      expect(SESSION_COOKIE_CONFIG).toEqual({
        name: 'skydrop_session',
        options: {
          httpOnly: true,
          sameSite: 'lax',
          maxAge: 60 * 60 * 24 * 365, // 1 year
        },
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle concurrent session creation', async () => {
      mockCookieJar.get.mockReturnValue(undefined);

      // Simulate race condition where session is created between check and create
      mockPrisma.session.create
        .mockRejectedValueOnce(new Error('Unique constraint violation'))
        .mockResolvedValueOnce({ id: 'fallback-session' });

      await expect(getOrCreateSessionId()).rejects.toThrow(
        'Unique constraint violation'
      );
    });

    it('should handle malformed cookie values', async () => {
      mockCookieJar.get.mockReturnValue({ value: '' });
      mockPrisma.session.create.mockResolvedValue({ id: 'new-session' });

      const result = await getOrCreateSessionId();

      expect(result).toEqual({
        sessionId: 'new-session',
        shouldSetCookie: true,
      });
    });

    it('should handle null cookie jar', async () => {
      mockCookies.mockResolvedValue(null as any);

      await expect(getOrCreateSessionId()).rejects.toThrow();
    });
  });
});
