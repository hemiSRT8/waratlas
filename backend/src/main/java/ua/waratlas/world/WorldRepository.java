package ua.waratlas.world;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import ua.waratlas.world.WorldModel.Alliance;
import ua.waratlas.world.WorldModel.AllianceLink;
import ua.waratlas.world.WorldModel.Banner;
import ua.waratlas.world.WorldModel.ChronicleEvent;
import ua.waratlas.world.WorldModel.Chokepoint;
import ua.waratlas.world.WorldModel.House;
import ua.waratlas.world.WorldModel.Lord;
import ua.waratlas.world.WorldModel.PortraitCredit;
import ua.waratlas.world.WorldModel.SourceRef;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Чтение мира на дату. Только SQL, без ORM: запросы временные и явные. */
@Repository
public class WorldRepository {

    private final JdbcClient jdbc;
    private final ObjectMapper mapper = new ObjectMapper();

    public WorldRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<House> houses(LocalDate at) {
        return jdbc.sql("""
                SELECT a.id, a.type, COALESCE(a.name_en, a.name_uk) AS name, a.code, a.color,
                       COALESCE(a.motto_en, a.motto_uk) AS motto, a.anchor_lat, a.anchor_lon,
                       l.id AS lord_id, COALESCE(l.name_en, l.name_uk) AS lord, r.role AS lord_role,
                       l.portrait_path, l.portrait_author, l.portrait_license, l.portrait_license_url,
                       l.portrait_source_url, l.portrait_modified
                  FROM actor a
                  LEFT JOIN LATERAL (
                        SELECT person_id, COALESCE(role_en, role_uk) AS role
                          FROM actor_role
                         WHERE org_id = a.id
                           AND valid_from <= :at
                           AND (valid_to IS NULL OR valid_to > :at)
                         ORDER BY valid_from DESC
                         LIMIT 1) r ON TRUE
                  LEFT JOIN actor l ON l.id = r.person_id
                 WHERE a.type = 'state'
                 ORDER BY a.id
                """)
                .param("at", at)
                .query((rs, n) -> new House(
                        rs.getString("id"), rs.getString("type"), rs.getString("name"),
                        rs.getString("code"), rs.getString("color"), rs.getString("motto"),
                        rs.getObject("anchor_lat", Double.class), rs.getObject("anchor_lon", Double.class),
                        lordOrNull(rs)))
                .list();
    }

    public List<Banner> banners(LocalDate at) {
        return jdbc.sql("""
                SELECT r.actor_a, r.actor_b, r.kind, COALESCE(r.label_en, r.label_uk) AS label, r.valid_from,
                       s.publisher, s.url, s.tier
                  FROM relation r
                  LEFT JOIN source s ON s.id = r.source_id
                 WHERE r.valid_from <= :at
                   AND (r.valid_to IS NULL OR r.valid_to > :at)
                 ORDER BY r.valid_from
                """)
                .param("at", at)
                .query((rs, n) -> new Banner(
                        rs.getString("actor_a"), rs.getString("actor_b"), rs.getString("kind"),
                        rs.getString("label"), rs.getObject("valid_from", LocalDate.class),
                        sourceOrNull(rs)))
                .list();
    }

