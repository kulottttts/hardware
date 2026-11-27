import { DataSource } from 'typeorm';

const CHECK_CONSTRAINTS = [
  { table: 'Product', name: 'CHK_Product_Price', expression: '`Price` >= 0' },
  { table: 'Product', name: 'CHK_Product_StockQuantity', expression: '`StockQuantity` >= 0' },
  { table: 'CustomerOrder', name: 'CHK_CustomerOrder_TotalAmount', expression: '`TotalAmount` >= 0' },
  { table: 'OrderDetail', name: 'CHK_OrderDetail_Quantity', expression: '`Quantity` > 0' },
  { table: 'OrderDetail', name: 'CHK_OrderDetail_UnitPrice', expression: '`UnitPrice` >= 0' },
  { table: 'OrderDetail', name: 'CHK_OrderDetail_Subtotal', expression: '`Subtotal` >= 0' },
  { table: 'Payment', name: 'CHK_Payment_Amount', expression: '`Amount` >= 0' },
];

export async function applyCheckConstraints(dataSource: DataSource): Promise<void> {
  const database = dataSource.options.database as string;
  const rows: { CONSTRAINT_NAME: string }[] = await dataSource.query(
    `SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS
     WHERE CONSTRAINT_SCHEMA = ? AND CONSTRAINT_TYPE = 'CHECK'`,
    [database],
  );
  const existing = new Set(rows.map((row) => row.CONSTRAINT_NAME));

  for (const check of CHECK_CONSTRAINTS) {
    if (!existing.has(check.name)) {
      await dataSource.query(
        `ALTER TABLE \`${check.table}\` ADD CONSTRAINT \`${check.name}\` CHECK (${check.expression})`,
      );
    }
  }
}
