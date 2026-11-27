import { createConnection } from 'mysql2/promise';
import { databaseConfig } from './database.options';

export async function ensureDatabaseExists(): Promise<void> {
  const { host, port, username, password, database } = databaseConfig();
  const connection = await createConnection({ host, port, user: username, password });
  try {
    // mysql2's promise entry point is missing the promise query typings in the
    // installed package, even though the runtime connection supports it.
    await (connection as typeof connection & {
      query(sql: string): Promise<unknown>;
    }).query(
      `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await connection.end();
  }
}
