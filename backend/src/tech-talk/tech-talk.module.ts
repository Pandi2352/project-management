import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TechTalkController } from './tech-talk.controller';
import { TechTalkService } from './tech-talk.service';
import { TechTalk, TechTalkSchema } from './schemas/tech-talk.schema';
import { AiModule } from '../ai/ai.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: TechTalk.name, schema: TechTalkSchema }]),
    AiModule,
  ],
  controllers: [TechTalkController],
  providers: [TechTalkService],
  exports: [TechTalkService],
})
export class TechTalkModule {}