    public List<ChronicleEvent> chronicle(LocalDate at, int limit) {
        record Row(long id, LocalDate date, String precision, String title, String summary,
                   String type, String category, String targetKind, Double lat, Double lon,
                   String chokeBarrier, String chokeLabel, String chokeStatus, Double chokeLat, Double chokeLon) {
        }
        List<Row> rows = jdbc.sql("""
                SELECT id, event_date, date_precision, COALESCE(title_en, title_uk) AS title,
                       COALESCE(summary_en, summary_uk) AS summary, type, category, target_kind,
                       ST_Y(geom::geometry) AS lat, ST_X(geom::geometry) AS lon, chokepoint_barrier,
                       COALESCE(chokepoint_label_en, chokepoint_label_uk) AS choke_label,
                       COALESCE(chokepoint_status_en, chokepoint_status_uk) AS choke_status,
                       chokepoint_label_lat, chokepoint_label_lon
                  FROM event
                 WHERE status = 'published' AND event_date <= :at
                 ORDER BY event_date DESC, id DESC
                 LIMIT :limit
                """)
                .param("at", at)
                .param("limit", limit)
                .query((rs, n) -> new Row(
                        rs.getLong("id"), rs.getObject("event_date", LocalDate.class),
                        rs.getString("date_precision"), rs.getString("title"), rs.getString("summary"),
                        rs.getString("type"), rs.getString("category"), rs.getString("target_kind"),
                        rs.getObject("lat", Double.class), rs.getObject("lon", Double.class),
                        rs.getString("chokepoint_barrier"), rs.getString("choke_label"),
                        rs.getString("choke_status"), rs.getObject("chokepoint_label_lat", Double.class),
                        rs.getObject("chokepoint_label_lon", Double.class)))
                .list();
        if (rows.isEmpty()) {
            return List.of();
        }
        List<Long> ids = rows.stream().map(Row::id).toList();
        Map<Long, List<String>> actors = actorsByEvent(ids);
        Map<Long, List<SourceRef>> sources = sourcesByEvent(ids);
        return rows.stream().map(r -> new ChronicleEvent(r.id(), r.date(), r.precision(), r.title(), r.summary(),
                r.type(), r.category(), r.targetKind(), r.lat(), r.lon(),
                actors.getOrDefault(r.id(), List.of()),
                sources.getOrDefault(r.id(), List.of()),
                chokepointOrNull(r.chokeBarrier(), r.chokeLabel(), r.chokeStatus(), r.chokeLat(), r.chokeLon()))).toList();
    }

    public List<Alliance> alliances() {
        Map<String, List<String>> members = new HashMap<>();
        jdbc.sql("""
                SELECT alliance_id, country_id FROM (
                    SELECT alliance_id, country_id, sort_order, '' AS k FROM alliance_member
                    UNION ALL
                    SELECT a.id, bm.country_id, 1000, bm.country_id FROM alliance a JOIN bloc_member bm ON bm.bloc_id = a.bloc_id
                    WHERE NOT EXISTS (SELECT 1 FROM alliance_member m WHERE m.country_id = bm.country_id)
                ) x ORDER BY sort_order, k""")
                .query((rs, n) -> members.computeIfAbsent(rs.getString("alliance_id"), k -> new ArrayList<>())
                        .add(rs.getString("country_id")))
                .list();
        Map<String, List<AllianceLink>> links = new HashMap<>();
        jdbc.sql("SELECT alliance_id, a, b, secondary FROM alliance_link ORDER BY sort_order")
                .query((rs, n) -> links.computeIfAbsent(rs.getString("alliance_id"), k -> new ArrayList<>())
                        .add(new AllianceLink(rs.getString("a"), rs.getString("b"), rs.getBoolean("secondary"))))
                .list();
        return jdbc.sql("SELECT id, label, color, head FROM alliance ORDER BY sort_order")
                .query((rs, n) -> new Alliance(rs.getString("id"), rs.getString("label"), rs.getString("color"),
                        rs.getString("head"), members.getOrDefault(rs.getString("id"), List.of()),
                        links.getOrDefault(rs.getString("id"), List.of())))
                .list();
    }

    public WorldModel.Series series(String name) {
        List<SourceRef> sources = new ArrayList<>();
        List<WorldModel.SeriesPoint> points = jdbc.sql("""
                SELECT m.actor_id, EXTRACT(YEAR FROM m.period_start)::int AS year, m.value, s.publisher, s.url, s.tier
                  FROM metric m
                  LEFT JOIN source s ON s.id = m.source_id
                 WHERE m.series = :name AND m.actor_id IS NOT NULL
                 ORDER BY m.actor_id, m.period_start
                """)
                .param("name", name)
                .query((rs, n) -> {
                    if (sources.isEmpty()) {
                        sources.add(sourceOrNull(rs));
                    }
                    return new WorldModel.SeriesPoint(rs.getString("actor_id"), rs.getInt("year"), rs.getDouble("value"));
                })
                .list();
        return new WorldModel.Series(name, sources.isEmpty() ? null : sources.getFirst(), points);
    }

