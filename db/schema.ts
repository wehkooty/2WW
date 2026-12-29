import { relations } from "drizzle-orm";
import { boolean, date, decimal, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, varchar } from "drizzle-orm/pg-core";

export const dealTypeEnum = pgEnum("deal_type", ["sale", "rent"]);
export const complaintStatusEnum = pgEnum("complaint_status", ["new", "processed", "dismissed"]);
export const paymentServiceEnum = pgEnum("payment_service", ["lift7", "renew", "featured", "lift7_featured", "verify_call", "filter_notify_7d", "filter_notify_30d", "extra_listing", "package_2", "package_5", "package_10"]);
export const verificationChannelEnum = pgEnum("verification_channel", ["telegram", "whatsapp", "call"]);
export const verificationStatusEnum = pgEnum("verification_status", ["pending", "paid_pending_call", "call_retry", "approved", "rejected"]);
export const bannerFileTypeEnum = pgEnum("banner_file_type", ["image", "gif", "video"]);
export const bannerSlotEnum = pgEnum("banner_slot", ["hero", "sidebar", "in_list"]);
export const filterTariffEnum = pgEnum("filter_tariff", ["none", "7d", "30d"]);
export const promoDiscountTypeEnum = pgEnum("promo_discount_type", ["percent", "fixed"]);
export const listingStatusEnum = pgEnum("listing_status", ["pending", "pending_payment", "active", "hidden", "removed", "expired", "sold", "rejected"]);
export const paymentMethodEnum = pgEnum("payment_method", ["erip", "transfer"]);
export const paymentStatusEnum = pgEnum("payment_status", ["pending", "paid", "confirmed", "rejected", "refunded"]);
export const userRoleEnum = pgEnum("user_role", ["user", "moderator", "admin", "super_admin"]);
export const verificationSourceEnum = pgEnum("verification_source", ["admin"]);
export const storageTypeEnum = pgEnum("storage_type", ["column", "json"]);
export const currencyDisplayEnum = pgEnum("currency_display", ["BYN", "USD", "EUR"]);
export const attrTypeEnum = pgEnum("attr_type", ["number", "enum", "text"]);
export const complaintTargetTypeEnum = pgEnum("complaint_target_type", ["listing", "rating"]);

