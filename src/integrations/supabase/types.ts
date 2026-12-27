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
      addresses: {
        Row: {
          area: string | null
          city: string
          created_at: string
          full_name: string
          id: string
          instructions: string | null
          is_default: boolean
          label: string | null
          landmark: string | null
          phone: string
          region: string
          street_address: string
          updated_at: string
          user_id: string
        }
        Insert: {
          area?: string | null
          city: string
          created_at?: string
          full_name: string
          id?: string
          instructions?: string | null
          is_default?: boolean
          label?: string | null
          landmark?: string | null
          phone: string
          region: string
          street_address: string
          updated_at?: string
          user_id: string
        }
        Update: {
          area?: string | null
          city?: string
          created_at?: string
          full_name?: string
          id?: string
          instructions?: string | null
          is_default?: boolean
          label?: string | null
          landmark?: string | null
          phone?: string
          region?: string
          street_address?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_activity: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          id: string
          resource: string
          resource_id: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: string
          resource: string
          resource_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: string
          resource?: string
          resource_id?: string | null
        }
        Relationships: []
      }
      affiliate_clicks: {
        Row: {
          affiliate_id: string
          created_at: string
          id: string
          landing_path: string | null
          referrer: string | null
        }
        Insert: {
          affiliate_id: string
          created_at?: string
          id?: string
          landing_path?: string | null
          referrer?: string | null
        }
        Update: {
          affiliate_id?: string
          created_at?: string
          id?: string
          landing_path?: string | null
          referrer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_clicks_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliate_commissions: {
        Row: {
          affiliate_id: string
          amount: number
          created_at: string
          id: string
          order_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          affiliate_id: string
          amount?: number
          created_at?: string
          id?: string
          order_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          affiliate_id?: string
          amount?: number
          created_at?: string
          id?: string
          order_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_commissions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliates: {
        Row: {
          affiliate_code: string
          commission_rate: number
          created_at: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          affiliate_code: string
          commission_rate?: number
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          affiliate_code?: string
          commission_rate?: number
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_handled: boolean
          message: string
          name: string
          phone: string | null
          subject: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          is_handled?: boolean
          message: string
          name: string
          phone?: string | null
          subject?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_handled?: boolean
          message?: string
          name?: string
          phone?: string | null
          subject?: string | null
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          id?: string
          line_total: number
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          area: string | null
          city: string | null
          client_reference: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          delivery_fee: number
          delivery_method: string
          id: string
          instructions: string | null
          landmark: string | null
          notes: string | null
          order_number: string
          payment_method: string | null
          payment_reported_at: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          region: string | null
          status: Database["public"]["Enums"]["order_status"]
          street_address: string | null
          subtotal: number
          total: number
          updated_at: string
          user_id: string
        }
        Insert: {
          area?: string | null
          city?: string | null
          client_reference?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          delivery_fee?: number
          delivery_method?: string
          id?: string
          instructions?: string | null
          landmark?: string | null
          notes?: string | null
          order_number?: string
          payment_method?: string | null
          payment_reported_at?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          region?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          street_address?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          area?: string | null
          city?: string | null
          client_reference?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          delivery_fee?: number
          delivery_method?: string
          id?: string
          instructions?: string | null
          landmark?: string | null
          notes?: string | null
          order_number?: string
          payment_method?: string | null
          payment_reported_at?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          region?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          street_address?: string | null
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      policy_acceptances: {
        Row: {
          accepted_at: string
          context: string
          id: string
          order_id: string | null
          order_reference: string | null
          policy_type: string
          policy_version: string
          user_id: string | null
        }
        Insert: {
          accepted_at?: string
          context: string
          id?: string
          order_id?: string | null
          order_reference?: string | null
          policy_type: string
          policy_version: string
          user_id?: string | null
        }
        Update: {
          accepted_at?: string
          context?: string
          id?: string
          order_id?: string | null
          order_reference?: string | null
          policy_type?: string
          policy_version?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "policy_acceptances_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_acceptances_policy_fkey"
            columns: ["policy_type", "policy_version"]
            isOneToOne: false
            referencedRelation: "policy_versions"
            referencedColumns: ["policy_type", "version"]
          },
        ]
      }
      policy_versions: {
        Row: {
          created_at: string
          effective_at: string
          is_current: boolean
          policy_type: string
          version: string
        }
        Insert: {
          created_at?: string
          effective_at?: string
          is_current?: boolean
          policy_type: string
          version: string
        }
        Update: {
          created_at?: string
          effective_at?: string
          is_current?: boolean
          policy_type?: string
          version?: string
        }
        Relationships: []
      }
      pre_order_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          customer_name: string
          details: string | null
          email: string | null
          id: string
          item_name: string
          phone: string
          product_id: string | null
          quantity: number
          status: Database["public"]["Enums"]["request_status"]
          tracking_code: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          customer_name: string
          details?: string | null
          email?: string | null
          id?: string
          item_name: string
          phone: string
          product_id?: string | null
          quantity?: number
          status?: Database["public"]["Enums"]["request_status"]
          tracking_code: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          customer_name?: string
          details?: string | null
          email?: string | null
          id?: string
          item_name?: string
          phone?: string
          product_id?: string | null
          quantity?: number
          status?: Database["public"]["Enums"]["request_status"]
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      order_supplier_items: {
        Row: {
          created_at: string
          confirmed_at: string | null
          delivered_at: string | null
          id: string
          notes: string | null
          order_id: string
          order_item_id: string
          sent_at: string | null
          status: string
          supplier_name: string | null
          supplier_phone: string | null
          unit_cost: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          confirmed_at?: string | null
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id: string
          order_item_id: string
          sent_at?: string | null
          status?: string
          supplier_name?: string | null
          supplier_phone?: string | null
          unit_cost?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          confirmed_at?: string | null
          delivered_at?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          order_item_id?: string
          sent_at?: string | null
          status?: string
          supplier_name?: string | null
          supplier_phone?: string | null
          unit_cost?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_supplier_items_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_supplier_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      product_suppliers: {
        Row: {
          cost_price: number | null
          notes: string | null
          product_id: string
          supplier_name: string | null
          supplier_phone: string | null
          updated_at: string
        }
        Insert: {
          cost_price?: number | null
          notes?: string | null
          product_id: string
          supplier_name?: string | null
          supplier_phone?: string | null
          updated_at?: string
        }
        Update: {
          cost_price?: number | null
          notes?: string | null
          product_id?: string
          supplier_name?: string | null
          supplier_phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_suppliers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand: string | null
          category_id: string | null
          compare_at_price: number | null
          created_at: string
          description: string | null
          flash_deal_ends_at: string | null
          fulfilment_type: string
          id: string
          images: string[]
          is_featured: boolean
          is_flash_deal: boolean
          is_original: boolean
          is_preorder: boolean
          name: string
          price: number
          sale_price: number | null
          sku: string | null
          slug: string
          specifications: Json
          status: Database["public"]["Enums"]["product_status"]
          stock_quantity: number
          updated_at: string
        }
        Insert: {
          brand?: string | null
          category_id?: string | null
          compare_at_price?: number | null
          created_at?: string
          description?: string | null
          flash_deal_ends_at?: string | null
          fulfilment_type?: string
          id?: string
          images?: string[]
          is_featured?: boolean
          is_flash_deal?: boolean
          is_original?: boolean
          is_preorder?: boolean
          name: string
          price: number
          sale_price?: number | null
          sku?: string | null
          slug: string
          specifications?: Json
          status?: Database["public"]["Enums"]["product_status"]
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          brand?: string | null
          category_id?: string | null
          compare_at_price?: number | null
          created_at?: string
          description?: string | null
          flash_deal_ends_at?: string | null
          fulfilment_type?: string
          id?: string
          images?: string[]
          is_featured?: boolean
          is_flash_deal?: boolean
          is_original?: boolean
          is_preorder?: boolean
          name?: string
          price?: number
          sale_price?: number | null
          sku?: string | null
          slug?: string
          specifications?: Json
          status?: Database["public"]["Enums"]["product_status"]
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          phone: string | null
          referral_code: string | null
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          referral_code?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          referral_code?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      referrals: {
        Row: {
          created_at: string
          id: string
          qualifying_order_id: string | null
          referral_code: string
          referred_user_id: string | null
          referrer_id: string
          reward_amount: number
          reward_status: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          qualifying_order_id?: string | null
          referral_code: string
          referred_user_id?: string | null
          referrer_id: string
          reward_amount?: number
          reward_status?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          qualifying_order_id?: string | null
          referral_code?: string
          referred_user_id?: string | null
          referrer_id?: string
          reward_amount?: number
          reward_status?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_qualifying_order_id_fkey"
            columns: ["qualifying_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          customer_name: string
          description: string | null
          device_brand: string
          device_model: string | null
          email: string | null
          id: string
          image_urls: string[] | null
          issue: string
          phone: string
          photo_url: string | null
          preferred_date: string | null
          status: Database["public"]["Enums"]["request_status"]
          tracking_code: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          created_at?: string
          customer_name: string
          description?: string | null
          device_brand: string
          device_model?: string | null
          email?: string | null
          id?: string
          image_urls?: string[] | null
          issue: string
          phone: string
          photo_url?: string | null
          preferred_date?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          customer_name?: string
          description?: string | null
          device_brand?: string
          device_model?: string | null
          email?: string | null
          id?: string
          image_urls?: string[] | null
          issue?: string
          phone?: string
          photo_url?: string | null
          preferred_date?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          is_published: boolean
          product_id: string
          rating: number
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          product_id: string
          rating: number
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          product_id?: string
          rating?: number
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      sell_requests: {
        Row: {
          admin_notes: string | null
          asking_price: number | null
          condition: string
          created_at: string
          customer_name: string
          device_brand: string
          device_model: string
          email: string | null
          faults: string | null
          id: string
          image_urls: string[] | null
          phone: string
          photo_url: string | null
          status: Database["public"]["Enums"]["request_status"]
          storage: string | null
          tracking_code: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          admin_notes?: string | null
          asking_price?: number | null
          condition: string
          created_at?: string
          customer_name: string
          device_brand: string
          device_model: string
          email?: string | null
          faults?: string | null
          id?: string
          image_urls?: string[] | null
          phone: string
          photo_url?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          storage?: string | null
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_notes?: string | null
          asking_price?: number | null
          condition?: string
          created_at?: string
          customer_name?: string
          device_brand?: string
          device_model?: string
          email?: string | null
          faults?: string | null
          id?: string
          image_urls?: string[] | null
          phone?: string
          photo_url?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          storage?: string | null
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      trade_in_requests: {
        Row: {
          accessories: string | null
          admin_notes: string | null
          condition: string
          created_at: string
          customer_name: string
          device_brand: string
          device_model: string
          email: string | null
          faults: string | null
          id: string
          image_urls: string[] | null
          phone: string
          photo_url: string | null
          status: Database["public"]["Enums"]["request_status"]
          storage: string | null
          tracking_code: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          accessories?: string | null
          admin_notes?: string | null
          condition: string
          created_at?: string
          customer_name: string
          device_brand: string
          device_model: string
          email?: string | null
          faults?: string | null
          id?: string
          image_urls?: string[] | null
          phone: string
          photo_url?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          storage?: string | null
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          accessories?: string | null
          admin_notes?: string | null
          condition?: string
          created_at?: string
          customer_name?: string
          device_brand?: string
          device_model?: string
          email?: string | null
          faults?: string | null
          id?: string
          image_urls?: string[] | null
          phone?: string
          photo_url?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          storage?: string | null
          tracking_code?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      wishlist_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      },
      deletion_status: {
        Row: {
          id: string
          user_id: string
          status: "pending" | "database_completed" | "auth_deletion_pending" | "completed" | "failed"
          requested_at: string
          database_completed_at: string | null
          auth_deleted_at: string | null
          error_message: string | null
        }
        Insert: {
          id?: string
          user_id: string
          status?: "pending" | "database_completed" | "auth_deletion_pending" | "completed" | "failed"
          requested_at?: string
          database_completed_at?: string | null
          auth_deleted_at?: string | null
          error_message?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          status?: "pending" | "database_completed" | "auth_deletion_pending" | "completed" | "failed"
          requested_at?: string
          database_completed_at?: string | null
          auth_deleted_at?: string | null
          error_message?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      submit_repair_request: {
        Args: {
          _customer_name: string
          _phone: string
          _email?: string | null
          _device_brand?: string | null
          _device_model?: string | null
          _issue?: string | null
          _description?: string | null
          _preferred_date?: string | null
          _image_urls?: string[] | null
        }
        Returns: { tracking_code: string }[]
      }
      submit_trade_in_request: {
        Args: {
          _customer_name: string
          _phone: string
          _email?: string | null
          _device_brand?: string | null
          _device_model?: string | null
          _storage?: string | null
          _condition?: string | null
          _accessories?: string | null
          _faults?: string | null
          _image_urls?: string[] | null
        }
        Returns: { tracking_code: string }[]
      }
      submit_pre_order_request: {
        Args: {
          _customer_name: string
          _phone: string
          _email?: string | null
          _item_name?: string | null
          _details?: string | null
          _product_id?: string | null
          _quantity?: number | null
        }
        Returns: { tracking_code: string }[]
      }
      submit_sell_request: {
        Args: {
          _customer_name: string
          _phone: string
          _email?: string | null
          _device_brand?: string | null
          _device_model?: string | null
          _storage?: string | null
          _condition?: string | null
          _asking_price?: number | null
          _faults?: string | null
          _image_urls?: string[] | null
        }
        Returns: { tracking_code: string }[]
      }
      create_request_upload_session: {
        Args: { _client_ip: string; _user_id: string }
        Returns: string
      }
      release_request_upload_slot: {
        Args: { _object_name: string }
        Returns: undefined
      }
      has_permission: {
        Args: { _perm: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_admin_role: { Args: never; Returns: string }
      place_order: {
        Args: {
          _area: string
          _city: string
          _contact_name: string
          _contact_phone: string
          _delivery_method: string
          _instructions: string
          _items: Json
          _landmark: string
          _notes: string
          _payment_method: string
          _region: string
          _street_address: string
        }
        Returns: {
          order_id: string
          order_number: string
          total: number
        }[]
      }
      place_order_v2: {
        Args: {
          _area: string
          _city: string
          _client_reference?: string | null
          _contact_name: string
          _contact_phone: string
          _delivery_method: string
          _instructions: string
          _items: Json
          _landmark: string
          _notes: string
          _payment_method: string
          _region: string
          _street_address: string
        }
        Returns: {
          order_id: string
          order_number: string
          total: number
        }[]
      }
      place_order_v3: {
        Args: {
          _accept_policies?: boolean
          _area: string
          _city: string
          _client_reference?: string | null
          _contact_name: string
          _contact_phone: string
          _delivery_method: string
          _instructions: string
          _items: Json
          _landmark: string
          _notes: string
          _payment_method: string
          _region: string
          _street_address: string
        }
        Returns: {
          order_id: string
          order_number: string
          total: number
        }[]
      }
      record_registration_policy_acceptance: {
        Args: never
        Returns: {
          accepted_at: string
          policy_type: string
          policy_version: string
        }[]
      }
      report_order_payment: {
        Args: { _order_id: string }
        Returns: {
          order_id: string
          order_number: string
          payment_reported_at: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          total: number
        }[]
      },
      create_deletion_request: {
        Args: { _user_id: string }
        Returns: string
      },
      preserve_account_data_for_deletion: {
        Args: { _user_id: string }
        Returns: undefined
      },
      fail_deletion: {
        Args: { _user_id: string; _error_message: string }
        Returns: undefined
      },
      mark_auth_deletion_pending: {
        Args: { _user_id: string }
        Returns: undefined
      },
      complete_deletion: {
        Args: { _user_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "staff" | "customer" | "super_admin"
      order_status:
        | "pending"
        | "confirmed"
        | "processing"
        | "shipped"
        | "delivered"
        | "cancelled"
      payment_status: "unpaid" | "paid" | "refunded" | "failed"
      product_status: "draft" | "active" | "archived"
      request_status:
        | "submitted"
        | "reviewing"
        | "quoted"
        | "accepted"
        | "in_progress"
        | "ready"
        | "completed"
        | "declined"
        | "cancelled"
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
      app_role: ["admin", "staff", "customer", "super_admin"],
      order_status: [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ],
      payment_status: ["unpaid", "paid", "refunded", "failed"],
      product_status: ["draft", "active", "archived"],
      request_status: [
        "submitted",
        "reviewing",
        "quoted",
        "accepted",
        "in_progress",
        "ready",
        "completed",
        "declined",
        "cancelled",
      ],
    },
  },
} as const
