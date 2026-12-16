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

- Java 21 or newer
- PostgreSQL 14 or newer
- Maven is optional because the repository includes the Maven Wrapper

## Getting started

1. **Clone the repository**

   ```bash
   git clone https://github.com/DQVA05/Hostal_Web.git
   cd Hostal_Web
   ```

2. **Create the database and user** (in `psql`):

   ```sql
   CREATE USER hostal WITH PASSWORD 'change-me';
   CREATE DATABASE costamar OWNER hostal;
   ```

3. **Set the database password** as an environment variable. It is never committed to the repository.

   ```bash
   # Linux / macOS
   export DB_PASSWORD=change-me
   # Windows PowerShell
   $env:DB_PASSWORD="change-me"
   ```

   `DB_URL` and `DB_USER` can also be overridden; they default to `jdbc:postgresql://localhost:5432/costamar` and `hostal`.

4. **Run the application**

   ```bash
   ./mvnw spring-boot:run          # Windows: mvnw.cmd spring-boot:run
   ```

   Open <http://localhost:8080>.

## Configuration profiles

| Profile | File | Purpose |
|---------|------|---------|
| `dev` (default) | `application-dev.yml` | Template cache off, SQL logged to the console |
| `prod` | `application-prod.yml` | Template cache on, only `health` and `info` actuator endpoints exposed |

Select a profile with `SPRING_PROFILES_ACTIVE=prod` or `./mvnw spring-boot:run -Dspring-boot.run.profiles=prod`.

## Running the tests

```bash
./mvnw test
```

The tests use `@WebMvcTest`, so they run without a PostgreSQL instance.

## Project structure

```
src/main/java/com/hostal/web/
├── HostalWebApplication.java      # Spring Boot entry point
└── catalog/HomeController.java    # Public home page
src/main/resources/
├── application.properties         # Shared configuration
├── application-dev.yml / -prod.yml
├── messages.properties            # UI texts (i18n)
├── static/css/app.css             # Styles
└── templates/
    ├── fragments/                 # Shared head, header and footer
    └── public/index.html          # Home page
```

## Roadmap

1. Database schema with Flyway migrations (`src/main/resources/db/migration`)
2. Room catalog and availability
3. Reservation request form with validation
4. Admin area with Spring Security
5. Deployment (Docker)

## License

No license has been specified for this project. Until a license is added, repository contents should be considered protected by default.

## Author

Developed and maintained by [DQVA05](https://github.com/DQVA05).
