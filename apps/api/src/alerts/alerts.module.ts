import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AlertsService } from './alerts.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [AlertsService],
  exports: [AlertsService],
})
export class AlertsModule {}
