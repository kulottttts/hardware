import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { applyCheckConstraints } from './check-constraints';

@Injectable()
export class DatabaseInitService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DatabaseInitService.name);

  constructor(private readonly dataSource: DataSource) {}

  async onApplicationBootstrap(): Promise<void> {
    const rows: { total: number | string }[] = await this.dataSource.query(
      'SELECT COUNT(*) AS total FROM information_schema.TABLES WHERE TABLE_SCHEMA = ?',
      [this.dataSource.options.database],
    );

    if (Number(rows[0]?.total ?? 0) === 0) {
      this.logger.log('Database is empty. Creating tables from entities...');
      await this.dataSource.synchronize();
      this.logger.log('Tables created. Run "npm run seed" to load sample data.');
    }

    await applyCheckConstraints(this.dataSource);
  }
}
