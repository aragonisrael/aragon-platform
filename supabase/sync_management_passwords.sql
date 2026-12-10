-- איחוד סיסמאות הנהלה + אדמין
-- כדי שיתאימו למה שנוצר ב-Auth
-- הרץ ב-Supabase SQL Editor

UPDATE users
SET password = 'AragonSecurity91!'
WHERE username IN (
  'ceo',
  'hey',
  'edu',
  'manager',
  'hello',
  'logistic',
  'hr',
  'admin'
);

SELECT username, role, password
FROM users
WHERE username IN (
  'ceo',
  'hey',
  'edu',
  'manager',
  'hello',
  'logistic',
  'hr',
  'admin'
)
ORDER BY role, username;
