import type { Timestamp } from 'firebase/firestore';

export type UserProfile = {
  uid: string;
  displayName: string;
  email: string;
  course: string;
  campus: string;
  requestedRole: 'student' | 'teacher';
  emailVerified: boolean;
  notificationPreferences: {
    eventReminders: boolean;
    eventChanges: boolean;
    registrationUpdates: boolean;
  };
  createdAt?: Timestamp;
};

export type CampusEvent = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  speaker?: string;
  startsAt: Timestamp;
  endsAt?: Timestamp;
  capacity: number;
  registeredCount: number;
  status: 'draft' | 'published' | 'cancelled';
  organizerUid: string;
  targetCourse?: string;
};

export type AppNotification = {
  id: string;
  title: string;
  body: string;
  eventId?: string;
  type: 'registration' | 'reminder' | 'event_change' | 'general';
  isRead: boolean;
  createdAt?: Timestamp;
};

export type UserRegistration = {
  id: string;
  eventId: string;
  eventTitle: string;
  location: string;
  startsAt: Timestamp;
  status: 'confirmed' | 'cancelled';
  createdAt?: Timestamp;
};