const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const categories = pgTable("categories", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), parentId: integer("parent_id"), slug: varchar("slug", { length: 120 }).notNull().unique(), name: varchar("name", { length: 120 }).notNull(), icon: varchar("icon", { length: 60 }), sortOrder: integer("sort_order").notNull().default(0), isActive: boolean("is_active").notNull().default(true), priceGroup: integer("price_group"), freeActiveLimit: integer("free_active_limit"),
});
export const attrsSchema = pgTable("attrs_schema", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), categoryId: integer("category_id").notNull().references(() => categories.id), key: varchar("key", { length: 60 }).notNull(), label: varchar("label", { length: 120 }).notNull(), type: attrTypeEnum("type").notNull(), unit: varchar("unit", { length: 30 }), options: jsonb("options").$type<unknown>(), dictionaryListKey: varchar("dictionary_list_key", { length: 60 }), filterable: boolean("filterable").notNull().default(false), required: boolean("required").notNull().default(false), hot: boolean("hot").notNull().default(false), storage: storageTypeEnum("storage").notNull().default("json"), columnName: varchar("column_name", { length: 40 }), sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [uniqueIndex("attrs_schema_category_key_unique").on(t.categoryId, t.key)]);
export const cities = pgTable("cities", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), name: varchar("name", { length: 100 }).notNull(), region: varchar("region", { length: 60 }).notNull(), slug: varchar("slug", { length: 120 }).notNull().unique(), lat: decimal("lat", { precision: 10, scale: 7 }).notNull(), lng: decimal("lng", { precision: 11, scale: 7 }).notNull(), sortOrder: integer("sort_order").notNull().default(0),
});
export const users = pgTable("users", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), email: varchar("email", { length: 160 }).notNull().unique(), passwordHash: text("password_hash").notNull(), name: varchar("name", { length: 80 }), phone: varchar("phone", { length: 20 }), role: userRoleEnum("role").notNull().default("user"), isVerified: boolean("is_verified").notNull().default(false), verifiedAt: timestamp("verified_at", { withTimezone: true }), verificationSource: verificationSourceEnum("verification_source"), emailVerified: boolean("email_verified").notNull().default(false), emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }), avatarUrl: text("avatar_url"), isBlocked: boolean("is_blocked").notNull().default(false), blockedAt: timestamp("blocked_at", { withTimezone: true }), lastSeenAt: timestamp("last_seen_at", { withTimezone: true }), isAdminSuspended: boolean("is_admin_suspended").notNull().default(false), adminSuspendedAt: timestamp("admin_suspended_at", { withTimezone: true }), sessionVersion: integer("session_version").notNull().default(1), approvedListingsCount: integer("approved_listings_count").notNull().default(0), mustChangePassword: boolean("must_change_password").notNull().default(false), personalActiveLimit: integer("personal_active_limit"), createdAt,
});
export const listings = pgTable("listings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), categoryId: integer("category_id").notNull().references(() => categories.id), cityId: integer("city_id").notNull().references(() => cities.id), title: varchar("title", { length: 180 }).notNull(), slug: varchar("slug", { length: 240 }).unique(), description: text("description").notNull(), priceByn: decimal("price_byn", { precision: 12, scale: 2 }), currencyDisplay: currencyDisplayEnum("currency_display").notNull().default("BYN"), isNegotiable: boolean("is_negotiable").notNull().default(false), photosCount: integer("photos_count").notNull().default(0), viewsCount: integer("views_count").notNull().default(0), lat: decimal("lat", { precision: 10, scale: 8 }), lng: decimal("lng", { precision: 11, scale: 8 }), offsetLat: decimal("offset_lat", { precision: 10, scale: 8 }), offsetLng: decimal("offset_lng", { precision: 11, scale: 8 }), showExact: boolean("show_exact").notNull().default(false), status: listingStatusEnum("status").notNull().default("pending"), attrs: jsonb("attrs").$type<Record<string, string | number | boolean | null>>().notNull().default({}), dealType: dealTypeEnum("deal_type"), rooms: integer("rooms"), area: decimal("area", { precision: 8, scale: 2 }), carBrand: integer("car_brand"), carBrandFree: varchar("car_brand_free", { length: 100 }), expiresAt: timestamp("expires_at", { withTimezone: true }), expiredAt: timestamp("expired_at", { withTimezone: true }), refreshedAt: timestamp("refreshed_at", { withTimezone: true }).notNull().defaultNow(), soldAt: timestamp("sold_at", { withTimezone: true }), isFeatured: boolean("is_featured").notNull().default(false), featuredAt: timestamp("featured_at", { withTimezone: true }), featuredUntil: timestamp("featured_until", { withTimezone: true }), boostedUntil: timestamp("boosted_until", { withTimezone: true }), hiddenReason: text("hidden_reason"), hiddenAt: timestamp("hidden_at", { withTimezone: true }), removedReason: text("removed_reason"), removedAt: timestamp("removed_at", { withTimezone: true }), pendingPaymentFrom: timestamp("pending_payment_from", { withTimezone: true }), createdAt, updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("listings_category_status_refreshed").on(t.categoryId, t.status, t.refreshedAt), index("listings_city_status_refreshed").on(t.cityId, t.status, t.refreshedAt), index("listings_price").on(t.priceByn), index("listings_expires").on(t.expiresAt), index("listings_boosted").on(t.boostedUntil), index("listings_created").on(t.createdAt), index("listings_user_category_status").on(t.userId, t.categoryId, t.status), index("listings_car_brand").on(t.carBrand), index("listings_rooms").on(t.rooms)]);
export const listingPhotos = pgTable("listing_photos", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), listingId: integer("listing_id").notNull().references(() => listings.id), url: text("url").notNull(), isMain: boolean("is_main").notNull().default(false), isDeleted: boolean("is_deleted").notNull().default(false), isDeletedAt: timestamp("is_deleted_at", { withTimezone: true }), sortOrder: integer("sort_order").notNull().default(0),
}, (t) => [index("photos_listing_deleted").on(t.listingId, t.isDeleted)]);
export const dialogs = pgTable("dialogs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), listingId: integer("listing_id").notNull().references(() => listings.id), userAId: integer("user_a_id").notNull().references(() => users.id), userBId: integer("user_b_id").notNull().references(() => users.id), createdAt, lastMessageAt: timestamp("last_message_at", { withTimezone: true }),
}, (t) => [uniqueIndex("dialogs_unique").on(t.listingId, t.userAId, t.userBId)]);
export const messages = pgTable("messages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), dialogId: integer("dialog_id").notNull().references(() => dialogs.id), fromUserId: integer("from_user_id").notNull().references(() => users.id), text: text("text").notNull(), isRead: boolean("is_read").notNull().default(false), isReadAt: timestamp("is_read_at", { withTimezone: true }), notifSent: boolean("notif_sent").notNull().default(false), notifSentAt: timestamp("notif_sent_at", { withTimezone: true }), createdAt,
});
export const ratings = pgTable("ratings", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), listingId: integer("listing_id").notNull().references(() => listings.id), authorId: integer("author_id").notNull().references(() => users.id), targetUserId: integer("target_user_id").notNull().references(() => users.id), rating: integer("rating").notNull(), text: text("text").notNull(), sellerReply: text("seller_reply"), sellerRepliedAt: timestamp("seller_replied_at", { withTimezone: true }), isDeleted: boolean("is_deleted").notNull().default(false), isDeletedAt: timestamp("is_deleted_at", { withTimezone: true }), createdAt,
}, (t) => [uniqueIndex("ratings_author_target_unique").on(t.authorId, t.targetUserId)]);
export const favorites = pgTable("favorites", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), listingId: integer("listing_id").notNull().references(() => listings.id), isActive: boolean("is_active").notNull().default(true), createdAt,
}, (t) => [uniqueIndex("favorites_unique").on(t.userId, t.listingId)]);
export const complaints = pgTable("complaints", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), targetType: complaintTargetTypeEnum("target_type").notNull(), targetId: integer("target_id").notNull(), reason: text("reason").notNull(), adminNote: text("admin_note"), status: complaintStatusEnum("status").notNull().default("new"), createdAt,
});
export const payments = pgTable("payments", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), service: paymentServiceEnum("service").notNull(), amountByn: decimal("amount_byn", { precision: 12, scale: 2 }).notNull(), method: paymentMethodEnum("method").notNull(), status: paymentStatusEnum("status").notNull().default("pending"), receiptNumber: varchar("receipt_number", { length: 40 }), paidAt: timestamp("paid_at", { withTimezone: true }), confirmedAt: timestamp("confirmed_at", { withTimezone: true }), rejectedAt: timestamp("rejected_at", { withTimezone: true }), refundedAt: timestamp("refunded_at", { withTimezone: true }), adminNote: text("admin_note"), targetType: varchar("target_type", { length: 30 }), targetId: integer("target_id"), details: jsonb("details").$type<Record<string, unknown>>(), promocodeCode: varchar("promocode_code", { length: 60 }), createdAt,
}, (t) => [uniqueIndex("payments_method_receipt_unique").on(t.method, t.receiptNumber)]);
export const settings = pgTable("settings", { key: varchar("key", { length: 100 }).primaryKey(), value: text("value").notNull(), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow() });
export const verifications = pgTable("verifications", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), channel: verificationChannelEnum("channel").notNull(), contact: varchar("contact", { length: 120 }).notNull(), status: verificationStatusEnum("status").notNull().default("pending"), retryCount: integer("retry_count").notNull().default(0), lastRetryAt: timestamp("last_retry_at", { withTimezone: true }), adminNote: text("admin_note"), processedBy: integer("processed_by").references(() => users.id), processedAt: timestamp("processed_at", { withTimezone: true }), createdAt,
});
export const banners = pgTable("banners", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), slot: bannerSlotEnum("slot").notNull(), title: varchar("title", { length: 160 }).notNull(), fileUrl: text("file_url").notNull(), fileType: bannerFileTypeEnum("file_type").notNull(), linkUrl: text("link_url"), isActive: boolean("is_active").notNull().default(false), createdAt,
});
export const rateLimits = pgTable("rate_limits", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), principal: varchar("principal", { length: 60 }).notNull(), action: varchar("action", { length: 60 }).notNull(), windowStart: timestamp("window_start", { withTimezone: true }).notNull(), count: integer("count").notNull().default(0),
}, (t) => [uniqueIndex("rate_limits_unique").on(t.principal, t.action, t.windowStart)]);
export const pushSubscriptions = pgTable("push_subscriptions", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), endpoint: text("endpoint").notNull().unique(), p256dh: text("p256dh").notNull(), auth: text("auth").notNull(), createdAt,
}, (t) => [index("push_user").on(t.userId)]);
export const adminAuditLog = pgTable("admin_audit_log", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), adminId: integer("admin_id").references(() => users.id), action: varchar("action", { length: 60 }).notNull(), targetType: varchar("target_type", { length: 40 }), targetId: integer("target_id"), details: jsonb("details").$type<Record<string, unknown>>(), ip: varchar("ip", { length: 45 }), userAgent: text("user_agent"), createdAt,
});
export const savedSearches = pgTable("saved_searches", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), categoryId: integer("category_id").notNull().references(() => categories.id), filters: jsonb("filters").$type<Record<string, unknown>>().notNull().default({}), notifyPush: boolean("notify_push").notNull().default(true), notifyEmail: boolean("notify_email").notNull().default(false), isActive: boolean("is_active").notNull().default(true), createdAt, lastNotifiedAt: timestamp("last_notified_at", { withTimezone: true }).notNull().defaultNow(), notifyEmailOverride: varchar("notify_email_override", { length: 120 }), tariff: filterTariffEnum("tariff").notNull().default("none"), paidUntil: timestamp("paid_until", { withTimezone: true }), lastReminderAt: timestamp("last_reminder_at", { withTimezone: true }), unreadCount: integer("unread_count").notNull().default(0),
});
export const searchLogs = pgTable("search_logs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id"), categoryId: integer("category_id"), query: text("query"), filters: jsonb("filters").$type<Record<string, unknown>>(), createdAt,
});
export const seoPages = pgTable("seo_pages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), categoryId: integer("category_id").notNull().references(() => categories.id), filterSlug: varchar("filter_slug", { length: 240 }).notNull(), filters: jsonb("filters").$type<Record<string, unknown>>().notNull(), title: varchar("title", { length: 240 }).notNull(), description: text("description").notNull(), h1: varchar("h1", { length: 240 }).notNull(), isActive: boolean("is_active").notNull().default(true), priority: decimal("priority", { precision: 4, scale: 3 }).notNull().default("0"), count: integer("count").notNull().default(0), avgPrice: decimal("avg_price", { precision: 12, scale: 2 }), medianPrice: decimal("median_price", { precision: 12, scale: 2 }), trend30d: decimal("trend_30d", { precision: 8, scale: 2 }), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(), createdAt,
}, (t) => [uniqueIndex("seo_category_filter_unique").on(t.categoryId, t.filterSlug)]);
export const marketStats = pgTable("market_stats", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), categoryId: integer("category_id").notNull().references(() => categories.id), period: varchar("period", { length: 4 }).notNull(), count: integer("count").notNull().default(0), avgPrice: decimal("avg_price", { precision: 12, scale: 2 }), medianPrice: decimal("median_price", { precision: 12, scale: 2 }), trend30d: decimal("trend_30d", { precision: 8, scale: 2 }), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("market_category_period_unique").on(t.categoryId, t.period)]);
export const dictionaries = pgTable("dictionaries", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), listKey: varchar("list_key", { length: 60 }).notNull(), value: varchar("value", { length: 120 }).notNull(), label: varchar("label", { length: 120 }).notNull(), parentId: integer("parent_id"), sortOrder: integer("sort_order").notNull().default(0), isActive: boolean("is_active").notNull().default(true), isRequiredFlag: boolean("is_required_flag").notNull().default(false), updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("dictionaries_list_sort").on(t.listKey, t.sortOrder), uniqueIndex("dictionaries_list_value_unique").on(t.listKey, t.value)]);
export const promoBalances = pgTable("promo_balances", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), priceGroup: integer("price_group").notNull(), qty: integer("qty").notNull().default(0), expiresAt: timestamp("expires_at", { withTimezone: true }), createdAt,
}, (t) => [uniqueIndex("promo_balance_unique").on(t.userId, t.priceGroup)]);
export const userPackages = pgTable("user_packages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), userId: integer("user_id").notNull().references(() => users.id), subcategoryId: integer("subcategory_id").notNull().references(() => categories.id), multiplier: integer("multiplier").notNull(), baseLimit: integer("base_limit").notNull(), totalQty: integer("total_qty").notNull(), remaining: integer("remaining").notNull(), expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(), createdAt,
}, (t) => [uniqueIndex("user_package_unique").on(t.userId, t.subcategoryId)]);
export const promocodes = pgTable("promocodes", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), code: varchar("code", { length: 60 }).notNull().unique(), discountType: promoDiscountTypeEnum("discount_type").notNull(), discountValue: decimal("discount_value", { precision: 10, scale: 2 }).notNull(), service: varchar("service", { length: 40 }), maxUses: integer("max_uses"), usedCount: integer("used_count").notNull().default(0), expiresAt: timestamp("expires_at", { withTimezone: true }), isActive: boolean("is_active").notNull().default(true), createdAt,
});
export const promocodeUsages = pgTable("promocode_usages", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(), promocodeId: integer("promocode_id").notNull().references(() => promocodes.id), userId: integer("user_id").notNull().references(() => users.id), paymentId: integer("payment_id").notNull().references(() => payments.id), discountAmount: decimal("discount_amount", { precision: 10, scale: 2 }).notNull(), status: varchar("status", { length: 20 }).notNull().default("used"), createdAt,
}, (t) => [uniqueIndex("promo_usage_user_unique").on(t.promocodeId, t.userId), uniqueIndex("promo_usage_payment_unique").on(t.paymentId)]);

export const listingRelations = relations(listings, ({ one, many }) => ({ category: one(categories, { fields: [listings.categoryId], references: [categories.id] }), city: one(cities, { fields: [listings.cityId], references: [cities.id] }), seller: one(users, { fields: [listings.userId], references: [users.id] }), photos: many(listingPhotos) }));
export const photoRelations = relations(listingPhotos, ({ one }) => ({ listing: one(listings, { fields: [listingPhotos.listingId], references: [listings.id] }) }));

export type Listing = typeof listings.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type City = typeof cities.$inferSelect;
export type AttrSchema = typeof attrsSchema.$inferSelect;
export type Dictionary = typeof dictionaries.$inferSelect;
export type User = typeof users.$inferSelect;
export type Payment = typeof payments.$inferSelect;
