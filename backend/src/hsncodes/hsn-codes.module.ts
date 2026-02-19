import { Module } from '@nestjs/common';
import { HsnCodesService } from './hsn-codes.service';
import { HsnCodesController } from './hsn-codes.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [HsnCodesController],
  providers: [HsnCodesService],
  exports: [HsnCodesService],
})
export class HsnCodesModule {}