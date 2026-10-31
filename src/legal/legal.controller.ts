import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  SetMetadata,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtGuard } from '../auth/jwt.guard';
import { AcceptLegalDto } from './dto/legal.dto';
import { LEGAL_ACCEPTANCE_BYPASS } from './legal.constants';
import { LegalService } from './legal.service';

@Controller('legal')
export class LegalController {
  constructor(private readonly legal: LegalService) {}

  @Get('manifest')
  manifest() {
    return this.legal.manifest();
  }

  @Post('accept')
  @SetMetadata(LEGAL_ACCEPTANCE_BYPASS, true)
  @UseGuards(JwtGuard)
  accept(
    @Req() request: Request & { user: { id: number } },
    @Body() dto: AcceptLegalDto,
  ) {
    return this.legal.accept(request.user.id, dto);
  }
}
