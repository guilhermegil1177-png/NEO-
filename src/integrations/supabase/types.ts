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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      financial_snapshots: {
        Row: {
          created_at: string
          id: string
          meta: number
          ref_month: string
          saldo: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          meta?: number
          ref_month: string
          saldo?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          meta?: number
          ref_month?: string
          saldo?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      heuristica_decisao: {
        Row: {
          acao_corretiva: string
          contexto: string
          created_at: string | null
          heuristica: string | null
          id: string
        }
        Insert: {
          acao_corretiva: string
          contexto: string
          created_at?: string | null
          heuristica?: string | null
          id?: string
        }
        Update: {
          acao_corretiva?: string
          contexto?: string
          created_at?: string | null
          heuristica?: string | null
          id?: string
        }
        Relationships: []
      }
      memoria_neural: {
        Row: {
          category: string | null
          content: string
          created_at: string | null
          embedding: string | null
          id: string
          metadata: Json | null
        }
        Insert: {
          category?: string | null
          content: string
          created_at?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
        }
        Update: {
          category?: string | null
          content?: string
          created_at?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
        }
        Relationships: []
      }
      neo_bots: {
        Row: {
          config_especifica: Json | null
          created_at: string
          id: string
          nome: string
          status_link: string | null
          tipo: string | null
          ui_theme: Json | null
          user_id: string | null
        }
        Insert: {
          config_especifica?: Json | null
          created_at?: string
          id?: string
          nome: string
          status_link?: string | null
          tipo?: string | null
          ui_theme?: Json | null
          user_id?: string | null
        }
        Update: {
          config_especifica?: Json | null
          created_at?: string
          id?: string
          nome?: string
          status_link?: string | null
          tipo?: string | null
          ui_theme?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      perfil_cognitivo: {
        Row: {
          created_at: string | null
          id: string
          intensidade: number | null
          traço: string
          updated_at: string | null
          valor: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          intensidade?: number | null
          traço: string
          updated_at?: string | null
          valor: string
        }
        Update: {
          created_at?: string | null
          id?: string
          intensidade?: number | null
          traço?: string
          updated_at?: string | null
          valor?: string
        }
        Relationships: []
      }
      vigilancia_sentinela: {
        Row: {
          created_at: string | null
          descricao: string | null
          id: string
          lido: boolean | null
          relevancia: number | null
          titulo: string
          url_origem: string | null
        }
        Insert: {
          created_at?: string | null
          descricao?: string | null
          id?: string
          lido?: boolean | null
          relevancia?: number | null
          titulo: string
          url_origem?: string | null
        }
        Update: {
          created_at?: string | null
          descricao?: string | null
          id?: string
          lido?: boolean | null
          relevancia?: number | null
          titulo?: string
          url_origem?: string | null
        }
        Relationships: []
      }
      openjarvis_queue: {
        Row: {
          id: string
          tarefa: string
          payload_local: Json
          status: string
          prioridade: number | null
          executado_em: string | null
          created_at: string
        }
        Insert: {
          id?: string
          tarefa: string
          payload_local?: Json
          status?: string
          prioridade?: number | null
          executado_em?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          tarefa?: string
          payload_local?: Json
          status?: string
          prioridade?: number | null
          executado_em?: string | null
          created_at?: string
        }
        Relationships: []
      }
      pipeline_execucao: {
        Row: {
          id: string
          prompt_origem_id: string | null
          etapa: string
          status_etapa: string
          motor: string | null
          persona_ativa: string | null
          payload_json: Json
          logs_texto: string | null
          duracao_ms: number | null
          created_at: string
        }
        Insert: {
          id?: string
          prompt_origem_id?: string | null
          etapa: string
          status_etapa: string
          motor?: string | null
          persona_ativa?: string | null
          payload_json?: Json
          logs_texto?: string | null
          duracao_ms?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          prompt_origem_id?: string | null
          etapa?: string
          status_etapa?: string
          motor?: string | null
          persona_ativa?: string | null
          payload_json?: Json
          logs_texto?: string | null
          duracao_ms?: number | null
          created_at?: string
        }
        Relationships: []
      }
      work_log_days: {
        Row: {
          created_at: string
          id: string
          log_date: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          log_date: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          log_date?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
