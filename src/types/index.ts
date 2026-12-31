export type UserRole = 'DRIVER' | 'RIDER' | 'BOTH';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER' | 'PREFER_NOT_TO_SAY';
export type VehicleType = 'CAR' | 'BIKE';
export type RideStatus = 'OPEN' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
export type BookingStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  gender: Gender;
  phone?: string;
  avatarUrl?: string;
  greenPoints: number;
  co2Saved: number;
}

export interface Vehicle {
  id: string;
  userId: string;
  type: VehicleType;
  make: string;
  model: string;
  color: string;
  plateNumber: string;
  totalSeats: number;
}

export interface Ride {
  id: string;
  driverId: string;
  driver: User;
  vehicle: Vehicle;
  pickupLocality: string;
  pickupLat: number;
  pickupLng: number;
  pickupAddress: string;
  destinationName: string;
  destinationLat: number;
  destinationLng: number;
  departureTime: string;
  availableSeats: number;
  totalSeats: number;
  fuelContribution: number;
  femaleOnly: boolean;
  notes?: string;
  status: RideStatus;
  distanceKm: number;
  bookings?: Booking[];
}

export interface Booking {
  id: string;
  riderId: string;
  rider?: User;
  rideId: string;
  ride?: Ride;
  status: BookingStatus;
  seatsBooked: number;
  createdAt: string;
}

export interface Message {
  id: string;
  rideId: string;
  senderId: string;
  sender?: User;
  content: string;
  createdAt: string;
}

export interface LocalityCoords {
  name: string;
  lat: number;
  lng: number;
  distKm: number;
}

export interface AuthUser {
  userId: string;
  email: string;
  role: string;
}
