DROP INDEX IF EXISTS "CartItem_userId_id_key";
ALTER TABLE "CartItem" DROP CONSTRAINT "CartItem_pkey";
ALTER TABLE "CartItem" ADD CONSTRAINT "CartItem_pkey" PRIMARY KEY ("userId", "id");
