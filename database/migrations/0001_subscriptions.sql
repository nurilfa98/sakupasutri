CREATE TABLE "subscriptions" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"household_id" varchar(36) NOT NULL,
	"starts_on" date NOT NULL,
	"ends_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_subscriptions_ends_on" CHECK ("subscriptions"."ends_on" >= "subscriptions"."starts_on")
);
--> statement-breakpoint
ALTER TABLE "households" ADD COLUMN "trial_ends_on" date;--> statement-breakpoint
-- Ditambahkan manual: Ruang Keluarga yang sudah ada juga mendapat masa coba 60 hari,
-- dihitung dari hari migration dijalankan. Tanpa ini NOT NULL gagal bila tabel terisi.
UPDATE "households" SET "trial_ends_on" = (now() AT TIME ZONE 'Asia/Jakarta')::date + 60;--> statement-breakpoint
ALTER TABLE "households" ALTER COLUMN "trial_ends_on" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "households" ADD COLUMN "renewal_requested_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_subscriptions_household_id_starts_on" ON "subscriptions" USING btree ("household_id","starts_on");