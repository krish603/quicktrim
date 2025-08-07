// Mock API for development when database is not connected
import { User, Barbershop, QueueEntry } from './api';

// Simulate API delay
const delay = (ms: number = 500) => new Promise(resolve => setTimeout(resolve, ms));

// Mock data store
let mockUsers: User[] = [
  {
    id: '1',
    email: 'customer@demo.com',
    role: 'customer',
    profile: {
      firstName: 'John',
      lastName: 'Doe',
      phone: '(555) 123-4567'
    }
  },
  {
    id: '2',
    email: 'barber@demo.com',
    role: 'barber',
    profile: {
      firstName: 'Tony',
      lastName: 'Smith',
      phone: '(555) 987-6543'
    }
  }
];

let mockBarbershops: Barbershop[] = [
  {
    _id: '1',
    name: 'Classic Cuts Barbershop',
    description: 'Traditional barbershop with modern style',
    address: {
      street: '123 Main St',
      city: 'Downtown',
      state: 'CA',
      zipCode: '90210',
      coordinates: { lat: 34.0522, lng: -118.2437 }
    },
    contact: {
      phone: '(555) 123-4567',
      email: 'info@classiccuts.com'
    },
    rating: { average: 4.8, totalReviews: 127 },
    currentQueue: 3,
    avgWaitTime: 25,
    images: ['/placeholder.svg'],
    services: [
      {
        _id: 's1',
        name: 'Haircut',
        description: 'Professional haircut and styling',
        duration: 30,
        price: 25,
        barbershop: '1',
        isActive: true
      },
      {
        _id: 's2',
        name: 'Beard Trim',
        description: 'Precision beard trimming and shaping',
        duration: 15,
        price: 15,
        barbershop: '1',
        isActive: true
      }
    ],
    isActive: true
  },
  {
    _id: '2',
    name: "The Gentleman's Corner",
    description: 'Premium grooming experience',
    address: {
      street: '456 Oak Ave',
      city: 'Uptown',
      state: 'CA',
      zipCode: '90211',
      coordinates: { lat: 34.0622, lng: -118.2537 }
    },
    contact: {
      phone: '(555) 234-5678'
    },
    rating: { average: 4.9, totalReviews: 89 },
    currentQueue: 1,
    avgWaitTime: 15,
    images: ['/placeholder.svg'],
    services: [
      {
        _id: 's3',
        name: 'Haircut & Shave',
        description: 'Complete grooming package',
        duration: 45,
        price: 40,
        barbershop: '2',
        isActive: true
      }
    ],
    isActive: true
  }
];

// Track which barbershops belong to which barbers
let barberBarbershops: { [barberId: string]: string[] } = {};

let mockQueueEntries: QueueEntry[] = [];
let currentUser: User | null = null;

