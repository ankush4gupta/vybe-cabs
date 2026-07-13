import { DataSource } from 'typeorm';
import { DriverEntity } from '../rides/driver.entity';

async function bootstrap() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    username: process.env.DB_USERNAME || 'vybe',
    password: process.env.DB_PASSWORD || 'vybe123',
    database: process.env.DB_NAME || 'vybe_cabs',
    entities: [DriverEntity],
    synchronize: true,
  });

  await dataSource.initialize();
  const driverRepository = dataSource.getRepository(DriverEntity);

  const sampleDrivers = [
    { id: 'driver-1', latitude: 12.9, longitude: 77.5, available: true },
    { id: 'driver-2', latitude: 12.91, longitude: 77.51, available: true },
    { id: 'driver-3', latitude: 12.95, longitude: 77.55, available: true },
  ];

  for (const driver of sampleDrivers) {
    const existing = await driverRepository.findOne({ where: { id: driver.id } });
    if (!existing) {
      await driverRepository.save(driver);
    }
  }

  console.log('Seeded drivers successfully');
  await dataSource.destroy();
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