    public WorldModel.Summary summary() {
        return jdbc.sql("""
                SELECT (SELECT count(*) FROM corporation) AS corporations,
                       (SELECT count(DISTINCT country_id) FROM nuclear_arsenal) AS nuclear,
                       (SELECT count(*) FROM source) AS sources
                """)
                .query((rs, n) -> new WorldModel.Summary(rs.getLong("corporations"), rs.getLong("nuclear"), rs.getLong("sources")))
                .single();
    }

    public List<WorldModel.KeyCity> cities() {
        return jdbc.sql("""
                SELECT c.country_id, COALESCE(c.name_en, c.name_uk) AS name, c.population, COALESCE(c.role_en, c.role_uk) AS role,
                       c.capital, c.lat, c.lon, s.publisher, s.url, s.tier
                  FROM key_city c
                  LEFT JOIN source s ON s.id = c.source_id
                 ORDER BY c.country_id, c.population DESC
                """)
                .query((rs, n) -> new WorldModel.KeyCity(rs.getString("country_id"), rs.getString("name"), lng(rs, "population"),
                        rs.getString("role"), rs.getBoolean("capital"), dbl(rs, "lat"), dbl(rs, "lon"), sourceOrNull(rs)))
                .list();
    }

    /** Корпорації з об'єктами, зв'язками й продуктами; порядок — за виручкою. */
    public List<WorldModel.Corporation> corporations() {
        Map<String, List<WorldModel.CorpSite>> sites = new HashMap<>();
        jdbc.sql("SELECT corp_id, kind, name_en, country_id, region, lat, lon, note_en FROM corp_site ORDER BY id")
                .query((rs, n) -> sites.computeIfAbsent(rs.getString("corp_id"), k -> new ArrayList<>())
                        .add(new WorldModel.CorpSite(rs.getString("kind"), rs.getString("name_en"), rs.getString("country_id"),
                                rs.getString("region"), rs.getDouble("lat"), rs.getDouble("lon"), rs.getString("note_en"))))
                .list();
        Map<String, List<WorldModel.CorpLink>> links = new HashMap<>();
        jdbc.sql("SELECT corp_id, target_id, target_name, target_country, relation, strength, note_en FROM corp_link ORDER BY abs(strength) DESC, id")
                .query((rs, n) -> links.computeIfAbsent(rs.getString("corp_id"), k -> new ArrayList<>())
                        .add(new WorldModel.CorpLink(rs.getString("target_id"), rs.getString("target_name"), rs.getString("target_country"),
                                rs.getString("relation"), rs.getInt("strength"), rs.getString("note_en"))))
                .list();
        Map<String, List<WorldModel.CorpProduct>> products = new HashMap<>();
        jdbc.sql("SELECT corp_id, name_en, category_en FROM corp_product ORDER BY corp_id, sort_order")
                .query((rs, n) -> products.computeIfAbsent(rs.getString("corp_id"), k -> new ArrayList<>())
                        .add(new WorldModel.CorpProduct(rs.getString("name_en"), rs.getString("category_en"))))
                .list();
        Map<String, WorldModel.CorpView> views = new HashMap<>();
        jdbc.sql("SELECT corp_id, lon, lat, zoom, note_en FROM corp_view")
                .query((rs, n) -> views.put(rs.getString("corp_id"), new WorldModel.CorpView(rs.getDouble("lon"), rs.getDouble("lat"),
                        rs.getDouble("zoom"), rs.getString("note_en"))))
                .list();
        Map<String, List<WorldModel.CorpFlow>> flows = new HashMap<>();
        jdbc.sql("SELECT * FROM corp_flow ORDER BY corp_id, sort_order, id")
                .query((rs, n) -> flows.computeIfAbsent(rs.getString("corp_id"), k -> new ArrayList<>())
                        .add(new WorldModel.CorpFlow(rs.getString("kind"), rs.getString("from_name"), rs.getDouble("from_lon"), rs.getDouble("from_lat"),
                                rs.getString("to_name"), rs.getString("to_country"), rs.getDouble("to_lon"), rs.getDouble("to_lat"),
                                rs.getString("label_en"), rs.getInt("weight"))))
                .list();
        return jdbc.sql("""
                SELECT c.*, s.publisher, s.url, s.tier, ss.publisher AS s_publisher, ss.url AS s_url, ss.tier AS s_tier
                  FROM corporation c
                  LEFT JOIN source s ON s.id = c.source_id
                  LEFT JOIN source ss ON ss.id = c.sanctions_source_id
                 ORDER BY c.revenue_bn DESC NULLS LAST, c.sort_order
                """)
                .query((rs, n) -> {
                    String id = rs.getString("id");
                    SourceRef sanctions = rs.getString("s_url") == null ? null
                            : new SourceRef(rs.getString("s_publisher"), rs.getString("s_url"), rs.getInt("s_tier"));
                    return new WorldModel.Corporation(id, rs.getString("name"), rs.getString("house"), rs.getString("ticker"),
                            rs.getString("domain"), rs.getString("industry"), rs.getString("sector_en"), rs.getString("country_en"),
                            rs.getString("country_id") != null ? rs.getString("country_id") : rs.getString("lord"), rs.getString("hq_city"), dbl(rs, "lat"), dbl(rs, "lon"),
                            (Integer) rs.getObject("founded"), (Integer) rs.getObject("employees"), rs.getString("ceo"),
                            rs.getString("ceo_title"), (Integer) rs.getObject("ceo_since"), rs.getString("ownership_en"),
                            dbl(rs, "market_cap_bn"), dbl(rs, "revenue_bn"), rs.getString("fiscal_year"),
                            rs.getString("fact_en") != null ? rs.getString("fact_en") : rs.getString("fact_uk"),
                            rs.getString("sanctions_en"), sanctions, List.of((String[]) rs.getArray("keywords").getArray()),
                            sourceOrNull(rs), rs.getString("ai_role"), rs.getString("yahoo_symbol"), sites.getOrDefault(id, List.of()), links.getOrDefault(id, List.of()),
                            products.getOrDefault(id, List.of()), views.get(id), flows.getOrDefault(id, List.of()));
                })
                .list();
    }