export const mockAPI = {
  // Auth endpoints
  async login(email: string, password: string) {
    await delay();
    const user = mockUsers.find(u => u.email === email);
    
    if (!user) {
      throw new Error('Invalid credentials');
    }
    
    currentUser = user;
    const token = `mock-token-${user.id}`;
    
    return {
      token,
      user,
      message: 'Login successful'
    };
  },

  async register(userData: any) {
    await delay();
    
    const existingUser = mockUsers.find(u => u.email === userData.email);
    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    const newUser: User = {
      id: (mockUsers.length + 1).toString(),
      email: userData.email,
      role: userData.role,
      profile: {
        firstName: userData.firstName,
        lastName: userData.lastName,
        phone: userData.phone
      }
    };

    mockUsers.push(newUser);
    currentUser = newUser;
    const token = `mock-token-${newUser.id}`;

    return {
      token,
      user: newUser,
      message: 'User created successfully'
    };
  },

  async getMe() {
    await delay(200);
    if (!currentUser) {
      throw new Error('Not authenticated');
    }
    return { user: currentUser };
  },

  // Barbershops endpoints
  async getBarbershops() {
    await delay();
    return mockBarbershops;
  },

  async getBarbershop(id: string) {
    await delay();
    const shop = mockBarbershops.find(s => s._id === id);
    if (!shop) {
      throw new Error('Barbershop not found');
    }
    return shop;
  },

  async createBarbershop(barbershopData: any) {
    await delay(1000); // Simulate longer creation time

    if (!currentUser || currentUser.role !== 'barber') {
      throw new Error('Only barbers can create barbershops');
    }

    const newShopId = (mockBarbershops.length + 100).toString(); // Use higher IDs for created shops

    const newBarbershop: Barbershop = {
      _id: newShopId,
      name: barbershopData.name,
      description: barbershopData.description || '',
      address: barbershopData.address,
      contact: barbershopData.contact,
      rating: { average: 0, totalReviews: 0 },
      currentQueue: 0,
      avgWaitTime: 0,
      images: ['/placeholder.svg'],
      services: [
        {
          _id: `s${Date.now()}1`,
          name: 'Haircut',
          description: 'Professional haircut and styling',
          duration: 30,
          price: 25,
          barbershop: newShopId,
          isActive: true
        },
        {
          _id: `s${Date.now()}2`,
          name: 'Beard Trim',
          description: 'Precision beard trimming and shaping',
          duration: 15,
          price: 15,
          barbershop: newShopId,
          isActive: true
        },
        {
          _id: `s${Date.now()}3`,
          name: 'Haircut & Beard',
          description: 'Complete grooming package',
          duration: 45,
          price: 35,
          barbershop: newShopId,
          isActive: true
        }
      ],
      isActive: true
    };

    mockBarbershops.push(newBarbershop);

    // Track ownership
    if (!barberBarbershops[currentUser.id]) {
      barberBarbershops[currentUser.id] = [];
    }
    barberBarbershops[currentUser.id].push(newShopId);

    return {
      message: 'Barbershop created successfully',
      barbershop: newBarbershop
    };
  },

  async getMyBarbershops() {
    await delay();

    if (!currentUser || currentUser.role !== 'barber') {
      return [];
    }

    // Return barbershops owned by current barber
    const ownedShopIds = barberBarbershops[currentUser.id] || [];
    const ownedShops = mockBarbershops.filter(shop => ownedShopIds.includes(shop._id));

    return ownedShops;
  },

  // Queue endpoints
  async joinQueue(barbershopId: string, serviceId: string, notes?: string) {
    await delay();
    
    if (!currentUser) {
      throw new Error('Not authenticated');
    }

    const barbershop = mockBarbershops.find(s => s._id === barbershopId);
    const service = barbershop?.services.find(s => s._id === serviceId);
    
    if (!barbershop || !service) {
      throw new Error('Barbershop or service not found');
    }

    const existingEntry = mockQueueEntries.find(
      e => e.customer === currentUser!.id && ['pending', 'accepted', 'in_progress'].includes(e.status)
    );

    if (existingEntry) {
      throw new Error('You are already in a queue');
    }

    const position = mockQueueEntries.filter(
      e => e.barbershop._id === barbershopId && ['accepted', 'in_progress'].includes(e.status)
    ).length + 1;

    const queueEntry: QueueEntry = {
      _id: `q${Date.now()}`,
      customer: currentUser.id,
      barbershop,
      service,
      position,
      status: 'pending',
      estimatedWaitTime: position * 25,
      joinedAt: new Date().toISOString(),
      notes
    };

    mockQueueEntries.push(queueEntry);

    return {
      message: 'Successfully joined the queue',
      queueEntry
    };
  },

  async getMyQueueStatus() {
    await delay();
    
    if (!currentUser) {
      throw new Error('Not authenticated');
    }

    const queueEntry = mockQueueEntries.find(
      e => e.customer === currentUser!.id && ['pending', 'accepted', 'in_progress'].includes(e.status)
    );

    return { queueEntry: queueEntry || null };
  },

  async leaveQueue() {
    await delay();
    
    if (!currentUser) {
      throw new Error('Not authenticated');
    }

    const entryIndex = mockQueueEntries.findIndex(
      e => e.customer === currentUser!.id && ['pending', 'accepted', 'in_progress'].includes(e.status)
    );

    if (entryIndex === -1) {
      throw new Error('No active queue entry found');
    }

    mockQueueEntries[entryIndex].status = 'cancelled';
    
    return { message: 'Successfully left the queue' };
  },

  // Barber queue management
  async getBarbershopQueue(barbershopId: string) {
    await delay();
    
    const currentQueue = mockQueueEntries.filter(
      e => e.barbershop._id === barbershopId && ['accepted', 'in_progress'].includes(e.status)
    );
    
    const pendingRequests = mockQueueEntries.filter(
      e => e.barbershop._id === barbershopId && e.status === 'pending'
    );
    
    const completedToday = mockQueueEntries.filter(
      e => e.barbershop._id === barbershopId && e.status === 'completed'
    );

    return {
      currentQueue,
      pendingRequests,
      completedToday,
      stats: {
        currentQueueSize: currentQueue.length,
        pendingRequestsCount: pendingRequests.length,
        completedTodayCount: completedToday.length
      }
    };
  },

  async acceptRequest(entryId: string) {
    await delay();
    
    const entry = mockQueueEntries.find(e => e._id === entryId);
    if (!entry) {
      throw new Error('Queue entry not found');
    }

    entry.status = 'accepted';
    entry.acceptedAt = new Date().toISOString();

    return { message: 'Queue request accepted successfully' };
  },

  async declineRequest(entryId: string) {
    await delay();
    
    const entry = mockQueueEntries.find(e => e._id === entryId);
    if (!entry) {
      throw new Error('Queue entry not found');
    }

    entry.status = 'cancelled';

    return { message: 'Queue request declined' };
  },

  async completeService(entryId: string) {
    await delay();
    
    const entry = mockQueueEntries.find(e => e._id === entryId);
    if (!entry) {
      throw new Error('Queue entry not found');
    }

    entry.status = 'completed';

    return { message: 'Service completed successfully' };
  },

  async removeFromQueue(entryId: string) {
    await delay();
    
    const entry = mockQueueEntries.find(e => e._id === entryId);
    if (!entry) {
      throw new Error('Queue entry not found');
    }

    entry.status = 'cancelled';

    return { message: 'Customer removed from queue' };
  }
};
