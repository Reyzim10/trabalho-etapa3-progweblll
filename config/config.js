import 'dotenv/config';
import path from 'node:path';

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET deve estar definido e conter pelo menos 32 caracteres.');
}

export const config = {
  port: Number.parseInt(process.env.PORT ?? '3000', 10),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  dataFile: path.resolve(process.env.DATA_FILE ?? './data/clinic.json'),
};
