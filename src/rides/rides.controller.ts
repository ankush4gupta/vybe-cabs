import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { RideAllocationService } from './ride-allocation.service';

@Controller('rides')
export class RidesController {
  constructor(private readonly rideAllocationService: RideAllocationService) {}

  @Post()
  async createRide(@Body() body: { riderId: string; latitude: number; longitude: number }) {
    const ride = await this.rideAllocationService.createRide(body.riderId, body.latitude, body.longitude);
    await this.rideAllocationService.startSearch(ride.id);
    return ride;
  }

  @Get('nearby')
  async nearbyDrivers(@Query('latitude') latitude: string, @Query('longitude') longitude: string) {
    return this.rideAllocationService.findNearbyDrivers(Number(latitude), Number(longitude));
  }

  @Post('drivers/location')
  async updateDriverLocation(@Body() body: { driverId: string; latitude: number; longitude: number }) {
    return this.rideAllocationService.updateDriverLocation(body.driverId, body.latitude, body.longitude);
  }

  @Post(':rideId/accept')
  async acceptRide(@Param('rideId') rideId: string, @Body() body: { driverId: string }) {
    return this.rideAllocationService.acceptRide(rideId, body.driverId);
  }

  @Get(':rideId/notifications')
  async notifications(@Param('rideId') rideId: string) {
    return this.rideAllocationService.getNotifications(rideId);
  }

  @Post(':rideId/allocate')
  async allocateRide(@Param('rideId') rideId: string) {
    return this.rideAllocationService.allocateRide(rideId);
  }
}
