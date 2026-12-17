-- EU/NATO/DEU/FRA/GBR тепер п'ять окремих гербів у тому самому кутку карти,
-- де раніше стояли лише EU+NATO+USA. Щоб уникнути накладання маркерів,
-- координати підібрані розрахунком (fitBounds-проекція, мінімальна попарна
-- відстань між гербами) — символічні точки, як і USA/CHN/PRK, не прив'язані
-- жорстко до столиць.
UPDATE actor SET anchor_lat = 44.0, anchor_lon = 10.0 WHERE id = 'EU';
UPDATE actor SET anchor_lat = 57.0, anchor_lon = 15.0 WHERE id = 'NATO';
UPDATE actor SET anchor_lat = 50.0, anchor_lon = 18.0 WHERE id = 'DEU';
UPDATE actor SET anchor_lat = 37.0, anchor_lon = -2.0 WHERE id = 'FRA';
UPDATE actor SET anchor_lat = 52.0, anchor_lon = -4.0 WHERE id = 'GBR';
