-- V14: LIKE-паттерн для Сизранського НПЗ не збігся з реальним URL
-- (in-syzran-reportedly-struck, а не syzran-oil-refinery) — джерело лишилось
-- непривʼязаним. Довʼязуємо тут.
INSERT INTO event_source (event_id, source_id)
  SELECT e.id, s.id FROM event e JOIN source s ON
    s.url = 'https://kyivindependent.com/russian-oil-refinery-in-syzran-reportedly-struck-in-ukrainian-attack/'
 WHERE e.title_uk = 'Удар по Сизранському НПЗ'
   AND NOT EXISTS (SELECT 1 FROM event_source es WHERE es.event_id = e.id);
