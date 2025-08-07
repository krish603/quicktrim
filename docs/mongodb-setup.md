# MongoDB Atlas Setup Guide

## 1. Create MongoDB Atlas Account

1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Sign up for a free account
3. Create a new project called "BarberQueue"

## 2. Create a Cluster

1. Click "Build a Database"
2. Choose "FREE" shared cluster (M0 Sandbox)
3. Select a cloud provider and region closest to you
4. Name your cluster "BarberQueue-Cluster"
5. Click "Create Cluster"

## 3. Configure Database Access

1. Go to "Database Access" in the left sidebar
2. Click "Add New Database User"
3. Choose "Password" authentication method
4. Create a username and strong password
5. Set privileges to "Built-in role: readWriteAnyDatabase"
6. Click "Add User"

## 4. Configure Network Access

1. Go to "Network Access" in the left sidebar
2. Click "Add IP Address"
3. Choose "Allow access from anywhere" (0.0.0.0/0) for development
   - **Note**: In production, restrict this to your specific IP addresses
4. Click "Confirm"

## 5. Get Connection String

1. Go to "Database" in the left sidebar
2. Click "Connect" on your cluster
3. Choose "Connect your application"
4. Select "Node.js" and version "4.1 or later"
5. Copy the connection string
6. Replace `<password>` with your database user password
7. Replace `myFirstDatabase` with `barberqueue`

Your connection string should look like:
```
mongodb+srv://username:password@barberqueue-cluster.xxxxx.mongodb.net/barberqueue?retryWrites=true&w=majority
```

## 6. Environment Variables

Create a `.env` file in your project root with the following variables:

```env
# MongoDB Atlas Connection
MONGODB_URI=mongodb+srv://username:password@barberqueue-cluster.xxxxx.mongodb.net/barberqueue?retryWrites=true&w=majority

# JWT Secret for authentication (generate a random string)
JWT_SECRET=your-super-secret-jwt-key-here-make-it-long-and-random

# App Configuration
NODE_ENV=development
PORT=8080

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:8080
```

## 7. Initialize Sample Data (Optional)

You can create some sample barbershops and services by running this script after the server starts:

```javascript
// This would be a separate seeding script
const sampleBarbershops = [
  {
    name: "Classic Cuts Barbershop",
    address: {
      street: "123 Main St",
      city: "Downtown",
      state: "CA",
      zipCode: "90210",
      coordinates: { lat: 34.0522, lng: -118.2437 }
    },
    contact: { phone: "(555) 123-4567" },
    // ... other fields
  }
];
```

## 8. Database Collections Created

Once you start using the application, MongoDB will automatically create these collections:

- `users` - Customer and barber accounts
- `barbershops` - Barbershop information
- `services` - Services offered by barbershops  
- `queueentries` - Active queue positions
- `queuehistories` - Completed queue records

## 9. Testing the Connection

Start your server with:
```bash
npm run dev
```

You should see in the console:
```
MongoDB Connected: barberqueue-cluster-shard-00-xx.xxxxx.mongodb.net
```

If you see connection errors, check:
- Your internet connection
- MongoDB Atlas network access settings
- Username/password in connection string
- Database name in connection string

## 10. Production Considerations

For production deployment:

1. **Network Security**: Restrict IP access to your server IPs only
2. **Database Users**: Create separate users with minimal required permissions
3. **Connection Pooling**: MongoDB driver handles this automatically
4. **Monitoring**: Set up MongoDB Atlas monitoring and alerts
5. **Backups**: Enable automated backups in Atlas
6. **Scaling**: Consider upgrading cluster tier based on usage

## 11. Useful MongoDB Atlas Features

- **Real-time Performance Panel**: Monitor database performance
- **Data Explorer**: Browse and edit data directly in Atlas
- **Charts**: Create visualizations of your data
- **Triggers**: Set up database triggers for real-time events
- **Full-Text Search**: Add search capabilities to your data
