import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsersService } from '../../users/users.service';

import { LegalService } from '@/legal/legal.service';

interface JwtPayload {
  sub: string;
  email: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private usersService: UsersService,
    private legal: LegalService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET!,
    });
  }

  async validate(payload: JwtPayload) {
    const pending_document = await this.legal.pending(payload.sub);
    try {
      const user = await this.usersService.findOne(payload.sub);
      return { id: user.id, email: user.email, pending_document };
    } catch {
      // usersService.findOne lanza NotFoundException si el usuario ya no
      // existe — un guard debe responder 401, no dejar filtrar un 404.
      throw new UnauthorizedException();
    }
  }
}
