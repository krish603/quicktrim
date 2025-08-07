// API base configuration
const API_BASE_URL = '/api';

// Types for API responses
export interface User {
  id: string;
  email: string;
  role: 'customer' | 'barber';
  profile: {
    firstName: string;
    lastName: string;
    phone?: string;
    avatar?: string;
  };
}

export interface Barbershop {
  _id: string;
  name: string;
  description?: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  contact: {
    phone: string;
    email?: string;
    website?: string;
  };
  rating: {
    average: number;
    totalReviews: number;
  };
  currentQueue: number;
  avgWaitTime: number;
  images: string[];
  services: Service[];
  isActive: boolean;
}

export interface Service {
  _id: string;
  name: string;
  description?: string;
  duration: number;
  price: number;
  barbershop: string;
  isActive: boolean;
}

export interface QueueEntry {
  _id: string;
  customer: string;
  barbershop: Barbershop;
  service: Service;
  position: number;
  currentPosition?: number;
  status: 'pending' | 'accepted' | 'in_progress' | 'completed' | 'cancelled';
  estimatedWaitTime: number;
  joinedAt: string;
  acceptedAt?: string;
  notes?: string;
}

// Auth token management
let authToken: string | null = localStorage.getItem('authToken');

export const setAuthToken = (token: string | null) => {
  authToken = token;
  if (token) {
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('authToken');
  }
};

export const getAuthToken = () => authToken;

// Check if database is available
let databaseAvailable: boolean | null = null;

async function checkDatabaseStatus(): Promise<boolean> {
  if (databaseAvailable !== null) {
    return databaseAvailable;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/status`);
    const data = await response.json();
    databaseAvailable = data.database === 'connected';
  } catch (error) {
    databaseAvailable = false;
  }

  return databaseAvailable;
}

// API request helper
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Network error' }));
    throw new Error(errorData.error || `HTTP ${response.status}`);
  }

  return response.json();
}

// Import mock API
import { mockAPI } from './mockApi';

// Authentication API
export const authAPI = {
  async login(email: string, password: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      const response = await mockAPI.login(email, password);
      setAuthToken(response.token);
      return response;
    }

    const response = await apiRequest<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(response.token);
    return response;
  },

  async register(userData: {
    email: string;
    password: string;
    role: 'customer' | 'barber';
    firstName: string;
    lastName: string;
    phone?: string;
  }) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      const response = await mockAPI.register(userData);
      setAuthToken(response.token);
      return response;
    }

    const response = await apiRequest<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    setAuthToken(response.token);
    return response;
  },

  async getMe() {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.getMe();
    }

    return apiRequest<{ user: User }>('/auth/me');
  },

  logout() {
    setAuthToken(null);
  },
};

// Barbershops API
export const barbershopsAPI = {
  async getAll(params?: { lat?: number; lng?: number; radius?: number }) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.getBarbershops();
    }

    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return apiRequest<Barbershop[]>(`/barbershops${query}`);
  },

  async getById(id: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.getBarbershop(id);
    }

    return apiRequest<Barbershop>(`/barbershops/${id}`);
  },

  async getServices(id: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      const shop = await mockAPI.getBarbershop(id);
      return shop.services;
    }

    return apiRequest<Service[]>(`/barbershops/${id}/services`);
  },

  async getMyShops() {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.getMyBarbershops();
    }

    return apiRequest<Barbershop[]>('/barbershops/my/shops');
  },

  async create(barbershopData: Partial<Barbershop>) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.createBarbershop(barbershopData);
    }

    return apiRequest<{ barbershop: Barbershop }>('/barbershops', {
      method: 'POST',
      body: JSON.stringify(barbershopData),
    });
  },

  async update(id: string, barbershopData: Partial<Barbershop>) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      throw new Error('Database not available. Please connect to MongoDB to update barbershops.');
    }

    return apiRequest<{ barbershop: Barbershop }>(`/barbershops/${id}`, {
      method: 'PUT',
      body: JSON.stringify(barbershopData),
    });
  },
};

// Queue API
export const queueAPI = {
  async joinQueue(barbershopId: string, serviceId: string, notes?: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.joinQueue(barbershopId, serviceId, notes);
    }

    return apiRequest<{ queueEntry: QueueEntry }>('/queue/join', {
      method: 'POST',
      body: JSON.stringify({ barbershopId, serviceId, notes }),
    });
  },

  async getMyStatus() {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.getMyQueueStatus();
    }

    return apiRequest<{ queueEntry: QueueEntry | null }>('/queue/my-status');
  },

  async leaveQueue() {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.leaveQueue();
    }

    return apiRequest<{ message: string }>('/queue/leave', {
      method: 'POST',
    });
  },

  async getBarbershopQueue(barbershopId: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.getBarbershopQueue(barbershopId);
    }

    return apiRequest<{
      currentQueue: QueueEntry[];
      pendingRequests: QueueEntry[];
      completedToday: QueueEntry[];
      stats: {
        currentQueueSize: number;
        pendingRequestsCount: number;
        completedTodayCount: number;
      };
    }>(`/queue/barbershop/${barbershopId}`);
  },

  async acceptRequest(entryId: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.acceptRequest(entryId);
    }

    return apiRequest<{ message: string }>(`/queue/accept/${entryId}`, {
      method: 'POST',
    });
  },

  async declineRequest(entryId: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.declineRequest(entryId);
    }

    return apiRequest<{ message: string }>(`/queue/decline/${entryId}`, {
      method: 'POST',
    });
  },

  async completeService(entryId: string, serviceTime?: number, barberNotes?: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.completeService(entryId);
    }

    return apiRequest<{ message: string }>(`/queue/complete/${entryId}`, {
      method: 'POST',
      body: JSON.stringify({ serviceTime, barberNotes }),
    });
  },

  async removeFromQueue(entryId: string, reason?: string) {
    const dbAvailable = await checkDatabaseStatus();

    if (!dbAvailable) {
      return mockAPI.removeFromQueue(entryId);
    }

    return apiRequest<{ message: string }>(`/queue/remove/${entryId}`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  },
};

// Error handling helper
export class APIError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'APIError';
  }
}
