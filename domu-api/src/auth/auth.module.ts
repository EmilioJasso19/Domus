import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AuthCron } from './auth.cron';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { JwtStrategy } from './strategies/jwt.strategy';
import { UsersModule } from '@/users/users.module';
import { UserHomeRoleModule } from '@/user-home-role/user-home-role.module';
import { RefreshToken } from './entities/refresh-token.entity';
import { PasswordResetCode } from './entities/password-reset-code.entity';

import { LegalController } from '@/legal/legal.controller';
import { LegalService } from '@/legal/legal.service';
import { LegalAcceptance } from '@/legal/legal-acceptance.entity';

@Module({
  imports: [
    UsersModule,
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: {
        expiresIn: (process.env.JWT_EXPIRES_IN || '15m') as
          | `${number}d`
          | `${number}h`
          | `${number}m`
          | `${number}s`,
      },
    }),
    UserHomeRoleModule,
    TypeOrmModule.forFeature([RefreshToken, PasswordResetCode, LegalAcceptance]),
  ],
  controllers: [AuthController, LegalController],
  providers: [LegalService, AuthService, JwtStrategy, AuthCron],
  exports: [AuthService],
})
export class AuthModule {}
