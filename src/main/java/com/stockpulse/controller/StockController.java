package com.stockpulse.controller;

import com.stockpulse.metrics.StockMetrics;
import com.stockpulse.model.StockPrice;
import com.stockpulse.scheduler.StockScheduler;
import com.stockpulse.service.StockService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/stocks")
@CrossOrigin(origins = "*")
public class StockController {

    private final StockService stockService;
    private final StockMetrics metrics;

    public StockController(StockService stockService, StockMetrics metrics) {
        this.stockService = stockService;
        this.metrics = metrics;
    }

    @GetMapping("/symbols")
    public List<String> getSymbols() {
        metrics.recordApiRequest();
        return StockScheduler.SYMBOLS;
    }

    @GetMapping("/all")
    public List<StockPrice> getAllLatest() {
        metrics.recordApiRequest();
        return stockService.getAllLatestPrices(StockScheduler.SYMBOLS);
    }

    @GetMapping("/{symbol}/latest")
    public ResponseEntity<StockPrice> getLatest(@PathVariable String symbol) {
        metrics.recordApiRequest();
        StockPrice price = stockService.getLatestPrice(symbol.toUpperCase());
        if (price != null) {
            return ResponseEntity.ok(price);
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/{symbol}/history")
    public List<StockPrice> getHistory(@PathVariable String symbol) {
        metrics.recordApiRequest();
        return stockService.getHistory(symbol.toUpperCase());
    }
    
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("OK");
    }
}
