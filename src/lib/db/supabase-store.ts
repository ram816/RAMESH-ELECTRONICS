import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AuditLog,
  Order,
  PresenterVideo,
  Product,
  RepairBooking,
  ShopMedia,
  SupportedLanguage,
} from "@/lib/types";

/**
 * Production PostgreSQL / Supabase repository layer.
 * Uses the exact schema defined in supabase/migrations/0001_initial_schema.sql
 * through 0003_indexes_and_functions.sql.
 * Invoked only when DATA_BACKEND=supabase (or APP_MODE=production) with valid credentials.
 */
export class SupabaseRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listProducts(filters: {
    includeUnpublished?: boolean;
    category?: string;
    brand?: string;
    inStock?: boolean;
    q?: string;
    sort?: string;
  }): Promise<Product[]> {
    let query = this.client.from("products").select("*");
    if (!filters.includeUnpublished) {
      query = query.eq("is_published", true);
    }
    if (filters.category && filters.category !== "all") {
      query = query.ilike("category", filters.category);
    }
    if (filters.brand && filters.brand !== "all") {
      query = query.ilike("brand", filters.brand);
    }
    if (filters.inStock) {
      query = query.gt("stock_qty", 0);
    }
    if (filters.sort === "price_asc") {
      query = query.order("price_paise", { ascending: true });
    } else if (filters.sort === "price_desc") {
      query = query.order("price_paise", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    const { data, error } = await query;
    if (error) throw new Error(`Supabase listProducts failed: ${error.message}`);
    let rows = (data || []) as Product[];
    if (filters.q) {
      const needle = filters.q.toLowerCase();
      rows = rows.filter((p) =>
        [p.sku, p.model_number, p.brand, p.category, p.name_en, p.name_hi, p.name_kn]
          .join(" ")
          .toLowerCase()
          .includes(needle)
      );
    }
    return rows;
  }

  async getProductByIdentifier(idOrSlugOrSku: string): Promise<Product | null> {
    const { data, error } = await this.client
      .from("products")
      .select("*")
      .or(`id.eq.${idOrSlugOrSku},slug.eq.${idOrSlugOrSku},sku.ilike.${idOrSlugOrSku}`)
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(`Supabase getProduct failed: ${error.message}`);
    return (data as Product | null) ?? null;
  }

  async getPublishedPresenterVideo(
    productId: string,
    language: SupportedLanguage
  ): Promise<PresenterVideo | null> {
    const { data, error } = await this.client
      .from("presenter_videos")
      .select("*")
      .eq("product_id", productId)
      .eq("language", language)
      .eq("status", "published")
      .maybeSingle();
    if (error) throw new Error(`Supabase getPublishedPresenterVideo failed: ${error.message}`);
    return (data as PresenterVideo | null) ?? null;
  }

  async listVerifiedShopMedia(includeUnverified = false): Promise<ShopMedia[]> {
    let query = this.client
      .from("shop_media")
      .select("*")
      .order("created_at", { ascending: false });
    if (!includeUnverified) {
      query = query.eq("is_owner_verified", true);
    }
    const { data, error } = await query;
    if (error) throw new Error(`Supabase listVerifiedShopMedia failed: ${error.message}`);
    return (data || []) as ShopMedia[];
  }

  async decrementStockAtomic(productId: string, quantity: number): Promise<boolean> {
    const { data, error } = await this.client.rpc("decrement_product_stock_safe", {
      p_product_id: productId,
      p_qty: quantity,
    });
    if (error) throw new Error(`Supabase decrementStockAtomic failed: ${error.message}`);
    return Boolean(data);
  }

  async uploadToBucket(
    bucket: "fault-photos" | "presenter-media" | "shop-media",
    storagePath: string,
    buffer: Buffer,
    contentType: string
  ): Promise<string> {
    const { error } = await this.client.storage.from(bucket).upload(storagePath, buffer, {
      contentType,
      upsert: false,
    });
    if (error) throw new Error(`Supabase Storage upload failed (${bucket}): ${error.message}`);
    return storagePath;
  }

  async appendAuditLog(entry: Omit<AuditLog, "id" | "created_at">): Promise<void> {
    const { error } = await this.client.from("audit_logs").insert(entry);
    if (error) throw new Error(`Supabase appendAuditLog failed: ${error.message}`);
  }

  async listOrders(): Promise<Order[]> {
    const { data, error } = await this.client
      .from("orders")
      .select("*, items:order_items(*)")
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Supabase listOrders failed: ${error.message}`);
    return (data || []) as Order[];
  }

  async listRepairs(): Promise<RepairBooking[]> {
    const { data, error } = await this.client
      .from("repair_bookings")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Supabase listRepairs failed: ${error.message}`);
    return (data || []) as RepairBooking[];
  }
}
