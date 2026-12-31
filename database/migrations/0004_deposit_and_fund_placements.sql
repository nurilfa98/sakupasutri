CREATE TABLE "fund_placements" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"entrusted_fund_id" varchar(36) NOT NULL,
	"asset_account_id" varchar(36) NOT NULL,
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_fund_placements_amount" CHECK ("fund_placements"."amount" > 0)
);
--> statement-breakpoint
ALTER TABLE "asset_accounts" DROP CONSTRAINT "ck_asset_accounts_kind";--> statement-breakpoint
ALTER TABLE "fund_placements" ADD CONSTRAINT "fund_placements_entrusted_fund_id_entrusted_funds_id_fk" FOREIGN KEY ("entrusted_fund_id") REFERENCES "public"."entrusted_funds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_placements" ADD CONSTRAINT "fund_placements_asset_account_id_asset_accounts_id_fk" FOREIGN KEY ("asset_account_id") REFERENCES "public"."asset_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_placements" ADD CONSTRAINT "fund_placements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_placements" ADD CONSTRAINT "fund_placements_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_fund_placements_entrusted_fund_id_asset_account_id" ON "fund_placements" USING btree ("entrusted_fund_id","asset_account_id");--> statement-breakpoint
CREATE INDEX "idx_fund_placements_asset_account_id" ON "fund_placements" USING btree ("asset_account_id");--> statement-breakpoint
ALTER TABLE "asset_accounts" ADD CONSTRAINT "ck_asset_accounts_kind" CHECK ("kind" IN ('CASH_BANK', 'E_WALLET', 'DEPOSIT', 'FUND_MONEY_MARKET', 'FUND_BOND', 'FUND_MIXED', 'FUND_STOCK', 'STOCK', 'GOLD', 'PENSION', 'PROPERTY', 'VEHICLE', 'RECEIVABLE', 'OTHER'));