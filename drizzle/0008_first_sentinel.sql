CREATE TABLE "order_invoice_forms" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"delivery_company" text NOT NULL,
	"order_number_column" text NOT NULL,
	"invoice_number_column" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_by_email" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "order_invoice_forms_owner_name_unique" ON "order_invoice_forms" USING btree ("owner_id",lower("name"));--> statement-breakpoint
CREATE INDEX "order_invoice_forms_owner_created_idx" ON "order_invoice_forms" USING btree ("owner_id","created_at" DESC NULLS LAST);