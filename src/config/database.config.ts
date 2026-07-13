import { registerAs } from '@nestjs/config';

export default registerAs('database', () => ({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  username: process.env.DB_USERNAME || 'vybe',
  password: process.env.DB_PASSWORD || 'vybe123',
  database: process.env.DB_NAME || 'vybe_cabs',
  synchronize: process.env.NODE_ENV !== 'production',
  logging: false,
}));
