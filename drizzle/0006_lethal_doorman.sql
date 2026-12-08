CREATE TABLE "order_excel_forms" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"mall_code" text NOT NULL,
	"headers" jsonb NOT NULL,
	"mappings" jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by_email" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL,
	CONSTRAINT "order_excel_forms_mall_code_unique" UNIQUE("mall_code")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "order_excel_forms_owner_name_unique" ON "order_excel_forms" USING btree ("owner_id",lower("name"));--> statement-breakpoint
CREATE INDEX "order_excel_forms_owner_created_idx" ON "order_excel_forms" USING btree ("owner_id","created_at" DESC NULLS LAST);