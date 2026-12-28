# Architecture

```mermaid
flowchart LR
  Main[main.ts] --> AppModule
  AppModule --> EventsModule
  AppModule --> ReservationsModule
  AppModule --> MongoDB
  Client --> Interceptor[Request logging interceptor]
  Interceptor --> Pipe[ValidationPipe / ObjectIdPipe]
  Interceptor --> EventsController
  Interceptor --> ReservationsController
  EventsController --> EventsService
  ReservationsController --> ReservationsService
  EventsService --> EventModel[Mongoose Event model]
  EventsService --> ReservationModel[Mongoose Reservation model]
  ReservationsService --> EventModel
  ReservationsService --> ReservationModel
  EventModel --> MongoDB
  ReservationModel --> MongoDB
```

`main.ts` creates the application once, installs global validation and request logging, then starts the HTTP listener. `AppModule` loads configuration and the MongoDB connection. Feature modules register their controllers, services, and Mongoose models.

For a request, Nest runs the logging interceptor and validation pipes before the controller method. The controller reads route, query, or body values and calls a service. Services contain MongoDB queries and business rules; controllers contain no database calls. The interceptor logs method, URL, status, and duration on success or error.

The stock decrement uses one conditional MongoDB update: it succeeds only when the selected category has enough capacity. Cancellation changes a confirmed reservation to cancelled once, then restores its quantity. If a normal write fails between the two collections, the service attempts a compensating write. See the crash limitation in the README.
