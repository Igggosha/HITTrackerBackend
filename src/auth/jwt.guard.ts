// EN: Provides the reusable NestJS guard that requires a valid access JWT on protected routes.
// UK: Надає багаторазовий guard NestJS, який вимагає чинний access JWT на захищених маршрутах.

import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { and, eq, inArray } from 'drizzle-orm';
import { primaryDb } from '../db/db';
import { legalActions } from '../db/schema';
import {
  currentVersionForLegalAction,
  LEGAL_ACCEPTANCE_BYPASS,
  LEGAL_REQUIRED_ACTIONS,
} from '../legal/legal.constants';

@Injectable()
export class JwtGuard extends AuthGuard('jwt') {
  async canActivate(context: ExecutionContext) {
    const allowed = await super.canActivate(context);
    if (!allowed) return allowed;
    const request = context
      .switchToHttp()
      .getRequest<{ user?: { id: number } }>();
    if (Reflect.getMetadata(LEGAL_ACCEPTANCE_BYPASS, context.getHandler())) {
      return true;
    }
    const rows = await primaryDb
      .select({
        actionKey: legalActions.actionKey,
        version: legalActions.version,
      })
      .from(legalActions)
      .where(
        and(
          eq(legalActions.userId, request.user!.id),
          inArray(legalActions.actionKey, [...LEGAL_REQUIRED_ACTIONS]),
        ),
      );
    if (
      LEGAL_REQUIRED_ACTIONS.some(
        (key) =>
          !rows.some(
            (row) =>
              row.actionKey === key &&
              row.version === currentVersionForLegalAction(key),
          ),
      )
    ) {
      throw new ForbiddenException({
        message: 'Current legal documents must be accepted',
        code: 'LEGAL_ACCEPTANCE_REQUIRED',
      });
    }
    return true;
  }
}
