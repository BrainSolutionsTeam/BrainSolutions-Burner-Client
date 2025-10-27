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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      admin_lookups: {
        Row: {
          active: boolean | null
          created_at: string
          id: string
          type: Database["public"]["Enums"]["lookup_type"]
          updated_at: string
          value: string
        }
        Insert: {
          active?: boolean | null
          created_at?: string
          id?: string
          type: Database["public"]["Enums"]["lookup_type"]
          updated_at?: string
          value: string
        }
        Update: {
          active?: boolean | null
          created_at?: string
          id?: string
          type?: Database["public"]["Enums"]["lookup_type"]
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_role: string | null
          actor_user_id: string | null
          created_at: string
          diff_json: Json | null
          id: string
          region_id: string | null
          target_id: string | null
          target_table: string | null
        }
        Insert: {
          action: string
          actor_role?: string | null
          actor_user_id?: string | null
          created_at?: string
          diff_json?: Json | null
          id?: string
          region_id?: string | null
          target_id?: string | null
          target_table?: string | null
        }
        Update: {
          action?: string
          actor_role?: string | null
          actor_user_id?: string | null
          created_at?: string
          diff_json?: Json | null
          id?: string
          region_id?: string | null
          target_id?: string | null
          target_table?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      countries: {
        Row: {
          active: boolean | null
          code: string
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          active?: boolean | null
          code: string
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean | null
          code?: string
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      error_log: {
        Row: {
          actor_user_id: string | null
          context: string | null
          created_at: string
          details: Json | null
          id: string
          message: string
        }
        Insert: {
          actor_user_id?: string | null
          context?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          message: string
        }
        Update: {
          actor_user_id?: string | null
          context?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          message?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          address: string | null
          city: string | null
          country: string | null
          created_at: string
          created_by_user_id: string | null
          end_date: string | null
          id: string
          lat: number | null
          lng: number | null
          name: string
          official_burn: boolean | null
          participants: number | null
          region_id: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["event_status"] | null
          type: Database["public"]["Enums"]["event_type"] | null
          updated_at: string
          website_url: string | null
          year: number
        }
        Insert: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          created_by_user_id?: string | null
          end_date?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          name: string
          official_burn?: boolean | null
          participants?: number | null
          region_id?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["event_status"] | null
          type?: Database["public"]["Enums"]["event_type"] | null
          updated_at?: string
          website_url?: string | null
          year: number
        }
        Update: {
          address?: string | null
          city?: string | null
          country?: string | null
          created_at?: string
          created_by_user_id?: string | null
          end_date?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          name?: string
          official_burn?: boolean | null
          participants?: number | null
          region_id?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["event_status"] | null
          type?: Database["public"]["Enums"]["event_type"] | null
          updated_at?: string
          website_url?: string | null
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "events_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      participations: {
        Row: {
          created_at: string
          created_by_user_id: string | null
          event_id: string
          id: string
          notes: string | null
          person_id: string
          role: string[] | null
          status: string | null
          updated_at: string
          year: number
        }
        Insert: {
          created_at?: string
          created_by_user_id?: string | null
          event_id: string
          id?: string
          notes?: string | null
          person_id: string
          role?: string[] | null
          status?: string | null
          updated_at?: string
          year: number
        }
        Update: {
          created_at?: string
          created_by_user_id?: string | null
          event_id?: string
          id?: string
          notes?: string | null
          person_id?: string
          role?: string[] | null
          status?: string | null
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "participations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participations_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          address: string | null
          birthday: string | null
          burner_name: string | null
          camps: string[] | null
          city: string | null
          consent_email_contact: boolean | null
          consent_map_visibility: boolean | null
          country: string | null
          created_at: string
          discord: string | null
          discord_name: string | null
          display_name: string | null
          email: string | null
          facebook_url: string | null
          first_name: string | null
          gender: string | null
          gender_pronouns: string | null
          id: string
          instagram: string | null
          interests: string[] | null
          languages: string[] | null
          last_name: string | null
          lat: number | null
          lng: number | null
          nationality: string | null
          newsletter_belgian_burners: boolean | null
          owner_user_id: string | null
          phone: string | null
          picture_url: string | null
          preferred_language: string | null
          region_id: string | null
          roles_in_community: string[] | null
          skills: string[] | null
          updated_at: string
          visibility_level:
            | Database["public"]["Enums"]["visibility_level"]
            | null
          website: string | null
        }
        Insert: {
          address?: string | null
          birthday?: string | null
          burner_name?: string | null
          camps?: string[] | null
          city?: string | null
          consent_email_contact?: boolean | null
          consent_map_visibility?: boolean | null
          country?: string | null
          created_at?: string
          discord?: string | null
          discord_name?: string | null
          display_name?: string | null
          email?: string | null
          facebook_url?: string | null
          first_name?: string | null
          gender?: string | null
          gender_pronouns?: string | null
          id?: string
          instagram?: string | null
          interests?: string[] | null
          languages?: string[] | null
          last_name?: string | null
          lat?: number | null
          lng?: number | null
          nationality?: string | null
          newsletter_belgian_burners?: boolean | null
          owner_user_id?: string | null
          phone?: string | null
          picture_url?: string | null
          preferred_language?: string | null
          region_id?: string | null
          roles_in_community?: string[] | null
          skills?: string[] | null
          updated_at?: string
          visibility_level?:
            | Database["public"]["Enums"]["visibility_level"]
            | null
          website?: string | null
        }
        Update: {
          address?: string | null
          birthday?: string | null
          burner_name?: string | null
          camps?: string[] | null
          city?: string | null
          consent_email_contact?: boolean | null
          consent_map_visibility?: boolean | null
          country?: string | null
          created_at?: string
          discord?: string | null
          discord_name?: string | null
          display_name?: string | null
          email?: string | null
          facebook_url?: string | null
          first_name?: string | null
          gender?: string | null
          gender_pronouns?: string | null
          id?: string
          instagram?: string | null
          interests?: string[] | null
          languages?: string[] | null
          last_name?: string | null
          lat?: number | null
          lng?: number | null
          nationality?: string | null
          newsletter_belgian_burners?: boolean | null
          owner_user_id?: string | null
          phone?: string | null
          picture_url?: string | null
          preferred_language?: string | null
          region_id?: string | null
          roles_in_community?: string[] | null
          skills?: string[] | null
          updated_at?: string
          visibility_level?:
            | Database["public"]["Enums"]["visibility_level"]
            | null
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "people_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          country_codes: string[] | null
          created_at: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          country_codes?: string[] | null
          created_at?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          country_codes?: string[] | null
          created_at?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          region_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          region_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          region_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_region_id_fkey"
            columns: ["region_id"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_regions: {
        Args: { _user_id: string }
        Returns: {
          region_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "super_admin" | "region_admin" | "user"
      event_status: "planned" | "past" | "cancelled"
      event_type:
        | "burn"
        | "burner_cafe"
        | "workshop"
        | "els"
        | "meetup"
        | "other"
      lookup_type:
        | "event_type"
        | "participation_role"
        | "community_role"
        | "skill"
        | "interest"
        | "gender"
        | "event_status"
        | "participation_status"
        | "pronoun"
      participation_role:
        | "participant"
        | "volunteer"
        | "team_lead"
        | "organizer"
        | "ranger"
        | "lnt"
        | "other"
      participation_status: "interested" | "confirmed" | "attended" | "declined"
      visibility_level: "private" | "members" | "public"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["super_admin", "region_admin", "user"],
      event_status: ["planned", "past", "cancelled"],
      event_type: ["burn", "burner_cafe", "workshop", "els", "meetup", "other"],
      lookup_type: [
        "event_type",
        "participation_role",
        "community_role",
        "skill",
        "interest",
        "gender",
        "event_status",
        "participation_status",
        "pronoun",
      ],
      participation_role: [
        "participant",
        "volunteer",
        "team_lead",
        "organizer",
        "ranger",
        "lnt",
        "other",
      ],
      participation_status: ["interested", "confirmed", "attended", "declined"],
      visibility_level: ["private", "members", "public"],
    },
  },
} as const
