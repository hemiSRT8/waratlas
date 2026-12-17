package ua.waratlas.market;

import java.math.BigDecimal;
import java.time.Instant;

/** Живі публічні ринкові дані: BTC, нафта Brent, USD/UAH, USD/RUB. */
public final class MarketModel {

    private MarketModel() {
    }

    public record SourceRef(String publisher, String url) {
    }

    /** value — поточна ціна/курс; change24h — зміна за 24г у %, якщо джерело її дає (інакше null). */
    public record Metric(BigDecimal value, BigDecimal change24h, SourceRef source) {
    }

    public record Snapshot(Instant asOf, Metric btcUsd, Metric brentUsd, Metric usdUah, Metric usdRub) {
    }

    /** Акція: ціна, зміна за день і за рік (%), валюта, тижневі закриття за рік — для міні-графіка. */
    public record Stock(String symbol, BigDecimal price, BigDecimal changeDay, BigDecimal changeYear, String currency,
                       java.util.List<Double> closes, SourceRef source) {
    }
}
