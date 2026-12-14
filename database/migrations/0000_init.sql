CREATE TABLE "activity_logs" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"household_id" varchar(36) NOT NULL,
	"entrusted_fund_id" varchar(36),
	"user_id" varchar(36),
	"action" varchar(40) NOT NULL,
	"subject" varchar(200) NOT NULL,
	"old_values" jsonb,
	"new_values" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "asset_accounts" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"household_id" varchar(36) NOT NULL,
	"name" varchar(60) NOT NULL,
	"kind" varchar(30) NOT NULL,
	"ownership" varchar(10) NOT NULL,
	"note" varchar(200),
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_asset_accounts_kind" CHECK ("kind" IN ('CASH_BANK', 'E_WALLET', 'FUND_MONEY_MARKET', 'FUND_BOND', 'FUND_MIXED', 'FUND_STOCK', 'STOCK', 'GOLD', 'PENSION', 'PROPERTY', 'VEHICLE', 'RECEIVABLE', 'OTHER')),
	CONSTRAINT "ck_asset_accounts_ownership" CHECK ("ownership" IN ('HUSBAND', 'WIFE', 'JOINT'))
);
--> statement-breakpoint
CREATE TABLE "asset_balances" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"balance_period_id" varchar(36) NOT NULL,
	"asset_account_id" varchar(36) NOT NULL,
	"amount" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_asset_balances_amount" CHECK ("asset_balances"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"user_id" varchar(36),
	"action" varchar(100) NOT NULL,
	"entity_name" varchar(50) NOT NULL,
	"entity_id" varchar(36) NOT NULL,
	"old_values" jsonb,
	"new_values" jsonb,
	"ip_address" varchar(45),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "auth_tokens" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"purpose" varchar(20) NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_auth_tokens_purpose" CHECK ("auth_tokens"."purpose" IN ('VERIFY_EMAIL', 'RESET_PASSWORD'))
);
--> statement-breakpoint
CREATE TABLE "balance_periods" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"household_id" varchar(36) NOT NULL,
	"period_date" date NOT NULL,
	"entrusted_amount" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_balance_periods_period_date" CHECK (extract(day from "balance_periods"."period_date") = 1)
);
--> statement-breakpoint
CREATE TABLE "entrusted_funds" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"household_id" varchar(36) NOT NULL,
	"name" varchar(60) NOT NULL,
	"description" varchar(200),
	"holder" varchar(10) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_entrusted_funds_holder" CHECK ("entrusted_funds"."holder" IN ('HUSBAND', 'WIFE'))
);
--> statement-breakpoint
CREATE TABLE "error_logs" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"digest" varchar(100),
	"fingerprint" varchar(40) NOT NULL,
	"source" varchar(20) NOT NULL,
	"error_name" varchar(100),
	"message" varchar(1000) NOT NULL,
	"stack" text,
	"action_name" varchar(150),
	"path" varchar(500),
	"method" varchar(10),
	"app_version" varchar(40),
	"user_id" varchar(36),
	"role" varchar(20),
	"user_agent" varchar(200),
	"context" jsonb,
	"status" varchar(10) DEFAULT 'NEW' NOT NULL,
	"resolved_at" timestamp with time zone,
	"resolver_user_id" varchar(36),
	"note" varchar(500),
	CONSTRAINT "ck_error_logs_status" CHECK ("error_logs"."status" IN ('NEW', 'RESOLVED', 'IGNORED')),
	CONSTRAINT "ck_error_logs_source" CHECK ("error_logs"."source" IN ('SERVER_ACTION', 'PAGE', 'ROUTE', 'CRON', 'CLIENT', 'EXTERNAL'))
);
--> statement-breakpoint
CREATE TABLE "fund_loans" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"entrusted_fund_id" varchar(36) NOT NULL,
	"borrower_name" varchar(100) NOT NULL,
	"amount" bigint NOT NULL,
	"loan_date" date,
	"purpose" varchar(150) NOT NULL,
	"due_date" date,
	"proof_key" varchar(200),
	"proof_type" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_fund_loans_amount" CHECK ("fund_loans"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "fund_transactions" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"entrusted_fund_id" varchar(36) NOT NULL,
	"direction" varchar(3) NOT NULL,
	"amount" bigint NOT NULL,
	"transaction_date" date,
	"description" varchar(150) NOT NULL,
	"category" varchar(20),
	"counterparty" varchar(100),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"proof_key" varchar(200),
	"proof_type" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_fund_transactions_direction" CHECK ("fund_transactions"."direction" IN ('IN', 'OUT')),
	CONSTRAINT "ck_fund_transactions_amount" CHECK ("fund_transactions"."amount" > 0),
	CONSTRAINT "ck_fund_transactions_category" CHECK ("category" IN ('RENOVATION', 'VEHICLE', 'EDUCATION', 'EVENT', 'HEALTH', 'AID', 'DEBT', 'OTHER'))
);
--> statement-breakpoint
CREATE TABLE "fund_viewers" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"entrusted_fund_id" varchar(36) NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"created_by" varchar(36),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "household_members" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"household_id" varchar(36) NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"member_role" varchar(10) NOT NULL,
	"spouse" varchar(10) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_household_members_member_role" CHECK ("household_members"."member_role" IN ('OWNER', 'MEMBER')),
	CONSTRAINT "ck_household_members_spouse" CHECK ("household_members"."spouse" IN ('HUSBAND', 'WIFE'))
);
--> statement-breakpoint
CREATE TABLE "households" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"name" varchar(60) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36)
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"household_id" varchar(36) NOT NULL,
	"entrusted_fund_id" varchar(36),
	"invitee_name" varchar(100) NOT NULL,
	"token_hash" varchar(64) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_by" varchar(36),
	"created_by" varchar(36),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loan_repayments" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"fund_loan_id" varchar(36) NOT NULL,
	"amount" bigint NOT NULL,
	"repayment_date" date NOT NULL,
	"note" varchar(150),
	"proof_key" varchar(200),
	"proof_type" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" varchar(36),
	"updated_by" varchar(36),
	CONSTRAINT "ck_loan_repayments_amount" CHECK ("loan_repayments"."amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "login_attempts" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"email" varchar(150) NOT NULL,
	"ip_address" varchar(45),
	"success" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"kind" varchar(30) NOT NULL,
	"title" varchar(120) NOT NULL,
	"body" varchar(300),
	"href" varchar(200) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"read_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"user_id" varchar(36) NOT NULL,
	"device_id" varchar(36) NOT NULL,
	"device_label" varchar(120) NOT NULL,
	"ip_address" varchar(45),
	"location" varchar(100),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"revoked_reason" varchar(20)
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" varchar(36) PRIMARY KEY NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"email" varchar(100) NOT NULL,
	"email_verified_at" timestamp with time zone,
	"password_hash" varchar(255),
	"google_subject" varchar(255),
	"role" varchar(20) DEFAULT 'USER' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"session_version" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ck_users_role" CHECK ("role" IN ('DEVELOPER', 'USER'))
);
--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_entrusted_fund_id_entrusted_funds_id_fk" FOREIGN KEY ("entrusted_fund_id") REFERENCES "public"."entrusted_funds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_accounts" ADD CONSTRAINT "asset_accounts_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_accounts" ADD CONSTRAINT "asset_accounts_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_accounts" ADD CONSTRAINT "asset_accounts_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_balances" ADD CONSTRAINT "asset_balances_balance_period_id_balance_periods_id_fk" FOREIGN KEY ("balance_period_id") REFERENCES "public"."balance_periods"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_balances" ADD CONSTRAINT "asset_balances_asset_account_id_asset_accounts_id_fk" FOREIGN KEY ("asset_account_id") REFERENCES "public"."asset_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_balances" ADD CONSTRAINT "asset_balances_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "asset_balances" ADD CONSTRAINT "asset_balances_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "auth_tokens" ADD CONSTRAINT "auth_tokens_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "balance_periods" ADD CONSTRAINT "balance_periods_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "balance_periods" ADD CONSTRAINT "balance_periods_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "balance_periods" ADD CONSTRAINT "balance_periods_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entrusted_funds" ADD CONSTRAINT "entrusted_funds_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entrusted_funds" ADD CONSTRAINT "entrusted_funds_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "entrusted_funds" ADD CONSTRAINT "entrusted_funds_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_loans" ADD CONSTRAINT "fund_loans_entrusted_fund_id_entrusted_funds_id_fk" FOREIGN KEY ("entrusted_fund_id") REFERENCES "public"."entrusted_funds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_loans" ADD CONSTRAINT "fund_loans_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_loans" ADD CONSTRAINT "fund_loans_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_transactions" ADD CONSTRAINT "fund_transactions_entrusted_fund_id_entrusted_funds_id_fk" FOREIGN KEY ("entrusted_fund_id") REFERENCES "public"."entrusted_funds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_transactions" ADD CONSTRAINT "fund_transactions_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_transactions" ADD CONSTRAINT "fund_transactions_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_viewers" ADD CONSTRAINT "fund_viewers_entrusted_fund_id_entrusted_funds_id_fk" FOREIGN KEY ("entrusted_fund_id") REFERENCES "public"."entrusted_funds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_viewers" ADD CONSTRAINT "fund_viewers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fund_viewers" ADD CONSTRAINT "fund_viewers_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_members" ADD CONSTRAINT "household_members_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "household_members" ADD CONSTRAINT "household_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "households" ADD CONSTRAINT "households_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "households" ADD CONSTRAINT "households_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_household_id_households_id_fk" FOREIGN KEY ("household_id") REFERENCES "public"."households"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_entrusted_fund_id_entrusted_funds_id_fk" FOREIGN KEY ("entrusted_fund_id") REFERENCES "public"."entrusted_funds"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_accepted_by_users_id_fk" FOREIGN KEY ("accepted_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_repayments" ADD CONSTRAINT "loan_repayments_fund_loan_id_fund_loans_id_fk" FOREIGN KEY ("fund_loan_id") REFERENCES "public"."fund_loans"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_repayments" ADD CONSTRAINT "loan_repayments_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loan_repayments" ADD CONSTRAINT "loan_repayments_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_activity_logs_household_id_created_at" ON "activity_logs" USING btree ("household_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_activity_logs_entrusted_fund_id_created_at" ON "activity_logs" USING btree ("entrusted_fund_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_asset_accounts_household_id_ownership_name" ON "asset_accounts" USING btree ("household_id","ownership","name");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_asset_balances_balance_period_id_asset_account_id" ON "asset_balances" USING btree ("balance_period_id","asset_account_id");--> statement-breakpoint
CREATE INDEX "idx_asset_balances_asset_account_id" ON "asset_balances" USING btree ("asset_account_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_entity_name_entity_id" ON "audit_logs" USING btree ("entity_name","entity_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_user_id" ON "audit_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_audit_logs_created_at" ON "audit_logs" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_auth_tokens_token_hash" ON "auth_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "idx_auth_tokens_user_id" ON "auth_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_balance_periods_household_id_period_date" ON "balance_periods" USING btree ("household_id","period_date");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_entrusted_funds_household_id_name" ON "entrusted_funds" USING btree ("household_id","name");--> statement-breakpoint
CREATE INDEX "idx_error_logs_created_at" ON "error_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_error_logs_fingerprint_created_at" ON "error_logs" USING btree ("fingerprint","created_at");--> statement-breakpoint
CREATE INDEX "idx_error_logs_digest" ON "error_logs" USING btree ("digest");--> statement-breakpoint
CREATE INDEX "idx_fund_loans_entrusted_fund_id" ON "fund_loans" USING btree ("entrusted_fund_id");--> statement-breakpoint
CREATE INDEX "idx_fund_transactions_entrusted_fund_id_transaction_date" ON "fund_transactions" USING btree ("entrusted_fund_id","transaction_date");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_fund_viewers_entrusted_fund_id_user_id" ON "fund_viewers" USING btree ("entrusted_fund_id","user_id");--> statement-breakpoint
CREATE INDEX "idx_fund_viewers_user_id" ON "fund_viewers" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_household_members_user_id" ON "household_members" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_household_members_household_id_spouse" ON "household_members" USING btree ("household_id","spouse");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_invitations_token_hash" ON "invitations" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "idx_invitations_household_id" ON "invitations" USING btree ("household_id");--> statement-breakpoint
CREATE INDEX "idx_invitations_entrusted_fund_id" ON "invitations" USING btree ("entrusted_fund_id");--> statement-breakpoint
CREATE INDEX "idx_loan_repayments_fund_loan_id" ON "loan_repayments" USING btree ("fund_loan_id");--> statement-breakpoint
CREATE INDEX "idx_login_attempts_email_created_at" ON "login_attempts" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "idx_login_attempts_ip_address_created_at" ON "login_attempts" USING btree ("ip_address","created_at");--> statement-breakpoint
CREATE INDEX "idx_notifications_user_id_read_at_created_at" ON "notifications" USING btree ("user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "idx_sessions_user_id_created_at" ON "sessions" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_sessions_expires_at" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_users_email" ON "users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_users_google_subject" ON "users" USING btree ("google_subject");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_users_role_developer" ON "users" USING btree ("role") WHERE "users"."role" = 'DEVELOPER';