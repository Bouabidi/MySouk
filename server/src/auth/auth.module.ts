import { Global, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { loadAppConfig } from '../config/app-config';
import { AuthController } from './auth.controller';
import { AuthGuard, OptionalAuthGuard } from './auth.guard';
import { AuthService } from './auth.service';

@Global()
@Module({
  imports: [JwtModule.registerAsync({
    useFactory: () => ({
      secret: loadAppConfig().jwtSecret,
      signOptions: { expiresIn: '7d', algorithm: 'HS256' },
      verifyOptions: { algorithms: ['HS256'] },
    }),
  })],
  controllers: [AuthController],
  providers: [AuthService, AuthGuard, OptionalAuthGuard],
  exports: [JwtModule, AuthGuard, OptionalAuthGuard],
})
export class AuthModule {}
