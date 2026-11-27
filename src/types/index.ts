export type ServiceCategory =
  | 'MRI Scan'
  | 'CT Scan'
  | 'Ultrasound'
  | 'Digital X-Ray'
  | 'Pathology'
  | 'Cardiac Diagnostics';

export type GalleryCategory =
  | 'Clinic Interior'
  | 'MRI Equipment'
  | 'CT Scan Equipment'
  | 'Ultrasound'
  | 'X-Ray'
  | 'Pathology Laboratory'
  | 'Healthcare Team';

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Completed'
  | 'Cancelled'
  | 'Cancellation Requested';

export type GenderOption = '' | 'Male' | 'Female' | 'Other' | 'Prefer not to say';

export interface DiagnosticService {
  id: string;
  name: string;
  category: ServiceCategory;
  description: string;
  price: number;
  imageUrl: string;
  estimatedDuration: string;
  preparationInfo: string;
  homeCollectionEligible: boolean;
  featured: boolean;
  active: boolean;
  createdAt?: string | Date | unknown;
  updatedAt?: string | Date | unknown;
}

export interface Appointment {
  id: string;
  bookingId: string;
  userId: string;
  customerName: string;
  phone: string;
  email: string;
  serviceId: string;
  serviceName: string;
  serviceCategory: string;
  priceAtBooking: number;
  appointmentDate: string; // YYYY-MM-DD
  appointmentTime: string;
  age: string;
  gender: GenderOption;
  branch: string;
  homeCollection: boolean;
  additionalMessage: string;
  status: AppointmentStatus;
  adminNotes: string;
  createdAt?: string | Date | unknown;
  updatedAt?: string | Date | unknown;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  age?: string;
  gender?: GenderOption;
  createdAt?: string | Date | unknown;
  updatedAt?: string | Date | unknown;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  category: GalleryCategory;
  mediaType: 'image' | 'video';
  mediaUrl: string;
  isIllustrativeDemo: boolean;
  createdAt?: string | Date | unknown;
  updatedAt?: string | Date | unknown;
}

export interface SocialLinks {
  facebook: string;
  instagram: string;
  linkedin: string;
  youtube: string;
}

export interface BusinessSettings {
  businessName: string;
  tagline: string;
  logoUrl: string;
  phone: string;
  whatsappCountryCode: string;
  whatsappNumber: string;
  whatsappBookingTemplate: string;
  whatsappConfirmationTemplate: string;
  email: string;
  address: string;
  openingHours: string;
  googleMapsUrl: string;
  googleBusinessProfileUrl: string;
  googleReviewUrl: string;
  mapLat: number;
  mapLng: number;
  primaryColor: string;
  accentColor: string;
  availableDays: string[];
  timeSlots: string[];
  bookingLeadTimeHours: number;
  branches: string[];
  socialLinks: SocialLinks;
  trustStripItems: string[];
  updatedAt?: string | Date | unknown;
}

export interface NotificationItem {
  id: string;
  bookingId: string;
  recipientRole: 'admin' | 'customer';
  recipientUserId: string;
  channel: 'in_app' | 'whatsapp_click' | 'whatsapp_cloud_api' | 'google_calendar';
  title: string;
  message: string;
  read: boolean;
  createdAt?: string | Date | unknown;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  targetType: 'appointment' | 'service' | 'gallery' | 'settings' | 'user' | 'report';
  targetId: string;
  details: string;
  createdAt?: string | Date | unknown;
}

export interface ContactInquiry {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: 'New' | 'Reviewed';
  createdAt?: string | Date | unknown;
}

export interface DemoTestimonial {
  id: string;
  author: string;
  context: string;
  serviceUsed: string;
  quote: string;
}
