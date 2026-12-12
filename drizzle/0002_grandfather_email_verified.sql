-- Custom SQL migration file, put your code below! --
-- Accounts created before email verification was switched on are treated as
-- confirmed, so nobody is locked out of an existing account.
UPDATE "user" SET "email_verified" = true WHERE "email_verified" = false;
