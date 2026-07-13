import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AcceptanceEntity } from './acceptance.entity';
import { DriverEntity } from './driver.entity';
import { RideAllocationService } from './ride-allocation.service';
import { RideEntity } from './ride.entity';
import { RidesController } from './rides.controller';

@Module({
  imports: [TypeOrmModule.forFeature([RideEntity, DriverEntity, AcceptanceEntity])],
  controllers: [RidesController],
  providers: [RideAllocationService],
})
export class RidesModule {}
