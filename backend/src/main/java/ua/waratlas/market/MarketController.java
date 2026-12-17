package ua.waratlas.market;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ua.waratlas.market.MarketModel.Snapshot;

@RestController
@RequestMapping("/api")
public class MarketController {

    private final MarketService service;

    public MarketController(MarketService service) {
        this.service = service;
    }

    /** Живі публічні дані: BTC, нафта Brent, USD/UAH, USD/RUB. */
    @GetMapping("/market")
    public Snapshot market() {
        return service.snapshot();
    }

    /** Акції за символами Yahoo: /api/stocks?symbols=MSFT,NVDA */
    @GetMapping("/stocks")
    public java.util.List<ua.waratlas.market.MarketModel.Stock> stocks(@org.springframework.web.bind.annotation.RequestParam String symbols) {
        return service.stocks(java.util.Arrays.stream(symbols.split(",")).map(String::trim)
                .filter(x -> x.matches("[A-Za-z0-9.=^-]{1,15}")).toList());
    }
}
