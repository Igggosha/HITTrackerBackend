import { BadRequestException, Injectable } from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { primaryDb } from '../db/db';
import { legalActions } from '../db/schema';
import {
  currentVersionForLegalAction,
  LEGAL_CURRENT_VERSIONS,
  LEGAL_PUBLIC_PATHS,
  LEGAL_REQUIRED_ACTIONS,
} from './legal.constants';
import { AcceptLegalDto } from './dto/legal.dto';

@Injectable()
export class LegalService {
  manifest() {
    return {
      currentVersions: LEGAL_CURRENT_VERSIONS,
      requiredActions: LEGAL_REQUIRED_ACTIONS,
      routes: LEGAL_PUBLIC_PATHS,
    };
  }

  async requiresAcceptance(userId: number) {
    const rows = await primaryDb
      .select({
        actionKey: legalActions.actionKey,
        version: legalActions.version,
      })
      .from(legalActions)
      .where(
        and(
          eq(legalActions.userId, userId),
          inArray(legalActions.actionKey, [...LEGAL_REQUIRED_ACTIONS]),
        ),
      );
    return LEGAL_REQUIRED_ACTIONS.some(
      (key) =>
        !rows.some(
          (row) =>
            row.actionKey === key &&
            row.version === currentVersionForLegalAction(key),
        ),
    );
  }

  async accept(userId: number, dto: AcceptLegalDto) {
    if (
      dto.termsVersion !== LEGAL_CURRENT_VERSIONS.terms ||
      dto.privacyVersion !== LEGAL_CURRENT_VERSIONS.privacy
    ) {
      throw new BadRequestException({ code: 'LEGAL_VERSION_REQUIRED' });
    }
    await primaryDb.transaction(async (tx) => {
      const values = [
        {
          userId,
          actionKey: 'age_confirmation' as const,
          version: LEGAL_CURRENT_VERSIONS.terms,
        },
        {
          userId,
          actionKey: 'terms_acceptance' as const,
          version: dto.termsVersion,
        },
        {
          userId,
          actionKey: 'privacy_acknowledgement' as const,
          version: dto.privacyVersion,
        },
      ].map((v) => ({ ...v, language: dto.language, source: dto.source }));
      await tx.insert(legalActions).values(values).onConflictDoNothing();
    });
    return {
      message: 'Legal acceptance recorded',
      legalAcceptanceRequired: false,
    };
  }
}
