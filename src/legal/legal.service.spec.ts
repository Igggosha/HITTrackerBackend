// EN: Verifies the public legal manifest and versioned, explicit, idempotent legal acceptance.
// UK: Перевіряє публічний legal manifest і версійне, явне та ідемпотентне прийняття документів.

import { BadRequestException } from '@nestjs/common';
import { validate } from 'class-validator';
import { primaryDb } from '../db/db';
import { AcceptLegalDto } from './dto/legal.dto';
import { LegalService } from './legal.service';

const mockWhere = jest.fn();
const mockOnConflictDoNothing = jest.fn();
const mockValues = jest.fn(() => ({
  onConflictDoNothing: mockOnConflictDoNothing,
}));

jest.mock('../db/db', () => ({
  primaryDb: {
    select: jest.fn(() => ({
      from: () => ({ where: mockWhere }),
    })),
    transaction: jest.fn(),
  },
}));

describe('LegalService', () => {
  const service = new LegalService();
  const currentDto = {
    ageConfirmed: true as const,
    termsVersion: '2026-10-31',
    privacyVersion: '2026-10-31',
    language: 'en' as const,
    source: 'web' as const,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (primaryDb.transaction as jest.Mock).mockImplementation((callback) =>
      callback({ insert: () => ({ values: mockValues }) }),
    );
  });

  it('publishes stable versions and public routes', () => {
    expect(service.manifest()).toEqual({
      currentVersions: { terms: '2026-10-31', privacy: '2026-10-31' },
      requiredActions: [
        'age_confirmation',
        'terms_acceptance',
        'privacy_acknowledgement',
      ],
      routes: {
        terms: '/legal/terms',
        privacy: '/legal/privacy',
        health: '/legal/health',
        deletion: '/legal/deletion',
        subprocessors: '/legal/subprocessors',
      },
    });
  });

  it('requires an explicit adult confirmation', async () => {
    const dto = Object.assign(new AcceptLegalDto(), {
      ...currentDto,
      ageConfirmed: false,
    });

    await expect(validate(dto)).resolves.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'ageConfirmed' }),
      ]),
    );
  });

  it('rejects stale document versions', async () => {
    await expect(
      service.accept(7, { ...currentDto, termsVersion: 'old' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(primaryDb.transaction).not.toHaveBeenCalled();
  });

  it('records the three distinct actions idempotently', async () => {
    await expect(service.accept(7, currentDto)).resolves.toEqual({
      message: 'Legal acceptance recorded',
      legalAcceptanceRequired: false,
    });

    expect(mockValues).toHaveBeenCalledWith([
      expect.objectContaining({
        userId: 7,
        actionKey: 'age_confirmation',
        version: '2026-10-31',
      }),
      expect.objectContaining({
        userId: 7,
        actionKey: 'terms_acceptance',
        version: '2026-10-31',
      }),
      expect.objectContaining({
        userId: 7,
        actionKey: 'privacy_acknowledgement',
        version: '2026-10-31',
      }),
    ]);
    expect(mockOnConflictDoNothing).toHaveBeenCalledTimes(1);
  });

  it('detects missing current actions from the primary database', async () => {
    mockWhere.mockResolvedValueOnce([
      { actionKey: 'age_confirmation', version: '2026-10-31' },
      { actionKey: 'terms_acceptance', version: '2026-10-31' },
    ]);

    await expect(service.requiresAcceptance(7)).resolves.toBe(true);
  });
});
