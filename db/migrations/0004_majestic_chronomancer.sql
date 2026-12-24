CREATE TABLE "demo_likes" (
	"post_id" text NOT NULL,
	"guest_token" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "demo_likes_post_id_guest_token_pk" PRIMARY KEY("post_id","guest_token")
);
--> statement-breakpoint
CREATE TABLE "demo_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"guest_token" uuid NOT NULL,
	"author_name" varchar(60) NOT NULL,
	"caption" varchar(280),
	"display_key" text NOT NULL,
	"thumb_key" text NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"likes_count" integer DEFAULT 0 NOT NULL,
	"moderation" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "demo_likes" ADD CONSTRAINT "demo_likes_post_id_demo_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."demo_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_demo_posts_created" ON "demo_posts" USING btree ("created_at");