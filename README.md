# E-Commerce Hardware Store Management System — Backend API

ITEC 116 — Final Project (Systems Integration Backend Prototype)

A working REST backend for the **E-Commerce Hardware Store Management System** proposed in Laboratory Activity 03. It implements the database from Lab 04, the API design from Lab 05, and the authentication and security design from Lab 06.

| Component          | Technology                     |
| ------------------ | ------------------------------ |
| Backend Framework  | NestJS 11                      |
| ORM                | TypeORM 0.3                    |
| Database           | MySQL 8 / MariaDB 10.4+ (XAMPP) |
| Authentication     | JWT (passport-jwt) + bcrypt    |
| API Testing        | Postman                        |
| Version Control    | Git & GitHub                   |

---

## 1. Requirements

- Node.js 20 or newer
- MySQL 8 (or XAMPP's MariaDB) running on `localhost:3306`
- Postman (for testing)

## 2. Setup and Running

```bash
npm install
cp .env.example .env
npm run seed
npm run start:dev
```

On Windows Command Prompt, use `copy .env.example .env` in place of `cp`.

1. Edit `.env` if your MySQL username or password is not `root` with an empty password.
2. `npm run seed` **creates the database automatically** (`hardware_store_db`), drops and recreates all tables, adds the CHECK constraints, and loads sample data. Run it again any time you want to reset the data.
3. `npm run start:dev` starts the API at **http://localhost:3000/api/v1**.

### Storefront frontend

The responsive storefront is served by the same Nest application. After starting the server, open **http://localhost:3000/**. It loads products from the existing API and supports customer registration, login, cart checkout, and order history. The API routes and business logic are unchanged.

The current API signs in with email and password, and its registration fields are first name, last name, email, and password. It does not provide username sign-in or password reset; the frontend shows an explanatory message for password reset requests.

If you start the server before seeding, it creates the empty tables for you. Seed afterwards to get sample data.

### Environment variables (`.env`)

| Variable         | Default                     | Purpose                        |
| ---------------- | --------------------------- | ------------------------------ |
| `PORT`           | `3000`                      | HTTP port                      |
| `DB_HOST`        | `localhost`                 | MySQL host                     |
| `DB_PORT`        | `3306`                      | MySQL port                     |
| `DB_USERNAME`    | `root`                      | MySQL user                     |
| `DB_PASSWORD`    | *(empty)*                   | MySQL password                 |
| `DB_NAME`        | `hardware_store_db`         | Database name                  |
| `JWT_SECRET`     | `change-this-to-...`        | Secret used to sign JWTs       |
| `JWT_EXPIRES_IN` | `3600`                      | Token lifetime in seconds      |

### Seeded accounts

| Role     | Email                         | Password       |
| -------- | ----------------------------- | -------------- |
| Admin    | `admin@hardwarestore.com`     | `Admin@123`    |
| Admin    | `inventory@hardwarestore.com` | `Admin@123`    |
| Customer | `juan@example.com`            | `Customer@123` |
| Customer | `maria@example.com`           | `Customer@123` |
| Customer | `pedro@example.com`           | `Customer@123` |
| Customer | `ana@example.com`             | `Customer@123` |
| Customer | `mark@example.com`            | `Customer@123` |

Seed data: 2 administrators, 5 customers, 22 hardware products, 6 orders (Pending, Processing, Shipped, Completed, Cancelled), 14 order details, 5 payments.

---

## 3. Database (Lab 04)

Six tables, named exactly as in the Lab 04 data dictionary. Each table has a TypeORM entity in `src/modules/**/**.entity.ts`.

| Table           | Primary Key     | Foreign Keys                                  |
| --------------- | --------------- | --------------------------------------------- |
| `Customer`      | `CustomerID`    | —                                             |
| `Product`       | `ProductID`     | —                                             |
| `CustomerOrder` | `OrderID`       | `CustomerID → Customer`                       |
| `OrderDetail`   | `OrderDetailID` | `OrderID → CustomerOrder`, `ProductID → Product` |
| `Payment`       | `PaymentID`     | `OrderID → CustomerOrder`                     |
| `Administrator` | `AdminID`       | —                                             |

**Relationships**

- Customer 1 : M CustomerOrder (`ON DELETE RESTRICT`)
- CustomerOrder 1 : M OrderDetail (`ON DELETE CASCADE`)
- Product 1 : M OrderDetail (`ON DELETE RESTRICT`)
- CustomerOrder 1 : M Payment (`ON DELETE CASCADE`)
- OrderDetail resolves the M : N relationship between CustomerOrder and Product.

**Constraints:** `UNIQUE` on `Customer.Email`, `Administrator.Email`, `Payment.ReferenceNumber`, and (`OrderID`, `ProductID`) in `OrderDetail`. `CHECK` constraints on `Price >= 0`, `StockQuantity >= 0`, `TotalAmount >= 0`, `Quantity > 0`, `UnitPrice >= 0`, `Subtotal >= 0`, and `Amount >= 0`.

TypeORM does not create CHECK constraints on MySQL, so they are added in `src/database/check-constraints.ts` during seeding and on every server start.

---

## 4. REST API (Lab 05 + Lab 06) — 33 endpoints

Base URL: `http://localhost:3000/api/v1`. Protected endpoints need the header `Authorization: Bearer <token>`.

### Auth

| #  | Method | Endpoint          | Access        | Success |
| -- | ------ | ----------------- | ------------- | ------- |
| 1  | POST   | `/auth/register`  | Public        | 201     |
| 2  | POST   | `/auth/login`     | Public        | 200     |
| 3  | GET    | `/auth/me`        | Authenticated | 200     |
| 4  | POST   | `/auth/logout`    | Authenticated | 200     |

### Customers

| #  | Method | Endpoint                 | Access                 | Success |
| -- | ------ | ------------------------ | ---------------------- | ------- |
| 5  | GET    | `/customers`             | Admin                  | 200     |
| 6  | GET    | `/customers/{id}`        | Own account / Admin    | 200     |
| 7  | GET    | `/customers/{id}/orders` | Own account / Admin    | 200     |
| 8  | POST   | `/customers`             | Public (registration)  | 201     |
| 9  | PATCH  | `/customers/{id}`        | Own account / Admin    | 200     |
| 10 | DELETE | `/customers/{id}`        | Admin                  | 204     |

### Products

| #  | Method | Endpoint          | Access | Success |
| -- | ------ | ----------------- | ------ | ------- |
| 11 | GET    | `/products`       | Public | 200     |
| 12 | GET    | `/products/{id}`  | Public | 200     |
| 13 | POST   | `/products`       | Admin  | 201     |
| 14 | PUT    | `/products/{id}`  | Admin  | 200     |
| 15 | PATCH  | `/products/{id}`  | Admin  | 200     |
| 16 | DELETE | `/products/{id}`  | Admin  | 204     |

### Orders

| #  | Method | Endpoint                       | Access            | Success |
| -- | ------ | ------------------------------ | ----------------- | ------- |
| 17 | GET    | `/orders`                      | Own orders / Admin | 200    |
| 18 | GET    | `/orders/{id}`                 | Own order / Admin | 200     |
| 19 | GET    | `/orders/{id}/order-details`   | Own order / Admin | 200     |
| 20 | GET    | `/orders/{id}/payments`        | Own order / Admin | 200     |
| 21 | POST   | `/orders`                      | Authenticated     | 201     |
| 22 | PATCH  | `/orders/{id}`                 | Own order / Admin | 200     |
| 23 | DELETE | `/orders/{id}`                 | Admin             | 204     |

### Order Details

| #  | Method | Endpoint               | Access            | Success |
| -- | ------ | ---------------------- | ----------------- | ------- |
| 24 | GET    | `/order-details`       | Own items / Admin | 200     |
| 25 | GET    | `/order-details/{id}`  | Own item / Admin  | 200     |
| 26 | POST   | `/order-details`       | Own order / Admin | 201     |
| 27 | PATCH  | `/order-details/{id}`  | Own order / Admin | 200     |
| 28 | DELETE | `/order-details/{id}`  | Own order / Admin | 204     |

### Payments

| #  | Method | Endpoint          | Access                | Success |
| -- | ------ | ----------------- | --------------------- | ------- |
| 29 | GET    | `/payments`       | Own payments / Admin  | 200     |
| 30 | GET    | `/payments/{id}`  | Own payment / Admin   | 200     |
| 31 | POST   | `/payments`       | Own order / Admin     | 201     |
| 32 | PATCH  | `/payments/{id}`  | Admin                 | 200     |
| 33 | DELETE | `/payments/{id}`  | Admin                 | 204     |

### Query parameters

| Endpoint          | Parameters                                                        |
| ----------------- | ----------------------------------------------------------------- |
| `/customers`      | `page`, `limit`, `search`                                         |
| `/products`       | `page`, `limit`, `category`, `search`, `minPrice`, `maxPrice`, `inStock` |
| `/orders`         | `page`, `limit`, `orderStatus`, `customerId` (admin only)         |
| `/order-details`  | `page`, `limit`, `orderId`, `productId`                           |
| `/payments`       | `page`, `limit`, `orderId`, `paymentStatus`                       |

List responses use this shape:

```json
{ "items": [], "page": 1, "limit": 10, "total": 22, "totalPages": 3 }
```

### Sample requests

**Login**

```json
POST /api/v1/auth/login
{ "email": "juan@example.com", "password": "Customer@123" }
```

```json
{
  "accessToken": "eyJhbGciOi...",
  "tokenType": "Bearer",
  "expiresIn": 3600,
  "user": { "id": 1, "role": "customer", "email": "juan@example.com", "firstName": "Juan", "lastName": "Dela Cruz" }
}
```

**Place an order.** The server computes `unitPrice`, `subtotal`, and `totalAmount` from current product prices and deducts stock. `deliveryAddress` defaults to the customer's saved address. Admins must also send `customerId`.

```json
POST /api/v1/orders
{
  "deliveryAddress": "Imus, Cavite",
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 7, "quantity": 3 }
  ]
}
```

**Record a payment**

```json
POST /api/v1/payments
{ "orderId": 2, "paymentMethod": "GCash", "amount": 608.00, "referenceNumber": "GC-20261126-0001" }
```

Allowed values:

- `paymentMethod`: `Cash on Delivery`, `Online`, `GCash`, `Bank Transfer`, `Credit Card`
- `paymentStatus`: `Pending`, `Paid`, `Failed`, `Refunded`
- `orderStatus`: `Pending`, `Processing`, `Shipped`, `Delivered`, `Completed`, `Cancelled`

### Standard error response

Every error uses the same structure from Lab 05:

```json
{
  "success": false,
  "statusCode": 404,
  "message": "Product not found.",
  "errors": ["No product exists with ID 999."],
  "timestamp": "2026-11-26T07:00:00.000Z"
}
```

| Code | When it is returned                                                              |
| ---- | -------------------------------------------------------------------------------- |
| 400  | Validation failed (bad body, query parameter, or ID)                             |
| 401  | Missing, invalid, expired, or revoked token; wrong email or password             |
| 403  | Logged in but not allowed (wrong role, or someone else's record)                 |
| 404  | Record does not exist                                                            |
| 409  | Duplicate email or reference, insufficient stock, product still used in orders, payment exceeds balance |
| 429  | Too many requests (rate limit)                                                   |

---

## 5. Business Rules

- **Stock** is deducted when items are ordered and restored when an item is removed, an order is cancelled, or a Pending/Processing order is deleted. All stock changes run inside database transactions with row locks.
- **Prices** are copied from the product at the time of purchase (`UnitPrice`), so later price changes do not alter past orders.
- **Customers** can only edit or cancel their own orders while they are `Pending`. Only admins can move an order to `Processing`, `Shipped`, `Delivered`, or `Completed`.
- **Order items** can be changed by customers only while the order is `Pending`; admins can also change them while it is `Processing`.
- **Payments** cannot exceed the order's remaining balance. Customer payments always start as `Pending`; an admin verifies them through `PATCH /payments/{id}`. When an order is fully paid, it automatically moves from `Pending` to `Processing`.
- **Customers with orders** cannot be deleted (records are retained). **Products used in orders** cannot be deleted; set stock to 0 instead.

---

## 6. Security (Lab 06)

| Security Measure      | Implementation                                                                 |
| --------------------- | ------------------------------------------------------------------------------ |
| Password hashing      | bcrypt (10 salt rounds). `PasswordHash` is never returned in any response.     |
| JWT authentication    | Login returns a signed token with payload `{ sub, role, email, iat, exp, jti }`. |
| Protected routes      | A global JWT guard denies every route by default; only routes marked `@Public()` are open. |
| RBAC                  | `@Roles(Role.ADMIN)` plus ownership checks in each service, following the Lab 06 access control matrix. |
| Input validation      | Global `ValidationPipe` with class-validator DTOs; unknown fields are stripped. |
| SQL injection         | All queries go through TypeORM with parameter binding.                        |
| Rate limiting         | 100 requests/minute globally; 5 login attempts/minute; 10 registrations/minute. |
| Secure password policy | 8–64 characters with uppercase, lowercase, number, and special character.    |
| Logout                | The token is added to a revocation list and rejected until it expires.        |
| HTTP headers          | `helmet` adds secure HTTP headers. Use HTTPS when deploying.                  |

### Access control matrix

| Endpoint                    | Customer                            | Administrator |
| --------------------------- | ----------------------------------- | ------------- |
| GET /customers              | Deny                                | Allow         |
| GET /customers/{id}         | Own account only                    | Allow         |
| POST /customers             | Allow registration                  | Allow         |
| PATCH /customers/{id}       | Own account only                    | Allow         |
| DELETE /customers/{id}      | Deny                                | Allow         |
| GET /products, /products/{id} | Allow                             | Allow         |
| POST/PUT/PATCH/DELETE /products | Deny                            | Allow         |
| GET /orders, /orders/{id}   | Own orders only                     | Allow         |
| POST /orders                | Allow                               | Allow         |
| PATCH /orders/{id}          | Own order, permitted changes only   | Allow         |
| DELETE /orders/{id}         | Deny                                | Allow         |
| GET /order-details          | Own order items only                | Allow         |
| POST/PATCH/DELETE /order-details | Own Pending order only         | Allow         |
| GET /payments               | Own payments only                   | Allow         |
| POST /payments              | Own order payment only              | Allow         |
| PATCH/DELETE /payments/{id} | Deny                                | Allow         |

---

## 7. Testing with Postman

1. Import `postman/Hardware-Store-API.postman_collection.json` into Postman.
2. Run `npm run seed`, then start the server.
3. Run **1. Auth → Login as Admin** and **Login as Customer (Juan)**. The tokens are saved to the collection variables `adminToken` and `customerToken` automatically.
4. Send any request, or use the **Collection Runner** to run all 56 requests in order. Every request has a status-code test.

Folder **7. Security and Error Handling** demonstrates 400, 401, 403, 404, and 409 responses. Folder **8. Logout** shows a revoked token being rejected.

The login endpoint allows 5 attempts per minute. If you run the whole collection twice within a minute, wait 60 seconds before running it again.

---

## 8. Project Structure

```
src/
├── main.ts                       App bootstrap (prefix, validation, filters, helmet)
├── app.module.ts                 Root module, global guards, rate limiting
├── common/
│   ├── decorators/               @Public, @Roles, @CurrentUser
│   ├── dto/                      Shared pagination DTO
│   ├── enums/                    Role, OrderStatus, PaymentStatus, PaymentMethod
│   ├── filters/                  Standard error response filter
│   ├── guards/                   JWT guard and roles guard
│   ├── interfaces/               JWT payload and authenticated user types
│   ├── transformers/             Decimal and trim transformers
│   └── utils/                    Errors, pagination, money, password policy
├── database/
│   ├── database.options.ts       TypeORM / MySQL configuration
│   ├── ensure-database.ts        Creates the database if missing
│   ├── check-constraints.ts      Adds the Lab 04 CHECK constraints
│   ├── database-init.service.ts  Creates tables on first run
│   └── seeds/                    Seed script and sample data
└── modules/
    ├── auth/                     Register, login, me, logout, JWT strategy
    ├── administrators/           Administrator entity
    ├── customers/
    ├── products/
    ├── orders/
    ├── order-details/
    └── payments/
```

## 9. Scripts

| Command             | Description                                   |
| ------------------- | --------------------------------------------- |
| `npm run seed`      | Create the database, rebuild tables, load sample data |
| `npm run start:dev` | Start in watch mode (development)             |
| `npm run build`     | Compile to `dist/`                            |
| `npm run start:prod`| Run the compiled build                        |

## 10. Pushing to GitHub

```bash
git init
git add .
git commit -m "Initial commit: Hardware Store backend API"
git branch -M main
git remote add origin https://github.com/<your-username>/hardware-store-api.git
git push -u origin main
```

`.env` and `node_modules` are listed in `.gitignore` and will not be uploaded.
