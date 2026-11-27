import { createConnection } from 'mysql2/promise';
import { databaseConfig } from './database.options';

export async function ensureDatabaseExists(): Promise<void> {
  const { host, port, username, password, database } = databaseConfig();
  const connection = await createConnection({ host, port, user: username, password });
  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await connection.end();
  }
}
