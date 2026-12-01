export type UserRole = 'super_admin' | 'business_owner' | 'customer';
export type BusinessType = 'car_wash' | 'service' | 'detailing';
export type BusinessStatus = 'pending' | 'active' | 'suspended';
export type MemberRole = 'owner' | 'manager' | 'staff';
export type SubscriptionPlan = 'free' | 'basic' | 'pro' | 'enterprise';
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';
export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'canceled';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  slug: string;
  name: string;
  description: string;
  business_type: BusinessType;
  status: BusinessStatus;
  owner_id: string;
  phone: string;
  address: string;
  city: string;
  logo_url: string | null;
  cover_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface BusinessMember {
  id: string;
  business_id: string;
  user_id: string;
  member_role: MemberRole;
  created_at: string;
}

export interface Subscription {
  id: string;
  business_id: string;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface Service {
  id: string;
  business_id: string;
  name: string;
  description: string;
  price_cents: number;
  duration_min: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  business_id: string;
  full_name: string;
  phone: string;
  email: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  business_id: string;
  customer_id: string;
  make: string;
  model: string;
  year: number | null;
  plate: string;
  created_at: string;
}

export interface Appointment {
  id: string;
  business_id: string;
  customer_id: string;
  vehicle_id: string | null;
  service_id: string;
  status: AppointmentStatus;
  scheduled_at: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface BusinessSettings {
  id: string;
  business_id: string;
  opening_time: string;
  closing_time: string;
  working_days: number[];
  slot_interval_min: number;
  booking_lead_hours: number;
  currency: string;
  timezone: string;
  created_at: string;
  updated_at: string;
}

type RelationshipDef = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type BusinessMemberFk = {
  foreignKeyName: 'business_members_business_id_fkey';
  columns: ['business_id'];
  referencedRelation: 'businesses';
  referencedColumns: ['id'];
};

const businessFk: BusinessMemberFk = {
  foreignKeyName: 'business_members_business_id_fkey',
  columns: ['business_id'],
  referencedRelation: 'businesses',
  referencedColumns: ['id'],
};

type TableDef<T extends object> = {
  Row: T & Record<string, unknown>;
  Insert: Partial<T> & Record<string, unknown>;
  Update: Partial<T> & Record<string, unknown>;
  Relationships: RelationshipDef[];
};

type RpcDef<TArgs extends Record<string, unknown>, TResult> = {
  Args: TArgs;
  Returns: TResult;
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDef<Profile>;
      businesses: TableDef<Business>;
      business_members: TableDef<BusinessMember> & { Relationships: [typeof businessFk] };
      subscriptions: TableDef<Subscription>;
      services: TableDef<Service>;
      customers: TableDef<Customer>;
      vehicles: TableDef<Vehicle>;
      appointments: TableDef<Appointment> & {
        Relationships: [
          { foreignKeyName: 'appointments_business_id_fkey'; columns: ['business_id']; referencedRelation: 'businesses'; referencedColumns: ['id'] },
          { foreignKeyName: 'appointments_customer_id_fkey'; columns: ['customer_id']; referencedRelation: 'customers'; referencedColumns: ['id'] },
          { foreignKeyName: 'appointments_vehicle_id_fkey'; columns: ['vehicle_id']; referencedRelation: 'vehicles'; referencedColumns: ['id'] },
          { foreignKeyName: 'appointments_service_id_fkey'; columns: ['service_id']; referencedRelation: 'services'; referencedColumns: ['id'] },
        ];
      };
      business_settings: TableDef<BusinessSettings>;
      booking_attempts: TableDef<{
        id: string;
        business_id: string;
        ip_hash: string;
        attempted_at: string;
      }>;
    };
    Views: Record<string, never>;
    Functions: {
      get_available_slots: RpcDef<
        { p_business: string; p_service: string; p_date: string },
        { slot_time: string; available: boolean }[]
      >;
    };
  };
}
