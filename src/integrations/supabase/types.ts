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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_access_allowlist: {
        Row: {
          email: string
        }
        ComputedFields: never
        Insert: {
          email: string
        }
        Update: {
          email?: string
        }
        Relationships: []
      }
      cake_orders: {
        Row: {
          access_token_hash: string
          cake: string
          created_at: string
          customer_name: string
          email: string
          fulfillment: string
          fulfillment_details: string
          id: string
          items: NonNullable<Json>
          message: string
          paid_at: string | null
          payment_status: string
          payment_verification_method: string | null
          payment_verified_by: string | null
          preferred_date: string
          quantity: number
          size_index: number
          total_tsh: number
          transaction_reference: string | null
          verified_provider_reference: string | null
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          access_token_hash: string
          cake: string
          created_at?: string
          customer_name: string
          email: string
          fulfillment?: string
          fulfillment_details?: string
          id: string
          items?: NonNullable<Json>
          message?: string
          paid_at?: string | null
          payment_status?: string
          payment_verification_method?: string | null
          payment_verified_by?: string | null
          preferred_date: string
          quantity: number
          size_index: number
          total_tsh: number
          transaction_reference?: string | null
          verified_provider_reference?: string | null
          whatsapp: string
        }
        Update: {
          access_token_hash?: string
          cake?: string
          created_at?: string
          customer_name?: string
          email?: string
          fulfillment?: string
          fulfillment_details?: string
          id?: string
          items?: NonNullable<Json>
          message?: string
          paid_at?: string | null
          payment_status?: string
          payment_verification_method?: string | null
          payment_verified_by?: string | null
          preferred_date?: string
          quantity?: number
          size_index?: number
          total_tsh?: number
          transaction_reference?: string | null
          verified_provider_reference?: string | null
          whatsapp?: string
        }
        Relationships: []
      }
      sales_records: {
        Row: {
          customer_name: string
          email: string
          fulfillment: string
          fulfillment_details: string
          items: NonNullable<Json>
          order_id: string
          payment_reference: string
          phone: string
          preferred_date: string
          sold_at: string
          total_tsh: number
          verified_by: string | null
          webhook_sent_at: string | null
        }
        ComputedFields: never
        Insert: {
          customer_name: string
          email?: string
          fulfillment: string
          fulfillment_details: string
          items: NonNullable<Json>
          order_id: string
          payment_reference: string
          phone: string
          preferred_date: string
          sold_at: string
          total_tsh: number
          verified_by?: string | null
          webhook_sent_at?: string | null
        }
        Update: {
          customer_name?: string
          email?: string
          fulfillment?: string
          fulfillment_details?: string
          items?: NonNullable<Json>
          order_id?: string
          payment_reference?: string
          phone?: string
          preferred_date?: string
          sold_at?: string
          total_tsh?: number
          verified_by?: string | null
          webhook_sent_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_records_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "cake_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_settings: {
        Row: {
          google_sheets_url: string
          id: boolean
          webhook_url: string
        }
        ComputedFields: never
        Insert: {
          google_sheets_url?: string
          id?: boolean
          webhook_url?: string
        }
        Update: {
          google_sheets_url?: string
          id?: boolean
          webhook_url?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      verify_cake_payment: {
        Args: { _order_id: string; _paid: boolean; _reference: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
