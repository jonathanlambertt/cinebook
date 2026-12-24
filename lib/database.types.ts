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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      films: {
        Row: {
          backdrop_path: string | null
          cached_at: string
          genres: Json | null
          id: number
          overview: string | null
          poster_path: string | null
          release_date: string | null
          runtime: number | null
          title: string
          tmdb_vote_average: number | null
          tmdb_vote_count: number | null
        }
        ComputedFields: never
        Insert: {
          backdrop_path?: string | null
          cached_at?: string
          genres?: Json | null
          id: number
          overview?: string | null
          poster_path?: string | null
          release_date?: string | null
          runtime?: number | null
          title: string
          tmdb_vote_average?: number | null
          tmdb_vote_count?: number | null
        }
        Update: {
          backdrop_path?: string | null
          cached_at?: string
          genres?: Json | null
          id?: number
          overview?: string | null
          poster_path?: string | null
          release_date?: string | null
          runtime?: number | null
          title?: string
          tmdb_vote_average?: number | null
          tmdb_vote_count?: number | null
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          followee_id: string
          follower_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followee_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          followee_id?: string
          follower_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_followee_id_fkey"
            columns: ["followee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invites: {
        Row: {
          created_at: string
          invitee_id: string
          inviter_id: string
          source: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invitee_id: string
          inviter_id: string
          source?: string
        }
        Update: {
          created_at?: string
          invitee_id?: string
          inviter_id?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_invitee_id_fkey"
            columns: ["invitee_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invites_inviter_id_fkey"
            columns: ["inviter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      logs: {
        Row: {
          created_at: string
          film_id: number
          id: string
          is_rewatch: boolean
          rating: number | null
          review: string | null
          user_id: string
          watched_on: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          film_id: number
          id?: string
          is_rewatch?: boolean
          rating?: number | null
          review?: string | null
          user_id: string
          watched_on?: string
        }
        Update: {
          created_at?: string
          film_id?: number
          id?: string
          is_rewatch?: boolean
          rating?: number | null
          review?: string | null
          user_id?: string
          watched_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "logs_film_id_fkey"
            columns: ["film_id"]
            isOneToOne: false
            referencedRelation: "films"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          findable_by_email: boolean
          hidden: boolean
          id: string
          onboarded_at: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          findable_by_email?: boolean
          hidden?: boolean
          id: string
          onboarded_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          findable_by_email?: boolean
          hidden?: boolean
          id?: string
          onboarded_at?: string | null
          username?: string | null
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ratings: {
        Row: {
          film_id: number
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          film_id: number
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          film_id?: number
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ratings_film_id_fkey"
            columns: ["film_id"]
            isOneToOne: false
            referencedRelation: "films"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ratings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          log_id: string | null
          log_review: string | null
          reason: string
          reported_user_id: string
          reporter_id: string
          resolved_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          log_id?: string | null
          log_review?: string | null
          reason: string
          reported_user_id: string
          reporter_id: string
          resolved_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          log_id?: string | null
          log_review?: string | null
          reason?: string
          reported_user_id?: string
          reporter_id?: string
          resolved_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_user_id_fkey"
            columns: ["reported_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      watchlist: {
        Row: {
          created_at: string
          film_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          film_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          film_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "watchlist_film_id_fkey"
            columns: ["film_id"]
            isOneToOne: false
            referencedRelation: "films"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "watchlist_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activity_feed: {
        Args: { before_at?: string; before_id?: string; page_size?: number }
        Returns: {
          actor_count: number
          actor_display_name: string
          actor_id: string
          actor_username: string
          film_count: number
          film_id: number
          film_poster_path: string
          film_poster_paths: string[]
          film_release_date: string
          film_title: string
          id: string
          kind: string
          occurred_at: string
          other_actors: Json
          rating: number
          review: string
          target_display_name: string
          target_id: string
          target_username: string
        }[]
      }
      block_user: { Args: { target: string }; Returns: undefined }
      blocked_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          id: string
          username: string
        }[]
      }
      delete_log: { Args: { log_id: string }; Returns: undefined }
      finish_onboarding: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      hidden_user_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      log_movie: {
        Args: {
          film_id: number
          is_rewatch: boolean
          rating?: number
          review?: string
          watched_on: string
        }
        Returns: undefined
      }
      logged_movie_count: { Args: { profile_id: string }; Returns: number }
      match_contacts: {
        Args: { email_hashes: string[] }
        Returns: {
          display_name: string
          email_hash: string
          id: string
          username: string
        }[]
      }
      movie_reviews: {
        Args: {
          after_at?: string
          after_followed?: boolean
          after_has_review?: boolean
          after_user_id?: string
          movie_id: number
          page_size?: number
        }
        Returns: {
          display_name: string
          followed: boolean
          has_review: boolean
          is_rewatch: boolean
          log_id: string
          occurred_at: string
          rating: number
          review: string
          total_count: number
          user_id: string
          username: string
          watched_on: string
        }[]
      }
      profile_preview: {
        Args: { handle: string }
        Returns: {
          display_name: string
          username: string
        }[]
      }
      record_invite: { Args: { inviter_username: string }; Returns: undefined }
      register_push_token: {
        Args: { platform: string; token: string }
        Returns: undefined
      }
      search_profiles: {
        Args: { search: string }
        Returns: {
          display_name: string
          id: string
          username: string
        }[]
      }
      send_push: { Args: { payload: Json }; Returns: undefined }
      unblock_user: { Args: { target: string }; Returns: undefined }
      unregister_push_token: { Args: { token: string }; Returns: undefined }
      update_log: {
        Args: {
          is_rewatch: boolean
          log_id: string
          rating?: number
          review?: string
          watched_on: string
        }
        Returns: undefined
      }
      username_available: { Args: { handle: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
