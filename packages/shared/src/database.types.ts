export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: { extensions?: Json; operationName?: string; query?: string; variables?: Json };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          id: string;
          requested_at: string;
          resolved_at: string | null;
          resolved_by: string | null;
          status: Database["public"]["Enums"]["account_deletion_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          requested_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["account_deletion_status"];
          user_id: string;
        };
        Update: {
          id?: string;
          requested_at?: string;
          resolved_at?: string | null;
          resolved_by?: string | null;
          status?: Database["public"]["Enums"]["account_deletion_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "account_deletion_requests_resolved_by_fkey";
            columns: ["resolved_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "account_deletion_requests_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      active_ingredients: {
        Row: {
          atc_code: string | null;
          description: string | null;
          id: string;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          atc_code?: string | null;
          description?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          atc_code?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      appointments: {
        Row: {
          appointment_date: string;
          booked_by: string | null;
          booking_code: string;
          called_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          created_at: string;
          doctor_id: string;
          id: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
          symptoms_note: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          appointment_date: string;
          booked_by?: string | null;
          booking_code: string;
          called_at?: string | null;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          checked_in_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          doctor_id: string;
          id?: string;
          profile_id: string;
          queue_number?: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status?: Database["public"]["Enums"]["appointment_status"];
          symptoms_note?: string | null;
          updated_at?: string;
        };
        Update: {
          appointment_date?: string;
          booked_by?: string | null;
          booking_code?: string;
          called_at?: string | null;
          cancel_reason?: string | null;
          cancelled_at?: string | null;
          cancelled_by?: string | null;
          checked_in_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          doctor_id?: string;
          id?: string;
          profile_id?: string;
          queue_number?: number | null;
          slot_end_time?: string;
          slot_start_time?: string;
          status?: Database["public"]["Enums"]["appointment_status"];
          symptoms_note?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appointments_booked_by_fkey";
            columns: ["booked_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_cancelled_by_fkey";
            columns: ["cancelled_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: Database["public"]["Enums"]["audit_action"];
          actor_role: string | null;
          actor_user_id: string | null;
          entity: string;
          entity_id: string | null;
          id: number;
          metadata: NonNullable<Json>;
          occurred_at: string;
          profile_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          action: Database["public"]["Enums"]["audit_action"];
          actor_role?: string | null;
          actor_user_id?: string | null;
          entity: string;
          entity_id?: string | null;
          id?: never;
          metadata?: NonNullable<Json>;
          occurred_at?: string;
          profile_id?: string | null;
        };
        Update: {
          action?: Database["public"]["Enums"]["audit_action"];
          actor_role?: string | null;
          actor_user_id?: string | null;
          entity?: string;
          entity_id?: string | null;
          id?: never;
          metadata?: NonNullable<Json>;
          occurred_at?: string;
          profile_id?: string | null;
        };
        Relationships: [];
      };
      doctor_schedule_exceptions: {
        Row: {
          created_at: string;
          created_by: string | null;
          doctor_id: string;
          end_time: string | null;
          exception_date: string;
          id: string;
          reason: string;
          start_time: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          doctor_id: string;
          end_time?: string | null;
          exception_date: string;
          id?: string;
          reason: string;
          start_time?: string | null;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          doctor_id?: string;
          end_time?: string | null;
          exception_date?: string;
          id?: string;
          reason?: string;
          start_time?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "doctor_schedule_exceptions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "doctor_schedule_exceptions_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "doctor_schedule_exceptions_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors_directory";
            referencedColumns: ["id"];
          },
        ];
      };
      doctor_schedules: {
        Row: {
          day_of_week: number;
          doctor_id: string;
          end_time: string;
          id: string;
          is_active: boolean;
          max_patients_per_slot: number;
          slot_duration_minutes: number;
          start_time: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          day_of_week: number;
          doctor_id: string;
          end_time: string;
          id?: string;
          is_active?: boolean;
          max_patients_per_slot: number;
          slot_duration_minutes: number;
          start_time: string;
          updated_at?: string;
        };
        Update: {
          day_of_week?: number;
          doctor_id?: string;
          end_time?: string;
          id?: string;
          is_active?: boolean;
          max_patients_per_slot?: number;
          slot_duration_minutes?: number;
          start_time?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "doctor_schedules_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "doctor_schedules_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors_directory";
            referencedColumns: ["id"];
          },
        ];
      };
      doctors: {
        Row: {
          bio: string | null;
          consultation_fee: number;
          created_at: string;
          degree: string | null;
          experience_years: number;
          id: string;
          is_active: boolean;
          license_number: string | null;
          room_number: string | null;
          specialty_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bio?: string | null;
          consultation_fee?: number;
          created_at?: string;
          degree?: string | null;
          experience_years?: number;
          id?: string;
          is_active?: boolean;
          license_number?: string | null;
          room_number?: string | null;
          specialty_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          bio?: string | null;
          consultation_fee?: number;
          created_at?: string;
          degree?: string | null;
          experience_years?: number;
          id?: string;
          is_active?: boolean;
          license_number?: string | null;
          room_number?: string | null;
          specialty_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "doctors_specialty_id_fkey";
            columns: ["specialty_id"];
            isOneToOne: false;
            referencedRelation: "specialties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "doctors_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      family_profiles: {
        Row: {
          created_at: string;
          created_by: string | null;
          date_of_birth: string;
          deleted_at: string | null;
          full_name: string;
          gender: Database["public"]["Enums"]["gender"];
          id: string;
          insurance_number: string | null;
          owner_user_id: string | null;
          phone: string | null;
          relationship: Database["public"]["Enums"]["relationship"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          date_of_birth: string;
          deleted_at?: string | null;
          full_name: string;
          gender: Database["public"]["Enums"]["gender"];
          id?: string;
          insurance_number?: string | null;
          owner_user_id?: string | null;
          phone?: string | null;
          relationship: Database["public"]["Enums"]["relationship"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          date_of_birth?: string;
          deleted_at?: string | null;
          full_name?: string;
          gender?: Database["public"]["Enums"]["gender"];
          id?: string;
          insurance_number?: string | null;
          owner_user_id?: string | null;
          phone?: string | null;
          relationship?: Database["public"]["Enums"]["relationship"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "family_profiles_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "family_profiles_owner_user_id_fkey";
            columns: ["owner_user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      icd10_codes: {
        Row: {
          allow_primary_diagnosis: boolean;
          chapter: string | null;
          code: string;
          is_active: boolean;
          name_en: string | null;
          name_vi: string;
        };
        ComputedFields: never;
        Insert: {
          allow_primary_diagnosis?: boolean;
          chapter?: string | null;
          code: string;
          is_active?: boolean;
          name_en?: string | null;
          name_vi: string;
        };
        Update: {
          allow_primary_diagnosis?: boolean;
          chapter?: string | null;
          code?: string;
          is_active?: boolean;
          name_en?: string | null;
          name_vi?: string;
        };
        Relationships: [];
      };
      notification_outbox: {
        Row: {
          attempts: number;
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          last_error: string | null;
          payload: NonNullable<Json>;
          profile_id: string | null;
          sent_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          attempts?: number;
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          last_error?: string | null;
          payload: NonNullable<Json>;
          profile_id?: string | null;
          sent_at?: string | null;
        };
        Update: {
          attempts?: number;
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["notification_kind"];
          last_error?: string | null;
          payload?: NonNullable<Json>;
          profile_id?: string | null;
          sent_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "notification_outbox_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_allergies: {
        Row: {
          allergen_text: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          ingredient_id: string | null;
          profile_id: string;
          reaction: string | null;
          recorded_by: string;
          severity: Database["public"]["Enums"]["allergy_severity"] | null;
          source: Database["public"]["Enums"]["record_source"];
        };
        ComputedFields: never;
        Insert: {
          allergen_text: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          ingredient_id?: string | null;
          profile_id: string;
          reaction?: string | null;
          recorded_by: string;
          severity?: Database["public"]["Enums"]["allergy_severity"] | null;
          source: Database["public"]["Enums"]["record_source"];
        };
        Update: {
          allergen_text?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          ingredient_id?: string | null;
          profile_id?: string;
          reaction?: string | null;
          recorded_by?: string;
          severity?: Database["public"]["Enums"]["allergy_severity"] | null;
          source?: Database["public"]["Enums"]["record_source"];
        };
        Relationships: [
          {
            foreignKeyName: "profile_allergies_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "active_ingredients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_allergies_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_allergies_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_conditions: {
        Row: {
          condition_text: string;
          created_at: string;
          deleted_at: string | null;
          icd10_code: string | null;
          id: string;
          onset_date: string | null;
          profile_id: string;
          recorded_by: string;
          source: Database["public"]["Enums"]["record_source"];
        };
        ComputedFields: never;
        Insert: {
          condition_text: string;
          created_at?: string;
          deleted_at?: string | null;
          icd10_code?: string | null;
          id?: string;
          onset_date?: string | null;
          profile_id: string;
          recorded_by: string;
          source: Database["public"]["Enums"]["record_source"];
        };
        Update: {
          condition_text?: string;
          created_at?: string;
          deleted_at?: string | null;
          icd10_code?: string | null;
          id?: string;
          onset_date?: string | null;
          profile_id?: string;
          recorded_by?: string;
          source?: Database["public"]["Enums"]["record_source"];
        };
        Relationships: [
          {
            foreignKeyName: "profile_conditions_icd10_code_fkey";
            columns: ["icd10_code"];
            isOneToOne: false;
            referencedRelation: "icd10_codes";
            referencedColumns: ["code"];
          },
          {
            foreignKeyName: "profile_conditions_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_conditions_recorded_by_fkey";
            columns: ["recorded_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_devices: {
        Row: {
          device_name: string | null;
          expo_push_token: string;
          id: string;
          is_active: boolean;
          platform: Database["public"]["Enums"]["device_platform"];
          profile_id: string;
          registered_by: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          device_name?: string | null;
          expo_push_token: string;
          id?: string;
          is_active?: boolean;
          platform: Database["public"]["Enums"]["device_platform"];
          profile_id: string;
          registered_by: string;
          updated_at?: string;
        };
        Update: {
          device_name?: string | null;
          expo_push_token?: string;
          id?: string;
          is_active?: boolean;
          platform?: Database["public"]["Enums"]["device_platform"];
          profile_id?: string;
          registered_by?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_devices_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_devices_registered_by_fkey";
            columns: ["registered_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_health_info: {
        Row: {
          blood_type: Database["public"]["Enums"]["blood_type"];
          height_cm: number | null;
          profile_id: string;
          updated_at: string;
          updated_by: string | null;
          weight_kg: number | null;
        };
        ComputedFields: never;
        Insert: {
          blood_type?: Database["public"]["Enums"]["blood_type"];
          height_cm?: number | null;
          profile_id: string;
          updated_at?: string;
          updated_by?: string | null;
          weight_kg?: number | null;
        };
        Update: {
          blood_type?: Database["public"]["Enums"]["blood_type"];
          height_cm?: number | null;
          profile_id?: string;
          updated_at?: string;
          updated_by?: string | null;
          weight_kg?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "profile_health_info_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_health_info_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_members: {
        Row: {
          accepted_at: string | null;
          id: string;
          invited_at: string | null;
          invited_by: string | null;
          profile_id: string;
          revoked_at: string | null;
          status: Database["public"]["Enums"]["member_status"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          id?: string;
          invited_at?: string | null;
          invited_by?: string | null;
          profile_id: string;
          revoked_at?: string | null;
          status: Database["public"]["Enums"]["member_status"];
          user_id: string;
        };
        Update: {
          accepted_at?: string | null;
          id?: string;
          invited_at?: string | null;
          invited_by?: string | null;
          profile_id?: string;
          revoked_at?: string | null;
          status?: Database["public"]["Enums"]["member_status"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profile_members_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_members_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      profile_share_links: {
        Row: {
          created_at: string;
          created_by: string;
          expires_at: string;
          id: string;
          last_viewed_at: string | null;
          profile_id: string;
          revoked_at: string | null;
          token_hash: string;
          view_count: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          expires_at: string;
          id?: string;
          last_viewed_at?: string | null;
          profile_id: string;
          revoked_at?: string | null;
          token_hash: string;
          view_count?: number;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          expires_at?: string;
          id?: string;
          last_viewed_at?: string | null;
          profile_id?: string;
          revoked_at?: string | null;
          token_hash?: string;
          view_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "profile_share_links_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profile_share_links_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      specialties: {
        Row: {
          code: string;
          description: string | null;
          id: string;
          is_active: boolean;
          name: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
        };
        Update: {
          code?: string;
          description?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
        };
        Relationships: [];
      };
      staff_invitations: {
        Row: {
          consumed_at: string | null;
          consumed_user_id: string | null;
          created_at: string;
          email: string;
          expires_at: string;
          full_name: string;
          id: string;
          invited_by: string | null;
          role: Database["public"]["Enums"]["app_role"];
        };
        ComputedFields: never;
        Insert: {
          consumed_at?: string | null;
          consumed_user_id?: string | null;
          created_at?: string;
          email: string;
          expires_at?: string;
          full_name: string;
          id?: string;
          invited_by?: string | null;
          role: Database["public"]["Enums"]["app_role"];
        };
        Update: {
          consumed_at?: string | null;
          consumed_user_id?: string | null;
          created_at?: string;
          email?: string;
          expires_at?: string;
          full_name?: string;
          id?: string;
          invited_by?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Relationships: [
          {
            foreignKeyName: "staff_invitations_consumed_user_id_fkey";
            columns: ["consumed_user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "staff_invitations_invited_by_fkey";
            columns: ["invited_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      user_consents: {
        Row: {
          consented_at: string;
          id: string;
          policy_version: string;
          profile_id: string | null;
          purpose: Database["public"]["Enums"]["consent_purpose"];
          user_id: string;
          withdrawn_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          consented_at?: string;
          id?: string;
          policy_version: string;
          profile_id?: string | null;
          purpose: Database["public"]["Enums"]["consent_purpose"];
          user_id: string;
          withdrawn_at?: string | null;
        };
        Update: {
          consented_at?: string;
          id?: string;
          policy_version?: string;
          profile_id?: string | null;
          purpose?: Database["public"]["Enums"]["consent_purpose"];
          user_id?: string;
          withdrawn_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "user_consents_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "user_consents_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
      users: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          email: string;
          full_name: string;
          id: string;
          is_active: boolean;
          phone: string | null;
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          email: string;
          full_name: string;
          id: string;
          is_active?: boolean;
          phone?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          email?: string;
          full_name?: string;
          id?: string;
          is_active?: boolean;
          phone?: string | null;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      appointments_for_reception: {
        Row: {
          appointment_date: string;
          booked_by: string | null;
          booking_code: string;
          called_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          created_at: string;
          doctor_full_name: string;
          doctor_id: string;
          id: string;
          profile_full_name: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "appointments_booked_by_fkey";
            columns: ["booked_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_cancelled_by_fkey";
            columns: ["cancelled_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointments_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      doctors_directory: {
        Row: {
          bio: string | null;
          consultation_fee: number;
          degree: string | null;
          experience_years: number;
          full_name: string;
          id: string;
          is_active: boolean;
          room_number: string | null;
          specialty_code: string;
          specialty_id: string;
          specialty_name: string;
          user_id: string;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "doctors_specialty_id_fkey";
            columns: ["specialty_id"];
            isOneToOne: false;
            referencedRelation: "specialties";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "doctors_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      add_schedule_exception: {
        Args: {
          p_cancel_confirmed?: boolean;
          p_doctor_id: string;
          p_end_time?: string;
          p_exception_date: string;
          p_reason: string;
          p_start_time?: string;
        };
        Returns: string;
      };
      book_appointment: {
        Args: {
          p_date: string;
          p_doctor_id: string;
          p_profile_id: string;
          p_slot_start: string;
          p_symptoms_note?: string;
        };
        Returns: string;
      };
      call_patient: {
        Args: { p_id: string };
        Returns: {
          appointment_date: string;
          booked_by: string | null;
          booking_code: string;
          called_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          created_at: string;
          doctor_id: string;
          id: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
          symptoms_note: string | null;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "appointments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cancel_account_deletion: { Args: Record<PropertyKey, never>; Returns: undefined };
      cancel_appointment: {
        Args: { p_id: string; p_reason: string };
        Returns: {
          appointment_date: string;
          booked_by: string | null;
          booking_code: string;
          called_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          created_at: string;
          doctor_id: string;
          id: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
          symptoms_note: string | null;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "appointments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      check_in: {
        Args: { p_booking_code: string };
        Returns: {
          appointment_date: string;
          booked_by: string | null;
          booking_code: string;
          called_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          created_at: string;
          doctor_id: string;
          id: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
          symptoms_note: string | null;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "appointments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      complete_account_deletion: { Args: { p_request_id: string }; Returns: undefined };
      complete_appointment: {
        Args: { p_id: string };
        Returns: {
          appointment_date: string;
          booked_by: string | null;
          booking_code: string;
          called_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          created_at: string;
          doctor_id: string;
          id: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
          symptoms_note: string | null;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "appointments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      create_share_link: {
        Args: { p_duration_minutes: number; p_profile_id: string };
        Returns: {
          expires_at: string;
          id: string;
          token: string;
        }[];
      };
      custom_access_token_hook: { Args: { event: Json }; Returns: Json };
      delete_profile_allergy: { Args: { p_id: string }; Returns: undefined };
      delete_profile_condition: { Args: { p_id: string }; Returns: undefined };
      delete_schedule_exception: { Args: { p_id: string }; Returns: undefined };
      get_available_slots: {
        Args: { p_doctor_id: string; p_from: string; p_to: string };
        Returns: {
          remaining: number;
          slot_date: string;
          slot_end: string;
          slot_start: string;
        }[];
      };
      get_profile_health: { Args: { p_profile_id: string }; Returns: Json };
      invite_profile_member: { Args: { p_email: string; p_profile_id: string }; Returns: string };
      invite_staff: {
        Args: {
          p_email: string;
          p_full_name: string;
          p_role: Database["public"]["Enums"]["app_role"];
        };
        Returns: string;
      };
      list_my_invitations: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          invited_at: string;
          owner_full_name: string;
          profile_full_name: string;
        }[];
      };
      list_profile_members: {
        Args: { p_profile_id: string };
        Returns: {
          accepted_at: string;
          email: string;
          full_name: string;
          id: string;
          invited_at: string;
          status: Database["public"]["Enums"]["member_status"];
        }[];
      };
      mark_no_shows: { Args: Record<PropertyKey, never>; Returns: undefined };
      request_account_deletion: { Args: Record<PropertyKey, never>; Returns: string };
      respond_profile_invitation: {
        Args: { p_accept: boolean; p_member_id: string };
        Returns: Database["public"]["Enums"]["member_status"];
      };
      revoke_profile_member: { Args: { p_member_id: string }; Returns: undefined };
      revoke_share_link: { Args: { p_link_id: string }; Returns: undefined };
      revoke_staff_invitation: { Args: { p_id: string }; Returns: undefined };
      save_doctor_schedule: {
        Args: {
          p_day_of_week: number;
          p_doctor_id: string;
          p_end_time: string;
          p_id?: string;
          p_max_patients_per_slot: number;
          p_slot_duration_minutes: number;
          p_start_time: string;
        };
        Returns: string;
      };
      save_profile_allergy: {
        Args: {
          p_allergen_text?: string;
          p_id?: string;
          p_ingredient_id?: string;
          p_profile_id: string;
          p_reaction?: string;
          p_severity?: Database["public"]["Enums"]["allergy_severity"];
        };
        Returns: string;
      };
      save_profile_condition: {
        Args: {
          p_condition_text?: string;
          p_icd10_code?: string;
          p_id?: string;
          p_onset_date?: string;
          p_profile_id: string;
        };
        Returns: string;
      };
      save_profile_health_info: {
        Args: {
          p_blood_type: Database["public"]["Enums"]["blood_type"];
          p_height_cm?: number;
          p_profile_id: string;
          p_weight_kg?: number;
        };
        Returns: undefined;
      };
      search_icd10_codes: {
        Args: { p_limit?: number; p_query: string };
        Returns: {
          allow_primary_diagnosis: boolean;
          code: string;
          name_vi: string;
        }[];
      };
      send_to_testing: {
        Args: { p_id: string };
        Returns: {
          appointment_date: string;
          booked_by: string | null;
          booking_code: string;
          called_at: string | null;
          cancel_reason: string | null;
          cancelled_at: string | null;
          cancelled_by: string | null;
          checked_in_at: string | null;
          completed_at: string | null;
          created_at: string;
          doctor_id: string;
          id: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
          symptoms_note: string | null;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "appointments";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      soft_delete_profile: { Args: { p_profile_id: string }; Returns: undefined };
      view_shared_profile: { Args: { p_ip_hash: string; p_token_hash: string }; Returns: Json };
      withdraw_consent: { Args: { p_consent_id: string }; Returns: undefined };
    };
    Enums: {
      account_deletion_status: "PENDING" | "CANCELLED" | "COMPLETED";
      allergy_severity: "MILD" | "MODERATE" | "SEVERE";
      app_role: "patient" | "receptionist" | "doctor" | "admin";
      appointment_status:
        | "PENDING"
        | "CONFIRMED"
        | "CHECKED_IN"
        | "IN_CONSULTATION"
        | "TESTING"
        | "COMPLETED"
        | "CANCELLED"
        | "NO_SHOW";
      audit_action:
        | "READ"
        | "CREATE"
        | "UPDATE"
        | "DELETE"
        | "SIGN"
        | "STATUS_CHANGE"
        | "SHARE_CREATE"
        | "SHARE_VIEW"
        | "SHARE_REVOKE"
        | "MEMBER_CHANGE"
        | "EXPORT"
        | "AI_REQUEST";
      blood_type:
        | "A_POS"
        | "A_NEG"
        | "B_POS"
        | "B_NEG"
        | "AB_POS"
        | "AB_NEG"
        | "O_POS"
        | "O_NEG"
        | "UNKNOWN";
      consent_purpose: "HEALTH_DATA_PROCESSING" | "AI_PROCESSING";
      device_platform: "ANDROID" | "IOS";
      gender: "MALE" | "FEMALE" | "OTHER";
      member_status: "INVITED" | "ACTIVE" | "REVOKED" | "DECLINED";
      notification_kind: "APPOINTMENT_STATUS" | "APPOINTMENT_CANCELLED_BY_CLINIC" | "QUEUE_CALLED";
      record_source: "SELF_REPORTED" | "DOCTOR";
      relationship: "self" | "child" | "parent" | "spouse" | "other";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      account_deletion_status: ["PENDING", "CANCELLED", "COMPLETED"],
      allergy_severity: ["MILD", "MODERATE", "SEVERE"],
      app_role: ["patient", "receptionist", "doctor", "admin"],
      appointment_status: [
        "PENDING",
        "CONFIRMED",
        "CHECKED_IN",
        "IN_CONSULTATION",
        "TESTING",
        "COMPLETED",
        "CANCELLED",
        "NO_SHOW",
      ],
      audit_action: [
        "READ",
        "CREATE",
        "UPDATE",
        "DELETE",
        "SIGN",
        "STATUS_CHANGE",
        "SHARE_CREATE",
        "SHARE_VIEW",
        "SHARE_REVOKE",
        "MEMBER_CHANGE",
        "EXPORT",
        "AI_REQUEST",
      ],
      blood_type: [
        "A_POS",
        "A_NEG",
        "B_POS",
        "B_NEG",
        "AB_POS",
        "AB_NEG",
        "O_POS",
        "O_NEG",
        "UNKNOWN",
      ],
      consent_purpose: ["HEALTH_DATA_PROCESSING", "AI_PROCESSING"],
      device_platform: ["ANDROID", "IOS"],
      gender: ["MALE", "FEMALE", "OTHER"],
      member_status: ["INVITED", "ACTIVE", "REVOKED", "DECLINED"],
      notification_kind: ["APPOINTMENT_STATUS", "APPOINTMENT_CANCELLED_BY_CLINIC", "QUEUE_CALLED"],
      record_source: ["SELF_REPORTED", "DOCTOR"],
      relationship: ["self", "child", "parent", "spouse", "other"],
    },
  },
} as const;
