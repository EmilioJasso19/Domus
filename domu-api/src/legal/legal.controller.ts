import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsIn, IsHash } from 'class-validator';
import {
  AuthUser,
  type AuthenticatedUser,
} from '@/auth/decorators/auth-user.decorators';
import { SessionGuard } from '@/auth/guards/jwt-auth.guard';
import { documents, documentIds, type DocumentId } from './documents';
import { LegalService } from './legal.service';

class AcceptDocumentDto {
  @IsIn([...documentIds])
  document!: DocumentId;

  @IsHash('sha256')
  version!: string;
}

@Controller('legal')
export class LegalController {
  constructor(private readonly legal: LegalService) {}

  @Get('documents')
  documents() {
    return documents;
  }

  @UseGuards(SessionGuard)
  @Get('status')
  status(@AuthUser() user: AuthenticatedUser) {
    return { pending_document: user.pending_document };
  }

  @UseGuards(SessionGuard)
  @Post('acceptances')
  @HttpCode(200)
  accept(@AuthUser() user: AuthenticatedUser, @Body() dto: AcceptDocumentDto) {
    return this.legal.accept(
      user.id,
      dto.document,
      dto.version,
      user.pending_document,
    );
  }
}
