import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import Redis from 'ioredis';
import { Repository } from 'typeorm';
import { AcceptanceEntity } from './acceptance.entity';
import { DriverEntity } from './driver.entity';
import { RideEntity } from './ride.entity';

@Injectable()
export class RideAllocationService {
  constructor(
    @InjectRepository(RideEntity)
    private readonly rideRepository: Repository<RideEntity>,
    @InjectRepository(DriverEntity)
    private readonly driverRepository: Repository<DriverEntity>,
    @InjectRepository(AcceptanceEntity)
    private readonly acceptanceRepository: Repository<AcceptanceEntity>,
  ) {
    this.redis = new Redis({ host: process.env.REDIS_HOST || 'localhost', port: Number(process.env.REDIS_PORT || 6379) });
  }

  private readonly redis: Redis;

  async createRide(riderId: string, latitude: number, longitude: number) {
    const ride = this.rideRepository.create({
      id: `ride-${Date.now()}`,
      riderId,
      latitude,
      longitude,
      status: 'REQUESTED',
      selectedDriverId: null,
    });
    return this.rideRepository.save(ride);
  }

  async startSearch(rideId: string) {
    const ride = await this.rideRepository.findOne({ where: { id: rideId } });
    if (!ride) {
      throw new Error('Ride not found');
    }
    ride.status = 'SEARCHING';
    return this.rideRepository.save(ride);
  }

  async updateDriverLocation(driverId: string, latitude: number, longitude: number) {
    const existingDriver = await this.driverRepository.findOne?.({ where: { id: driverId } });
    if (existingDriver) {
      existingDriver.latitude = latitude;
      existingDriver.longitude = longitude;
      await this.driverRepository.save?.(existingDriver);
    }

    try {
      if (this.redis?.geoadd) {
        await this.redis.geoadd('drivers', longitude, latitude, driverId);
      }
    } catch {
      // fall back to repository-backed updates
    }

    return { driverId, latitude, longitude };
  }

  async findNearbyDrivers(latitude: number, longitude: number) {
    try {
      if (this.redis?.georadius) {
        const radiusResult = await this.redis.georadius('drivers', longitude, latitude, 5, 'km', 'WITHDIST');
        if (Array.isArray(radiusResult) && radiusResult.length > 0) {
          return radiusResult.map((entry: any) => ({
            id: entry.member,
            driverId: entry.member,
            distance: Number(entry.dist ?? 0),
          }));
        }
      }
    } catch {
      // fall back to computed search
    }

    const drivers = await this.driverRepository.find({ where: { available: true } });
    return drivers
      .map((driver: any) => ({
        id: driver.id,
        driverId: driver.id,
        latitude: driver.latitude,
        longitude: driver.longitude,
        distance: this.haversine(latitude, longitude, driver.latitude, driver.longitude),
      }))
      .sort((a: any, b: any) => a.distance - b.distance)
      .slice(0, 5);
  }

  async allocateRide(rideId: string, timeoutMs = 3000) {
    const ride = await this.rideRepository.findOne({ where: { id: rideId } });
    if (!ride) {
      throw new Error('Ride not found');
    }

    await this.startSearch(rideId);
    const drivers = await this.findNearbyDrivers(ride.latitude, ride.longitude);
    if (!drivers.length) {
      ride.status = 'TIMEOUT';
      await this.rideRepository.save(ride);
      return { success: false, message: 'timeout', assignedDriverId: null, notifications: [] };
    }

    const notifications = await this.notifyDrivers(rideId, drivers);
    const batches = this.chunk(drivers, 3);
    const deadline = Date.now() + timeoutMs;

    for (const batch of batches) {
      if (Date.now() >= deadline) {
        break;
      }

      const batchResults = await Promise.all(batch.map((driver: any) => this.acceptRide(rideId, driver.driverId ?? driver.id)));
      const successfulResult = batchResults.find((result) => result.success);
      if (successfulResult) {
        return { ...successfulResult, notifications };
      }

      if (Date.now() >= deadline) {
        break;
      }

      await this.delay(200);
    }

    ride.status = 'TIMEOUT';
    await this.rideRepository.save(ride);
    return { success: false, message: 'timeout', assignedDriverId: null, notifications };
  }

  async notifyDrivers(rideId: string, drivers: Array<{ driverId?: string; id?: string }>) {
    const notifications = [] as Array<{ rideId: string; driverId: string; eventType: string; createdAt: string }>;

    for (const driver of drivers) {
      const driverId = driver.driverId ?? driver.id;
      if (!driverId) {
        continue;
      }

      const payload = {
        rideId,
        driverId,
        eventType: 'DRIVER_NOTIFICATION',
        createdAt: new Date().toISOString(),
      };
      await this.redis.rpush(`ride:${rideId}:notifications`, JSON.stringify(payload));
      notifications.push(payload);
    }

    return notifications;
  }

  async getNotifications(rideId: string) {
    const storedNotifications = await this.redis.lrange(`ride:${rideId}:notifications`, 0, -1);
    return storedNotifications.map((item: string) => JSON.parse(item));
  }

  async acceptRide(rideId: string, driverId: string) {
    const lockKey = `ride:${rideId}:lock`;
    const lockAcquired = await this.redis.set(lockKey, '1', 'EX', 5, 'NX');

    if (!lockAcquired) {
      return { success: false, message: 'locked', assignedDriverId: null };
    }

    try {
      const existingAcceptance = await this.acceptanceRepository.findOne({ where: { rideId, driverId } });
      if (existingAcceptance) {
        return { success: false, message: 'duplicate', assignedDriverId: existingAcceptance.driverId ?? driverId };
      }

      const ride = await this.rideRepository.findOne({ where: { id: rideId } });
      if (!ride) {
        return { success: false, message: 'ride-not-found', assignedDriverId: null };
      }

      if (ride.status === 'ASSIGNED' || ride.selectedDriverId) {
        return { success: false, message: 'already-assigned', assignedDriverId: ride.selectedDriverId };
      }

      await this.acceptanceRepository.save({ rideId, driverId, status: 'ACCEPTED' });
      ride.selectedDriverId = driverId;
      ride.status = 'ASSIGNED';
      await this.rideRepository.save(ride);
      await this.redis.rpush(
        `ride:${rideId}:notifications`,
        JSON.stringify({ rideId, driverId, eventType: 'RIDE_ASSIGNED', createdAt: new Date().toISOString() }),
      );
      return { success: true, assignedDriverId: driverId };
    } finally {
      await this.redis.del(lockKey);
    }
  }

  private delay(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  private chunk<T>(items: T[], size: number): T[][] {
    const chunks: T[][] = [];
    for (let index = 0; index < items.length; index += size) {
      chunks.push(items.slice(index, index + size));
    }
    return chunks;
  }

  private haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
    const toRad = (value: number) => (value * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
}
