CREATE TABLE "push_devices" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"device_id" varchar(36) NOT NULL,
	"endpoint" varchar(1000) NOT NULL,
	"public_key" varchar(100) NOT NULL,
	"auth_secret" varchar(50) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notifications" ADD COLUMN "dedupe_key" varchar(80);--> statement-breakpoint
ALTER TABLE "push_devices" ADD CONSTRAINT "push_devices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_push_devices_endpoint" ON "push_devices" USING btree ("endpoint");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_push_devices_user_id_device_id" ON "push_devices" USING btree ("user_id","device_id");--> statement-breakpoint
CREATE INDEX "idx_push_devices_device_id" ON "push_devices" USING btree ("device_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_notifications_user_id_dedupe_key" ON "notifications" USING btree ("user_id","dedupe_key");