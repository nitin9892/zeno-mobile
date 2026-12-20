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
      addresses: {
        Row: {
          city: string
          created_at: string
          customer_id: string
          id: string
          is_default: boolean
          label: string
          line1: string
          line2: string | null
          organization_id: string
          phone: string
          postal_code: string
          recipient_name: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          customer_id: string
          id?: string
          is_default?: boolean
          label?: string
          line1: string
          line2?: string | null
          organization_id: string
          phone: string
          postal_code: string
          recipient_name: string
          state: string
          updated_at?: string
        }
        Update: {
          city?: string
          created_at?: string
          customer_id?: string
          id?: string
          is_default?: boolean
          label?: string
          line1?: string
          line2?: string | null
          organization_id?: string
          phone?: string
          postal_code?: string
          recipient_name?: string
          state?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addresses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_role: string | null
          actor_user_id: string | null
          branch_id: string | null
          created_at: string
          id: number
          new_data: Json | null
          old_data: Json | null
          organization_id: string | null
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_role?: string | null
          actor_user_id?: string | null
          branch_id?: string | null
          created_at?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string | null
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          actor_role?: string | null
          actor_user_id?: string | null
          branch_id?: string | null
          created_at?: string
          id?: never
          new_data?: Json | null
          old_data?: Json | null
          organization_id?: string | null
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      branch_membership_permissions: {
        Row: {
          branch_membership_id: string
          created_at: string
          effect: Database["public"]["Enums"]["permission_effect"]
          granted_by: string | null
          id: string
          permission_key: string
        }
        ComputedFields: never
        Insert: {
          branch_membership_id: string
          created_at?: string
          effect: Database["public"]["Enums"]["permission_effect"]
          granted_by?: string | null
          id?: string
          permission_key: string
        }
        Update: {
          branch_membership_id?: string
          created_at?: string
          effect?: Database["public"]["Enums"]["permission_effect"]
          granted_by?: string | null
          id?: string
          permission_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_membership_permissions_branch_membership_id_fkey"
            columns: ["branch_membership_id"]
            isOneToOne: false
            referencedRelation: "branch_memberships"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_membership_permissions_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      branch_memberships: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          is_active: boolean
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_memberships_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_memberships_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "branch_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address_line1: string
          address_line2: string | null
          city: string
          code: string
          created_at: string
          email: string | null
          gstin: string | null
          id: string
          is_active: boolean
          is_warehouse: boolean
          name: string
          operating_hours: NonNullable<Json>
          organization_id: string
          phone: string | null
          postal_code: string
          slug: string
          state: string
          supports_buyback: boolean
          supports_pan_india_shipping: boolean
          supports_pickup: boolean
          supports_repairs: boolean
          supports_retail: boolean
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_line1: string
          address_line2?: string | null
          city: string
          code: string
          created_at?: string
          email?: string | null
          gstin?: string | null
          id?: string
          is_active?: boolean
          is_warehouse?: boolean
          name: string
          operating_hours?: NonNullable<Json>
          organization_id: string
          phone?: string | null
          postal_code: string
          slug: string
          state: string
          supports_buyback?: boolean
          supports_pan_india_shipping?: boolean
          supports_pickup?: boolean
          supports_repairs?: boolean
          supports_retail?: boolean
          timezone?: string
          updated_at?: string
        }
        Update: {
          address_line1?: string
          address_line2?: string | null
          city?: string
          code?: string
          created_at?: string
          email?: string | null
          gstin?: string | null
          id?: string
          is_active?: boolean
          is_warehouse?: boolean
          name?: string
          operating_hours?: NonNullable<Json>
          organization_id?: string
          phone?: string | null
          postal_code?: string
          slug?: string
          state?: string
          supports_buyback?: boolean
          supports_pan_india_shipping?: boolean
          supports_pickup?: boolean
          supports_repairs?: boolean
          supports_retail?: boolean
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          logo_path: string | null
          name: string
          organization_id: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_path?: string | null
          name: string
          organization_id: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          logo_path?: string | null
          name?: string
          organization_id?: string
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brands_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      cart_items: {
        Row: {
          cart_id: string
          created_at: string
          device_unit_id: string | null
          id: string
          quantity: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          cart_id: string
          created_at?: string
          device_unit_id?: string | null
          id?: string
          quantity?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          cart_id?: string
          created_at?: string
          device_unit_id?: string | null
          id?: string
          quantity?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          created_at: string
          fulfillment_type: Database["public"]["Enums"]["order_fulfillment_type"]
          guest_token_hash: string | null
          id: string
          organization_id: string
          preferred_branch_id: string | null
          profile_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fulfillment_type?: Database["public"]["Enums"]["order_fulfillment_type"]
          guest_token_hash?: string | null
          id?: string
          organization_id: string
          preferred_branch_id?: string | null
          profile_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fulfillment_type?: Database["public"]["Enums"]["order_fulfillment_type"]
          guest_token_hash?: string | null
          id?: string
          organization_id?: string
          preferred_branch_id?: string | null
          profile_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "carts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carts_preferred_branch_id_fkey"
            columns: ["preferred_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carts_preferred_branch_id_fkey"
            columns: ["preferred_branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "carts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          organization_id: string
          parent_id: string | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          parent_id?: string | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          gstin: string | null
          id: string
          notes: string | null
          organization_id: string
          phone: string
          primary_branch_id: string | null
          profile_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          gstin?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          phone: string
          primary_branch_id?: string | null
          profile_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          gstin?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          phone?: string
          primary_branch_id?: string | null
          profile_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_primary_branch_id_fkey"
            columns: ["primary_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_primary_branch_id_fkey"
            columns: ["primary_branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customers_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_deal_branches: {
        Row: {
          branch_id: string
          deal_id: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          deal_id: string
          organization_id: string
        }
        Update: {
          branch_id?: string
          deal_id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_deal_branches_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_branches_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_branches_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "daily_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_branches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_deal_items: {
        Row: {
          allocated_qty: number
          created_at: string
          deal_id: string
          deal_price_paise: number
          id: string
          organization_id: string
          original_price_paise: number
          redeemed_qty: number
          reserved_qty: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          allocated_qty: number
          created_at?: string
          deal_id: string
          deal_price_paise: number
          id?: string
          organization_id: string
          original_price_paise: number
          redeemed_qty?: number
          reserved_qty?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          allocated_qty?: number
          created_at?: string
          deal_id?: string
          deal_price_paise?: number
          id?: string
          organization_id?: string
          original_price_paise?: number
          redeemed_qty?: number
          reserved_qty?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_deal_items_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "daily_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_deal_redemptions: {
        Row: {
          branch_id: string
          created_at: string
          customer_id: string
          deal_id: string
          deal_item_id: string
          id: string
          order_id: string | null
          organization_id: string
          quantity: number
          sale_id: string | null
          status: string
          unit_deal_paise: number
          unit_original_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          customer_id: string
          deal_id: string
          deal_item_id: string
          id?: string
          order_id?: string | null
          organization_id: string
          quantity: number
          sale_id?: string | null
          status?: string
          unit_deal_paise: number
          unit_original_paise: number
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          customer_id?: string
          deal_id?: string
          deal_item_id?: string
          id?: string
          order_id?: string | null
          organization_id?: string
          quantity?: number
          sale_id?: string | null
          status?: string
          unit_deal_paise?: number
          unit_original_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_deal_redemptions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_redemptions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_redemptions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_redemptions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "daily_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_redemptions_deal_item_id_fkey"
            columns: ["deal_item_id"]
            isOneToOne: false
            referencedRelation: "daily_deal_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_redemptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deal_redemptions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_deals: {
        Row: {
          badge_text: string
          banner_storage_path: string | null
          cancelled_at: string | null
          cancelled_by: string | null
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          is_featured: boolean
          max_per_customer: number
          organization_id: string
          slug: string
          starts_at: string
          status: Database["public"]["Enums"]["deal_status"]
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge_text?: string
          banner_storage_path?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          is_featured?: boolean
          max_per_customer?: number
          organization_id: string
          slug: string
          starts_at: string
          status?: Database["public"]["Enums"]["deal_status"]
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          badge_text?: string
          banner_storage_path?: string | null
          cancelled_at?: string | null
          cancelled_by?: string | null
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          is_featured?: boolean
          max_per_customer?: number
          organization_id?: string
          slug?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["deal_status"]
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_deals_cancelled_by_fkey"
            columns: ["cancelled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "daily_deals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      deal_events: {
        Row: {
          branch_id: string | null
          created_at: string
          deal_id: string
          event_type: string
          id: number
          organization_id: string
          session_key: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          deal_id: string
          event_type: string
          id?: never
          organization_id: string
          session_key?: string | null
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          deal_id?: string
          event_type?: string
          id?: never
          organization_id?: string
          session_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deal_events_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_events_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_events_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "daily_deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deal_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      device_unit_costs: {
        Row: {
          branch_id: string
          created_at: string
          device_unit_id: string
          organization_id: string
          purchase_price_paise: number
          supplier_id: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          device_unit_id: string
          organization_id: string
          purchase_price_paise: number
          supplier_id?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          device_unit_id?: string
          organization_id?: string
          purchase_price_paise?: number
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_unit_costs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_costs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_costs_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: true
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_costs_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: true
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_costs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_costs_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      device_unit_identifiers: {
        Row: {
          branch_id: string
          created_at: string
          device_unit_id: string
          imei_1: string
          imei_2: string | null
          organization_id: string
          serial_number: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          device_unit_id: string
          imei_1: string
          imei_2?: string | null
          organization_id: string
          serial_number?: string | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          device_unit_id?: string
          imei_1?: string
          imei_2?: string | null
          organization_id?: string
          serial_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_unit_identifiers_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_identifiers_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_identifiers_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: true
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_identifiers_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: true
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_unit_identifiers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      device_units: {
        Row: {
          accessories_included: NonNullable<Json>
          battery_health_pct: number | null
          battery_health_verified: boolean
          body_condition: string | null
          branch_id: string
          condition_grade:
            | Database["public"]["Enums"]["device_condition_grade"]
            | null
          condition_type: Database["public"]["Enums"]["device_condition_type"]
          created_at: string
          id: string
          imei_last4: string | null
          is_listed_online: boolean
          notes: string | null
          organization_id: string
          purchase_item_id: string | null
          screen_condition: string | null
          selling_price_paise: number | null
          status: Database["public"]["Enums"]["device_unit_status"]
          unit_code: string
          updated_at: string
          variant_id: string
          warranty_months: number
        }
        ComputedFields: never
        Insert: {
          accessories_included?: NonNullable<Json>
          battery_health_pct?: number | null
          battery_health_verified?: boolean
          body_condition?: string | null
          branch_id: string
          condition_grade?:
            | Database["public"]["Enums"]["device_condition_grade"]
            | null
          condition_type?: Database["public"]["Enums"]["device_condition_type"]
          created_at?: string
          id?: string
          imei_last4?: string | null
          is_listed_online?: boolean
          notes?: string | null
          organization_id: string
          purchase_item_id?: string | null
          screen_condition?: string | null
          selling_price_paise?: number | null
          status?: Database["public"]["Enums"]["device_unit_status"]
          unit_code: string
          updated_at?: string
          variant_id: string
          warranty_months?: number
        }
        Update: {
          accessories_included?: NonNullable<Json>
          battery_health_pct?: number | null
          battery_health_verified?: boolean
          body_condition?: string | null
          branch_id?: string
          condition_grade?:
            | Database["public"]["Enums"]["device_condition_grade"]
            | null
          condition_type?: Database["public"]["Enums"]["device_condition_type"]
          created_at?: string
          id?: string
          imei_last4?: string | null
          is_listed_online?: boolean
          notes?: string | null
          organization_id?: string
          purchase_item_id?: string | null
          screen_condition?: string | null
          selling_price_paise?: number | null
          status?: Database["public"]["Enums"]["device_unit_status"]
          unit_code?: string
          updated_at?: string
          variant_id?: string
          warranty_months?: number
        }
        Relationships: [
          {
            foreignKeyName: "device_units_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_units_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_units_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_units_purchase_item_id_fkey"
            columns: ["purchase_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_units_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      diagnostics: {
        Row: {
          branch_id: string
          created_at: string
          estimated_hours: number
          findings: string
          id: string
          is_liquid_damaged: boolean
          is_power_on: boolean
          organization_id: string
          recommended_action: string | null
          technician_id: string
          ticket_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          estimated_hours?: number
          findings: string
          id?: string
          is_liquid_damaged?: boolean
          is_power_on?: boolean
          organization_id: string
          recommended_action?: string | null
          technician_id: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          estimated_hours?: number
          findings?: string
          id?: string
          is_liquid_damaged?: boolean
          is_power_on?: boolean
          organization_id?: string
          recommended_action?: string | null
          technician_id?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "diagnostics_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostics_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostics_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostics_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "diagnostics_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_requests: {
        Row: {
          admitted_device_unit_id: string | null
          branch_id: string
          completed_at: string | null
          created_at: string
          customer_id: string
          declared_condition: string
          defects_summary: string | null
          device_age_months: number
          device_brand: string
          device_model: string
          exchange_code: string
          expected_price_paise: number | null
          id: string
          organization_id: string
          photo_paths: NonNullable<Json>
          repair_history: string | null
          status: Database["public"]["Enums"]["exchange_status"]
          storage_label: string
          submitted_at: string
          tracking_phone_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admitted_device_unit_id?: string | null
          branch_id: string
          completed_at?: string | null
          created_at?: string
          customer_id: string
          declared_condition: string
          defects_summary?: string | null
          device_age_months: number
          device_brand: string
          device_model: string
          exchange_code: string
          expected_price_paise?: number | null
          id?: string
          organization_id: string
          photo_paths?: NonNullable<Json>
          repair_history?: string | null
          status?: Database["public"]["Enums"]["exchange_status"]
          storage_label: string
          submitted_at?: string
          tracking_phone_hash: string
          updated_at?: string
        }
        Update: {
          admitted_device_unit_id?: string | null
          branch_id?: string
          completed_at?: string | null
          created_at?: string
          customer_id?: string
          declared_condition?: string
          defects_summary?: string | null
          device_age_months?: number
          device_brand?: string
          device_model?: string
          exchange_code?: string
          expected_price_paise?: number | null
          id?: string
          organization_id?: string
          photo_paths?: NonNullable<Json>
          repair_history?: string | null
          status?: Database["public"]["Enums"]["exchange_status"]
          storage_label?: string
          submitted_at?: string
          tracking_phone_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_requests_admitted_device_unit_id_fkey"
            columns: ["admitted_device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_requests_admitted_device_unit_id_fkey"
            columns: ["admitted_device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_requests_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_requests_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_valuations: {
        Row: {
          battery_pct: number | null
          battery_verified: boolean
          body_condition: string
          branch_id: string
          created_at: string
          customer_responded_at: string | null
          defects_found: string | null
          id: string
          inspection_grade: Database["public"]["Enums"]["device_condition_grade"]
          inspector_id: string
          inspector_notes: string | null
          offered_amount_paise: number
          organization_id: string
          request_id: string
          screen_condition: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          battery_pct?: number | null
          battery_verified?: boolean
          body_condition: string
          branch_id: string
          created_at?: string
          customer_responded_at?: string | null
          defects_found?: string | null
          id?: string
          inspection_grade: Database["public"]["Enums"]["device_condition_grade"]
          inspector_id: string
          inspector_notes?: string | null
          offered_amount_paise: number
          organization_id: string
          request_id: string
          screen_condition: string
          status?: string
          updated_at?: string
        }
        Update: {
          battery_pct?: number | null
          battery_verified?: boolean
          body_condition?: string
          branch_id?: string
          created_at?: string
          customer_responded_at?: string | null
          defects_found?: string | null
          id?: string
          inspection_grade?: Database["public"]["Enums"]["device_condition_grade"]
          inspector_id?: string
          inspector_notes?: string | null
          offered_amount_paise?: number
          organization_id?: string
          request_id?: string
          screen_condition?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exchange_valuations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_valuations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_valuations_inspector_id_fkey"
            columns: ["inspector_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_valuations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exchange_valuations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "exchange_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount_paise: number
          approved_by: string | null
          branch_id: string
          category: Database["public"]["Enums"]["expense_category"]
          created_at: string
          expense_date: string
          id: string
          notes: string | null
          organization_id: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          receipt_ref: string | null
          recorded_by: string
          status: Database["public"]["Enums"]["expense_status"]
          title: string
          updated_at: string
          vendor_name: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          approved_by?: string | null
          branch_id: string
          category: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          expense_date?: string
          id?: string
          notes?: string | null
          organization_id: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          receipt_ref?: string | null
          recorded_by: string
          status?: Database["public"]["Enums"]["expense_status"]
          title: string
          updated_at?: string
          vendor_name?: string | null
        }
        Update: {
          amount_paise?: number
          approved_by?: string | null
          branch_id?: string
          category?: Database["public"]["Enums"]["expense_category"]
          created_at?: string
          expense_date?: string
          id?: string
          notes?: string | null
          organization_id?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          receipt_ref?: string | null
          recorded_by?: string
          status?: Database["public"]["Enums"]["expense_status"]
          title?: string
          updated_at?: string
          vendor_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_balances: {
        Row: {
          branch_id: string
          id: string
          low_stock_threshold: number
          on_hand_qty: number
          organization_id: string
          reserved_qty: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          id?: string
          low_stock_threshold?: number
          on_hand_qty?: number
          organization_id: string
          reserved_qty?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          branch_id?: string
          id?: string
          low_stock_threshold?: number
          on_hand_qty?: number
          organization_id?: string
          reserved_qty?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_balances_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_balances_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_balances_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_balances_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          actor_user_id: string | null
          after_qty: number
          before_qty: number
          branch_id: string
          created_at: string
          device_unit_id: string | null
          id: number
          movement_type: Database["public"]["Enums"]["inventory_movement_type"]
          note: string | null
          organization_id: string
          quantity_delta: number
          reference_id: string
          reference_type: string
          unit_cost_paise: number | null
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          after_qty: number
          before_qty: number
          branch_id: string
          created_at?: string
          device_unit_id?: string | null
          id?: never
          movement_type: Database["public"]["Enums"]["inventory_movement_type"]
          note?: string | null
          organization_id: string
          quantity_delta: number
          reference_id: string
          reference_type: string
          unit_cost_paise?: number | null
          variant_id: string
        }
        Update: {
          actor_user_id?: string | null
          after_qty?: number
          before_qty?: number
          branch_id?: string
          created_at?: string
          device_unit_id?: string | null
          id?: never
          movement_type?: Database["public"]["Enums"]["inventory_movement_type"]
          note?: string | null
          organization_id?: string
          quantity_delta?: number
          reference_id?: string
          reference_type?: string
          unit_cost_paise?: number | null
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          branch_id: string | null
          channel: string
          created_at: string
          customer_id: string | null
          delivery_status: string
          event_type: string
          id: string
          is_read: boolean
          metadata: NonNullable<Json>
          organization_id: string
          profile_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          branch_id?: string | null
          channel?: string
          created_at?: string
          customer_id?: string | null
          delivery_status?: string
          event_type: string
          id?: string
          is_read?: boolean
          metadata?: NonNullable<Json>
          organization_id: string
          profile_id?: string | null
          title: string
        }
        Update: {
          body?: string
          branch_id?: string | null
          channel?: string
          created_at?: string
          customer_id?: string | null
          delivery_status?: string
          event_type?: string
          id?: string
          is_read?: boolean
          metadata?: NonNullable<Json>
          organization_id?: string
          profile_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          deal_item_id: string | null
          device_unit_id: string | null
          gst_paise: number
          gst_rate_bps: number
          id: string
          line_total_paise: number
          order_id: string
          organization_id: string
          quantity: number
          sku_snapshot: string
          taxable_paise: number
          title_snapshot: string
          unit_price_paise: number
          variant_id: string
          warranty_months: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deal_item_id?: string | null
          device_unit_id?: string | null
          gst_paise: number
          gst_rate_bps: number
          id?: string
          line_total_paise: number
          order_id: string
          organization_id: string
          quantity: number
          sku_snapshot: string
          taxable_paise: number
          title_snapshot: string
          unit_price_paise: number
          variant_id: string
          warranty_months?: number
        }
        Update: {
          created_at?: string
          deal_item_id?: string | null
          device_unit_id?: string | null
          gst_paise?: number
          gst_rate_bps?: number
          id?: string
          line_total_paise?: number
          order_id?: string
          organization_id?: string
          quantity?: number
          sku_snapshot?: string
          taxable_paise?: number
          title_snapshot?: string
          unit_price_paise?: number
          variant_id?: string
          warranty_months?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_deal_item_id_fkey"
            columns: ["deal_item_id"]
            isOneToOne: false
            referencedRelation: "daily_deal_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          branch_id: string
          cancelled_at: string | null
          courier_name: string | null
          created_at: string
          customer_id: string
          discount_paise: number
          fulfilled_at: string | null
          fulfillment_type: Database["public"]["Enums"]["order_fulfillment_type"]
          id: string
          notes: string | null
          order_number: string
          organization_id: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          placed_at: string
          shipping_address: Json | null
          shipping_paise: number
          status: Database["public"]["Enums"]["order_status"]
          stock_finalized: boolean
          subtotal_paise: number
          surprise_gift_included: boolean
          surprise_gift_note: string | null
          tax_paise: number
          total_paise: number
          tracking_awb: string | null
          tracking_token_hash: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          cancelled_at?: string | null
          courier_name?: string | null
          created_at?: string
          customer_id: string
          discount_paise?: number
          fulfilled_at?: string | null
          fulfillment_type: Database["public"]["Enums"]["order_fulfillment_type"]
          id?: string
          notes?: string | null
          order_number: string
          organization_id: string
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          placed_at?: string
          shipping_address?: Json | null
          shipping_paise?: number
          status?: Database["public"]["Enums"]["order_status"]
          stock_finalized?: boolean
          subtotal_paise: number
          surprise_gift_included?: boolean
          surprise_gift_note?: string | null
          tax_paise?: number
          total_paise: number
          tracking_awb?: string | null
          tracking_token_hash?: string | null
          updated_at?: string
        }
        Update: {
          branch_id?: string
          cancelled_at?: string | null
          courier_name?: string | null
          created_at?: string
          customer_id?: string
          discount_paise?: number
          fulfilled_at?: string | null
          fulfillment_type?: Database["public"]["Enums"]["order_fulfillment_type"]
          id?: string
          notes?: string | null
          order_number?: string
          organization_id?: string
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          placed_at?: string
          shipping_address?: Json | null
          shipping_paise?: number
          status?: Database["public"]["Enums"]["order_status"]
          stock_finalized?: boolean
          subtotal_paise?: number
          surprise_gift_included?: boolean
          surprise_gift_note?: string | null
          tax_paise?: number
          total_paise?: number
          tracking_awb?: string | null
          tracking_token_hash?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_courier_directory: {
        Row: {
          display_name: string
          is_default: boolean
          is_enabled: boolean
          organization_id: string
          pickup_location_code: string
          provider: string
          tracking_url_template: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          is_default?: boolean
          is_enabled?: boolean
          organization_id: string
          pickup_location_code?: string
          provider: string
          tracking_url_template?: string
          updated_at?: string
        }
        Update: {
          display_name?: string
          is_default?: boolean
          is_enabled?: boolean
          organization_id?: string
          pickup_location_code?: string
          provider?: string
          tracking_url_template?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_courier_directory_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_integrations: {
        Row: {
          category: string
          created_at: string
          display_name: string
          encrypted_secrets: string | null
          id: string
          is_default: boolean
          is_enabled: boolean
          last_verification_message: string | null
          last_verification_status: string
          last_verified_at: string | null
          mode: string
          organization_id: string
          provider: string
          public_config: NonNullable<Json>
          secret_hints: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          display_name: string
          encrypted_secrets?: string | null
          id?: string
          is_default?: boolean
          is_enabled?: boolean
          last_verification_message?: string | null
          last_verification_status?: string
          last_verified_at?: string | null
          mode?: string
          organization_id: string
          provider: string
          public_config?: NonNullable<Json>
          secret_hints?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          display_name?: string
          encrypted_secrets?: string | null
          id?: string
          is_default?: boolean
          is_enabled?: boolean
          last_verification_message?: string | null
          last_verification_status?: string
          last_verified_at?: string | null
          mode?: string
          organization_id?: string
          provider?: string
          public_config?: NonNullable<Json>
          secret_hints?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organization_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_integrations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_settings: {
        Row: {
          brand_config: NonNullable<Json>
          gst_config: NonNullable<Json>
          organization_id: string
          repair_config: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_config?: NonNullable<Json>
          gst_config?: NonNullable<Json>
          organization_id: string
          repair_config?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          brand_config?: NonNullable<Json>
          gst_config?: NonNullable<Json>
          organization_id?: string
          repair_config?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          default_currency: string
          id: string
          is_active: boolean
          name: string
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_currency?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_currency?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      part_movements: {
        Row: {
          actor_user_id: string | null
          after_qty: number
          before_qty: number
          branch_id: string
          created_at: string
          id: number
          movement_type: Database["public"]["Enums"]["part_movement_type"]
          note: string | null
          organization_id: string
          quantity_delta: number
          reference_id: string
          spare_part_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          after_qty: number
          before_qty: number
          branch_id: string
          created_at?: string
          id?: never
          movement_type: Database["public"]["Enums"]["part_movement_type"]
          note?: string | null
          organization_id: string
          quantity_delta: number
          reference_id: string
          spare_part_id: string
        }
        Update: {
          actor_user_id?: string | null
          after_qty?: number
          before_qty?: number
          branch_id?: string
          created_at?: string
          id?: never
          movement_type?: Database["public"]["Enums"]["part_movement_type"]
          note?: string | null
          organization_id?: string
          quantity_delta?: number
          reference_id?: string
          spare_part_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "part_movements_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_movements_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_movements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_movements_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
        ]
      }
      part_usage: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          issued_by: string | null
          organization_id: string
          quantity: number
          requested_by: string
          spare_part_id: string
          status: Database["public"]["Enums"]["part_usage_status"]
          ticket_id: string
          unit_selling_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          issued_by?: string | null
          organization_id: string
          quantity: number
          requested_by: string
          spare_part_id: string
          status?: Database["public"]["Enums"]["part_usage_status"]
          ticket_id: string
          unit_selling_paise: number
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          issued_by?: string | null
          organization_id?: string
          quantity?: number
          requested_by?: string
          spare_part_id?: string
          status?: Database["public"]["Enums"]["part_usage_status"]
          ticket_id?: string
          unit_selling_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "part_usage_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_issued_by_fkey"
            columns: ["issued_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "part_usage_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_paise: number
          branch_id: string
          created_at: string
          customer_id: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          order_id: string | null
          organization_id: string
          paid_at: string
          payment_proof_path: string | null
          provider: string
          provider_ref: string | null
          recorded_by: string | null
          repair_ticket_id: string | null
          sale_id: string | null
          status: Database["public"]["Enums"]["payment_status"]
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          branch_id: string
          created_at?: string
          customer_id?: string | null
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          order_id?: string | null
          organization_id: string
          paid_at?: string
          payment_proof_path?: string | null
          provider?: string
          provider_ref?: string | null
          recorded_by?: string | null
          repair_ticket_id?: string | null
          sale_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount_paise?: number
          branch_id?: string
          created_at?: string
          customer_id?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          order_id?: string | null
          organization_id?: string
          paid_at?: string
          payment_proof_path?: string | null
          provider?: string
          provider_ref?: string | null
          recorded_by?: string | null
          repair_ticket_id?: string | null
          sale_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_repair_ticket_id_fkey"
            columns: ["repair_ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string
          created_at: string
          device_unit_id: string | null
          id: string
          is_primary: boolean
          organization_id: string
          product_id: string
          sort_order: number
          storage_path: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text: string
          created_at?: string
          device_unit_id?: string | null
          id?: string
          is_primary?: boolean
          organization_id: string
          product_id: string
          sort_order?: number
          storage_path: string
          variant_id?: string | null
        }
        Update: {
          alt_text?: string
          created_at?: string
          device_unit_id?: string | null
          id?: string
          is_primary?: boolean
          organization_id?: string
          product_id?: string
          sort_order?: number
          storage_path?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_images_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          color_hex: string | null
          color_name: string | null
          condition_type: Database["public"]["Enums"]["device_condition_type"]
          created_at: string
          gst_rate_bps: number
          id: string
          is_active: boolean
          is_margin_scheme: boolean
          is_serialized: boolean
          mrp_paise: number
          organization_id: string
          product_id: string
          ram_label: string | null
          selling_price_paise: number
          sku: string
          storage_label: string | null
          title: string
          updated_at: string
          warranty_months: number
        }
        ComputedFields: never
        Insert: {
          color_hex?: string | null
          color_name?: string | null
          condition_type?: Database["public"]["Enums"]["device_condition_type"]
          created_at?: string
          gst_rate_bps?: number
          id?: string
          is_active?: boolean
          is_margin_scheme?: boolean
          is_serialized?: boolean
          mrp_paise: number
          organization_id: string
          product_id: string
          ram_label?: string | null
          selling_price_paise: number
          sku: string
          storage_label?: string | null
          title: string
          updated_at?: string
          warranty_months?: number
        }
        Update: {
          color_hex?: string | null
          color_name?: string | null
          condition_type?: Database["public"]["Enums"]["device_condition_type"]
          created_at?: string
          gst_rate_bps?: number
          id?: string
          is_active?: boolean
          is_margin_scheme?: boolean
          is_serialized?: boolean
          mrp_paise?: number
          organization_id?: string
          product_id?: string
          ram_label?: string | null
          selling_price_paise?: number
          sku?: string
          storage_label?: string | null
          title?: string
          updated_at?: string
          warranty_months?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          brand_id: string
          category_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_featured: boolean
          model_code: string | null
          name: string
          organization_id: string
          product_type: Database["public"]["Enums"]["product_type"]
          short_summary: string | null
          slug: string
          specs: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          category_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          model_code?: string | null
          name: string
          organization_id: string
          product_type?: Database["public"]["Enums"]["product_type"]
          short_summary?: string | null
          slug: string
          specs?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          brand_id?: string
          category_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          model_code?: string | null
          name?: string
          organization_id?: string
          product_type?: Database["public"]["Enums"]["product_type"]
          short_summary?: string | null
          slug?: string
          specs?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          default_branch_id: string | null
          default_organization_id: string | null
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          default_branch_id?: string | null
          default_organization_id?: string | null
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          default_branch_id?: string | null
          default_organization_id?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_default_branch_id_fkey"
            columns: ["default_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_default_branch_id_fkey"
            columns: ["default_branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_default_organization_id_fkey"
            columns: ["default_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_items: {
        Row: {
          created_at: string
          id: string
          ordered_qty: number
          organization_id: string
          purchase_order_id: string
          received_qty: number
          unit_cost_paise: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ordered_qty: number
          organization_id: string
          purchase_order_id: string
          received_qty?: number
          unit_cost_paise: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ordered_qty?: number
          organization_id?: string
          purchase_order_id?: string
          received_qty?: number
          unit_cost_paise?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          branch_id: string
          created_at: string
          created_by: string | null
          expected_at: string | null
          id: string
          notes: string | null
          organization_id: string
          po_number: string
          received_at: string | null
          status: Database["public"]["Enums"]["purchase_order_status"]
          supplier_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          created_by?: string | null
          expected_at?: string | null
          id?: string
          notes?: string | null
          organization_id: string
          po_number: string
          received_at?: string | null
          status?: Database["public"]["Enums"]["purchase_order_status"]
          supplier_id: string
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          created_by?: string | null
          expected_at?: string | null
          id?: string
          notes?: string | null
          organization_id?: string
          po_number?: string
          received_at?: string | null
          status?: Database["public"]["Enums"]["purchase_order_status"]
          supplier_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount_paise: number
          branch_id: string
          created_at: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string | null
          organization_id: string
          payment_id: string
          processed_by: string
          provider_ref: string | null
          reason: string
          refunded_at: string
          restock_inventory: boolean
          sale_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          branch_id: string
          created_at?: string
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id?: string | null
          organization_id: string
          payment_id: string
          processed_by: string
          provider_ref?: string | null
          reason: string
          refunded_at?: string
          restock_inventory?: boolean
          sale_id?: string | null
        }
        Update: {
          amount_paise?: number
          branch_id?: string
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          order_id?: string | null
          organization_id?: string
          payment_id?: string
          processed_by?: string
          provider_ref?: string | null
          reason?: string
          refunded_at?: string
          restock_inventory?: boolean
          sale_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_processed_by_fkey"
            columns: ["processed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_issue_catalog: {
        Row: {
          created_at: string
          description: string | null
          estimated_turnaround_hours: number
          id: string
          is_active: boolean
          organization_id: string
          slug: string
          sort_order: number
          starting_price_paise: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          estimated_turnaround_hours?: number
          id?: string
          is_active?: boolean
          organization_id: string
          slug: string
          sort_order?: number
          starting_price_paise?: number
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          estimated_turnaround_hours?: number
          id?: string
          is_active?: boolean
          organization_id?: string
          slug?: string
          sort_order?: number
          starting_price_paise?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_issue_catalog_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_jobs: {
        Row: {
          bench_notes: string | null
          branch_id: string
          created_at: string
          id: string
          organization_id: string
          qc_notes: string | null
          qc_reviewed_at: string | null
          qc_reviewed_by: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["repair_job_status"]
          submitted_qc_at: string | null
          technician_id: string
          ticket_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bench_notes?: string | null
          branch_id: string
          created_at?: string
          id?: string
          organization_id: string
          qc_notes?: string | null
          qc_reviewed_at?: string | null
          qc_reviewed_by?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["repair_job_status"]
          submitted_qc_at?: string | null
          technician_id: string
          ticket_id: string
          updated_at?: string
        }
        Update: {
          bench_notes?: string | null
          branch_id?: string
          created_at?: string
          id?: string
          organization_id?: string
          qc_notes?: string | null
          qc_reviewed_at?: string | null
          qc_reviewed_by?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["repair_job_status"]
          submitted_qc_at?: string | null
          technician_id?: string
          ticket_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_jobs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_jobs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_jobs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_jobs_qc_reviewed_by_fkey"
            columns: ["qc_reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_jobs_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_jobs_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: true
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_photos: {
        Row: {
          branch_id: string
          caption: string | null
          created_at: string
          id: string
          organization_id: string
          photo_stage: Database["public"]["Enums"]["repair_photo_stage"]
          storage_path: string
          ticket_id: string
          uploaded_by: string | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          caption?: string | null
          created_at?: string
          id?: string
          organization_id: string
          photo_stage?: Database["public"]["Enums"]["repair_photo_stage"]
          storage_path: string
          ticket_id: string
          uploaded_by?: string | null
        }
        Update: {
          branch_id?: string
          caption?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          photo_stage?: Database["public"]["Enums"]["repair_photo_stage"]
          storage_path?: string
          ticket_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_photos_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_photos_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_photos_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_photos_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_quotation_items: {
        Row: {
          created_at: string
          description: string
          id: string
          item_type: string
          line_total_paise: number
          organization_id: string
          quantity: number
          quotation_id: string
          spare_part_id: string | null
          unit_price_paise: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          id?: string
          item_type: string
          line_total_paise: number
          organization_id: string
          quantity: number
          quotation_id: string
          spare_part_id?: string | null
          unit_price_paise: number
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          item_type?: string
          line_total_paise?: number
          organization_id?: string
          quantity?: number
          quotation_id?: string
          spare_part_id?: string | null
          unit_price_paise?: number
        }
        Relationships: [
          {
            foreignKeyName: "repair_quotation_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_quotation_items_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "repair_quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_quotation_items_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: false
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_quotations: {
        Row: {
          branch_id: string
          created_at: string
          created_by: string
          customer_decision_note: string | null
          decided_at: string | null
          gst_rate_bps: number
          id: string
          notes: string | null
          organization_id: string
          quote_number: string
          status: Database["public"]["Enums"]["repair_quotation_status"]
          subtotal_paise: number
          tax_paise: number
          ticket_id: string
          total_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          created_by: string
          customer_decision_note?: string | null
          decided_at?: string | null
          gst_rate_bps?: number
          id?: string
          notes?: string | null
          organization_id: string
          quote_number: string
          status?: Database["public"]["Enums"]["repair_quotation_status"]
          subtotal_paise: number
          tax_paise: number
          ticket_id: string
          total_paise: number
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          created_by?: string
          customer_decision_note?: string | null
          decided_at?: string | null
          gst_rate_bps?: number
          id?: string
          notes?: string | null
          organization_id?: string
          quote_number?: string
          status?: Database["public"]["Enums"]["repair_quotation_status"]
          subtotal_paise?: number
          tax_paise?: number
          ticket_id?: string
          total_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_quotations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_quotations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_quotations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_quotations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_quotations_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_status_history: {
        Row: {
          actor_role: string | null
          actor_user_id: string | null
          branch_id: string
          created_at: string
          from_status: Database["public"]["Enums"]["repair_status"] | null
          id: number
          note: string | null
          organization_id: string
          ticket_id: string
          to_status: Database["public"]["Enums"]["repair_status"]
        }
        ComputedFields: never
        Insert: {
          actor_role?: string | null
          actor_user_id?: string | null
          branch_id: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["repair_status"] | null
          id?: never
          note?: string | null
          organization_id: string
          ticket_id: string
          to_status: Database["public"]["Enums"]["repair_status"]
        }
        Update: {
          actor_role?: string | null
          actor_user_id?: string | null
          branch_id?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["repair_status"] | null
          id?: never
          note?: string | null
          organization_id?: string
          ticket_id?: string
          to_status?: Database["public"]["Enums"]["repair_status"]
        }
        Relationships: [
          {
            foreignKeyName: "repair_status_history_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_status_history_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_status_history_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_status_history_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_tickets: {
        Row: {
          accessories_left: NonNullable<Json>
          approved_at: string | null
          approved_quotation_id: string | null
          assigned_technician_id: string | null
          booked_at: string
          booking_source: string
          branch_id: string
          cancelled_at: string | null
          created_at: string
          customer_id: string
          customer_notes: string | null
          delivered_at: string | null
          device_brand: string
          device_color: string | null
          device_model: string
          device_unit_id: string | null
          diagnosed_at: string | null
          id: string
          imei_last4: string | null
          intake_condition_notes: string | null
          issue_category: string
          organization_id: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          qc_passed_at: string | null
          ready_at: string | null
          received_at: string | null
          repair_code: string
          reported_issue: string
          status: Database["public"]["Enums"]["repair_status"]
          tracking_phone_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accessories_left?: NonNullable<Json>
          approved_at?: string | null
          approved_quotation_id?: string | null
          assigned_technician_id?: string | null
          booked_at?: string
          booking_source?: string
          branch_id: string
          cancelled_at?: string | null
          created_at?: string
          customer_id: string
          customer_notes?: string | null
          delivered_at?: string | null
          device_brand: string
          device_color?: string | null
          device_model: string
          device_unit_id?: string | null
          diagnosed_at?: string | null
          id?: string
          imei_last4?: string | null
          intake_condition_notes?: string | null
          issue_category: string
          organization_id: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          qc_passed_at?: string | null
          ready_at?: string | null
          received_at?: string | null
          repair_code: string
          reported_issue: string
          status?: Database["public"]["Enums"]["repair_status"]
          tracking_phone_hash: string
          updated_at?: string
        }
        Update: {
          accessories_left?: NonNullable<Json>
          approved_at?: string | null
          approved_quotation_id?: string | null
          assigned_technician_id?: string | null
          booked_at?: string
          booking_source?: string
          branch_id?: string
          cancelled_at?: string | null
          created_at?: string
          customer_id?: string
          customer_notes?: string | null
          delivered_at?: string | null
          device_brand?: string
          device_color?: string | null
          device_model?: string
          device_unit_id?: string | null
          diagnosed_at?: string | null
          id?: string
          imei_last4?: string | null
          intake_condition_notes?: string | null
          issue_category?: string
          organization_id?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          qc_passed_at?: string | null
          ready_at?: string | null
          received_at?: string | null
          repair_code?: string
          reported_issue?: string
          status?: Database["public"]["Enums"]["repair_status"]
          tracking_phone_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_tickets_approved_quote_fkey"
            columns: ["approved_quotation_id"]
            isOneToOne: false
            referencedRelation: "repair_quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_tickets_assigned_technician_id_fkey"
            columns: ["assigned_technician_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_tickets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_tickets_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_tickets_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_tickets_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_tickets_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_tickets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      role_permissions: {
        Row: {
          description: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          description: string
          permission_key: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          description?: string
          permission_key?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      sale_items: {
        Row: {
          created_at: string
          deal_item_id: string | null
          device_unit_id: string | null
          gst_paise: number
          gst_rate_bps: number
          id: string
          imei_last4_snapshot: string | null
          line_total_paise: number
          organization_id: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          taxable_paise: number
          title_snapshot: string
          unit_code_snapshot: string | null
          unit_price_paise: number
          variant_id: string
          warranty_months: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deal_item_id?: string | null
          device_unit_id?: string | null
          gst_paise: number
          gst_rate_bps: number
          id?: string
          imei_last4_snapshot?: string | null
          line_total_paise: number
          organization_id: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          taxable_paise: number
          title_snapshot: string
          unit_code_snapshot?: string | null
          unit_price_paise: number
          variant_id: string
          warranty_months?: number
        }
        Update: {
          created_at?: string
          deal_item_id?: string | null
          device_unit_id?: string | null
          gst_paise?: number
          gst_rate_bps?: number
          id?: string
          imei_last4_snapshot?: string | null
          line_total_paise?: number
          organization_id?: string
          quantity?: number
          sale_id?: string
          sku_snapshot?: string
          taxable_paise?: number
          title_snapshot?: string
          unit_code_snapshot?: string | null
          unit_price_paise?: number
          variant_id?: string
          warranty_months?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_deal_item_id_fkey"
            columns: ["deal_item_id"]
            isOneToOne: false
            referencedRelation: "daily_deal_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          branch_id: string
          cashier_user_id: string
          created_at: string
          customer_id: string
          discount_paise: number
          id: string
          invoice_number: string
          notes: string | null
          order_id: string | null
          organization_id: string
          sold_at: string
          status: Database["public"]["Enums"]["sale_status"]
          subtotal_paise: number
          tax_paise: number
          total_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          cashier_user_id: string
          created_at?: string
          customer_id: string
          discount_paise?: number
          id?: string
          invoice_number: string
          notes?: string | null
          order_id?: string | null
          organization_id: string
          sold_at?: string
          status?: Database["public"]["Enums"]["sale_status"]
          subtotal_paise: number
          tax_paise?: number
          total_paise: number
          updated_at?: string
        }
        Update: {
          branch_id?: string
          cashier_user_id?: string
          created_at?: string
          customer_id?: string
          discount_paise?: number
          id?: string
          invoice_number?: string
          notes?: string | null
          order_id?: string | null
          organization_id?: string
          sold_at?: string
          status?: Database["public"]["Enums"]["sale_status"]
          subtotal_paise?: number
          tax_paise?: number
          total_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_cashier_user_id_fkey"
            columns: ["cashier_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      spare_part_costs: {
        Row: {
          branch_id: string
          created_at: string
          organization_id: string
          spare_part_id: string
          unit_cost_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          organization_id: string
          spare_part_id: string
          unit_cost_paise: number
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          organization_id?: string
          spare_part_id?: string
          unit_cost_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "spare_part_costs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spare_part_costs_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spare_part_costs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spare_part_costs_spare_part_id_fkey"
            columns: ["spare_part_id"]
            isOneToOne: true
            referencedRelation: "spare_parts"
            referencedColumns: ["id"]
          },
        ]
      }
      spare_parts: {
        Row: {
          branch_id: string
          compatible_models: string | null
          created_at: string
          id: string
          is_active: boolean
          low_stock_threshold: number
          name: string
          on_hand_qty: number
          organization_id: string
          part_sku: string
          reserved_qty: number
          unit_selling_paise: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          compatible_models?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name: string
          on_hand_qty?: number
          organization_id: string
          part_sku: string
          reserved_qty?: number
          unit_selling_paise?: number
          updated_at?: string
        }
        Update: {
          branch_id?: string
          compatible_models?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          low_stock_threshold?: number
          name?: string
          on_hand_qty?: number
          organization_id?: string
          part_sku?: string
          reserved_qty?: number
          unit_selling_paise?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "spare_parts_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spare_parts_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spare_parts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_activity: {
        Row: {
          activity_type: string
          branch_id: string
          created_at: string
          id: number
          organization_id: string
          reference_id: string | null
          summary: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          branch_id: string
          created_at?: string
          id?: never
          organization_id: string
          reference_id?: string | null
          summary: string
          user_id: string
        }
        Update: {
          activity_type?: string
          branch_id?: string
          created_at?: string
          id?: never
          organization_id?: string
          reference_id?: string | null
          summary?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_activity_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_activity_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_activity_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_activity_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transfer_items: {
        Row: {
          device_unit_id: string | null
          id: string
          quantity: number
          transfer_id: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          device_unit_id?: string | null
          id?: string
          quantity?: number
          transfer_id: string
          variant_id: string
        }
        Update: {
          device_unit_id?: string | null
          id?: string
          quantity?: number
          transfer_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_transfer_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_items_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_items_transfer_id_fkey"
            columns: ["transfer_id"]
            isOneToOne: false
            referencedRelation: "stock_transfers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfer_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_transfers: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          dispatched_at: string | null
          dispatched_by: string | null
          from_branch_id: string
          id: string
          notes: string | null
          organization_id: string
          received_at: string | null
          received_by: string | null
          requested_at: string
          requested_by: string | null
          status: Database["public"]["Enums"]["stock_transfer_status"]
          to_branch_id: string
          transfer_code: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          dispatched_at?: string | null
          dispatched_by?: string | null
          from_branch_id: string
          id?: string
          notes?: string | null
          organization_id: string
          received_at?: string | null
          received_by?: string | null
          requested_at?: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["stock_transfer_status"]
          to_branch_id: string
          transfer_code: string
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          dispatched_at?: string | null
          dispatched_by?: string | null
          from_branch_id?: string
          id?: string
          notes?: string | null
          organization_id?: string
          received_at?: string | null
          received_by?: string | null
          requested_at?: string
          requested_by?: string | null
          status?: Database["public"]["Enums"]["stock_transfer_status"]
          to_branch_id?: string
          transfer_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stock_transfers_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_dispatched_by_fkey"
            columns: ["dispatched_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_from_branch_id_fkey"
            columns: ["from_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_from_branch_id_fkey"
            columns: ["from_branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_received_by_fkey"
            columns: ["received_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_to_branch_id_fkey"
            columns: ["to_branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_transfers_to_branch_id_fkey"
            columns: ["to_branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_brand_profiles: {
        Row: {
          brand_config: NonNullable<Json>
          organization_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_config?: NonNullable<Json>
          organization_id: string
          updated_at?: string
        }
        Update: {
          brand_config?: NonNullable<Json>
          organization_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "storefront_brand_profiles_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_payment_directory: {
        Row: {
          display_name: string
          is_default: boolean
          is_enabled: boolean
          mode: string
          organization_id: string
          provider: string
          public_details: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          is_default?: boolean
          is_enabled?: boolean
          mode?: string
          organization_id: string
          provider: string
          public_details?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          display_name?: string
          is_default?: boolean
          is_enabled?: boolean
          mode?: string
          organization_id?: string
          provider?: string
          public_details?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "storefront_payment_directory_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_pickup_settings: {
        Row: {
          organization_id: string
          store_collect_enabled: boolean
          store_collect_label: string
          surprise_gift_description: string
          surprise_gift_enabled: boolean
          surprise_gift_min_order_paise: number
          surprise_gift_title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          organization_id: string
          store_collect_enabled?: boolean
          store_collect_label?: string
          surprise_gift_description?: string
          surprise_gift_enabled?: boolean
          surprise_gift_min_order_paise?: number
          surprise_gift_title?: string
          updated_at?: string
        }
        Update: {
          organization_id?: string
          store_collect_enabled?: boolean
          store_collect_label?: string
          surprise_gift_description?: string
          surprise_gift_enabled?: boolean
          surprise_gift_min_order_paise?: number
          surprise_gift_title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "storefront_pickup_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_name: string | null
          created_at: string
          email: string | null
          gstin: string | null
          id: string
          is_active: boolean
          name: string
          organization_id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          gstin?: string | null
          id?: string
          is_active?: boolean
          name: string
          organization_id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_name?: string | null
          created_at?: string
          email?: string | null
          gstin?: string | null
          id?: string
          is_active?: boolean
          name?: string
          organization_id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          branch_id: string
          id: string
          is_active: boolean
          organization_id: string
          technician_id: string
          ticket_id: string
          unassigned_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          branch_id: string
          id?: string
          is_active?: boolean
          organization_id: string
          technician_id: string
          ticket_id: string
          unassigned_at?: string | null
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          branch_id?: string
          id?: string
          is_active?: boolean
          organization_id?: string
          technician_id?: string
          ticket_id?: string
          unassigned_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "technician_assignments_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_assignments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_assignments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_assignments_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_assignments_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_assignments_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      warranties: {
        Row: {
          branch_id: string
          coverage_type: string
          created_at: string
          customer_id: string
          device_label: string
          device_unit_id: string | null
          duration_days: number
          duration_months: number
          ends_at: string
          id: string
          imei_last4: string | null
          order_item_id: string | null
          organization_id: string
          repair_ticket_id: string | null
          sale_item_id: string | null
          source_type: Database["public"]["Enums"]["warranty_source_type"]
          starts_at: string
          status: Database["public"]["Enums"]["warranty_status"]
          terms_summary: string
          variant_id: string | null
          warranty_number: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          coverage_type: string
          created_at?: string
          customer_id: string
          device_label: string
          device_unit_id?: string | null
          duration_days?: number
          duration_months: number
          ends_at: string
          id?: string
          imei_last4?: string | null
          order_item_id?: string | null
          organization_id: string
          repair_ticket_id?: string | null
          sale_item_id?: string | null
          source_type: Database["public"]["Enums"]["warranty_source_type"]
          starts_at?: string
          status?: Database["public"]["Enums"]["warranty_status"]
          terms_summary: string
          variant_id?: string | null
          warranty_number: string
        }
        Update: {
          branch_id?: string
          coverage_type?: string
          created_at?: string
          customer_id?: string
          device_label?: string
          device_unit_id?: string | null
          duration_days?: number
          duration_months?: number
          ends_at?: string
          id?: string
          imei_last4?: string | null
          order_item_id?: string | null
          organization_id?: string
          repair_ticket_id?: string | null
          sale_item_id?: string | null
          source_type?: Database["public"]["Enums"]["warranty_source_type"]
          starts_at?: string
          status?: Database["public"]["Enums"]["warranty_status"]
          terms_summary?: string
          variant_id?: string | null
          warranty_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "warranties_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "device_units"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_device_unit_id_fkey"
            columns: ["device_unit_id"]
            isOneToOne: false
            referencedRelation: "storefront_used_units_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_repair_ticket_id_fkey"
            columns: ["repair_ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_sale_item_id_fkey"
            columns: ["sale_item_id"]
            isOneToOne: false
            referencedRelation: "sale_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranties_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      warranty_claims: {
        Row: {
          branch_id: string
          claim_code: string
          created_at: string
          customer_id: string
          handled_by: string | null
          id: string
          issue_description: string
          organization_id: string
          resolution_notes: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["warranty_claim_status"]
          submitted_at: string
          updated_at: string
          warranty_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          claim_code: string
          created_at?: string
          customer_id: string
          handled_by?: string | null
          id?: string
          issue_description: string
          organization_id: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["warranty_claim_status"]
          submitted_at?: string
          updated_at?: string
          warranty_id: string
        }
        Update: {
          branch_id?: string
          claim_code?: string
          created_at?: string
          customer_id?: string
          handled_by?: string | null
          id?: string
          issue_description?: string
          organization_id?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["warranty_claim_status"]
          submitted_at?: string
          updated_at?: string
          warranty_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "warranty_claims_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranty_claims_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranty_claims_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranty_claims_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranty_claims_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "warranty_claims_warranty_id_fkey"
            columns: ["warranty_id"]
            isOneToOne: false
            referencedRelation: "warranties"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      storefront_branch_stock_v: {
        Row: {
          available_qty: number | null
          branch_id: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "inventory_balances_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_balances_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_balances_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_branches_v: {
        Row: {
          address_line1: string | null
          address_line2: string | null
          city: string | null
          code: string | null
          email: string | null
          id: string | null
          name: string | null
          operating_hours: Json | null
          organization_id: string | null
          phone: string | null
          postal_code: string | null
          slug: string | null
          state: string | null
          supports_buyback: boolean | null
          supports_pan_india_shipping: boolean | null
          supports_pickup: boolean | null
          supports_repairs: boolean | null
          supports_retail: boolean | null
          timezone: string | null
        }
        ComputedFields: never
        Insert: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          code?: string | null
          email?: string | null
          id?: string | null
          name?: string | null
          operating_hours?: Json | null
          organization_id?: string | null
          phone?: string | null
          postal_code?: string | null
          slug?: string | null
          state?: string | null
          supports_buyback?: boolean | null
          supports_pan_india_shipping?: boolean | null
          supports_pickup?: boolean | null
          supports_repairs?: boolean | null
          supports_retail?: boolean | null
          timezone?: string | null
        }
        Update: {
          address_line1?: string | null
          address_line2?: string | null
          city?: string | null
          code?: string | null
          email?: string | null
          id?: string | null
          name?: string | null
          operating_hours?: Json | null
          organization_id?: string | null
          phone?: string | null
          postal_code?: string | null
          slug?: string | null
          state?: string | null
          supports_buyback?: boolean | null
          supports_pan_india_shipping?: boolean | null
          supports_pickup?: boolean | null
          supports_repairs?: boolean | null
          supports_retail?: boolean | null
          timezone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "branches_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_used_units_v: {
        Row: {
          accessories_included: Json | null
          battery_health_pct: number | null
          battery_health_verified: boolean | null
          body_condition: string | null
          branch_id: string | null
          condition_grade:
            | Database["public"]["Enums"]["device_condition_grade"]
            | null
          condition_type:
            | Database["public"]["Enums"]["device_condition_type"]
            | null
          id: string | null
          screen_condition: string | null
          selling_price_paise: number | null
          unit_code: string | null
          variant_id: string | null
          warranty_months: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "device_units_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_units_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "storefront_branches_v"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_units_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      adjust_branch_inventory: {
        Args: {
          p_branch_id: string
          p_note: string
          p_quantity_delta: number
          p_variant_id: string
        }
        Returns: Json
      }
      approve_exchange_buyback: {
        Args: {
          p_imei_1: string
          p_imei_2: string
          p_request_id: string
          p_selling_price_paise: number
          p_serial_number: string
          p_variant_id: string
          p_warranty_months?: number
        }
        Returns: Json
      }
      assign_repair_technician: {
        Args: { p_technician_id: string; p_ticket_id: string }
        Returns: Json
      }
      assign_staff_work_scope: {
        Args: {
          p_branch_id: string
          p_granted_permissions?: string[]
          p_is_active?: boolean
          p_revoked_permissions?: string[]
          p_role: Database["public"]["Enums"]["app_role"]
          p_summary?: string
          p_user_email: string
        }
        Returns: Json
      }
      book_repair_service: {
        Args: {
          p_branch_id: string
          p_customer_email: string
          p_customer_name: string
          p_customer_notes?: string
          p_customer_phone: string
          p_device_brand: string
          p_device_color: string
          p_device_model: string
          p_imei_last4: string
          p_issue_category: string
          p_profile_id: string
          p_repair_prefix?: string
          p_reported_issue: string
        }
        Returns: Json
      }
      cancel_daily_deal: { Args: { p_deal_id: string }; Returns: Json }
      cancel_repair_ticket: {
        Args: { p_reason: string; p_ticket_id: string }
        Returns: Json
      }
      complete_pos_sale: {
        Args: {
          p_branch_id: string
          p_customer_email: string
          p_customer_gstin: string
          p_customer_name: string
          p_customer_phone: string
          p_invoice_prefix?: string
          p_items: Json
          p_notes?: string
          p_payments: Json
          p_warranty_prefix?: string
        }
        Returns: Json
      }
      complete_repair_handover: {
        Args: {
          p_amount_paise: number
          p_payment_method: Database["public"]["Enums"]["payment_method"]
          p_provider_ref?: string
          p_ticket_id: string
          p_warranty_days?: number
          p_warranty_prefix?: string
        }
        Returns: Json
      }
      consume_edge_rate_limit: {
        Args: {
          p_bucket_key: string
          p_max_hits?: number
          p_window_seconds?: number
        }
        Returns: Json
      }
      create_repair_quotation: {
        Args: {
          p_gst_rate_bps?: number
          p_items: Json
          p_notes?: string
          p_ticket_id: string
        }
        Returns: Json
      }
      create_sale_refund: {
        Args: {
          p_amount_paise: number
          p_method: Database["public"]["Enums"]["payment_method"]
          p_payment_id: string
          p_provider_ref?: string
          p_reason: string
          p_restock_inventory?: boolean
        }
        Returns: Json
      }
      create_stock_transfer: {
        Args: {
          p_device_unit_id?: string
          p_from_branch_id: string
          p_notes?: string
          p_quantity: number
          p_to_branch_id: string
          p_variant_id: string
        }
        Returns: string
      }
      decide_exchange_offer: {
        Args: { p_decision: string; p_valuation_id: string }
        Returns: Json
      }
      decide_exchange_offer_service: {
        Args: {
          p_decision: string
          p_exchange_code: string
          p_phone: string
          p_valuation_id: string
        }
        Returns: Json
      }
      decide_repair_quotation_service: {
        Args: {
          p_decision: string
          p_note?: string
          p_phone: string
          p_quotation_id: string
          p_repair_code: string
        }
        Returns: Json
      }
      get_branch_staff_directory_emails: {
        Args: { p_branch_id?: string }
        Returns: {
          email: string
          email_confirmed: boolean
          user_id: string
        }[]
      }
      intake_repair_device: {
        Args: {
          p_accessories_left?: Json
          p_assigned_technician_id?: string
          p_branch_id: string
          p_customer_name?: string
          p_customer_phone?: string
          p_device_brand?: string
          p_device_model?: string
          p_imei_last4?: string
          p_intake_condition_notes?: string
          p_issue_category?: string
          p_repair_prefix?: string
          p_reported_issue?: string
          p_ticket_id?: string
        }
        Returns: Json
      }
      issue_repair_spare_part: {
        Args: { p_part_usage_id: string }
        Returns: Json
      }
      place_online_order_service: {
        Args: {
          p_branch_id: string
          p_customer_email: string
          p_customer_name: string
          p_customer_phone: string
          p_fulfillment_type: Database["public"]["Enums"]["order_fulfillment_type"]
          p_items: Json
          p_notes?: string
          p_order_prefix?: string
          p_payment_method: Database["public"]["Enums"]["payment_method"]
          p_payment_proof_path?: string
          p_payment_ref?: string
          p_profile_id: string
          p_shipping_address: Json
          p_tracking_token_hash: string
        }
        Returns: Json
      }
      receive_purchase_item: {
        Args: {
          p_battery_pct?: number
          p_battery_verified?: boolean
          p_body_condition?: string
          p_condition_grade?: Database["public"]["Enums"]["device_condition_grade"]
          p_imei_1?: string
          p_imei_2?: string
          p_note?: string
          p_purchase_item_id: string
          p_receive_qty: number
          p_screen_condition?: string
          p_selling_price_paise?: number
          p_serial_number?: string
        }
        Returns: Json
      }
      record_deal_event: {
        Args: {
          p_branch_id?: string
          p_deal_id: string
          p_event_type: string
          p_session_key?: string
        }
        Returns: undefined
      }
      review_repair_quality_check: {
        Args: { p_passed: boolean; p_qc_notes: string; p_ticket_id: string }
        Returns: Json
      }
      set_branch_permission_override: {
        Args: {
          p_effect: string
          p_membership_id: string
          p_permission_key: string
        }
        Returns: Json
      }
      start_exchange_inspection: {
        Args: { p_request_id: string }
        Returns: Json
      }
      submit_exchange_offer: {
        Args: {
          p_battery_pct: number
          p_battery_verified: boolean
          p_body_condition: string
          p_defects_found?: string
          p_grade: Database["public"]["Enums"]["device_condition_grade"]
          p_inspector_notes?: string
          p_offered_amount_paise: number
          p_request_id: string
          p_screen_condition: string
        }
        Returns: Json
      }
      submit_exchange_request_service: {
        Args: {
          p_branch_id: string
          p_customer_email: string
          p_customer_name: string
          p_customer_phone: string
          p_declared_condition: string
          p_defects_summary?: string
          p_device_age_months: number
          p_device_brand: string
          p_device_model: string
          p_exchange_prefix?: string
          p_expected_price_paise?: number
          p_photo_paths?: Json
          p_profile_id: string
          p_repair_history?: string
          p_storage_label: string
        }
        Returns: Json
      }
      submit_repair_diagnosis: {
        Args: {
          p_estimated_hours?: number
          p_findings: string
          p_is_liquid_damaged?: boolean
          p_is_power_on?: boolean
          p_recommended_action?: string
          p_ticket_id: string
        }
        Returns: Json
      }
      submit_repair_for_qc: {
        Args: { p_bench_notes: string; p_ticket_id: string }
        Returns: Json
      }
      submit_warranty_claim: {
        Args: {
          p_claim_prefix?: string
          p_issue_description: string
          p_warranty_id: string
        }
        Returns: Json
      }
      sync_daily_deal_statuses: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      toggle_daily_deal_pause: {
        Args: { p_deal_id: string; p_pause: boolean }
        Returns: Json
      }
      transition_order_status: {
        Args: {
          p_collect_payment_method?: Database["public"]["Enums"]["payment_method"]
          p_courier_name?: string
          p_invoice_prefix?: string
          p_next_status: Database["public"]["Enums"]["order_status"]
          p_note?: string
          p_order_id: string
          p_payment_ref?: string
          p_tracking_awb?: string
          p_warranty_prefix?: string
        }
        Returns: Json
      }
      transition_stock_transfer: {
        Args: { p_action: string; p_transfer_id: string }
        Returns: Json
      }
      update_warranty_claim_status: {
        Args: {
          p_claim_id: string
          p_resolution_notes?: string
          p_status: Database["public"]["Enums"]["warranty_claim_status"]
        }
        Returns: Json
      }
      upsert_branch_customer: {
        Args: {
          p_branch_id: string
          p_email?: string
          p_full_name: string
          p_gstin?: string
          p_notes?: string
          p_phone: string
        }
        Returns: string
      }
      upsert_branch_spare_part: {
        Args: {
          p_branch_id: string
          p_compatible_models: string
          p_low_stock_threshold: number
          p_name: string
          p_part_sku: string
          p_qty_delta: number
          p_unit_cost_paise?: number
          p_unit_selling_paise: number
        }
        Returns: Json
      }
      upsert_branch_staff_assignment: {
        Args: {
          p_branch_id: string
          p_is_active?: boolean
          p_role: Database["public"]["Enums"]["app_role"]
          p_user_email: string
        }
        Returns: Json
      }
      upsert_daily_deal: {
        Args: {
          p_badge_text?: string
          p_banner_storage_path?: string
          p_branch_ids?: Json
          p_deal_id?: string
          p_ends_at?: string
          p_is_draft?: boolean
          p_is_featured?: boolean
          p_items?: Json
          p_max_per_customer?: number
          p_slug?: string
          p_starts_at?: string
          p_subtitle?: string
          p_title?: string
        }
        Returns: Json
      }
      verify_manual_order_payment: {
        Args: {
          p_decision: string
          p_note?: string
          p_payment_id: string
          p_verified_ref?: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role:
        | "owner"
        | "branch_manager"
        | "sales_executive"
        | "inventory_manager"
        | "accountant"
        | "technician"
        | "customer"
      deal_status:
        | "draft"
        | "scheduled"
        | "active"
        | "paused"
        | "expired"
        | "cancelled"
      device_condition_grade: "A+" | "A" | "B" | "C"
      device_condition_type: "new" | "refurbished" | "pre_owned"
      device_unit_status:
        | "in_stock"
        | "reserved"
        | "sold"
        | "in_transfer"
        | "quarantined"
        | "returned"
      exchange_status:
        | "submitted"
        | "under_inspection"
        | "offer_sent"
        | "accepted"
        | "rejected"
        | "completed"
        | "cancelled"
      expense_category:
        | "rent"
        | "utilities"
        | "salaries"
        | "marketing"
        | "parts_local"
        | "logistics"
        | "maintenance"
        | "other"
      expense_status: "recorded" | "approved" | "voided"
      inventory_movement_type:
        | "purchase_in"
        | "sale_out"
        | "order_reserve"
        | "order_release"
        | "transfer_out"
        | "transfer_in"
        | "exchange_in"
        | "adjustment"
        | "return_in"
      order_fulfillment_type: "pickup" | "delivery"
      order_status:
        | "pending_payment"
        | "confirmed"
        | "packing"
        | "ready_for_pickup"
        | "shipped"
        | "delivered"
        | "cancelled"
        | "refunded"
      part_movement_type:
        | "stock_in"
        | "issue_to_job"
        | "return_to_stock"
        | "adjustment"
      part_usage_status: "requested" | "issued" | "returned" | "consumed"
      payment_method:
        | "cash"
        | "upi"
        | "card"
        | "bank_transfer"
        | "online_gateway"
        | "cash_on_delivery"
        | "pay_at_branch"
        | "exchange_credit"
      payment_status:
        | "pending"
        | "authorized"
        | "captured"
        | "failed"
        | "partially_refunded"
        | "refunded"
      permission_effect: "grant" | "revoke"
      product_type: "smartphone" | "accessory" | "tablet" | "audio" | "wearable"
      purchase_order_status:
        | "draft"
        | "ordered"
        | "partially_received"
        | "received"
        | "cancelled"
      repair_job_status:
        | "queued"
        | "in_progress"
        | "qc_submitted"
        | "qc_passed"
        | "qc_rework"
      repair_photo_stage: "intake" | "diagnosis" | "repair" | "qc"
      repair_quotation_status:
        | "draft"
        | "sent"
        | "approved"
        | "rejected"
        | "superseded"
      repair_status:
        | "booking_received"
        | "device_received"
        | "under_diagnosis"
        | "quotation_sent"
        | "waiting_for_approval"
        | "repair_in_progress"
        | "quality_check"
        | "ready_for_pickup"
        | "delivered"
        | "cancelled"
      sale_status: "completed" | "partially_refunded" | "refunded" | "voided"
      stock_transfer_status:
        | "requested"
        | "approved"
        | "in_transit"
        | "received"
        | "rejected"
        | "cancelled"
      warranty_claim_status:
        | "submitted"
        | "reviewing"
        | "approved"
        | "resolved"
        | "rejected"
      warranty_source_type: "sale" | "order" | "repair"
      warranty_status: "active" | "expired" | "voided" | "claimed"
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
      app_role: [
        "owner",
        "branch_manager",
        "sales_executive",
        "inventory_manager",
        "accountant",
        "technician",
        "customer",
      ],
      deal_status: [
        "draft",
        "scheduled",
        "active",
        "paused",
        "expired",
        "cancelled",
      ],
      device_condition_grade: ["A+", "A", "B", "C"],
      device_condition_type: ["new", "refurbished", "pre_owned"],
      device_unit_status: [
        "in_stock",
        "reserved",
        "sold",
        "in_transfer",
        "quarantined",
        "returned",
      ],
      exchange_status: [
        "submitted",
        "under_inspection",
        "offer_sent",
        "accepted",
        "rejected",
        "completed",
        "cancelled",
      ],
      expense_category: [
        "rent",
        "utilities",
        "salaries",
        "marketing",
        "parts_local",
        "logistics",
        "maintenance",
        "other",
      ],
      expense_status: ["recorded", "approved", "voided"],
      inventory_movement_type: [
        "purchase_in",
        "sale_out",
        "order_reserve",
        "order_release",
        "transfer_out",
        "transfer_in",
        "exchange_in",
        "adjustment",
        "return_in",
      ],
      order_fulfillment_type: ["pickup", "delivery"],
      order_status: [
        "pending_payment",
        "confirmed",
        "packing",
        "ready_for_pickup",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
      ],
      part_movement_type: [
        "stock_in",
        "issue_to_job",
        "return_to_stock",
        "adjustment",
      ],
      part_usage_status: ["requested", "issued", "returned", "consumed"],
      payment_method: [
        "cash",
        "upi",
        "card",
        "bank_transfer",
        "online_gateway",
        "cash_on_delivery",
        "pay_at_branch",
        "exchange_credit",
      ],
      payment_status: [
        "pending",
        "authorized",
        "captured",
        "failed",
        "partially_refunded",
        "refunded",
      ],
      permission_effect: ["grant", "revoke"],
      product_type: ["smartphone", "accessory", "tablet", "audio", "wearable"],
      purchase_order_status: [
        "draft",
        "ordered",
        "partially_received",
        "received",
        "cancelled",
      ],
      repair_job_status: [
        "queued",
        "in_progress",
        "qc_submitted",
        "qc_passed",
        "qc_rework",
      ],
      repair_photo_stage: ["intake", "diagnosis", "repair", "qc"],
      repair_quotation_status: [
        "draft",
        "sent",
        "approved",
        "rejected",
        "superseded",
      ],
      repair_status: [
        "booking_received",
        "device_received",
        "under_diagnosis",
        "quotation_sent",
        "waiting_for_approval",
        "repair_in_progress",
        "quality_check",
        "ready_for_pickup",
        "delivered",
        "cancelled",
      ],
      sale_status: ["completed", "partially_refunded", "refunded", "voided"],
      stock_transfer_status: [
        "requested",
        "approved",
        "in_transit",
        "received",
        "rejected",
        "cancelled",
      ],
      warranty_claim_status: [
        "submitted",
        "reviewing",
        "approved",
        "resolved",
        "rejected",
      ],
      warranty_source_type: ["sale", "order", "repair"],
      warranty_status: ["active", "expired", "voided", "claimed"],
    },
  },
} as const
