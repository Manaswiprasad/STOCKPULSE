package com.stockpulse.scheduler;

import com.stockpulse.metrics.StockMetrics;
import com.stockpulse.model.StockPrice;
import com.stockpulse.service.StockService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Random;

@Component
public class StockScheduler {

    private static final Logger log = LoggerFactory.getLogger(StockScheduler.class);

    private final StockService stockService;
    private final RestTemplate restTemplate;
    private final StockMetrics metrics;
    private final Random random = new Random();

    public static final List<String> SYMBOLS = Arrays.asList("AAPL", "GOOGL", "MSFT", "TSLA", "NVDA", "META", "AMZN");

    @Value("${finnhub.api.key:}")
    private String apiKey;

    public StockScheduler(StockService stockService, RestTemplate restTemplate, StockMetrics metrics) {
        this.stockService = stockService;
        this.restTemplate = restTemplate;
        this.metrics = metrics;
    }

    @Scheduled(fixedRate = 5000)
    public void fetchOrSimulatePrices() {
        if (apiKey != null && !apiKey.isEmpty()) {
            fetchFromFinnhub();
        } else {
            simulatePrices();
        }
    }

    private void fetchFromFinnhub() {
        for (String symbol : SYMBOLS) {
            try {
                String url = "https://finnhub.io/api/v1/quote?symbol=" + symbol + "&token=" + apiKey;
                Map<String, Object> response = restTemplate.getForObject(url, Map.class);
                if (response != null && response.get("c") != null) {
                    Double currentPrice = Double.parseDouble(response.get("c").toString());
                    Double high = Double.parseDouble(response.get("h").toString());
                    Double low = Double.parseDouble(response.get("l").toString());
                    Double prevClose = Double.parseDouble(response.get("pc").toString());
                    Double changePerc = ((currentPrice - prevClose) / prevClose) * 100;

                    StockPrice price = new StockPrice();
                    price.setSymbol(symbol);
                    price.setPrice(currentPrice);
                    price.setHigh(high);
                    price.setLow(low);
                    price.setChangePercent(changePerc);
                    price.setSource("FINNHUB");
                    stockService.savePrice(price);
                    metrics.recordFinnhubUpdate();
                }
            } catch (Exception e) {
                log.error("Failed to fetch from Finnhub for symbol: " + symbol, e);
            }
        }
    }

    private void simulatePrices() {
        for (String symbol : SYMBOLS) {
            StockPrice last = stockService.getLatestPrice(symbol);
            double basePrice = (last != null && last.getPrice() != null) ? last.getPrice()
                    : (100 + random.nextDouble() * 400);

            double delta = (random.nextDouble() - 0.48) * basePrice * 0.015;
            double newPrice = basePrice + delta;

            double high = (last != null && newPrice < last.getHigh()) ? last.getHigh() : newPrice;
            double low = (last != null && newPrice > last.getLow()) ? last.getLow() : newPrice;

            double prevPrice = (last != null) ? basePrice : newPrice;
            double changePerc = prevPrice > 0 ? ((newPrice - prevPrice) / prevPrice) * 100 : 0;

            StockPrice price = new StockPrice();
            price.setSymbol(symbol);
            price.setPrice(newPrice);
            price.setHigh(high);
            price.setLow(low);
            price.setChangePercent(changePerc);
            price.setSource("SIMULATED");

            stockService.savePrice(price);
            metrics.recordSimulatedUpdate();
        }
    }
}