    private List<SourceRef> datasetSources(String dataset) {
        return jdbc.sql("""
                SELECT s.publisher, s.url, s.tier FROM dataset_source ds JOIN source s ON s.id = ds.source_id
                 WHERE ds.dataset_id = :id ORDER BY ds.sort_order
                """).param("id", dataset).query((rs, n) -> new SourceRef(rs.getString("publisher"), rs.getString("url"), rs.getInt("tier"))).list();
    }

    /** Ядерний баланс для вкладки Doomsday. */
    public WorldModel.Nuclear nuclear() {
        var arsenals = jdbc.sql("SELECT * FROM nuclear_arsenal ORDER BY sort_order")
                .query((rs, n) -> new WorldModel.NuclearArsenal(rs.getString("country_id"), rs.getInt("total"), rs.getInt("stockpile"),
                        rs.getInt("deployed"), rs.getString("triad"), (Integer) rs.getObject("test_year"), rs.getString("status"),
                        (Integer) rs.getObject("deployed_strategic"), (Integer) rs.getObject("deployed_nonstrategic"), (Integer) rs.getObject("reserve")))
                .list();
        var hosts = jdbc.sql("SELECT country_id, owner_id, note FROM nuclear_host ORDER BY country_id")
                .query((rs, n) -> new WorldModel.NuclearHost(rs.getString("country_id"), rs.getString("owner_id"), rs.getString("note")))
                .list();
        var sources = datasetSources("nuclear");
        var history = jdbc.sql("SELECT country_id, year, warheads FROM nuclear_history ORDER BY country_id, year")
                .query((rs, n) -> new WorldModel.NuclearYear(rs.getString("country_id"), rs.getInt("year"), rs.getInt("warheads")))
                .list();
        var historyUpdated = jdbc.sql("SELECT updated FROM dataset WHERE id = 'nuclear-history'").query(LocalDate.class).optional().orElse(null);
        return jdbc.sql("SELECT updated, params FROM dataset WHERE id = 'nuclear'")
                .query((rs, n) -> {
                    var w = mapper.readTree(rs.getString("params")).path("world");
                    return new WorldModel.Nuclear(rs.getObject("updated", LocalDate.class), w.path("total").asLong(), w.path("stockpile").asLong(),
                            w.path("deployed").asLong(), sources, arsenals, hosts, historyUpdated, datasetSources("nuclear-history"), history);
                })
                .single();
    }

