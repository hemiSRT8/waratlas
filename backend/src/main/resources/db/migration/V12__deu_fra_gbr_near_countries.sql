-- DEU/FRA/GBR назад у межі своїх реальних країн (східна Німеччина, північно-
-- східна Франція, північ Британії) — розрахунок (як і в V11) підібрав ці
-- точки так, щоб вони не накладались одна на одну й на решту гербів, лишаючись
-- у справжніх кордонах держави. EU/NATO — блоки без своєї країни, лишаються
-- символічними (V11).
UPDATE actor SET anchor_lat = 50.0, anchor_lon = 14.3 WHERE id = 'DEU';
UPDATE actor SET anchor_lat = 49.4, anchor_lon = 5.0  WHERE id = 'FRA';
UPDATE actor SET anchor_lat = 56.5, anchor_lon = 1.4  WHERE id = 'GBR';
