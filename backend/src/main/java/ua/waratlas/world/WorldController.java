package ua.waratlas.world;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.validation.annotation.Validated;
import jakarta.validation.constraints.Pattern;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ua.waratlas.world.WorldModel.Alliance;
import ua.waratlas.world.WorldModel.Snapshot;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api")
@Validated
public class WorldController {

    private final WorldRepository repo;

    public WorldController(WorldRepository repo) {
        this.repo = repo;
    }

    /** Мир на дату. Без параметра: на сегодня. Пример: /api/world?at=2022-02-23 */
    @GetMapping("/world")
    public Snapshot world(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate at,
            @RequestParam(defaultValue = "50") @Min(1) @Max(500) int limit) {
        LocalDate date = at != null ? at : LocalDate.now();
        return new Snapshot(date, repo.houses(date), repo.banners(date), repo.chronicle(date, limit));
    }

    /** Доми (альянси): учасники й лінії союзу. */
    @GetMapping("/alliances")
    public List<Alliance> alliances() {
        return repo.alliances();
    }

    /** Річний ряд метрики по країнах. Приклад: /api/series/pop.total */
    @GetMapping("/series/{name}")
    public WorldModel.Series series(@PathVariable @Pattern(regexp = "[a-z0-9_.]{1,64}") String name) {
        return repo.series(name);
    }

    /** Лічильники розділів лівого меню. */
    @GetMapping("/summary")
    public WorldModel.Summary summary() {
        return repo.summary();
    }

    /** Корпорації: профіль, об'єкти на мапі, зв'язки, продукти. */
    @GetMapping("/corporations")
    public List<WorldModel.Corporation> corporations() {
        return repo.corporations();
    }

    /** Ядерний баланс сил (Doomsday). */
    @GetMapping("/nuclear")
    public WorldModel.Nuclear nuclear() {
        return repo.nuclear();
    }

    /** Ключові міста країн. */
    @GetMapping("/cities")
    public List<WorldModel.KeyCity> cities() {
        return repo.cities();
    }

    /** Показники конфліктів (сили, втрати, населення, територія, економіка) з джерелами. */
    @GetMapping("/conflict-metrics")
    public List<WorldModel.ConflictMetric> conflictMetrics() {
        return repo.conflictMetrics();
    }

    /** Території: площа країн і окуповані частини. */
    @GetMapping("/territory")
    public List<WorldModel.Territory> territory() {
        return repo.territory();
    }

    /** Потоки підтримки (гроші, зброя) з сумами, періодами й джерелами. */
    @GetMapping("/flows")
    public List<WorldModel.SupportFlow> flows() {
        return repo.flows();
    }

    /** Блоки: склад із датами вступу й центр рішень. */
    @GetMapping("/blocs")
    public List<WorldModel.Bloc> blocs() {
        return repo.blocs();
    }

    /** Короткі довідки країн: населення, армія, ВВП, дата заснування. */
    @GetMapping("/profiles")
    public List<WorldModel.CountryProfile> profiles() {
        return repo.profiles();
    }

    /** Конфіг мапи: прапори, лорди на мапі, годинники в шапці. */
    @GetMapping("/map-config")
    public WorldModel.MapConfig mapConfig() {
        return repo.mapConfig();
    }
}
