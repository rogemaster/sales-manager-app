ALTER TABLE "naver_product_orders" ADD COLUMN "claim_type" text;--> statement-breakpoint
ALTER TABLE "naver_product_orders" ADD COLUMN "claim_status" text;--> statement-breakpoint
ALTER TABLE "naver_product_orders" ADD COLUMN "claim_payload" jsonb;--> statement-breakpoint
ALTER TABLE "naver_sellers" ADD COLUMN "claims_generated_at" timestamp with time zone;