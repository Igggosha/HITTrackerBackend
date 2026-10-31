// EN: Verifies that authenticated users cannot bypass current legal acceptance requirements.
// UK: Перевіряє, що автентифіковані користувачі не можуть обійти чинні legal-вимоги.

import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { primaryDb } from '../db/db';
import { LEGAL_ACCEPTANCE_BYPASS } from '../legal/legal.constants';
import { JwtGuard } from './jwt.guard';

const mockWhere = jest.fn();

jest.mock('@nestjs/passport', () => ({
  AuthGuard: () =>
    class MockPassportGuard {
      canActivate() {
        return true;
      }
    },
}));

jest.mock('../db/db', () => ({
  primaryDb: {
    select: jest.fn(() => ({
      from: () => ({ where: mockWhere }),
    })),
  },
}));

function context(handler: () => void): ExecutionContext {
  return {
    getHandler: () => handler,
    switchToHttp: () => ({
      getRequest: () => ({ user: { id: 9 } }),
    }),
  } as unknown as ExecutionContext;
}

describe('JwtGuard legal acceptance', () => {
  const guard = new JwtGuard();

  beforeEach(() => jest.clearAllMocks());

  it('blocks a stale authenticated account', async () => {
    mockWhere.mockResolvedValueOnce([
      { actionKey: 'age_confirmation', version: '2026-10-31' },
      { actionKey: 'terms_acceptance', version: 'old' },
      { actionKey: 'privacy_acknowledgement', version: '2026-10-31' },
    ]);

    await expect(
      guard.canActivate(context(() => undefined)),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('allows an account with every current action', async () => {
    mockWhere.mockResolvedValueOnce([
      { actionKey: 'age_confirmation', version: '2026-10-31' },
      { actionKey: 'terms_acceptance', version: '2026-10-31' },
      { actionKey: 'privacy_acknowledgement', version: '2026-10-31' },
    ]);

    await expect(guard.canActivate(context(() => undefined))).resolves.toBe(
      true,
    );
  });

  it('allows only an explicitly marked legal-acceptance endpoint', async () => {
    const handler = () => undefined;
    Reflect.defineMetadata(LEGAL_ACCEPTANCE_BYPASS, true, handler);

    await expect(guard.canActivate(context(handler))).resolves.toBe(true);
    expect(primaryDb.select).not.toHaveBeenCalled();
  });
});
