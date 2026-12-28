# REST contract

All requests and responses use JSON. Dates are ISO 8601 strings in requests. IDs are MongoDB ObjectId strings. Error responses use Nest's standard JSON error shape.

## Events

- `POST /events`: body has `title`, `date`, `venue`, and a nonempty `categories` array. Each category has `name`, positive `price`, and integer `capacity` of at least 1. Returns 201.
- `GET /events`: returns an array. `category` is a case-insensitive exact category name. `search` matches text in title or venue. `from` and `to` are inclusive ISO dates. `page` starts at 1, `limit` is 1–100 and defaults to 10. Returns 200; invalid query values or a reversed date period return 400.
- `GET /events/:id`: returns 200, 400 for malformed ID, or 404 if absent.
- `PATCH /events/:id`: accepts any subset of `title`, `date`, and `venue`. Returns the updated event, or 400/404.
- `DELETE /events/:id`: returns the deleted event, or 400/404. Returns 409 if any reservation references it.

## Reservations

- `POST /reservations`: body has `eventId`, `categoryId`, `attendeeName`, `attendeeEmail`, and positive integer `quantity`. Returns the confirmed reservation with 201. Returns 404 if the event is absent, 400 if the category is absent or input is invalid, and 409 if capacity is insufficient.
- `GET /reservations`: returns an array with selected event information populated. Filter by `eventId`, `status` (`confirmed` or `cancelled`), or `attendeeEmail`. `page` and `limit` work as on the event list.
- `GET /reservations/:id`: returns one reservation with selected event information, or 400/404.
- `PATCH /reservations/:id/cancel`: changes a confirmed reservation to cancelled and restores its quantity. Returns 200, 400 for malformed ID, 404 if absent, or 409 on repeat cancellation.

The logging interceptor records the HTTP method, URL, status, and processing time. The global validation pipe transforms DTOs and rejects unknown fields.
