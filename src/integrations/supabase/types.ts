export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      additional_services: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          price: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          price?: number
        }
        Relationships: []
      }
      ambulance_providers: {
        Row: {
          address: string
          approved_at: string | null
          approved_by: string | null
          business_name: string
          city: string
          contact_person: string
          created_at: string
          email: string
          id: string
          latitude: number | null
          longitude: number | null
          owner_id: string
          phone: string
          rejection_reason: string | null
          state: string
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          approved_at?: string | null
          approved_by?: string | null
          business_name: string
          city: string
          contact_person: string
          created_at?: string
          email: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          owner_id: string
          phone: string
          rejection_reason?: string | null
          state: string
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Update: {
          address?: string
          approved_at?: string | null
          approved_by?: string | null
          business_name?: string
          city?: string
          contact_person?: string
          created_at?: string
          email?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          owner_id?: string
          phone?: string
          rejection_reason?: string | null
          state?: string
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambulance_providers_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ambulances: {
        Row: {
          category: Database["public"]["Enums"]["ambulance_category"]
          city: string
          created_at: string
          current_lat: number | null
          current_lng: number | null
          id: string
          is_available: boolean
          location_updated_at: string | null
          model: string
          provider_id: string
          registration_number: string
          rejection_reason: string | null
          status: Database["public"]["Enums"]["verify_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["ambulance_category"]
          city: string
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          id?: string
          is_available?: boolean
          location_updated_at?: string | null
          model: string
          provider_id: string
          registration_number: string
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["verify_status"]
          updated_at?: string
        }
        Update: {
          category?: Database["public"]["Enums"]["ambulance_category"]
          city?: string
          created_at?: string
          current_lat?: number | null
          current_lng?: number | null
          id?: string
          is_available?: boolean
          location_updated_at?: string | null
          model?: string
          provider_id?: string
          registration_number?: string
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["verify_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambulances_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ambulance_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: string
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_holder: string
          account_number: string
          bank_name: string
          ifsc: string
          owner_id: string
          updated_at: string
          upi_id: string | null
        }
        ComputedFields: never
        Insert: {
          account_holder: string
          account_number: string
          bank_name: string
          ifsc: string
          owner_id: string
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          account_holder?: string
          account_number?: string
          bank_name?: string
          ifsc?: string
          owner_id?: string
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_status_history: {
        Row: {
          booking_id: string
          changed_by: string | null
          created_at: string
          id: string
          note: string | null
          status: Database["public"]["Enums"]["booking_status"]
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          changed_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          status: Database["public"]["Enums"]["booking_status"]
        }
        Update: {
          booking_id?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          note?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
        }
        Relationships: [
          {
            foreignKeyName: "booking_status_history_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          accepted_at: string | null
          ambulance_id: string
          ambulance_model: string
          ambulance_registration: string
          amount_paid: number
          booking_number: string
          cancel_reason: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          category: Database["public"]["Enums"]["ambulance_category"]
          completed_at: string | null
          created_at: string
          dest_lat: number | null
          dest_lng: number | null
          destination_address: string
          destination_hospital_id: string | null
          distance_km: number
          driver_id: string | null
          driver_lat: number | null
          driver_lng: number | null
          driver_location_at: string | null
          driver_name: string | null
          driver_phone: string | null
          estimated_fare: number
          fare_breakdown: NonNullable<Json>
          final_fare: number | null
          hospital_response: string
          id: string
          is_emergency: boolean
          notes: string | null
          patient_id: string
          patient_name: string
          patient_phone: string
          payment_status: string
          pickup_address: string
          pickup_lat: number | null
          pickup_lng: number | null
          promo_code: string | null
          provider_id: string
          provider_name: string
          service_ids: string[]
          settled_at: string | null
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          ambulance_id: string
          ambulance_model: string
          ambulance_registration: string
          amount_paid?: number
          booking_number?: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          category: Database["public"]["Enums"]["ambulance_category"]
          completed_at?: string | null
          created_at?: string
          dest_lat?: number | null
          dest_lng?: number | null
          destination_address: string
          destination_hospital_id?: string | null
          distance_km: number
          driver_id?: string | null
          driver_lat?: number | null
          driver_lng?: number | null
          driver_location_at?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          estimated_fare: number
          fare_breakdown: NonNullable<Json>
          final_fare?: number | null
          hospital_response?: string
          id?: string
          is_emergency?: boolean
          notes?: string | null
          patient_id: string
          patient_name: string
          patient_phone: string
          payment_status?: string
          pickup_address: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          promo_code?: string | null
          provider_id: string
          provider_name: string
          service_ids?: string[]
          settled_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          ambulance_id?: string
          ambulance_model?: string
          ambulance_registration?: string
          amount_paid?: number
          booking_number?: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          category?: Database["public"]["Enums"]["ambulance_category"]
          completed_at?: string | null
          created_at?: string
          dest_lat?: number | null
          dest_lng?: number | null
          destination_address?: string
          destination_hospital_id?: string | null
          distance_km?: number
          driver_id?: string | null
          driver_lat?: number | null
          driver_lng?: number | null
          driver_location_at?: string | null
          driver_name?: string | null
          driver_phone?: string | null
          estimated_fare?: number
          fare_breakdown?: NonNullable<Json>
          final_fare?: number | null
          hospital_response?: string
          id?: string
          is_emergency?: boolean
          notes?: string | null
          patient_id?: string
          patient_name?: string
          patient_phone?: string
          payment_status?: string
          pickup_address?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          promo_code?: string | null
          provider_id?: string
          provider_name?: string
          service_ids?: string[]
          settled_at?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_ambulance_id_fkey"
            columns: ["ambulance_id"]
            isOneToOne: false
            referencedRelation: "ambulances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_destination_hospital_id_fkey"
            columns: ["destination_hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ambulance_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          amount: number
          beneficiary_id: string | null
          beneficiary_type: string
          booking_id: string
          created_at: string
          id: string
          percentage: number
          status: string
          wallet_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          beneficiary_id?: string | null
          beneficiary_type: string
          booking_id: string
          created_at?: string
          id?: string
          percentage: number
          status?: string
          wallet_id?: string | null
        }
        Update: {
          amount?: number
          beneficiary_id?: string | null
          beneficiary_type?: string
          booking_id?: string
          created_at?: string
          id?: string
          percentage?: number
          status?: string
          wallet_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commissions_beneficiary_id_fkey"
            columns: ["beneficiary_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          created_at: string
          doc_type: string
          entity_id: string
          entity_type: string
          file_name: string
          file_path: string
          id: string
          owner_id: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["verify_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doc_type: string
          entity_id: string
          entity_type: string
          file_name: string
          file_path: string
          id?: string
          owner_id: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verify_status"]
        }
        Update: {
          created_at?: string
          doc_type?: string
          entity_id?: string
          entity_type?: string
          file_name?: string
          file_path?: string
          id?: string
          owner_id?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verify_status"]
        }
        Relationships: [
          {
            foreignKeyName: "documents_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      driver_assignments: {
        Row: {
          active: boolean
          ambulance_id: string
          assigned_at: string
          assigned_by: string | null
          driver_id: string
          id: string
          provider_id: string
          unassigned_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          ambulance_id: string
          assigned_at?: string
          assigned_by?: string | null
          driver_id: string
          id?: string
          provider_id: string
          unassigned_at?: string | null
        }
        Update: {
          active?: boolean
          ambulance_id?: string
          assigned_at?: string
          assigned_by?: string | null
          driver_id?: string
          id?: string
          provider_id?: string
          unassigned_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "driver_assignments_ambulance_id_fkey"
            columns: ["ambulance_id"]
            isOneToOne: false
            referencedRelation: "ambulances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_assignments_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "driver_assignments_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ambulance_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          is_available: boolean
          license_expiry: string | null
          license_number: string | null
          phone: string | null
          provider_id: string | null
          rejection_reason: string | null
          status: Database["public"]["Enums"]["verify_status"]
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          is_available?: boolean
          license_expiry?: string | null
          license_number?: string | null
          phone?: string | null
          provider_id?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["verify_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          is_available?: boolean
          license_expiry?: string | null
          license_number?: string | null
          phone?: string | null
          provider_id?: string | null
          rejection_reason?: string | null
          status?: Database["public"]["Enums"]["verify_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drivers_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ambulance_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drivers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_branches: {
        Row: {
          address: string
          bed_capacity: number
          city: string
          created_at: string
          hospital_id: string
          id: string
          name: string
          phone: string | null
        }
        ComputedFields: never
        Insert: {
          address: string
          bed_capacity?: number
          city: string
          created_at?: string
          hospital_id: string
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          address?: string
          bed_capacity?: number
          city?: string
          created_at?: string
          hospital_id?: string
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hospital_branches_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          address: string
          admin_name: string
          approved_at: string | null
          approved_by: string | null
          available_beds: number
          bed_capacity: number
          city: string
          created_at: string
          departments: string[]
          description: string | null
          email: string
          emergency_available: boolean
          facilities: string[]
          id: string
          latitude: number | null
          longitude: number | null
          name: string
          owner_id: string
          phone: string
          pincode: string | null
          referral_code: string
          registration_fee_paid: boolean
          registration_number: string
          rejection_reason: string | null
          services: string[]
          state: string
          status: Database["public"]["Enums"]["approval_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          admin_name: string
          approved_at?: string | null
          approved_by?: string | null
          available_beds?: number
          bed_capacity?: number
          city: string
          created_at?: string
          departments?: string[]
          description?: string | null
          email: string
          emergency_available?: boolean
          facilities?: string[]
          id?: string
          latitude?: number | null
          longitude?: number | null
          name: string
          owner_id: string
          phone: string
          pincode?: string | null
          referral_code?: string
          registration_fee_paid?: boolean
          registration_number: string
          rejection_reason?: string | null
          services?: string[]
          state: string
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Update: {
          address?: string
          admin_name?: string
          approved_at?: string | null
          approved_by?: string | null
          available_beds?: number
          bed_capacity?: number
          city?: string
          created_at?: string
          departments?: string[]
          description?: string | null
          email?: string
          emergency_available?: boolean
          facilities?: string[]
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string
          owner_id?: string
          phone?: string
          pincode?: string | null
          referral_code?: string
          registration_fee_paid?: boolean
          registration_number?: string
          rejection_reason?: string | null
          services?: string[]
          state?: string
          status?: Database["public"]["Enums"]["approval_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospitals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          booking_id: string | null
          created_at: string
          currency: string
          gateway_order_id: string | null
          gateway_payment_id: string | null
          hospital_id: string | null
          id: string
          method: string
          paid_at: string | null
          payer_id: string
          payment_number: string
          purpose: string
          recorded_by: string | null
          reference: string | null
          refunded_amount: number
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          booking_id?: string | null
          created_at?: string
          currency?: string
          gateway_order_id?: string | null
          gateway_payment_id?: string | null
          hospital_id?: string | null
          id?: string
          method: string
          paid_at?: string | null
          payer_id: string
          payment_number?: string
          purpose: string
          recorded_by?: string | null
          reference?: string | null
          refunded_amount?: number
          status?: string
        }
        Update: {
          amount?: number
          booking_id?: string | null
          created_at?: string
          currency?: string
          gateway_order_id?: string | null
          gateway_payment_id?: string | null
          hospital_id?: string | null
          id?: string
          method?: string
          paid_at?: string | null
          payer_id?: string
          payment_number?: string
          purpose?: string
          recorded_by?: string | null
          reference?: string | null
          refunded_amount?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payer_id_fkey"
            columns: ["payer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          advance_pct: number
          default_admin_active: boolean
          driver_pct: number
          hospital_pct: number
          hospital_registration_fee: number
          id: boolean
          min_withdrawal: number
          platform_pct: number
          provider_pct: number
          referral_pct: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          advance_pct?: number
          default_admin_active?: boolean
          driver_pct?: number
          hospital_pct?: number
          hospital_registration_fee?: number
          id?: boolean
          min_withdrawal?: number
          platform_pct?: number
          provider_pct?: number
          referral_pct?: number
          updated_at?: string
        }
        Update: {
          advance_pct?: number
          default_admin_active?: boolean
          driver_pct?: number
          hospital_pct?: number
          hospital_registration_fee?: number
          id?: boolean
          min_withdrawal?: number
          platform_pct?: number
          provider_pct?: number
          referral_pct?: number
          updated_at?: string
        }
        Relationships: []
      }
      pricing_categories: {
        Row: {
          base_fare: number
          category: Database["public"]["Enums"]["ambulance_category"]
          description: string
          emergency_charge: number
          is_active: boolean
          label: string
          minimum_fare: number
          night_charge_pct: number
          per_km_fare: number
          sort_order: number
          updated_at: string
          waiting_charge_per_min: number
        }
        ComputedFields: never
        Insert: {
          base_fare: number
          category: Database["public"]["Enums"]["ambulance_category"]
          description?: string
          emergency_charge?: number
          is_active?: boolean
          label: string
          minimum_fare: number
          night_charge_pct?: number
          per_km_fare: number
          sort_order?: number
          updated_at?: string
          waiting_charge_per_min?: number
        }
        Update: {
          base_fare?: number
          category?: Database["public"]["Enums"]["ambulance_category"]
          description?: string
          emergency_charge?: number
          is_active?: boolean
          label?: string
          minimum_fare?: number
          night_charge_pct?: number
          per_km_fare?: number
          sort_order?: number
          updated_at?: string
          waiting_charge_per_min?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          email: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          full_name: string
          id: string
          phone: string | null
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name?: string
          id: string
          phone?: string | null
          state?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          state?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      promotions: {
        Row: {
          code: string
          created_at: string
          description: string
          discount_type: string
          id: string
          is_active: boolean
          max_discount: number | null
          usage_limit: number | null
          used_count: number
          valid_from: string
          valid_to: string | null
          value: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          description?: string
          discount_type: string
          id?: string
          is_active?: boolean
          max_discount?: number | null
          usage_limit?: number | null
          used_count?: number
          valid_from?: string
          valid_to?: string | null
          value: number
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          discount_type?: string
          id?: string
          is_active?: boolean
          max_discount?: number | null
          usage_limit?: number | null
          used_count?: number
          valid_from?: string
          valid_to?: string | null
          value?: number
        }
        Relationships: []
      }
      referral_partners: {
        Row: {
          created_at: string
          id: string
          organisation: string | null
          referral_code: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          organisation?: string | null
          referral_code?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          organisation?: string | null
          referral_code?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_partners_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_records: {
        Row: {
          created_at: string
          id: string
          referral_code: string
          referred_name: string
          referred_role: Database["public"]["Enums"]["app_role"]
          referred_user_id: string
          referrer_type: string
          referrer_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          referral_code: string
          referred_name?: string
          referred_role: Database["public"]["Enums"]["app_role"]
          referred_user_id: string
          referrer_type: string
          referrer_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          referral_code?: string
          referred_name?: string
          referred_role?: Database["public"]["Enums"]["app_role"]
          referred_user_id?: string
          referrer_type?: string
          referrer_user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_records_referred_user_id_fkey"
            columns: ["referred_user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "referral_records_referrer_user_id_fkey"
            columns: ["referrer_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: string
          payment_id: string
          processed_at: string | null
          processed_by: string | null
          reason: string
          reference: string | null
          requested_by: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: string
          payment_id: string
          processed_at?: string | null
          processed_by?: string | null
          reason: string
          reference?: string | null
          requested_by?: string | null
          status?: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: string
          payment_id?: string
          processed_at?: string | null
          processed_by?: string | null
          reason?: string
          reference?: string | null
          requested_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string
          comment: string
          created_at: string
          hospital_id: string | null
          id: string
          patient_id: string
          patient_name: string
          provider_id: string | null
          rating: number
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          comment?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          patient_id: string
          patient_name: string
          provider_id?: string | null
          rating: number
        }
        Update: {
          booking_id?: string
          comment?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          patient_id?: string
          patient_name?: string
          provider_id?: string | null
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ambulance_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_addresses: {
        Row: {
          address: string
          created_at: string
          id: string
          label: string
          latitude: number | null
          longitude: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          id?: string
          label: string
          latitude?: number | null
          longitude?: number | null
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          label?: string
          latitude?: number | null
          longitude?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_addresses_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_requests: {
        Row: {
          admin_reply: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          phone: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_reply?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_reply?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          phone?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          balance_after: number
          booking_id: string | null
          category: string
          created_at: string
          created_by: string | null
          description: string
          id: string
          txn_number: string
          type: string
          wallet_id: string
          withdrawal_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          balance_after: number
          booking_id?: string | null
          category: string
          created_at?: string
          created_by?: string | null
          description: string
          id?: string
          txn_number?: string
          type: string
          wallet_id: string
          withdrawal_id?: string | null
        }
        Update: {
          amount?: number
          balance_after?: number
          booking_id?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          id?: string
          txn_number?: string
          type?: string
          wallet_id?: string
          withdrawal_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_transactions_withdrawal_id_fkey"
            columns: ["withdrawal_id"]
            isOneToOne: false
            referencedRelation: "withdrawals"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          owner_id: string
          owner_type: Database["public"]["Enums"]["wallet_owner_type"]
          pending_balance: number
          total_earned: number
          total_withdrawn: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          owner_id: string
          owner_type: Database["public"]["Enums"]["wallet_owner_type"]
          pending_balance?: number
          total_earned?: number
          total_withdrawn?: number
          updated_at?: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          owner_id?: string
          owner_type?: Database["public"]["Enums"]["wallet_owner_type"]
          pending_balance?: number
          total_earned?: number
          total_withdrawn?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawals: {
        Row: {
          admin_note: string | null
          amount: number
          bank_snapshot: NonNullable<Json>
          created_at: string
          id: string
          owner_id: string
          payout_reference: string | null
          processed_at: string | null
          processed_by: string | null
          status: string
          wallet_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          bank_snapshot: NonNullable<Json>
          created_at?: string
          id?: string
          owner_id: string
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          wallet_id: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          bank_snapshot?: NonNullable<Json>
          created_at?: string
          id?: string
          owner_id?: string
          payout_reference?: string | null
          processed_at?: string | null
          processed_by?: string | null
          status?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawals_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "withdrawals_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_booking: {
        Args: { p_booking: string; p_driver?: string }
        Returns: undefined
      }
      admin_create_refund: {
        Args: { p_amount: number; p_payment: string; p_reason: string }
        Returns: string
      }
      admin_dashboard_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_process_refund: {
        Args: {
          p_action: string
          p_note?: string
          p_reference?: string
          p_refund: string
        }
        Returns: undefined
      }
      admin_process_withdrawal: {
        Args: {
          p_action: string
          p_note?: string
          p_reference?: string
          p_withdrawal: string
        }
        Returns: undefined
      }
      admin_record_registration_payment: {
        Args: { p_hospital: string; p_reference: string }
        Returns: undefined
      }
      admin_revenue_series: {
        Args: { p_days?: number }
        Returns: {
          booking_revenue: number
          bookings: number
          cancelled: number
          completed: number
          day: string
          platform_commission: number
          registration_revenue: number
        }[]
      }
      admin_send_notification: {
        Args: { p_body: string; p_role: string; p_title: string }
        Returns: number
      }
      admin_set_status: {
        Args: {
          p_entity: string
          p_id: string
          p_reason?: string
          p_status: string
        }
        Returns: undefined
      }
      admin_wallet_adjustment: {
        Args: {
          p_amount: number
          p_category: string
          p_description: string
          p_type: string
          p_wallet: string
        }
        Returns: undefined
      }
      assign_driver: {
        Args: { p_ambulance: string; p_driver: string }
        Returns: undefined
      }
      cancel_booking: {
        Args: { p_booking: string; p_reason: string }
        Returns: undefined
      }
      confirm_payment: {
        Args: { p_gateway_payment_id: string; p_payment: string }
        Returns: boolean
      }
      create_booking: { Args: { p: Json }; Returns: string }
      default_admin_password_changed: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      ensure_wallet: {
        Args: {
          p_owner: string
          p_type: Database["public"]["Enums"]["wallet_owner_type"]
        }
        Returns: string
      }
      gen_code: { Args: { p_len: number; p_prefix: string }; Returns: string }
      get_public_config: { Args: Record<PropertyKey, never>; Returns: Json }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      haversine_km: {
        Args: { lat1: number; lat2: number; lng1: number; lng2: number }
        Returns: number
      }
      hospital_respond_booking: {
        Args: { p_accept: boolean; p_booking: string }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      log_audit: {
        Args: {
          p_action: string
          p_details: Json
          p_entity: string
          p_id: string
        }
        Returns: undefined
      }
      my_assigned_ambulance_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      my_driver_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_hospital_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      my_provider_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      notify: {
        Args: {
          p_body: string
          p_link: string
          p_title: string
          p_type: string
          p_user: string
        }
        Returns: undefined
      }
      notify_admins: {
        Args: { p_body: string; p_link: string; p_title: string }
        Returns: undefined
      }
      payment_effects: { Args: { p_payment: string }; Returns: undefined }
      provider_add_driver: {
        Args: {
          p_email: string
          p_full_name: string
          p_license_expiry: string
          p_license_number: string
          p_phone: string
        }
        Returns: string
      }
      provider_remove_driver: { Args: { p_driver: string }; Returns: undefined }
      quote_fare: {
        Args: {
          p_at?: string
          p_category: Database["public"]["Enums"]["ambulance_category"]
          p_distance_km: number
          p_is_emergency: boolean
          p_promo: string
          p_service_ids: string[]
          p_waiting_min?: number
        }
        Returns: Json
      }
      record_cash_payment: { Args: { p_booking: string }; Returns: undefined }
      referral_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      request_withdrawal: {
        Args: { p_amount: number; p_wallet: string }
        Returns: string
      }
      search_ambulances: {
        Args: {
          p_category?: Database["public"]["Enums"]["ambulance_category"]
          p_city?: string
          p_lat?: number
          p_lng?: number
        }
        Returns: {
          ambulance_id: string
          category: Database["public"]["Enums"]["ambulance_category"]
          city: string
          distance_km: number
          driver_name: string
          eta_minutes: number
          model: string
          provider_name: string
          rating: number
        }[]
      }
      settle_booking: { Args: { p_booking: string }; Returns: undefined }
      submit_review: {
        Args: { p_booking: string; p_comment: string; p_rating: number }
        Returns: undefined
      }
      update_booking_status: {
        Args: {
          p_actual_km?: number
          p_booking: string
          p_status: Database["public"]["Enums"]["booking_status"]
          p_waiting_min?: number
        }
        Returns: undefined
      }
      update_driver_location: {
        Args: { p_lat: number; p_lng: number }
        Returns: undefined
      }
      wallet_post: {
        Args: {
          p_amount: number
          p_booking: string
          p_category: string
          p_desc: string
          p_type: string
          p_wallet: string
          p_withdrawal: string
        }
        Returns: undefined
      }
    }
    Enums: {
      ambulance_category:
        | "basic"
        | "bls"
        | "als"
        | "icu"
        | "neonatal"
        | "cardiac"
      app_role:
        | "super_admin"
        | "hospital"
        | "provider"
        | "driver"
        | "patient"
        | "referral"
      approval_status:
        | "pending_payment"
        | "pending_approval"
        | "approved"
        | "rejected"
        | "suspended"
      booking_status:
        | "requested"
        | "driver_assigned"
        | "driver_reached"
        | "patient_picked_up"
        | "reached_hospital"
        | "completed"
        | "cancelled"
      verify_status: "pending" | "verified" | "rejected" | "suspended"
      wallet_owner_type: "hospital" | "provider" | "driver" | "referral"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      ambulance_category: ["basic", "bls", "als", "icu", "neonatal", "cardiac"],
      app_role: [
        "super_admin",
        "hospital",
        "provider",
        "driver",
        "patient",
        "referral",
      ],
      approval_status: [
        "pending_payment",
        "pending_approval",
        "approved",
        "rejected",
        "suspended",
      ],
      booking_status: [
        "requested",
        "driver_assigned",
        "driver_reached",
        "patient_picked_up",
        "reached_hospital",
        "completed",
        "cancelled",
      ],
      verify_status: ["pending", "verified", "rejected", "suspended"],
      wallet_owner_type: ["hospital", "provider", "driver", "referral"],
    },
  },
} as const