    /** Показники конфліктів для war room: сторона × показник на дату (ряд — динаміка). */
    public List<WorldModel.ConflictMetric> conflictMetrics() {
        return jdbc.sql("""
                SELECT m.conflict, m.actor_id, m.metric, m.value, m.value_hi, m.unit, m.as_of, COALESCE(m.note_en, m.note_uk) AS note,
                       s.publisher, s.url, s.tier
                  FROM conflict_metric m
                  JOIN source s ON s.id = m.source_id
                 ORDER BY m.conflict, m.metric, m.actor_id, m.as_of
                """)
                .query((rs, n) -> new WorldModel.ConflictMetric(rs.getString("conflict"), rs.getString("actor_id"), rs.getString("metric"),
                        rs.getDouble("value"), dbl(rs, "value_hi"), rs.getString("unit"), rs.getObject("as_of", LocalDate.class),
                        rs.getString("note"), sourceOrNull(rs)))
                .list();
    }

    /** Площа — з country_territory, інакше з country_manpower; окупація — лише з country_territory. */
    public List<WorldModel.Territory> territory() {
        return jdbc.sql("""
                SELECT COALESCE(t.country_id, m.country_id) AS id, COALESCE(t.area_km2, m.area) AS area,
                       t.occupied_km2, t.occupied_by, COALESCE(t.occupied_note_en, t.occupied_note_uk) AS occupied_note,
                       t.occupied_as_of,
                       sa.publisher AS area_publisher, sa.url AS area_url, sa.tier AS area_tier,
                       so.publisher AS occ_publisher, so.url AS occ_url, so.tier AS occ_tier
                  FROM country_territory t
                  FULL JOIN country_manpower m ON m.country_id = t.country_id
                  LEFT JOIN source sa ON sa.id = t.area_source_id
                  LEFT JOIN source so ON so.id = t.occupied_source_id
                 ORDER BY 1
                """)
                .query((rs, n) -> new WorldModel.Territory(rs.getString("id"), dbl(rs, "area"), source(rs, "area"),
                        dbl(rs, "occupied_km2"), rs.getString("occupied_by"), rs.getString("occupied_note"),
                        rs.getObject("occupied_as_of", LocalDate.class), source(rs, "occ")))
                .list();
    }

    public List<WorldModel.SupportFlow> flows() {
        return jdbc.sql("""
                SELECT f.from_id, f.to_id, f.kind, f.amount_eur_bn, f.period_start, f.period_end,
                       COALESCE(f.label_en, f.label_uk) AS label, s.publisher, s.url, s.tier
                  FROM support_flow f
                  LEFT JOIN source s ON s.id = f.source_id
                 ORDER BY f.amount_eur_bn DESC NULLS LAST, f.id
                """)
                .query((rs, n) -> new WorldModel.SupportFlow(rs.getString("from_id"), rs.getString("to_id"), rs.getString("kind"),
                        dbl(rs, "amount_eur_bn"), rs.getObject("period_start", LocalDate.class),
                        rs.getObject("period_end", LocalDate.class), rs.getString("label"), sourceOrNull(rs)))
                .list();
    }

