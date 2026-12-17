package ua.waratlas.market;

import tools.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import ua.waratlas.market.MarketModel.Metric;
import ua.waratlas.market.MarketModel.Snapshot;
import ua.waratlas.market.MarketModel.SourceRef;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

/**
 * Живі публічні дані з безкоштовних API без ключа. Тягнемо тут, на бекенді,
 * бо CoinGecko єдиний з CORS для браузера — Yahoo Finance і exchangerate-api
 * його не віддають, тож напряму з фронта не працюють.
 * Кеш 5 хв — щоб один візит не бив ці API на кожен запит фронта.
 */
@Service
public class MarketService {

    private static final Logger log = LoggerFactory.getLogger(MarketService.class);
    private static final SourceRef COINGECKO = new SourceRef("CoinGecko", "https://www.coingecko.com/en/coins/bitcoin");
    private static final SourceRef YAHOO = new SourceRef("Yahoo Finance", "https://finance.yahoo.com/quote/BZ=F");
    private static final SourceRef EXCHANGERATE = new SourceRef("ExchangeRate-API", "https://www.exchangerate-api.com");

    private final RestClient http = RestClient.builder().build();

    private volatile Snapshot cached;
    private volatile Instant cachedAt = Instant.EPOCH;

    // Якщо свіжий запит не вдався (напр. Yahoo 429 після сплеску трафіку), не
    // затираємо попереднє добре значення null'ом на всі 5 хв кешу — лишаємо
    // старе, поки не вдасться оновити.
    public synchronized Snapshot snapshot() {
        if (cached != null && cachedAt.plus(5, ChronoUnit.MINUTES).isAfter(Instant.now())) {
            return cached;
        }
        JsonNode fx = fetchFx();
        Metric btc = fetchBtc(), brent = fetchBrent(), uah = fxMetric(fx, "UAH"), rub = fxMetric(fx, "RUB");
        if (cached != null) {
            if (btc == null) btc = cached.btcUsd();
            if (brent == null) brent = cached.brentUsd();
            if (uah == null) uah = cached.usdUah();
            if (rub == null) rub = cached.usdRub();
        }
        cached = new Snapshot(Instant.now(), btc, brent, uah, rub);
        cachedAt = Instant.now();
        return cached;
    }

    // акції: кеш на символ 15 хв; запити паралельно (віртуальні потоки), невдалий символ — старе значення або пропуск
    private final java.util.Map<String, MarketModel.Stock> stocks = new java.util.concurrent.ConcurrentHashMap<>();
    private final java.util.Map<String, Instant> stockAt = new java.util.concurrent.ConcurrentHashMap<>();

    public java.util.List<MarketModel.Stock> stocks(java.util.List<String> symbols) {
        try (var pool = java.util.concurrent.Executors.newVirtualThreadPerTaskExecutor()) {
            var tasks = symbols.stream().distinct().limit(60).map(sym -> pool.submit(() -> stock(sym))).toList();
            return tasks.stream().map(f -> { try { return f.get(); } catch (Exception e) { return null; } })
                    .filter(java.util.Objects::nonNull).toList();
        }
    }

    private MarketModel.Stock stock(String sym) {
        Instant at = stockAt.get(sym);
        if (at != null && at.plus(15, ChronoUnit.MINUTES).isAfter(Instant.now())) {
            return stocks.get(sym);
        }
        try {
            JsonNode r = http.get()
                    .uri("https://query1.finance.yahoo.com/v8/finance/chart/{s}?range=1y&interval=1wk", sym)
                    .header("User-Agent", "Mozilla/5.0 (WarAtlas market widget)")
                    .retrieve().body(JsonNode.class).path("chart").path("result").get(0);
            JsonNode meta = r.path("meta");
            java.util.List<Double> closes = new java.util.ArrayList<>();
            for (JsonNode c : r.path("indicators").path("quote").get(0).path("close")) {
                if (!c.isNull()) closes.add(c.asDouble());
            }
            double price = meta.path("regularMarketPrice").asDouble();
            double prev = meta.path("previousClose").asDouble(meta.path("chartPreviousClose").asDouble(0));
            Double first = closes.isEmpty() ? null : closes.get(0);
            MarketModel.Stock s = new MarketModel.Stock(sym, BigDecimal.valueOf(price),
                    prev > 0 && !meta.path("previousClose").isMissingNode() ? BigDecimal.valueOf((price - prev) / prev * 100) : lastWeekChange(closes, price),
                    first != null && first > 0 ? BigDecimal.valueOf((price - first) / first * 100) : null,
                    meta.path("currency").asText(null), closes,
                    new SourceRef("Yahoo Finance", "https://finance.yahoo.com/quote/" + sym));
            stocks.put(sym, s);
            stockAt.put(sym, Instant.now());
            return s;
        } catch (Exception e) {
            log.warn("Yahoo Finance ({}) fetch failed: {}", sym, e.toString());
            return stocks.get(sym);
        }
    }

    // тижневий ряд не має денного закриття — зміна від попереднього тижня
    private static BigDecimal lastWeekChange(java.util.List<Double> closes, double price) {
        if (closes.size() < 2) return null;
        double p = closes.get(closes.size() - 2);
        return p > 0 ? BigDecimal.valueOf((price - p) / p * 100) : null;
    }

    private Metric fetchBtc() {
        try {
            JsonNode n = http.get()
                    .uri("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true")
                    .retrieve().body(JsonNode.class);
            JsonNode b = n.path("bitcoin");
            return new Metric(dec(b, "usd"), dec(b, "usd_24h_change"), COINGECKO);
        } catch (Exception e) {
            log.warn("CoinGecko fetch failed: {}", e.toString());
            return null;
        }
    }

    private Metric fetchBrent() {
        try {
            JsonNode n = http.get()
                    .uri("https://query1.finance.yahoo.com/v8/finance/chart/BZ=F?range=1d&interval=1d")
                    .header("User-Agent", "Mozilla/5.0 (WarAtlas market widget)")
                    .retrieve().body(JsonNode.class);
            JsonNode meta = n.path("chart").path("result").get(0).path("meta");
            return new Metric(dec(meta, "regularMarketPrice"), dec(meta, "regularMarketChangePercent"), YAHOO);
        } catch (Exception e) {
            log.warn("Yahoo Finance (Brent) fetch failed: {}", e.toString());
            return null;
        }
    }

    private JsonNode fetchFx() {
        try {
            return http.get().uri("https://open.er-api.com/v6/latest/USD").retrieve().body(JsonNode.class).path("rates");
        } catch (Exception e) {
            log.warn("ExchangeRate-API fetch failed: {}", e.toString());
            return null;
        }
    }

    private Metric fxMetric(JsonNode rates, String currency) {
        if (rates == null) {
            return null;
        }
        BigDecimal v = dec(rates, currency);
        return v == null ? null : new Metric(v, null, EXCHANGERATE);
    }

    private static BigDecimal dec(JsonNode node, String field) {
        JsonNode v = node.path(field);
        return v.isMissingNode() || v.isNull() ? null : BigDecimal.valueOf(v.asDouble());
    }
}
