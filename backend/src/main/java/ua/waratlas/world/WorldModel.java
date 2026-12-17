package ua.waratlas.world;

import java.time.LocalDate;
import java.util.List;

/** Мир на дату: дома, знамена, хроника. Модель ответа API. */
public final class WorldModel {

    private WorldModel() {
    }

    public record SourceRef(String publisher, String url, int tier) {
    }

    /** Дом: государство с лордом, действующим на дату. Блоки (EU/NATO) не отдаём — своего лорда у них нет. */
    public record House(String id, String type, String name, String code, String color,
                        String motto, Double lat, Double lon, Lord lord) {
    }

    /** Лорд дома на дату. Портрет всегда идет вместе с автором и лицензией. */
    public record Lord(String id, String name, String role, String portrait, PortraitCredit credit) {
    }

    public record PortraitCredit(String author, String license, String licenseUrl, String sourceUrl, boolean modified) {
    }

    /** Знамя: связь двух домов, действующая на дату. */
    public record Banner(String a, String b, String kind, String label, LocalDate since, SourceRef source) {
    }

    /** Вузлова подія (перекритий транспортний коридор): геометрія й підпис. */
    public record Chokepoint(List<List<Double>> barrier, String label, String status, Double labelLat, Double labelLon) {
    }

    /** targetKind — тип цілі удару (refinery, plant, terminal), для іконки на мапі. */
    public record ChronicleEvent(long id, LocalDate date, String precision, String title, String summary,
                                 String type, String category, String targetKind, Double lat, Double lon,
                                 List<String> actors, List<SourceRef> sources, Chokepoint chokepoint) {
    }

    public record Snapshot(LocalDate at, List<House> houses, List<Banner> banners, List<ChronicleEvent> chronicle) {
    }

    /** Дім-альянс: members — країни, links — лінії союзу [a, b, secondary]. */
    public record Alliance(String id, String label, String color, String head, List<String> members,
                           List<AllianceLink> links) {
    }

    public record AllianceLink(String a, String b, boolean secondary) {
    }

    /** Річний ряд метрики (напр. pop.total): точки по країнах і роках, джерело ряду. */
    public record Series(String name, SourceRef source, List<SeriesPoint> points) {
    }

    public record SeriesPoint(String actor, int year, double value) {
    }

    /** Лічильники для лівого меню: корпорації, ядерні держави, джерела. */
    public record Summary(long corporations, long nuclearStates, long sources) {
    }

    /** Ключове місто країни: населення з джерелом, роль, координати. */
    public record KeyCity(String country, String name, Long population, String role, boolean capital, Double lat, Double lon,
                          SourceRef source) {
    }

    /** Територія країни: загальна площа й окупована частина (ким, станом на коли), з джерелами. */
    public record Territory(String id, Double areaKm2, SourceRef areaSource, Double occupiedKm2, String occupiedBy,
                            String occupiedNote, LocalDate occupiedAsOf, SourceRef occupiedSource) {
    }

    /** Потік підтримки: хто кому що дає, скільки (млрд євро, може бути порожнім) і за який період. */
    public record SupportFlow(String from, String to, String kind, Double amountEurBn, LocalDate periodStart,
                              LocalDate periodEnd, String label, SourceRef source) {
    }

    /** Блок (NATO, EU): склад із датами вступу; hub — центр рішень. */
    public record Bloc(String id, String name, String hub, BlocHq hq, List<BlocMember> members, SourceRef source) {
    }

    /** Штаб-квартира блоку. */
    public record BlocHq(String city, Double lat, Double lon) {
    }

    public record BlocMember(String id, LocalDate joined) {
    }

    /** Коротка довідка країни: населення й армія (country_manpower), ВВП і дата заснування (country_profile). */
    public record CountryProfile(String id, Long population, Long armyActive, Long armyReserve, Double urbanPct, Long displaced,
                                 Double gdpUsdBn, Integer gdpYear, SourceRef gdpSource,
                                 LocalDate founded, String foundedNote, SourceRef foundedSource) {
    }

    public record MapCountry(String id, String flag, boolean onMap, String capital, Double lat, Double lon, int tier,
                             Double labelLat, Double labelLon) {
    }

    public record WorldClock(String city, String tz, String flag, String color) {
    }

    public record MapConfig(List<MapCountry> countries, List<WorldClock> clocks) {
    }

    /** Корпорація як глобальний актор: профіль, об'єкти, зв'язки, продукти. */
    public record Corporation(String id, String name, String house, String ticker, String domain, String industry, String sector,
                              String country, String countryId, String hqCity, Double lat, Double lon, Integer founded, Integer employees,
                              String ceo, String ceoTitle, Integer ceoSince, String ownership, Double marketCapBn, Double revenueBn,
                              String fiscalYear, String fact, String sanctions, SourceRef sanctionsSource, List<String> keywords,
                              SourceRef source, String aiRole, String stockSymbol, List<CorpSite> sites, List<CorpLink> links, List<CorpProduct> products,
                              CorpView view, List<CorpFlow> flows) {
    }

    /** Ручний кадр камери для компанії. */
    public record CorpView(double lon, double lat, double zoom, String note) {
    }

    /** Смисловий потік компанії: звідки й куди йде продукт (СПГ, чипи, хмара…). */
    public record CorpFlow(String kind, String fromName, double fromLon, double fromLat, String toName, String toCountry,
                           double toLon, double toLat, String label, int weight) {
    }

    public record CorpSite(String kind, String name, String country, String region, double lat, double lon, String note) {
    }

    public record CorpLink(String targetId, String targetName, String targetCountry, String relation, int strength, String note) {
    }

    public record CorpProduct(String name, String category) {
    }

    /** Ядерний баланс: арсенали (FAS/SIPRI, ≈), розміщення чужої зброї, світові суми й джерела набору. */
    /** history — військовий запас за роками (FAS через Our World in Data); historyUpdated і historySources — його дата й джерела. */
    public record Nuclear(LocalDate updated, long worldTotal, long worldStockpile, long worldDeployed, List<SourceRef> sources,
                          List<NuclearArsenal> arsenals, List<NuclearHost> hosts,
                          LocalDate historyUpdated, List<SourceRef> historySources, List<NuclearYear> history) {
    }

    /** deployedNonstrategic = null, якщо джерело їх не оцінює (n.a.). */
    public record NuclearArsenal(String country, int total, int stockpile, int deployed, String triad, Integer testYear, String status,
                                 Integer deployedStrategic, Integer deployedNonstrategic, Integer reserve) {
    }

    public record NuclearYear(String country, int year, int warheads) {
    }

    public record NuclearHost(String country, String owner, String note) {
    }

    public record ConflictMetric(String conflict, String actor, String metric, double value, Double valueHi, String unit, LocalDate asOf,
                                 String note, SourceRef source) {
    }
}