    public List<WorldModel.Bloc> blocs() {
        record Row(String bloc, String name, String country, LocalDate joined, boolean hub, SourceRef source,
                   WorldModel.BlocHq hq) {
        }
        List<Row> rows = jdbc.sql("""
                SELECT m.bloc_id, COALESCE(a.name_en, a.name_uk) AS name, m.country_id, m.joined, m.hub,
                       s.publisher, s.url, s.tier, b.hq_city, b.hq_lat, b.hq_lon
                  FROM bloc_member m
                  JOIN actor a ON a.id = m.bloc_id
                  LEFT JOIN bloc b ON b.id = m.bloc_id
                  LEFT JOIN source s ON s.id = m.source_id
                 ORDER BY m.bloc_id, m.joined, m.country_id
                """)
                .query((rs, n) -> new Row(rs.getString("bloc_id"), rs.getString("name"), rs.getString("country_id"),
                        rs.getObject("joined", LocalDate.class), rs.getBoolean("hub"), sourceOrNull(rs),
                        rs.getString("hq_city") == null ? null
                                : new WorldModel.BlocHq(rs.getString("hq_city"), dbl(rs, "hq_lat"), dbl(rs, "hq_lon"))))
                .list();
        Map<String, List<Row>> byBloc = new java.util.LinkedHashMap<>();
        rows.forEach(r -> byBloc.computeIfAbsent(r.bloc(), k -> new ArrayList<>()).add(r));
        return byBloc.values().stream().map(rs -> new WorldModel.Bloc(rs.getFirst().bloc(), rs.getFirst().name(),
                rs.stream().filter(Row::hub).map(Row::country).findFirst().orElse(null), rs.getFirst().hq(),
                rs.stream().map(r -> new WorldModel.BlocMember(r.country(), r.joined())).toList(),
                rs.getFirst().source())).toList();
    }

    public List<WorldModel.CountryProfile> profiles() {
        return jdbc.sql("""
                SELECT a.id, m.pop, m.active, m.reserve, m.urban, m.idp, p.gdp_usd_bn, p.gdp_year, p.founded,
                       COALESCE(p.founded_note_en, p.founded_note_uk) AS founded_note,
                       gs.publisher AS gdp_publisher, gs.url AS gdp_url, gs.tier AS gdp_tier,
                       fs.publisher AS founded_publisher, fs.url AS founded_url, fs.tier AS founded_tier
                  FROM actor a
                  LEFT JOIN country_manpower m ON m.country_id = a.id
                  LEFT JOIN country_profile p ON p.country_id = a.id
                  LEFT JOIN source gs ON gs.id = p.gdp_source_id
                  LEFT JOIN source fs ON fs.id = p.founded_source_id
                 WHERE m.country_id IS NOT NULL OR p.country_id IS NOT NULL
                 ORDER BY a.id
                """)
                .query((rs, n) -> new WorldModel.CountryProfile(rs.getString("id"),
                        lng(rs, "pop"), lng(rs, "active"), lng(rs, "reserve"), dbl(rs, "urban"), lng(rs, "idp"),
                        dbl(rs, "gdp_usd_bn"), rs.getObject("gdp_year", Integer.class), source(rs, "gdp"),
                        rs.getObject("founded", LocalDate.class), rs.getString("founded_note"), source(rs, "founded")))
                .list();
    }

    private static Long lng(ResultSet rs, String col) throws SQLException {
        java.math.BigDecimal v = rs.getBigDecimal(col);
        return v == null ? null : v.longValue();
    }

