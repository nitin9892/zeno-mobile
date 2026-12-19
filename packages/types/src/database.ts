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
      transition_stock_transfer: {
        Args: { p_action: string; p_transfer_id: string }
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
      device_condition_grade: "A+" | "A" | "B" | "C"
      device_condition_type: "new" | "refurbished" | "pre_owned"
      device_unit_status:
        | "in_stock"
        | "reserved"
        | "sold"
        | "in_transfer"
        | "quarantined"
        | "returned"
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
      permission_effect: "grant" | "revoke"
      product_type: "smartphone" | "accessory" | "tablet" | "audio" | "wearable"
      purchase_order_status:
        | "draft"
        | "ordered"
        | "partially_received"
        | "received"
        | "cancelled"
      stock_transfer_status:
        | "requested"
        | "approved"
        | "in_transit"
        | "received"
        | "rejected"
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
      app_role: [
        "owner",
        "branch_manager",
        "sales_executive",
        "inventory_manager",
        "accountant",
        "technician",
        "customer",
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
      permission_effect: ["grant", "revoke"],
      product_type: ["smartphone", "accessory", "tablet", "audio", "wearable"],
      purchase_order_status: [
        "draft",
        "ordered",
        "partially_received",
        "received",
        "cancelled",
      ],
      stock_transfer_status: [
        "requested",
        "approved",
        "in_transit",
        "received",
        "rejected",
        "cancelled",
      ],
    },
  },
} as const
