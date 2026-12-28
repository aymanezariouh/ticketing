# MongoDB data model

```mermaid
erDiagram
  EVENT ||--|{ TICKET_CATEGORY : embeds
  EVENT ||--o{ RESERVATION : referenced-by
  TICKET_CATEGORY ||--o{ RESERVATION : selected-by-id
  EVENT {
    ObjectId _id
    string title
    Date date
    string venue
  }
  TICKET_CATEGORY {
    ObjectId _id
    string name
    number price
    number capacity
  }
  RESERVATION {
    ObjectId _id
    ObjectId event
    ObjectId categoryId
    string attendeeName
    string attendeeEmail
    number quantity
    string status
  }
```

`Event` contains an array of `TicketCategory` subdocuments. Each subdocument gets its own `_id`, used when booking. A `Reservation` is a separate collection document with an `event` reference and the chosen `categoryId`. Reservation reads populate the event's title, date, and venue.

The category's `capacity` is the number of available places, beginning at the capacity given when the event is created. It cannot go below zero. A confirmed reservation decrements it; a cancelled reservation restores it exactly once. Ticket categories are not edited through PATCH in this brief, so an existing reservation's category ID stays valid.

The create DTOs validate HTTP input before Mongoose sees it. The ObjectId pipe validates URL IDs. Mongoose schemas describe persisted fields and enforce numeric minimums. The service checks event/category existence and stock while updating documents.