    private static SourceRef source(ResultSet rs, String prefix) throws SQLException {
        String url = rs.getString(prefix + "_url");
        return url == null ? null : new SourceRef(rs.getString(prefix + "_publisher"), url, rs.getInt(prefix + "_tier"));
    }

    public WorldModel.MapConfig mapConfig() {
        List<WorldModel.MapCountry> countries = jdbc.sql("""
                SELECT country_id, flag, on_map, capital, lat, lon, tier, label_lat, label_lon
                  FROM map_country ORDER BY sort_order
                """)
                .query((rs, n) -> new WorldModel.MapCountry(rs.getString("country_id"), rs.getString("flag"),
                        rs.getBoolean("on_map"), rs.getString("capital"), dbl(rs, "lat"), dbl(rs, "lon"), rs.getInt("tier"),
                        dbl(rs, "label_lat"), dbl(rs, "label_lon")))
                .list();
        List<WorldModel.WorldClock> clocks = jdbc.sql("SELECT city, tz, flag, color FROM world_clock ORDER BY sort_order")
                .query((rs, n) -> new WorldModel.WorldClock(rs.getString("city"), rs.getString("tz"), rs.getString("flag"), rs.getString("color")))
                .list();
        return new WorldModel.MapConfig(countries, clocks);
    }

    private static Double dbl(ResultSet rs, String col) throws SQLException {
        java.math.BigDecimal v = rs.getBigDecimal(col);
        return v == null ? null : v.doubleValue();
    }

    private Map<Long, List<String>> actorsByEvent(Collection<Long> ids) {
        Map<Long, List<String>> out = new HashMap<>();
        jdbc.sql("SELECT event_id, actor_id FROM event_actor WHERE event_id IN (:ids) ORDER BY actor_id")
                .param("ids", ids)
                .query(rs -> {
                    out.computeIfAbsent(rs.getLong("event_id"), k -> new ArrayList<>()).add(rs.getString("actor_id"));
                });
        return out;
    }

    private Map<Long, List<SourceRef>> sourcesByEvent(Collection<Long> ids) {
        Map<Long, List<SourceRef>> out = new HashMap<>();
        jdbc.sql("""
                SELECT es.event_id, s.publisher, s.url, s.tier
                  FROM event_source es
                  JOIN source s ON s.id = es.source_id
                 WHERE es.event_id IN (:ids)
                 ORDER BY s.tier, s.publisher
                """)
                .param("ids", ids)
                .query(rs -> {
                    out.computeIfAbsent(rs.getLong("event_id"), k -> new ArrayList<>()).add(sourceOrNull(rs));
                });
        return out;
    }

    private static Lord lordOrNull(ResultSet rs) throws SQLException {
        String id = rs.getString("lord_id");
        if (id == null) {
            return null;
        }
        String path = rs.getString("portrait_path");
        PortraitCredit credit = path == null ? null : new PortraitCredit(
                rs.getString("portrait_author"), rs.getString("portrait_license"),
                rs.getString("portrait_license_url"), rs.getString("portrait_source_url"),
                rs.getBoolean("portrait_modified"));
        return new Lord(id, rs.getString("lord"), rs.getString("lord_role"), path, credit);
    }

    private static SourceRef sourceOrNull(ResultSet rs) throws SQLException {
        String url = rs.getString("url");
        return url == null ? null : new SourceRef(rs.getString("publisher"), url, rs.getInt("tier"));
    }

    private Chokepoint chokepointOrNull(String barrier, String label, String status, Double labelLat, Double labelLon) {
        return label == null ? null : new Chokepoint(parseCoords(barrier), label, status, labelLat, labelLon);
    }

    private List<List<Double>> parseCoords(String json) {
        if (json == null) {
            return null;
        }
        try {
            return mapper.readValue(json, new TypeReference<List<List<Double>>>() {
            });
        } catch (tools.jackson.core.JacksonException e) {
            throw new IllegalStateException(e);
        }
    }
}
