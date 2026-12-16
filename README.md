# Hostal_Web

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-brightgreen)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue)
![Thymeleaf](https://img.shields.io/badge/Thymeleaf-Templates-green)

A web platform for managing the **Casita de Tercera “Costamar”** hostel in Havana, Cuba. The project aims to present room availability and rates, accept reservation requests, and support guest, payment, and accommodation management.

> **Project status:** under active development. The current version provides a public home page and Spring MVC configuration; some management features are planned and not yet implemented.

## Features

### Available now

- Spring Boot web application with Java 21
- Server-side rendering with Thymeleaf
- Public hostel landing page
- Basic weather, capacity, and date information displayed dynamically
- Responsive-oriented custom CSS
- PostgreSQL JDBC configuration
- Flyway and JPA dependencies for database migrations and persistence
- Spring Boot Actuator support

### Planned

- Room catalog with prices and availability
- Reservation request workflow
- Guest registration and management
- Check-in and check-out records
- Payment tracking
- Occupancy dashboard
- Administrative authentication and authorization
- Currency and local price support
- Automated tests and deployment configuration

## Technology stack

- **Language:** Java 21
- **Framework:** Spring Boot 4.2.0
- **Web:** Spring MVC and Thymeleaf
- **Persistence:** Spring Data JPA
- **Database migrations:** Flyway
- **Database:** PostgreSQL
- **Frontend:** HTML5 and CSS
- **Build tool:** Maven Wrapper

## Requirements

Before running the project, install:

- Java 21 or newer
- PostgreSQL
- Maven is optional because the repository includes the Maven Wrapper

## Getting started

1. **Create the database** (in `psql` or DBeaver):

   ```sql
   CREATE USER hostal WITH PASSWORD 'change-me';
   CREATE DATABASE costamar OWNER hostal;
   ```

2. **Set the database password** as an environment variable (the application reads it from `DB_PASSWORD`):

   ```bash
   # Linux / macOS
   export DB_PASSWORD='change-me'
   ```

   ```powershell
   # Windows (PowerShell)
   $env:DB_PASSWORD = 'change-me'
   ```

3. **Run the application** with the Maven Wrapper:

   ```bash
   ./mvnw spring-boot:run        # Linux / macOS
   mvnw.cmd spring-boot:run      # Windows
   ```

4. Open <http://localhost:8080> in your browser.

The connection settings live in `src/main/resources/application.properties`:

| Property | Default value |
| --- | --- |
| `spring.datasource.url` | `jdbc:postgresql://localhost:5432/costamar` |
| `spring.datasource.username` | `hostal` |
| `spring.datasource.password` | `${DB_PASSWORD}` |

## Project structure

```text
src/main/java/com/hostal/web
├── HostalWebApplication.java     # Spring Boot entry point
├── catalog/HomeController.java   # Public home page controller
src/main/resources
├── application.properties        # Datasource configuration
├── static/css/app.css            # Custom styles
└── templates                     # Thymeleaf views (layout, header, footer, home page)
```

## Roadmap

- [x] Spring Boot project setup with Thymeleaf and PostgreSQL
- [x] Public landing page
- [ ] Database schema with Flyway migrations (`src/main/resources/db/migration`)
- [ ] Room catalog and availability
- [ ] Reservation workflow
- [ ] Admin panel with authentication
- [ ] Tests and deployment

## License

No license has been specified for this project. Until a license is added, repository contents should be considered protected by default.

## Author

Developed and maintained by [DQVA05](https://github.com/DQVA05).
