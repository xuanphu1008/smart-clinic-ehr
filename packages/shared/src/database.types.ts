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
      drug_condition_rules: {
        Row: {
          atc_prefix: string | null;
          icd10_prefix: string;
          id: string;
          ingredient_id: string | null;
          note: string;
          severity: Database["public"]["Enums"]["warning_severity"];
          source: string;
        };
        ComputedFields: never;
        Insert: {
          atc_prefix?: string | null;
          icd10_prefix: string;
          id?: string;
          ingredient_id?: string | null;
          note: string;
          severity: Database["public"]["Enums"]["warning_severity"];
          source: string;
        };
        Update: {
          atc_prefix?: string | null;
          icd10_prefix?: string;
          id?: string;
          ingredient_id?: string | null;
          note?: string;
          severity?: Database["public"]["Enums"]["warning_severity"];
          source?: string;
        };
        Relationships: [
          {
            foreignKeyName: "drug_condition_rules_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "active_ingredients";
            referencedColumns: ["id"];
          },
        ];
      };
      drug_ingredients: {
        Row: {
          drug_id: string;
          ingredient_id: string;
          strength_amount: string;
        };
        ComputedFields: never;
        Insert: {
          drug_id: string;
          ingredient_id: string;
          strength_amount: string;
        };
        Update: {
          drug_id?: string;
          ingredient_id?: string;
          strength_amount?: string;
        };
        Relationships: [
          {
            foreignKeyName: "drug_ingredients_drug_id_fkey";
            columns: ["drug_id"];
            isOneToOne: false;
            referencedRelation: "drugs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "drug_ingredients_ingredient_id_fkey";
            columns: ["ingredient_id"];
            isOneToOne: false;
            referencedRelation: "active_ingredients";
            referencedColumns: ["id"];
          },
        ];
      };
      drug_interactions: {
        Row: {
          clinical_management: string | null;
          id: string;
          ingredient_a_id: string;
          ingredient_b_id: string;
          mechanism: string | null;
          severity: Database["public"]["Enums"]["warning_severity"];
          source: string;
        };
        ComputedFields: never;
        Insert: {
          clinical_management?: string | null;
          id?: string;
          ingredient_a_id: string;
          ingredient_b_id: string;
          mechanism?: string | null;
          severity: Database["public"]["Enums"]["warning_severity"];
          source: string;
        };
        Update: {
          clinical_management?: string | null;
          id?: string;
          ingredient_a_id?: string;
          ingredient_b_id?: string;
          mechanism?: string | null;
          severity?: Database["public"]["Enums"]["warning_severity"];
          source?: string;
        };
        Relationships: [
          {
            foreignKeyName: "drug_interactions_ingredient_a_id_fkey";
            columns: ["ingredient_a_id"];
            isOneToOne: false;
            referencedRelation: "active_ingredients";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "drug_interactions_ingredient_b_id_fkey";
            columns: ["ingredient_b_id"];
            isOneToOne: false;
            referencedRelation: "active_ingredients";
            referencedColumns: ["id"];
          },
        ];
      };
      drugs: {
        Row: {
          brand_name: string;
          default_usage_instruction: string | null;
          dosage_form: string;
          id: string;
          is_active: boolean;
          registration_number: string | null;
          route: string;
          strength: string;
          unit: string;
        };
        ComputedFields: never;
        Insert: {
          brand_name: string;
          default_usage_instruction?: string | null;
          dosage_form: string;
          id?: string;
          is_active?: boolean;
          registration_number?: string | null;
          route: string;
          strength: string;
          unit: string;
        };
        Update: {
          brand_name?: string;
          default_usage_instruction?: string | null;
          dosage_form?: string;
          id?: string;
          is_active?: boolean;
          registration_number?: string | null;
          route?: string;
          strength?: string;
          unit?: string;
        };
        Relationships: [];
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
          linked_at: string | null;
          original_details: Json | null;
          owner_user_id: string | null;
          phone: string | null;
          relationship: Database["public"]["Enums"]["relationship"];
          replaced_profile_id: string | null;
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
          linked_at?: string | null;
          original_details?: Json | null;
          owner_user_id?: string | null;
          phone?: string | null;
          relationship: Database["public"]["Enums"]["relationship"];
          replaced_profile_id?: string | null;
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
          linked_at?: string | null;
          original_details?: Json | null;
          owner_user_id?: string | null;
          phone?: string | null;
          relationship?: Database["public"]["Enums"]["relationship"];
          replaced_profile_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "family_profiles_replaced_profile_id_fkey";
            columns: ["replaced_profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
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
      lab_orders_and_results: {
        Row: {
          attachment_path: string | null;
          cancelled_reason: string | null;
          created_at: string;
          id: string;
          lab_test_id: string | null;
          medical_record_id: string | null;
          metrics: NonNullable<Json>;
          ocr_metadata: Json | null;
          ordered_by: string | null;
          performed_at: string | null;
          profile_id: string;
          source_files: string[] | null;
          source_type: Database["public"]["Enums"]["lab_source"];
          status: Database["public"]["Enums"]["lab_status"];
          test_name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          attachment_path?: string | null;
          cancelled_reason?: string | null;
          created_at?: string;
          id?: string;
          lab_test_id?: string | null;
          medical_record_id?: string | null;
          metrics?: NonNullable<Json>;
          ocr_metadata?: Json | null;
          ordered_by?: string | null;
          performed_at?: string | null;
          profile_id: string;
          source_files?: string[] | null;
          source_type: Database["public"]["Enums"]["lab_source"];
          status?: Database["public"]["Enums"]["lab_status"];
          test_name: string;
          updated_at?: string;
        };
        Update: {
          attachment_path?: string | null;
          cancelled_reason?: string | null;
          created_at?: string;
          id?: string;
          lab_test_id?: string | null;
          medical_record_id?: string | null;
          metrics?: NonNullable<Json>;
          ocr_metadata?: Json | null;
          ordered_by?: string | null;
          performed_at?: string | null;
          profile_id?: string;
          source_files?: string[] | null;
          source_type?: Database["public"]["Enums"]["lab_source"];
          status?: Database["public"]["Enums"]["lab_status"];
          test_name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lab_orders_and_results_lab_test_id_fkey";
            columns: ["lab_test_id"];
            isOneToOne: false;
            referencedRelation: "lab_test_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lab_orders_and_results_medical_record_id_fkey";
            columns: ["medical_record_id"];
            isOneToOne: false;
            referencedRelation: "medical_records";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lab_orders_and_results_ordered_by_fkey";
            columns: ["ordered_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lab_orders_and_results_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lab_test_catalog: {
        Row: {
          code: string;
          id: string;
          is_active: boolean;
          metrics_template: NonNullable<Json>;
          name: string;
          price: number;
          specimen: string | null;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          id?: string;
          is_active?: boolean;
          metrics_template: NonNullable<Json>;
          name: string;
          price: number;
          specimen?: string | null;
        };
        Update: {
          code?: string;
          id?: string;
          is_active?: boolean;
          metrics_template?: NonNullable<Json>;
          name?: string;
          price?: number;
          specimen?: string | null;
        };
        Relationships: [];
      };
      medical_records: {
        Row: {
          appointment_id: string;
          created_at: string;
          diagnosis_text: string | null;
          doctor_advice: string | null;
          doctor_id: string;
          icd10_code: string | null;
          id: string;
          objective_findings: string | null;
          profile_id: string;
          re_exam_date: string | null;
          secondary_icd10_codes: string[];
          signed_at: string | null;
          subjective_symptoms: string | null;
          updated_at: string;
          vital_signs: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          appointment_id: string;
          created_at?: string;
          diagnosis_text?: string | null;
          doctor_advice?: string | null;
          doctor_id: string;
          icd10_code?: string | null;
          id?: string;
          objective_findings?: string | null;
          profile_id: string;
          re_exam_date?: string | null;
          secondary_icd10_codes?: string[];
          signed_at?: string | null;
          subjective_symptoms?: string | null;
          updated_at?: string;
          vital_signs?: NonNullable<Json>;
        };
        Update: {
          appointment_id?: string;
          created_at?: string;
          diagnosis_text?: string | null;
          doctor_advice?: string | null;
          doctor_id?: string;
          icd10_code?: string | null;
          id?: string;
          objective_findings?: string | null;
          profile_id?: string;
          re_exam_date?: string | null;
          secondary_icd10_codes?: string[];
          signed_at?: string | null;
          subjective_symptoms?: string | null;
          updated_at?: string;
          vital_signs?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "medical_records_appointment_id_fkey";
            columns: ["appointment_id"];
            isOneToOne: true;
            referencedRelation: "appointments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medical_records_appointment_id_fkey";
            columns: ["appointment_id"];
            isOneToOne: true;
            referencedRelation: "appointments_for_reception";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medical_records_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medical_records_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medical_records_icd10_code_fkey";
            columns: ["icd10_code"];
            isOneToOne: false;
            referencedRelation: "icd10_codes";
            referencedColumns: ["code"];
          },
          {
            foreignKeyName: "medical_records_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      medication_logs: {
        Row: {
          confirmed_by: string | null;
          id: string;
          prescription_item_id: string;
          profile_id: string;
          scheduled_at: string;
          status: Database["public"]["Enums"]["medication_status"];
          status_changed_at: string | null;
          taken_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          confirmed_by?: string | null;
          id?: string;
          prescription_item_id: string;
          profile_id: string;
          scheduled_at: string;
          status?: Database["public"]["Enums"]["medication_status"];
          status_changed_at?: string | null;
          taken_at?: string | null;
        };
        Update: {
          confirmed_by?: string | null;
          id?: string;
          prescription_item_id?: string;
          profile_id?: string;
          scheduled_at?: string;
          status?: Database["public"]["Enums"]["medication_status"];
          status_changed_at?: string | null;
          taken_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "medication_logs_confirmed_by_fkey";
            columns: ["confirmed_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medication_logs_prescription_item_id_fkey";
            columns: ["prescription_item_id"];
            isOneToOne: false;
            referencedRelation: "prescription_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "medication_logs_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
        ];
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
      prescription_items: {
        Row: {
          dosage_per_time: string | null;
          dose_quantity: number | null;
          dose_unit: string | null;
          drug_id: string | null;
          drug_name_raw: string;
          duration_days: number | null;
          frequency_per_day: number | null;
          id: string;
          meal_relation: Database["public"]["Enums"]["meal_relation"];
          notes: string | null;
          position: number;
          prescription_id: string;
          time_slots: string[] | null;
          total_quantity: number | null;
        };
        ComputedFields: never;
        Insert: {
          dosage_per_time?: string | null;
          dose_quantity?: number | null;
          dose_unit?: string | null;
          drug_id?: string | null;
          drug_name_raw: string;
          duration_days?: number | null;
          frequency_per_day?: number | null;
          id?: string;
          meal_relation?: Database["public"]["Enums"]["meal_relation"];
          notes?: string | null;
          position: number;
          prescription_id: string;
          time_slots?: string[] | null;
          total_quantity?: number | null;
        };
        Update: {
          dosage_per_time?: string | null;
          dose_quantity?: number | null;
          dose_unit?: string | null;
          drug_id?: string | null;
          drug_name_raw?: string;
          duration_days?: number | null;
          frequency_per_day?: number | null;
          id?: string;
          meal_relation?: Database["public"]["Enums"]["meal_relation"];
          notes?: string | null;
          position?: number;
          prescription_id?: string;
          time_slots?: string[] | null;
          total_quantity?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "prescription_items_drug_id_fkey";
            columns: ["drug_id"];
            isOneToOne: false;
            referencedRelation: "drugs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "prescription_items_prescription_id_fkey";
            columns: ["prescription_id"];
            isOneToOne: false;
            referencedRelation: "prescriptions";
            referencedColumns: ["id"];
          },
        ];
      };
      prescriptions: {
        Row: {
          cancelled_reason: string | null;
          created_at: string;
          created_by: string | null;
          doctor_id: string | null;
          end_date: string | null;
          id: string;
          max_warning_severity: Database["public"]["Enums"]["warning_severity"] | null;
          medical_record_id: string | null;
          ocr_metadata: Json | null;
          override_warning_reason: string | null;
          prescription_code: string | null;
          profile_id: string;
          replaces_prescription_id: string | null;
          safety_check_result: Json | null;
          signed_at: string | null;
          source_files: string[] | null;
          source_type: Database["public"]["Enums"]["prescription_source"];
          start_date: string | null;
          status: Database["public"]["Enums"]["prescription_status"];
          updated_at: string;
          verify_token: string;
        };
        ComputedFields: never;
        Insert: {
          cancelled_reason?: string | null;
          created_at?: string;
          created_by?: string | null;
          doctor_id?: string | null;
          end_date?: string | null;
          id?: string;
          max_warning_severity?: Database["public"]["Enums"]["warning_severity"] | null;
          medical_record_id?: string | null;
          ocr_metadata?: Json | null;
          override_warning_reason?: string | null;
          prescription_code?: string | null;
          profile_id: string;
          replaces_prescription_id?: string | null;
          safety_check_result?: Json | null;
          signed_at?: string | null;
          source_files?: string[] | null;
          source_type: Database["public"]["Enums"]["prescription_source"];
          start_date?: string | null;
          status?: Database["public"]["Enums"]["prescription_status"];
          updated_at?: string;
          verify_token?: string;
        };
        Update: {
          cancelled_reason?: string | null;
          created_at?: string;
          created_by?: string | null;
          doctor_id?: string | null;
          end_date?: string | null;
          id?: string;
          max_warning_severity?: Database["public"]["Enums"]["warning_severity"] | null;
          medical_record_id?: string | null;
          ocr_metadata?: Json | null;
          override_warning_reason?: string | null;
          prescription_code?: string | null;
          profile_id?: string;
          replaces_prescription_id?: string | null;
          safety_check_result?: Json | null;
          signed_at?: string | null;
          source_files?: string[] | null;
          source_type?: Database["public"]["Enums"]["prescription_source"];
          start_date?: string | null;
          status?: Database["public"]["Enums"]["prescription_status"];
          updated_at?: string;
          verify_token?: string;
        };
        Relationships: [
          {
            foreignKeyName: "prescriptions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "users";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "prescriptions_doctor_id_fkey";
            columns: ["doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors_directory";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "prescriptions_medical_record_id_fkey";
            columns: ["medical_record_id"];
            isOneToOne: false;
            referencedRelation: "medical_records";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "prescriptions_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: false;
            referencedRelation: "family_profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "prescriptions_replaces_prescription_id_fkey";
            columns: ["replaces_prescription_id"];
            isOneToOne: false;
            referencedRelation: "prescriptions";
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
      appointments_for_doctor: {
        Row: {
          appointment_date: string;
          booking_code: string;
          completed_at: string | null;
          doctor_id: string;
          id: string;
          profile_id: string;
          queue_number: number | null;
          slot_end_time: string;
          slot_start_time: string;
          status: Database["public"]["Enums"]["appointment_status"];
        };
        ComputedFields: never;
        Insert: {
          appointment_date?: string | null;
          booking_code?: string | null;
          completed_at?: string | null;
          doctor_id?: string | null;
          id?: string | null;
          profile_id?: string | null;
          queue_number?: number | null;
          slot_end_time?: string | null;
          slot_start_time?: string | null;
          status?: Database["public"]["Enums"]["appointment_status"] | null;
        };
        Update: {
          appointment_date?: string | null;
          booking_code?: string | null;
          completed_at?: string | null;
          doctor_id?: string | null;
          id?: string | null;
          profile_id?: string | null;
          queue_number?: number | null;
          slot_end_time?: string | null;
          slot_start_time?: string | null;
          status?: Database["public"]["Enums"]["appointment_status"] | null;
        };
        Relationships: [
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
      cancel_lab_order: { Args: { p_order_id: string; p_reason: string }; Returns: undefined };
      cancel_prescription: {
        Args: { p_prescription_id: string; p_reason: string };
        Returns: undefined;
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
      check_prescription_safety: {
        Args: { p_appointment_id: string; p_drug_ids: string[] };
        Returns: Json;
      };
      complete_account_deletion: { Args: { p_request_id: string }; Returns: undefined };
      confirm_medication: {
        Args: { p_dose_ids: string[]; p_status: Database["public"]["Enums"]["medication_status"] };
        Returns: {
          id: string;
          status: Database["public"]["Enums"]["medication_status"];
        }[];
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
      deactivate_doctor_schedule: { Args: { p_id: string }; Returns: undefined };
      delete_doctor_health_entry: { Args: { p_id: string; p_kind: string }; Returns: undefined };
      delete_profile_allergy: { Args: { p_id: string }; Returns: undefined };
      delete_profile_condition: { Args: { p_id: string }; Returns: undefined };
      delete_schedule_exception: { Args: { p_id: string }; Returns: undefined };
      export_prescription: { Args: { p_prescription_id: string }; Returns: Json };
      get_adherence: {
        Args: { p_bucket: string; p_from: string; p_profile_id: string; p_to: string };
        Returns: {
          bucket_start: string;
          missed: number;
          skipped: number;
          taken: number;
        }[];
      };
      get_available_slots: {
        Args: { p_doctor_id: string; p_from: string; p_to: string };
        Returns: {
          remaining: number;
          slot_date: string;
          slot_end: string;
          slot_start: string;
        }[];
      };
      get_encounter: { Args: { p_appointment_id: string }; Returns: Json };
      get_medical_timeline: { Args: { p_profile_id: string }; Returns: Json };
      get_medication_day: { Args: { p_date: string; p_profile_id: string }; Returns: Json };
      get_patient_ehr: { Args: { p_profile_id: string }; Returns: Json };
      get_profile_health: { Args: { p_profile_id: string }; Returns: Json };
      get_reminder_schedule: {
        Args: { p_profile_ids: string[] };
        Returns: {
          dose_ids: string[];
          profile_id: string;
          scheduled_at: string;
        }[];
      };
      get_visit_result: { Args: { p_appointment_id: string }; Returns: Json };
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
      lookup_prescription: {
        Args: { p_code: string; p_ip_hash: string; p_token: string };
        Returns: Json;
      };
      mark_no_shows: { Args: Record<PropertyKey, never>; Returns: undefined };
      open_lab_file: { Args: { p_order_id: string }; Returns: string };
      order_lab_tests: {
        Args: { p_appointment_id: string; p_lab_test_ids: string[] };
        Returns: string[];
      };
      prescribe_after_signing: {
        Args: {
          p_appointment_id: string;
          p_high_signature?: string;
          p_items: Json;
          p_override_reason?: string;
        };
        Returns: Json;
      };
      record_doctor_allergy: {
        Args: {
          p_allergen_text?: string;
          p_appointment_id: string;
          p_ingredient_id?: string;
          p_reaction?: string;
          p_severity?: Database["public"]["Enums"]["allergy_severity"];
        };
        Returns: string;
      };
      record_doctor_condition: {
        Args: {
          p_appointment_id: string;
          p_condition_text?: string;
          p_icd10_code?: string;
          p_onset_date?: string;
        };
        Returns: string;
      };
      record_lab_result: {
        Args: {
          p_attachment_path?: string;
          p_metrics?: Json;
          p_order_id: string;
          p_performed_at?: string;
        };
        Returns: undefined;
      };
      replace_prescription: {
        Args: {
          p_high_signature?: string;
          p_items: Json;
          p_override_reason?: string;
          p_prescription_id: string;
          p_reason: string;
        };
        Returns: Json;
      };
      request_account_deletion: { Args: Record<PropertyKey, never>; Returns: string };
      respond_profile_invitation: {
        Args: { p_accept: boolean; p_member_id: string };
        Returns: Database["public"]["Enums"]["member_status"];
      };
      link_walk_in_profile: {
        Args: {
          p_profile_id: string;
          p_relationship: Database["public"]["Enums"]["relationship"];
          p_self_profile_id: string;
        };
        Returns: Database["public"]["Enums"]["relationship"];
      };
      revoke_profile_member: { Args: { p_member_id: string }; Returns: undefined };
      revoke_share_link: { Args: { p_link_id: string }; Returns: undefined };
      revoke_staff_invitation: { Args: { p_id: string }; Returns: undefined };
      save_diagnosis: {
        Args: {
          p_appointment_id: string;
          p_diagnosis_text?: string;
          p_doctor_advice?: string;
          p_icd10_code?: string;
          p_objective_findings?: string;
          p_re_exam_date?: string;
          p_secondary_icd10_codes?: string[];
          p_subjective_symptoms?: string;
        };
        Returns: undefined;
      };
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
      save_prescription_draft: { Args: { p_appointment_id: string; p_items: Json }; Returns: Json };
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
      save_vital_signs: {
        Args: {
          p_appointment_id: string;
          p_diastolic?: number;
          p_height_cm?: number;
          p_pulse?: number;
          p_respiratory_rate?: number;
          p_spo2?: number;
          p_systolic?: number;
          p_temperature?: number;
          p_weight_kg?: number;
        };
        Returns: undefined;
      };
      search_drugs: {
        Args: { p_limit?: number; p_query: string };
        Returns: {
          brand_name: string;
          default_usage_instruction: string;
          dosage_form: string;
          id: string;
          ingredients: string[];
          route: string;
          strength: string;
          unit: string;
        }[];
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
      sign_encounter: {
        Args: { p_appointment_id: string; p_high_signature?: string; p_override_reason?: string };
        Returns: Json;
      };
      soft_delete_profile: { Args: { p_profile_id: string }; Returns: undefined };
      unlink_walk_in_profile: { Args: { p_profile_id: string }; Returns: undefined };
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
      lab_source: "CLINIC_SYSTEM" | "OCR_UPLOAD";
      lab_status: "ORDERED" | "COMPLETED" | "CANCELLED";
      meal_relation: "BEFORE_MEAL" | "AFTER_MEAL" | "ANY";
      medication_status: "PENDING" | "TAKEN" | "SKIPPED" | "MISSED" | "CANCELLED";
      member_status: "INVITED" | "ACTIVE" | "REVOKED" | "DECLINED";
      notification_kind:
        | "APPOINTMENT_STATUS"
        | "APPOINTMENT_CANCELLED_BY_CLINIC"
        | "QUEUE_CALLED"
        | "PRESCRIPTION_CHANGED"
        | "MEDICATION_MISSED";
      prescription_source: "E_PRESCRIPTION" | "OCR_EXTERNAL";
      prescription_status: "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";
      record_source: "SELF_REPORTED" | "DOCTOR";
      relationship: "self" | "child" | "parent" | "spouse" | "other";
      warning_severity: "LOW" | "MODERATE" | "HIGH";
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
      lab_source: ["CLINIC_SYSTEM", "OCR_UPLOAD"],
      lab_status: ["ORDERED", "COMPLETED", "CANCELLED"],
      meal_relation: ["BEFORE_MEAL", "AFTER_MEAL", "ANY"],
      medication_status: ["PENDING", "TAKEN", "SKIPPED", "MISSED", "CANCELLED"],
      member_status: ["INVITED", "ACTIVE", "REVOKED", "DECLINED"],
      notification_kind: [
        "APPOINTMENT_STATUS",
        "APPOINTMENT_CANCELLED_BY_CLINIC",
        "QUEUE_CALLED",
        "PRESCRIPTION_CHANGED",
        "MEDICATION_MISSED",
      ],
      prescription_source: ["E_PRESCRIPTION", "OCR_EXTERNAL"],
      prescription_status: ["DRAFT", "ACTIVE", "COMPLETED", "CANCELLED"],
      record_source: ["SELF_REPORTED", "DOCTOR"],
      relationship: ["self", "child", "parent", "spouse", "other"],
      warning_severity: ["LOW", "MODERATE", "HIGH"],
    },
  },
} as const;
