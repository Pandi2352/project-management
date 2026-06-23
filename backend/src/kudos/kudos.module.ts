import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { KudosController } from './kudos.controller';
import { KudosService } from './kudos.service';
import { Kudos, KudosSchema } from './schemas/kudos.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: Kudos.name, schema: KudosSchema }])],
  controllers: [KudosController],
  providers: [KudosService],
})
export class KudosModule {}
