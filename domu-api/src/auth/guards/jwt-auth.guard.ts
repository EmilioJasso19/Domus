import {
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type { AuthenticatedUser } from '../decorators/auth-user.decorators';

@Injectable()
export class SessionGuard extends AuthGuard('jwt') {}

@Injectable()
export class JwtAuthGuard extends SessionGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    await super.canActivate(context);
    const { user } = context
      .switchToHttp()
      .getRequest<{ user: AuthenticatedUser }>();
    if (user.pending_document !== null) {
      throw new ForbiddenException({
        code: 'LEGAL_ACCEPTANCE_REQUIRED',
        pending_document: user.pending_document,
        message: 'Revisa el documento pendiente para entrar a Domus.',
      });
    }
    return true;
  }
}
