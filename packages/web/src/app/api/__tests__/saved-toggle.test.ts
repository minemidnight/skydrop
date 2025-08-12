import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from '../saved/toggle/route';
import {
  getCurrentUser,
  getOrCreateSessionId,
  SESSION_COOKIE_CONFIG,
} from '@/lib/session';
import { prisma } from '@/server/db';

// Mock dependencies
vi.mock('@/lib/session');
vi.mock('@/server/db', () => ({
  prisma: {
    savedDropzone: {
      findUnique: vi.fn(),
      delete: vi.fn(),
      create: vi.fn(),
    },
  },
}));

const mockGetCurrentUser = vi.mocked(getCurrentUser);
const mockGetOrCreateSessionId = vi.mocked(getOrCreateSessionId);
const mockPrisma = vi.mocked(prisma);

describe('/api/saved/toggle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST', () => {
    it('should toggle save for authenticated user', async () => {
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const dropzoneId = 'dz-123';

      mockGetCurrentUser.mockResolvedValue(mockUser);
      mockPrisma.savedDropzone.findUnique.mockResolvedValue(null);
      mockPrisma.savedDropzone.create.mockResolvedValue({
        id: 'saved-123',
        userId: mockUser.id,
        dropzoneId,
        sessionId: null,
      });

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ saved: true });
      expect(mockPrisma.savedDropzone.create).toHaveBeenCalledWith({
        data: { sessionId: undefined, userId: mockUser.id, dropzoneId },
      });
    });

    it('should unsave for authenticated user', async () => {
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const dropzoneId = 'dz-123';
      const existingSave = {
        id: 'saved-123',
        userId: mockUser.id,
        dropzoneId,
        sessionId: null,
      };

      mockGetCurrentUser.mockResolvedValue(mockUser);
      mockPrisma.savedDropzone.findUnique.mockResolvedValue(existingSave);
      mockPrisma.savedDropzone.delete.mockResolvedValue(existingSave);

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ saved: false });
      expect(mockPrisma.savedDropzone.delete).toHaveBeenCalledWith({
        where: { id: existingSave.id },
      });
    });

    it('should handle guest user with new session', async () => {
      const dropzoneId = 'dz-123';
      const sessionId = 'session-456';

      mockGetCurrentUser.mockResolvedValue(null);
      mockGetOrCreateSessionId.mockResolvedValue({
        sessionId,
        shouldSetCookie: true,
      });
      mockPrisma.savedDropzone.findUnique.mockResolvedValue(null);
      mockPrisma.savedDropzone.create.mockResolvedValue({
        id: 'saved-123',
        userId: null,
        dropzoneId,
        sessionId,
      });

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ saved: true });
      expect(response.headers.get('Set-Cookie')).toContain(
        `${SESSION_COOKIE_CONFIG.name}=${sessionId}`
      );
      expect(response.headers.get('Set-Cookie')).toContain('HttpOnly');
      expect(response.headers.get('Set-Cookie')).toContain('SameSite=Lax');
    });

    it('should handle guest user with existing session', async () => {
      const dropzoneId = 'dz-123';
      const sessionId = 'session-456';

      mockGetCurrentUser.mockResolvedValue(null);
      mockGetOrCreateSessionId.mockResolvedValue({
        sessionId,
        shouldSetCookie: false,
      });
      mockPrisma.savedDropzone.findUnique.mockResolvedValue(null);
      mockPrisma.savedDropzone.create.mockResolvedValue({
        id: 'saved-123',
        userId: null,
        dropzoneId,
        sessionId,
      });

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data).toEqual({ saved: true });
      expect(response.headers.get('Set-Cookie')).toBeNull();
    });

    it('should return 400 for missing dropzoneId', async () => {
      mockGetCurrentUser.mockResolvedValue(null);

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toEqual({ error: 'dropzoneId required' });
    });

    it('should return 400 for invalid JSON', async () => {
      mockGetCurrentUser.mockResolvedValue(null);

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: 'invalid json',
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toEqual({ error: 'dropzoneId required' });
    });

    it('should handle database errors gracefully', async () => {
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const dropzoneId = 'dz-123';

      mockGetCurrentUser.mockResolvedValue(mockUser);
      mockPrisma.savedDropzone.findUnique.mockRejectedValue(
        new Error('Database error')
      );

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });

      await expect(POST(request)).rejects.toThrow('Database error');
    });

    it('should handle session creation errors', async () => {
      const dropzoneId = 'dz-123';

      mockGetCurrentUser.mockResolvedValue(null);
      mockGetOrCreateSessionId.mockRejectedValue(
        new Error('Session creation failed')
      );

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });

      await expect(POST(request)).rejects.toThrow('Session creation failed');
    });

    it('should handle concurrent save/unsave operations', async () => {
      const mockUser = { id: 'user-123', email: 'test@example.com' };
      const dropzoneId = 'dz-123';

      mockGetCurrentUser.mockResolvedValue(mockUser);
      mockPrisma.savedDropzone.findUnique.mockResolvedValue(null);
      mockPrisma.savedDropzone.create.mockRejectedValue(
        new Error('Unique constraint violation')
      );

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: JSON.stringify({ dropzoneId }),
        headers: { 'Content-Type': 'application/json' },
      });

      await expect(POST(request)).rejects.toThrow(
        'Unique constraint violation'
      );
    });

    it('should handle empty request body', async () => {
      mockGetCurrentUser.mockResolvedValue(null);
      // Mock session creation since it's called before dropzoneId check
      mockGetOrCreateSessionId.mockResolvedValue({
        sessionId: 'test-session',
        shouldSetCookie: false,
      });

      const request = new Request('http://localhost/api/saved/toggle', {
        method: 'POST',
        body: '',
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
      expect(data).toEqual({ error: 'dropzoneId required' });
    });
  });
});
