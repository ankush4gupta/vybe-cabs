import { RideAllocationService } from './ride-allocation.service';

describe('RideAllocationService', () => {
  it('assigns only one driver when many accept concurrently', async () => {
    const rideRepository = {
      findOne: jest.fn().mockResolvedValue({ id: 'ride-1', status: 'SEARCHING', selectedDriverId: null }),
      save: jest.fn().mockImplementation(async (ride) => ride),
    };
    const driverRepository = {
      find: jest.fn().mockResolvedValue([
        { id: 'driver-1', latitude: 12.9, longitude: 77.5, available: true },
        { id: 'driver-2', latitude: 12.91, longitude: 77.51, available: true },
      ]),
    };
    const acceptanceRepository = {
      save: jest.fn().mockImplementation(async (row) => row),
      findOne: jest.fn().mockResolvedValue(null),
    };

    let lockAcquired = false;
    const redisMock = {
      set: jest.fn().mockImplementation(async (_key: string, _value: string, mode?: string, _ttl?: number) => {
        if (mode === 'EX' && !lockAcquired) {
          lockAcquired = true;
          return 'OK';
        }
        return null;
      }),
      del: jest.fn().mockImplementation(async () => {
        lockAcquired = false;
        return 1;
      }),
      rpush: jest.fn().mockResolvedValue(1),
      lrange: jest.fn().mockResolvedValue([]),
    };

    const service = new RideAllocationService(
      rideRepository as any,
      driverRepository as any,
      acceptanceRepository as any,
    );
    (service as any).redis = redisMock;

    const results = await Promise.all(
      ['driver-1', 'driver-2'].map((driverId) => service.acceptRide('ride-1', driverId)),
    );

    const successfulAssignments = results.filter((result) => result.success);
    expect(successfulAssignments).toHaveLength(1);
  });
});
