import {
  bigint,
  bigserial,
  char,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    category: text("category").notNull().default("ai-bots"), // ai-bots | systems | web-mobile | deep-tech
    track: text("track").notNull().default("business"), // business | engineering
    titleAr: text("title_ar").notNull(),
    titleEn: text("title_en").notNull(),
    descriptionAr: text("description_ar").notNull(),
    descriptionEn: text("description_en").notNull(),
    bodyAr: text("body_ar").notNull(),
    bodyEn: text("body_en").notNull(),
    coverImageUrl: text("cover_image_url"),
    videoUrl: text("video_url"),
    diagramKind: text("diagram_kind").notNull().default("whatsapp-flow"),
    readTimeAr: text("read_time_ar").notNull().default("5 دقائق قراءة"),
    readTimeEn: text("read_time_en").notNull().default("5 min read"),
    authorAr: text("author_ar").notNull().default("فريق هندسة حلول أونلاين"),
    authorEn: text("author_en").notNull().default("7lol.online Engineering"),
    keyTakeawaysAr: jsonb("key_takeaways_ar").$type<string[]>().notNull().default([]),
    keyTakeawaysEn: jsonb("key_takeaways_en").$type<string[]>().notNull().default([]),
    status: text("status").notNull().default("published"), // draft | published
    publishedAt: timestamp("published_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("posts_slug_idx").on(table.slug),
    index("posts_status_published_idx").on(table.status, table.publishedAt),
    index("posts_category_idx").on(table.category),
  ],
);

export const solutions = pgTable(
  "solutions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    pillar: text("pillar").notNull().default("systems"), // websites | mobile | systems | bots | deeptech
    badgeAr: text("badge_ar").notNull(),
    badgeEn: text("badge_en").notNull(),
    titleAr: text("title_ar").notNull(),
    titleEn: text("title_en").notNull(),
    summaryAr: text("summary_ar").notNull(),
    summaryEn: text("summary_en").notNull(),
    architectureAr: text("architecture_ar").notNull(),
    architectureEn: text("architecture_en").notNull(),
    coverImageUrl: text("cover_image_url"),
    galleryUrls: jsonb("gallery_urls").$type<string[]>().notNull().default([]),
    outcomesAr: jsonb("outcomes_ar").$type<string[]>().notNull().default([]),
    outcomesEn: jsonb("outcomes_en").$type<string[]>().notNull().default([]),
    stack: jsonb("stack").$type<string[]>().notNull().default([]),
    metrics: jsonb("metrics")
      .$type<{ labelAr: string; labelEn: string; value: string }[]>()
      .notNull()
      .default([]),
    previewUrl: text("preview_url"),
    previewType: text("preview_type").notNull().default("web"),
    status: text("status").notNull().default("published"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("solutions_slug_idx").on(table.slug),
    index("solutions_pillar_order_idx").on(table.pillar, table.sortOrder),
  ],
);

export const mediaAssets = pgTable(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    filename: text("filename").notNull(),
    originalName: text("original_name").notNull(),
    url: text("url").notNull(),
    mimeType: text("mime_type").notNull(),
    bytes: integer("bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    altAr: text("alt_ar").notNull().default(""),
    altEn: text("alt_en").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("media_created_idx").on(table.createdAt)],
);

export const leads = pgTable(
  "leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    track: text("track").notNull(),
    sector: text("sector").notNull(),
    features: jsonb("features").$type<string[]>().notNull().default([]),
    timeline: text("timeline").notNull(),
    name: text("name").notNull(),
    contact: text("contact").notNull(),
    notes: text("notes").notNull().default(""),
    locale: text("locale").notNull().default("ar"),
    status: text("status").notNull().default("new"), // new | contacted | qualified | archived
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("leads_status_created_idx").on(table.status, table.createdAt)],
);

/* The site chat. Created by the chat store itself (src/lib/chat/store.ts), not the CMS bootstrap;
   keep the two in step. The visitor's token is never stored, only its sha256. */
export const chatConversations = pgTable(
  "chat_conversations",
  {
    id: uuid("id").primaryKey(),
    tokenHash: char("token_hash", { length: 64 }).notNull().unique(),
    name: text("name").notNull().default(""),
    contact: text("contact").notNull().default(""),
    email: text("email").notNull().default(""),
    page: text("page").notNull().default("/"),
    status: varchar("status", { length: 8 }).notNull().default("bot"), // bot | human | closed
    leadId: uuid("lead_id"),
    telegramMessageId: bigint("telegram_message_id", { mode: "number" }),
    aiTurns: integer("ai_turns").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    lastAt: timestamp("last_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("chat_conversations_tg_idx").on(table.telegramMessageId)],
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: uuid("id").primaryKey(),
    seq: bigserial("seq", { mode: "number" }).notNull().unique(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => chatConversations.id, { onDelete: "cascade" }),
    sender: varchar("sender", { length: 8 }).notNull(), // visitor | bot | human
    text: text("text").notNull(),
    telegramMessageId: bigint("telegram_message_id", { mode: "number" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("chat_messages_conv_seq_idx").on(table.conversationId, table.seq),
    index("chat_messages_tg_idx").on(table.telegramMessageId),
  ],
);

/* Calls from «كلّمنا». Created by the call store itself (src/lib/call/store.ts), like the chat tables;
   declared here only for typed queries. */
export const calls = pgTable(
  "calls",
  {
    id: uuid("id").primaryKey(),
    tokenHash: char("token_hash", { length: 64 }).notNull().unique(),
    kind: varchar("kind", { length: 10 }).notNull(), // voicemail | ai | live
    status: varchar("status", { length: 12 }).notNull().default("started"),
    name: text("name").notNull().default(""),
    contact: text("contact").notNull().default(""),
    email: text("email").notNull().default(""),
    page: text("page").notNull().default("/"),
    leadId: uuid("lead_id"),
    providerConversationId: text("provider_conversation_id"),
    aiTopic: text("ai_topic"),
    aiSummary: text("ai_summary"),
    aiTranscript: text("ai_transcript"),
    heardName: text("heard_name").notNull().default(""),
    heardContact: text("heard_contact").notNull().default(""),
    voicemailPath: text("voicemail_path"),
    voicemailMime: text("voicemail_mime"),
    voicemailSeconds: integer("voicemail_seconds"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    durationSeconds: integer("duration_seconds"),
  },
  (table) => [index("calls_created_idx").on(table.createdAt)],
);

export const callSettings = pgTable("call_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  endpoint: text("endpoint").primaryKey(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  userAgent: text("user_agent").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/** Mohamed's paired phones: the calls app's device token (sha256 only) and where FCM reaches it. */
export const appDevices = pgTable("app_devices", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
  tokenHash: char("token_hash", { length: 64 }).notNull().unique(),
  fcmToken: text("fcm_token").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
});
