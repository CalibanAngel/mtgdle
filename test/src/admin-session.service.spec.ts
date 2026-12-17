import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';

import { verifyAdminPassword } from '../../packages/api/src/auth/admin-password';
import { AdminSessionService } from '../../packages/api/src/auth/admin-session.service';
import type { Configuration } from '../../packages/api/src/config/config';

jest.mock('../../packages/api/src/auth/admin-password');

describe('AdminSessionService', () => {
  const username = 'admin';
  const password = 'valid-test-password';
  const invalidPassword = 'invalid-test-password';
  const firstAddress = '192.0.2.1';
  const writeCookie = jest.fn<void, [name: string, value: string]>();
  const response = { cookie: writeCookie } as unknown as Response;
  const verifyPassword = jest.mocked(verifyAdminPassword);
  let service: AdminSessionService;

  function request(ip: string, sessionCookie?: string): Request {
    const headers: Record<string, string> = {
      host: 'admin.test',
      origin: 'https://admin.test',
      'x-admin-request': 'true',
    };

    if (sessionCookie) headers.cookie = `theme=dark; ${sessionCookie}`;

    return {
      get: (name: string) => headers[name.toLowerCase()],
      headers,
      ip,
      method: 'GET',
      protocol: 'https',
      secure: true,
    } as Request;
  }

  function login(req: Request, suppliedPassword = password) {
    return service.login(req, response, username, suppliedPassword);
  }

  async function issueCookie(req: Request): Promise<string> {
    await login(req);
    const [name, value] = writeCookie.mock.lastCall!;

    return `${name}=${value}`;
  }

  async function repeatInvalidLogin(req: Request, count: number) {
    for (let attempt = 0; attempt < count; attempt++) {
      await expect(login(req, invalidPassword)).rejects.toMatchObject({
        status: HttpStatus.UNAUTHORIZED,
      });
    }
  }

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-01-01T10:00:00Z') });
    writeCookie.mockClear();
    verifyPassword.mockImplementation((value) =>
      Promise.resolve(value === password),
    );
    service = new AdminSessionService(
      new ConfigService<Configuration>({
        admin: { username, passwordHash: 'test-password-hash' },
      }),
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    verifyPassword.mockReset();
  });

  it('should refuse a session when a valid password is supplied for another username', async () => {
    await expect(
      service.login(request(firstAddress), response, 'other-user', password),
    ).rejects.toMatchObject({ status: HttpStatus.UNAUTHORIZED });
    expect(writeCookie).not.toHaveBeenCalled();
  });

  it('should allow a login again when the fifteen-minute limit expires', async () => {
    const req = request(firstAddress);
    const limit = 15 * 60 * 1000;

    await repeatInvalidLogin(req, 5);

    jest.advanceTimersByTime(limit - 1);
    await expect(login(req)).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });
    expect(verifyPassword).toHaveBeenCalledTimes(5);

    jest.advanceTimersByTime(1);
    await expect(login(req)).resolves.toMatchObject({ authenticated: true });
  });

  it('should allow a login from another address when the first address is blocked', async () => {
    const blockedRequest = request(firstAddress);

    await repeatInvalidLogin(blockedRequest, 5);

    await expect(login(request('192.0.2.2'))).resolves.toMatchObject({
      authenticated: true,
    });
    await expect(login(blockedRequest)).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });
  });

  it('should reset earlier failures when a login succeeds before the limit', async () => {
    const req = request(firstAddress);

    await repeatInvalidLogin(req, 4);
    await login(req);

    await repeatInvalidLogin(req, 5);
    await expect(login(req)).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });
  });

  it('should revoke only the previous session when the administrator signs in again with its cookie', async () => {
    const previousCookie = await issueCookie(request(firstAddress));
    const otherCookie = await issueCookie(request('192.0.2.2'));

    const renewedCookie = await issueCookie(
      request(firstAddress, previousCookie),
    );

    expect(renewedCookie).not.toBe(previousCookie);
    expect(service.authorize(request(firstAddress, previousCookie))).toBe(
      false,
    );
    expect(service.authorize(request(firstAddress, renewedCookie))).toBe(true);
    expect(service.authorize(request('192.0.2.2', otherCookie))).toBe(true);
  });

  it('should retain only the twenty newest sessions when a twenty-first session is issued', async () => {
    const oldestCookie = await issueCookie(request(firstAddress));
    const retainedCookies: string[] = [];

    for (let session = 0; session < 19; session++) {
      retainedCookies.push(await issueCookie(request(firstAddress)));
    }

    expect(service.authorize(request(firstAddress, oldestCookie))).toBe(true);
    retainedCookies.push(await issueCookie(request(firstAddress)));

    expect(service.authorize(request(firstAddress, oldestCookie))).toBe(false);
    expect(
      retainedCookies.every((cookie) =>
        service.authorize(request(firstAddress, cookie)),
      ),
    ).toBe(true);
  });
});
