SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    table_name ILIKE '%customer%'
    OR table_name ILIKE '%sales%'
    OR table_name ILIKE '%payment%'
  )
ORDER BY table_name, ordinal_position;
