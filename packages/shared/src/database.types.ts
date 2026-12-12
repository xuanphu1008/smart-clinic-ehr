
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "audit_logs": {
                  Row: {
                    "action": Database["public"]['Enums']["audit_action"],"actor_role": string | null,"actor_user_id": string | null,"entity": string,"entity_id": string | null,"id": number,"metadata": NonNullable<Json>,"occurred_at": string,"profile_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": Database["public"]['Enums']["audit_action"],"actor_role"?: string | null,"actor_user_id"?: string | null,"entity": string,"entity_id"?: string | null,"id"?: never,"metadata"?: NonNullable<Json>,"occurred_at"?: string,"profile_id"?: string | null
                  }
                  Update: {
                    "action"?: Database["public"]['Enums']["audit_action"],"actor_role"?: string | null,"actor_user_id"?: string | null,"entity"?: string,"entity_id"?: string | null,"id"?: never,"metadata"?: NonNullable<Json>,"occurred_at"?: string,"profile_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"family_profiles": {
                  Row: {
                    "blood_type": Database["public"]['Enums']["blood_type"],"created_at": string,"created_by": string | null,"date_of_birth": string,"deleted_at": string | null,"full_name": string,"gender": Database["public"]['Enums']["gender"],"id": string,"insurance_number": string | null,"owner_user_id": string | null,"phone": string | null,"relationship": Database["public"]['Enums']["relationship"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blood_type"?: Database["public"]['Enums']["blood_type"],"created_at"?: string,"created_by"?: string | null,"date_of_birth": string,"deleted_at"?: string | null,"full_name": string,"gender": Database["public"]['Enums']["gender"],"id"?: string,"insurance_number"?: string | null,"owner_user_id"?: string | null,"phone"?: string | null,"relationship": Database["public"]['Enums']["relationship"],"updated_at"?: string
                  }
                  Update: {
                    "blood_type"?: Database["public"]['Enums']["blood_type"],"created_at"?: string,"created_by"?: string | null,"date_of_birth"?: string,"deleted_at"?: string | null,"full_name"?: string,"gender"?: Database["public"]['Enums']["gender"],"id"?: string,"insurance_number"?: string | null,"owner_user_id"?: string | null,"phone"?: string | null,"relationship"?: Database["public"]['Enums']["relationship"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "family_profiles_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "family_profiles_owner_user_id_fkey"
      columns: ["owner_user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_devices": {
                  Row: {
                    "device_name": string | null,"expo_push_token": string,"id": string,"is_active": boolean,"platform": Database["public"]['Enums']["device_platform"],"profile_id": string,"registered_by": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "device_name"?: string | null,"expo_push_token": string,"id"?: string,"is_active"?: boolean,"platform": Database["public"]['Enums']["device_platform"],"profile_id": string,"registered_by": string,"updated_at"?: string
                  }
                  Update: {
                    "device_name"?: string | null,"expo_push_token"?: string,"id"?: string,"is_active"?: boolean,"platform"?: Database["public"]['Enums']["device_platform"],"profile_id"?: string,"registered_by"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_devices_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "family_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_devices_registered_by_fkey"
      columns: ["registered_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"profile_members": {
                  Row: {
                    "accepted_at": string | null,"id": string,"invited_at": string | null,"invited_by": string | null,"profile_id": string,"revoked_at": string | null,"status": Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"id"?: string,"invited_at"?: string | null,"invited_by"?: string | null,"profile_id": string,"revoked_at"?: string | null,"status": Database["public"]['Enums']["member_status"],"user_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"id"?: string,"invited_at"?: string | null,"invited_by"?: string | null,"profile_id"?: string,"revoked_at"?: string | null,"status"?: Database["public"]['Enums']["member_status"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_members_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_members_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "family_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "profile_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"user_consents": {
                  Row: {
                    "consented_at": string,"id": string,"policy_version": string,"profile_id": string | null,"purpose": Database["public"]['Enums']["consent_purpose"],"user_id": string,"withdrawn_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "consented_at"?: string,"id"?: string,"policy_version": string,"profile_id"?: string | null,"purpose": Database["public"]['Enums']["consent_purpose"],"user_id": string,"withdrawn_at"?: string | null
                  }
                  Update: {
                    "consented_at"?: string,"id"?: string,"policy_version"?: string,"profile_id"?: string | null,"purpose"?: Database["public"]['Enums']["consent_purpose"],"user_id"?: string,"withdrawn_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_consents_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: false
      referencedRelation: "family_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_consents_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["id"]
    }
                  ]
                },"users": {
                  Row: {
                    "avatar_path": string | null,"created_at": string,"email": string,"full_name": string,"id": string,"is_active": boolean,"phone": string | null,"role": Database["public"]['Enums']["app_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"created_at"?: string,"email": string,"full_name": string,"id": string,"is_active"?: boolean,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"is_active"?: boolean,"phone"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "custom_access_token_hook":
{ Args: { "event": Json }; Returns: Json
                           },
"invite_profile_member":
{ Args: { "p_email": string,"p_profile_id": string }; Returns: string
                           },
"respond_profile_invitation":
{ Args: { "p_accept": boolean,"p_member_id": string }; Returns: Database["public"]['Enums']["member_status"]
                           },
"revoke_profile_member":
{ Args: { "p_member_id": string }; Returns: undefined
                           },
"soft_delete_profile":
{ Args: { "p_profile_id": string }; Returns: undefined
                           },
"withdraw_consent":
{ Args: { "p_consent_id": string }; Returns: undefined
                           }
          }
          Enums: {
            "app_role": "patient"|"receptionist"|"doctor"|"admin","audit_action": "READ"|"CREATE"|"UPDATE"|"DELETE"|"SIGN"|"STATUS_CHANGE"|"SHARE_CREATE"|"SHARE_VIEW"|"SHARE_REVOKE"|"MEMBER_CHANGE"|"EXPORT"|"AI_REQUEST","blood_type": "A_POS"|"A_NEG"|"B_POS"|"B_NEG"|"AB_POS"|"AB_NEG"|"O_POS"|"O_NEG"|"UNKNOWN","consent_purpose": "HEALTH_DATA_PROCESSING"|"AI_PROCESSING","device_platform": "ANDROID"|"IOS","gender": "MALE"|"FEMALE"|"OTHER","member_status": "INVITED"|"ACTIVE"|"REVOKED"|"DECLINED","relationship": "self"|"child"|"parent"|"spouse"|"other"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "app_role": ["patient", "receptionist", "doctor", "admin"],"audit_action": ["READ", "CREATE", "UPDATE", "DELETE", "SIGN", "STATUS_CHANGE", "SHARE_CREATE", "SHARE_VIEW", "SHARE_REVOKE", "MEMBER_CHANGE", "EXPORT", "AI_REQUEST"],"blood_type": ["A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG", "O_POS", "O_NEG", "UNKNOWN"],"consent_purpose": ["HEALTH_DATA_PROCESSING", "AI_PROCESSING"],"device_platform": ["ANDROID", "IOS"],"gender": ["MALE", "FEMALE", "OTHER"],"member_status": ["INVITED", "ACTIVE", "REVOKED", "DECLINED"],"relationship": ["self", "child", "parent", "spouse", "other"]
          }
        }
} as const
