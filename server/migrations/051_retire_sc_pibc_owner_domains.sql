-- Retire SC/RPC and PIBC as active owner/division domains.
-- These codes remain in historical assets/contracts/users and in the office-location
-- model; this migration only prevents new owner selections. Never rewrite references.
UPDATE divisions
SET is_active = FALSE
WHERE UPPER(BTRIM(code)) IN ('SC', 'PIBC')
  AND is_active IS DISTINCT FROM FALSE;

UPDATE asset_categories
SET is_active = FALSE
WHERE UPPER(BTRIM(owner_division)) IN ('SC', 'PIBC')
  AND is_active IS DISTINCT FROM FALSE;
