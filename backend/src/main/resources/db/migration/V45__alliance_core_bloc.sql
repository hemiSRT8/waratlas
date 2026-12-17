-- Дім може спиратися на блок: тоді всі члени блоку — теж члени дому (Дім Орла = власні члени + усі країни NATO).
-- Країни, що вже належать іншому дому, лишаються там.
ALTER TABLE alliance ADD COLUMN bloc_id TEXT REFERENCES actor (id);
UPDATE alliance SET bloc_id = 'NATO' WHERE id = 'eagle';
