# BarberQueue Database Schema

## Overview
This document outlines the MongoDB database schema for the BarberQueue application, designed to handle customer-barber queue management.

## Collections

### 1. Users Collection
Stores both customers and barbers with role-based access.

```javascript
{
  _id: ObjectId,
  email: String, // unique
  password: String, // hashed
  role: String, // "customer" | "barber"
  profile: {
    firstName: String,
    lastName: String,
    phone: String,
    avatar: String, // URL to profile image
  },
  createdAt: Date,
  updatedAt: Date,
  isActive: Boolean
}
```

### 2. Barbershops Collection
Stores barbershop information and settings.

```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  address: {
    street: String,
    city: String,
    state: String,
    zipCode: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  contact: {
    phone: String,
    email: String,
    website: String
  },
  owner: ObjectId, // Reference to Users collection (barber)
  operatingHours: {
    monday: { open: String, close: String, isClosed: Boolean },
    tuesday: { open: String, close: String, isClosed: Boolean },
    wednesday: { open: String, close: String, isClosed: Boolean },
    thursday: { open: String, close: String, isClosed: Boolean },
    friday: { open: String, close: String, isClosed: Boolean },
    saturday: { open: String, close: String, isClosed: Boolean },
    sunday: { open: String, close: String, isClosed: Boolean }
  },
  services: [ObjectId], // References to Services collection
  rating: {
    average: Number,
    totalReviews: Number
  },
  settings: {
    maxQueueSize: Number,
    estimatedServiceTime: Number, // in minutes
    acceptsWalkIns: Boolean,
    requiresApproval: Boolean
  },
  images: [String], // URLs to barbershop images
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 3. Services Collection
Stores different services offered by barbershops.

```javascript
{
  _id: ObjectId,
  name: String, // "Haircut", "Beard Trim", "Full Service", etc.
  description: String,
  duration: Number, // in minutes
  price: Number,
  barbershop: ObjectId, // Reference to Barbershops collection
  isActive: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

### 4. QueueEntries Collection
Tracks active queue positions for customers.

```javascript
{
  _id: ObjectId,
  customer: ObjectId, // Reference to Users collection
  barbershop: ObjectId, // Reference to Barbershops collection
  service: ObjectId, // Reference to Services collection
  position: Number,
  status: String, // "pending" | "accepted" | "in_progress" | "completed" | "cancelled"
  estimatedWaitTime: Number, // in minutes
  actualWaitTime: Number, // in minutes (filled when completed)
  joinedAt: Date,
  acceptedAt: Date,
  startedAt: Date,
  completedAt: Date,
  notes: String, // Special instructions from customer
  barberNotes: String, // Internal notes from barber
  createdAt: Date,
  updatedAt: Date
}
```

### 5. QueueHistory Collection
Stores completed/cancelled queue entries for analytics.

```javascript
{
  _id: ObjectId,
  customer: ObjectId,
  barbershop: ObjectId,
  service: ObjectId,
  finalStatus: String, // "completed" | "cancelled" | "no_show"
  waitTime: Number, // actual wait time in minutes
  serviceTime: Number, // actual service duration in minutes
  rating: {
    customerRating: Number, // 1-5 stars from customer
    customerReview: String,
    barberRating: Number, // 1-5 stars from barber
    barberNotes: String
  },
  joinedAt: Date,
  completedAt: Date,
  createdAt: Date
}
```

### 6. Notifications Collection
Stores push notifications and alerts.

```javascript
{
  _id: ObjectId,
  recipient: ObjectId, // Reference to Users collection
  type: String, // "queue_update" | "position_change" | "turn_ready" | "request_pending"
  title: String,
  message: String,
  data: {
    queueEntry: ObjectId,
    barbershop: ObjectId,
    // Additional metadata based on notification type
  },
  isRead: Boolean,
  sentAt: Date,
  readAt: Date,
  createdAt: Date
}
```

### 7. Reviews Collection
Stores customer reviews and ratings.

```javascript
{
  _id: ObjectId,
  customer: ObjectId,
  barbershop: ObjectId,
  queueEntry: ObjectId, // Reference to the specific service
  rating: Number, // 1-5 stars
  review: String,
  response: String, // Barber's response to review
  isVisible: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

## Indexes

### Users Collection
```javascript
db.users.createIndex({ "email": 1 }, { unique: true })
db.users.createIndex({ "role": 1 })
```

### Barbershops Collection
```javascript
db.barbershops.createIndex({ "owner": 1 })
db.barbershops.createIndex({ "address.coordinates": "2dsphere" })
db.barbershops.createIndex({ "isActive": 1 })
```

### QueueEntries Collection
```javascript
db.queueentries.createIndex({ "customer": 1, "status": 1 })
db.queueentries.createIndex({ "barbershop": 1, "status": 1, "position": 1 })
db.queueentries.createIndex({ "status": 1, "createdAt": 1 })
```

### QueueHistory Collection
```javascript
db.queuehistory.createIndex({ "barbershop": 1, "completedAt": 1 })
db.queuehistory.createIndex({ "customer": 1, "completedAt": 1 })
```

## Relationships

1. **Users ↔ Barbershops**: One-to-Many (barber can own multiple shops)
2. **Barbershops ↔ Services**: One-to-Many (shop offers multiple services)
3. **Users ↔ QueueEntries**: One-to-Many (customer can have multiple queue entries over time)
4. **Barbershops ↔ QueueEntries**: One-to-Many (shop has multiple queue entries)
5. **Services ↔ QueueEntries**: One-to-Many (service can be selected by multiple customers)

## Business Logic Constraints

1. **Queue Position Management**: Positions must be sequential and unique per barbershop
2. **Status Transitions**: Valid status transitions:
   - pending → accepted → in_progress → completed
   - pending → cancelled
   - accepted → cancelled
3. **Single Active Queue**: Customer can only be in one active queue at a time
4. **Operating Hours**: Queue entries only allowed during operating hours
5. **Maximum Queue Size**: Enforced at application level based on barbershop settings

## Sample Queries

### Get Current Queue for Barbershop
```javascript
db.queueentries.find({
  barbershop: ObjectId("..."),
  status: { $in: ["accepted", "in_progress"] }
}).sort({ position: 1 })
```

### Get Customer's Active Queue Status
```javascript
db.queueentries.findOne({
  customer: ObjectId("..."),
  status: { $in: ["pending", "accepted", "in_progress"] }
})
```

### Get Barbershops Near Location
```javascript
db.barbershops.find({
  "address.coordinates": {
    $near: {
      $geometry: { type: "Point", coordinates: [lng, lat] },
      $maxDistance: 5000 // 5km radius
    }
  },
  isActive: true
})
```
