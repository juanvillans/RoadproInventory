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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      items: {
        Row: {
          brand: string | null
          category: Database["public"]["Enums"]["item_category"]
          cost_price: number
          created_at: string
          id: string
          is_active: boolean
          max_discount: number
          min_stock: number
          notes: string | null
          photo_path: string | null
          photo_paths: string[]
          price: number
          quantity: number
          sku: string | null
          track_units: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category: Database["public"]["Enums"]["item_category"]
          cost_price?: number
          created_at?: string
          id?: string
          is_active?: boolean
          max_discount?: number
          min_stock?: number
          notes?: string | null
          photo_path?: string | null
          photo_paths?: string[]
          price?: number
          quantity?: number
          sku?: string | null
          track_units?: boolean
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category?: Database["public"]["Enums"]["item_category"]
          cost_price?: number
          created_at?: string
          id?: string
          is_active?: boolean
          max_discount?: number
          min_stock?: number
          notes?: string | null
          photo_path?: string | null
          photo_paths?: string[]
          price?: number
          quantity?: number
          sku?: string | null
          track_units?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      other_details: {
        Row: {
          group_id: string
          item_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          item_id: string
        }
        Update: {
          group_id?: string
          item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "other_details_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "other_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "other_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "item_stock"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "other_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "other_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "low_stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      other_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
        }
        Relationships: []
      }
      rim_details: {
        Row: {
          condition: Database["public"]["Enums"]["item_condition"]
          holes: number
          item_id: string
          material: Database["public"]["Enums"]["rim_material"]
          size_id: string
        }
        ComputedFields: never
        Insert: {
          condition: Database["public"]["Enums"]["item_condition"]
          holes: number
          item_id: string
          material: Database["public"]["Enums"]["rim_material"]
          size_id: string
        }
        Update: {
          condition?: Database["public"]["Enums"]["item_condition"]
          holes?: number
          item_id?: string
          material?: Database["public"]["Enums"]["rim_material"]
          size_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rim_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "item_stock"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rim_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rim_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "low_stock_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rim_details_size_id_fkey"
            columns: ["size_id"]
            isOneToOne: false
            referencedRelation: "rim_sizes"
            referencedColumns: ["id"]
          },
        ]
      }
      rim_sizes: {
        Row: {
          created_at: string
          id: string
          label: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          item_id: string
          movement_type: Database["public"]["Enums"]["movement_type"]
          note: string | null
          quantity: number
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          item_id: string
          movement_type: Database["public"]["Enums"]["movement_type"]
          note?: string | null
          quantity: number
          unit_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          item_id?: string
          movement_type?: Database["public"]["Enums"]["movement_type"]
          note?: string | null
          quantity?: number
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "low_stock_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      tire_details: {
        Row: {
          condition: Database["public"]["Enums"]["item_condition"]
          item_id: string
          position: Database["public"]["Enums"]["tire_position"]
          size_id: string
        }
        ComputedFields: never
        Insert: {
          condition: Database["public"]["Enums"]["item_condition"]
          item_id: string
          position: Database["public"]["Enums"]["tire_position"]
          size_id: string
        }
        Update: {
          condition?: Database["public"]["Enums"]["item_condition"]
          item_id?: string
          position?: Database["public"]["Enums"]["tire_position"]
          size_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tire_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "item_stock"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tire_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tire_details_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: true
            referencedRelation: "low_stock_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tire_details_size_id_fkey"
            columns: ["size_id"]
            isOneToOne: false
            referencedRelation: "tire_sizes"
            referencedColumns: ["id"]
          },
        ]
      }
      tire_sizes: {
        Row: {
          created_at: string
          id: string
          label: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
        }
        Relationships: []
      }
      units: {
        Row: {
          created_at: string
          id: string
          item_id: string
          notes: string | null
          photo_path: string | null
          serial: string | null
          status: Database["public"]["Enums"]["unit_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_id: string
          notes?: string | null
          photo_path?: string | null
          serial?: string | null
          status?: Database["public"]["Enums"]["unit_status"]
        }
        Update: {
          created_at?: string
          id?: string
          item_id?: string
          notes?: string | null
          photo_path?: string | null
          serial?: string | null
          status?: Database["public"]["Enums"]["unit_status"]
        }
        Relationships: [
          {
            foreignKeyName: "units_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "item_stock"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "units_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "low_stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      item_stock: {
        Row: {
          brand: string | null
          category: Database["public"]["Enums"]["item_category"] | null
          id: string | null
          is_active: boolean | null
          min_stock: number | null
          price: number | null
          stock: number | null
          track_units: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
      low_stock_items: {
        Row: {
          brand: string | null
          category: Database["public"]["Enums"]["item_category"] | null
          id: string | null
          is_active: boolean | null
          min_stock: number | null
          price: number | null
          stock: number | null
          track_units: boolean | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      add_item_units: {
        Args: { p_item_id: string; p_units: Json }
        Returns: {
          created_at: string
          id: string
          item_id: string
          notes: string | null
          photo_path: string | null
          serial: string | null
          status: Database["public"]["Enums"]["unit_status"]
        }[]
        SetofOptions: {
          from: "*"
          to: "units"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      create_other_unit: {
        Args: {
          p_group_id: string
          p_initial_quantity?: number
          p_name: string
          p_photo_path?: string
          p_price?: number
        }
        Returns: string
      }
      create_rim: {
        Args: {
          p_brand?: string
          p_condition: Database["public"]["Enums"]["item_condition"]
          p_cost_price?: number
          p_holes: number
          p_initial_quantity?: number
          p_material: Database["public"]["Enums"]["rim_material"]
          p_max_discount?: number
          p_photo_path?: string
          p_price?: number
          p_size_id: string
          p_units?: Json
        }
        Returns: string
      }
      create_rim_entry: {
        Args: {
          p_condition: Database["public"]["Enums"]["item_condition"]
          p_cost_price?: number
          p_holes: number
          p_initial_quantity?: number
          p_material: Database["public"]["Enums"]["rim_material"]
          p_max_discount?: number
          p_photo_path?: string
          p_price?: number
          p_size_id: string
          p_units?: Json
        }
        Returns: Json
      }
      create_tire: {
        Args: {
          p_brand?: string
          p_condition: Database["public"]["Enums"]["item_condition"]
          p_cost_price?: number
          p_initial_quantity?: number
          p_max_discount?: number
          p_photo_path?: string
          p_position: Database["public"]["Enums"]["tire_position"]
          p_price?: number
          p_size_id: string
          p_units?: Json
        }
        Returns: string
      }
      create_tire_entry: {
        Args: {
          p_brand?: string
          p_condition: Database["public"]["Enums"]["item_condition"]
          p_cost_price?: number
          p_initial_quantity?: number
          p_max_discount?: number
          p_photo_path?: string
          p_position: Database["public"]["Enums"]["tire_position"]
          p_price?: number
          p_size_id: string
          p_units?: Json
        }
        Returns: Json
      }
      current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      register_movement: {
        Args: {
          p_item_id: string
          p_movement_type: Database["public"]["Enums"]["movement_type"]
          p_note?: string
          p_quantity: number
          p_unit_id?: string
        }
        Returns: string
      }
    }
    Enums: {
      item_category: "caucho" | "rin" | "otro"
      item_condition: "nuevo" | "usado"
      movement_type: "entrada" | "salida"
      rim_material: "hierro" | "aluminio"
      tire_position: "steer" | "drive" | "trailer" | "ap"
      unit_status: "disponible" | "vendido" | "baja"
      user_role: "admin" | "salidas" | "lectura"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      item_category: ["caucho", "rin", "otro"],
      item_condition: ["nuevo", "usado"],
      movement_type: ["entrada", "salida"],
      rim_material: ["hierro", "aluminio"],
      tire_position: ["steer", "drive", "trailer", "ap"],
      unit_status: ["disponible", "vendido", "baja"],
      user_role: ["admin", "salidas", "lectura"],
    },
  },
} as const
