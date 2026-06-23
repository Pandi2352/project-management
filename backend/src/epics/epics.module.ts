import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { EpicsController } from './epics.controller';
import { EpicsService } from './epics.service';
import { Epic, EpicSchema } from './schemas/epic.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Epic.name, schema: EpicSchema }]),
  ],
  controllers: [EpicsController],
  providers: [EpicsService],
})
export class EpicsModule {}
