ALTER TABLE "auth_tokens" DROP CONSTRAINT "ck_auth_tokens_purpose";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "ck_users_role";--> statement-breakpoint
DROP INDEX "uq_users_role_developer";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "temp_password_expires_at" timestamp with time zone;--> statement-breakpoint
-- Ditambahkan manual: nama role lama harus dipindah sebelum CHECK yang baru dipasang.
UPDATE "users" SET "role" = 'SUPERADMIN' WHERE "role" = 'DEVELOPER';--> statement-breakpoint
-- Ditambahkan manual: tautan aktivasi tidak dipakai lagi dan ditolak CHECK yang baru.
DELETE FROM "auth_tokens" WHERE "purpose" = 'VERIFY_EMAIL';--> statement-breakpoint
CREATE UNIQUE INDEX "uq_users_role_superadmin" ON "users" USING btree ("role") WHERE "users"."role" = 'SUPERADMIN';--> statement-breakpoint
ALTER TABLE "auth_tokens" ADD CONSTRAINT "ck_auth_tokens_purpose" CHECK ("auth_tokens"."purpose" IN ('RESET_PASSWORD'));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "ck_users_role" CHECK ("role" IN ('SUPERADMIN', 'USER'));