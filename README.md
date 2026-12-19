# Hostal_Web

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.0-brightgreen)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-blue)
![Thymeleaf](https://img.shields.io/badge/Thymeleaf-Templates-green)

A web platform for managing the **Casita de Tercera “Costamar”** hostel in Havana, Cuba. The project aims to present room availability and rates, accept reservation requests, and support guest, payment, and accommodation management.

> **Project status:** feature complete for a first release. It still needs content from the owner (photos, house story, some prices) before going public.

The whole house is rented to one group at a time (2 or 3 rooms, up to 6 guests, 24-hour blocks from 10:00 to 10:00).

## Features

**Public site** (mobile first, in Spanish, English and French: `/`, `/en/…`, `/fr/…`; browsers in English or French get a one-tap suggestion; the admin panel stays in Spanish)

- Landing page, "Sobre nosotros" and booking page with live availability and prices
- Booking requests for stays or day passes (*pasadía*), with optional transport; the server computes the final price
- Optional WhatsApp hand-off with the booking code already written
- Contact form, sitemap, robots.txt, canonical URLs and structured data

**Owner's panel** (`/admin`, password protected)

- Today's arrivals and departures, requests to confirm, pending payments
- Calendar: close or open days, rooms available per day, day-pass days
- Bookings: search, manual entry, confirm, cancel, negotiated price and deposit, payments in USD, EUR or CUP
- Ledger of income, expenses, losses and tips; monthly and yearly report (PDF and CSV)
- Customers, messages, prices, services on/off and anonymous visit counts
- "Undo" for almost every change

**Guarantees**

- Two active bookings can never share a night: checked inside a locked transaction and enforced by a PostgreSQL exclusion constraint
- Retrying a request after a lost connection does not duplicate bookings or payments
- BCrypt passwords, CSRF protection, rate limits on login and public forms

## Technology stack

Java 21 · Spring Boot 4.2 (MVC, Security, Data JPA, Validation) · Thymeleaf · PostgreSQL · Flyway · vanilla HTML, CSS and JavaScript, with no external services.

## Project structure

```text
src/main/java/com/hostal/web/
  config/       security, time zone, rate limits, visit counter
  controller/   public pages and API · admin/ panel API
  service/      business rules
  repository/   Spring Data repositories
  model/        JPA entities
  dto/          request and response shapes
src/main/resources/
  db/migration/ Flyway scripts
  templates/    public pages
  static/       public JS and CSS · admin/ owner's panel
```

## Getting started

Requirements: Java 21 and PostgreSQL 14 or newer.

```bash
sudo -u postgres psql -c "create role hostal login password 'choose-one'" -c "create database costamar owner hostal"
cp src/atad.env.ejemplo src/atad.env    # then fill in DB_PASSWORD and ADMIN_CLAVE
./mvnw spring-boot:run                 # Windows: mvnw.cmd spring-boot:run
```

- Public site: <http://localhost:8080>
- Owner's panel: <http://localhost:8080/admin>

Flyway creates the tables on first start. `src/atad.env` is ignored by Git: never commit it. Environment variables with the same names (`DB_URL`, `DB_USUARIO`, `DB_PASSWORD`, `ADMIN_CLAVE`) also work.

## Tests

```bash
./mvnw test
```

The tests need PostgreSQL. They run in a separate schema called `pruebas` inside the same database and refuse to run anywhere else.

Production setup, backups and password recovery: [docs/instalacion.md](docs/instalacion.md) (Spanish).

## Roadmap

- [x] Spring Boot project with Thymeleaf, PostgreSQL and Flyway migrations
- [x] Public site with availability, prices and booking requests
- [x] Owner's panel with login: bookings, calendar, payments, ledger and reports
- [x] Public site in Spanish, English and French; house rules and photos
- [ ] Owner's content: domain, exact address, house story, remaining photos
- [ ] Production deployment ([docs/instalacion.md](docs/instalacion.md))

## License

No license has been specified for this project. Until a license is added, repository contents should be considered protected by default.

## Author

Developed and maintained by [DQVA05](https://github.com/DQVA05).
