# Project Goals & Management

## 1. Project Goals

- Migrate user and document storage from localStorage/server JSON files to MariaDB/MySQL.
- Ensure secure, scalable, and reliable data persistence for all core entities (users, documents, etc.).
- Enable multi-user support, data integrity, and future extensibility.

## 2. Project Management Approach

### Phase 1: Database Setup
- Provision a MariaDB/MySQL instance (local, cloud, or managed).
- Create a new database (e.g., `taxcontrol`).
- Define tables for `users`, `documents`, and related entities.

### Phase 2: Backend Integration
- Add a Node.js ORM (e.g., Prisma, Sequelize, or Knex) to your project.
- Create models/migrations for all tables.
- Implement Next.js API routes for CRUD operations (users, documents, etc.).
- Secure API endpoints (authentication, validation).

### Phase 3: Frontend Refactor
- Update React contexts/hooks to fetch/save data via API routes (not localStorage).
- Ensure all document/user actions use the backend.

### Phase 4: Production Hardening
- Add environment variables for DB credentials.
- Implement error handling, logging, and input validation.
- Set up backups, monitoring, and scaling strategies.

## 3. Database Schema (MariaDB/MySQL)

### Table: `users`
| Column      | Type         | Constraints                |
|-------------|--------------|----------------------------|
| id          | VARCHAR(36)  | PRIMARY KEY, UUID          |
| name        | VARCHAR(100) | NOT NULL                   |
| email       | VARCHAR(100) | UNIQUE, NOT NULL           |
| password    | VARCHAR(255) | NOT NULL (hashed)          |
| role        | ENUM('Admin','Operator','Lector') | NOT NULL |
| avatar      | VARCHAR(255) | NULLABLE                   |
| created_at  | DATETIME     | DEFAULT CURRENT_TIMESTAMP  |

### Table: `documents`
| Column        | Type         | Constraints                |
|---------------|--------------|----------------------------|
| id            | VARCHAR(36)  | PRIMARY KEY, UUID          |
| name          | VARCHAR(255) | NOT NULL                   |
| file_name     | VARCHAR(255) | NOT NULL                   |
| tracking_id   | VARCHAR(100) | NULLABLE                   |
| company       | ENUM('ECSA','EXSA','HCSA','PCSA','MMSA','Otra') | NOT NULL |
| authority     | ENUM('SRI','Municipio','Ministerio','Otro') | NOT NULL |
| due_date      | DATE         | NOT NULL                   |
| status        | ENUM('Inicializado','En progreso','Completado','Vencido') | NOT NULL |
| uploaded_at   | DATE         | NOT NULL                   |
| summary       | TEXT         | NULLABLE                   |
| description   | TEXT         | NULLABLE                   |
| user_id       | VARCHAR(36)  | FOREIGN KEY -> users(id)   |
| created_at    | DATETIME     | DEFAULT CURRENT_TIMESTAMP  |

### Table: `alerts`
| Column      | Type         | Constraints                |
|-------------|--------------|----------------------------|
| id          | VARCHAR(36)  | PRIMARY KEY, UUID          |
| type        | ENUM('upcoming','overdue','system','new_document') | NOT NULL |
| title       | VARCHAR(255) | NOT NULL                   |
| description | TEXT         | NOT NULL                   |
| date        | DATE         | NOT NULL                   |
| document_id | VARCHAR(36)  | FOREIGN KEY -> documents(id) |
| created_at  | DATETIME     | DEFAULT CURRENT_TIMESTAMP  |

## 4. Technologies
- **Database:** MariaDB/MySQL
- **ORM:** Prisma (recommended for Next.js), Sequelize, or Knex
- **Backend:** Next.js API routes
- **Frontend:** React/Next.js (contexts/hooks)
- **Security:** bcrypt for password hashing, JWT for authentication

## 5. Next Steps
1. Add Prisma/Sequelize to your project (`npm install prisma @prisma/client`).
2. Create migration files for the schema above.
3. Refactor API routes to use the database.
4. Update frontend to use API for all data operations.
5. Test thoroughly and deploy.
