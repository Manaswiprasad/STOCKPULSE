package com.stockpulse.metrics;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;

@Component
public class StockMetrics {
    private final Counter apiRequests;
    private final Counter simulatedUpdates;
    private final Counter finnhubUpdates;

    public StockMetrics(MeterRegistry registry) {
        this.apiRequests = Counter.builder("stockpulse.api.requests")
                .description("Total number of API requests served")
                .register(registry);
        this.simulatedUpdates = Counter.builder("stockpulse.updates.simulated")
                .description("Total number of simulated stock updates")
                .register(registry);
        this.finnhubUpdates = Counter.builder("stockpulse.updates.finnhub")
                .description("Total number of Finnhub stock updates")
                .register(registry);
    }

    public void recordApiRequest() {
        apiRequests.increment();
    }
    public void recordSimulatedUpdate() {
        simulatedUpdates.increment();
    }
    public void recordFinnhubUpdate() {
        finnhubUpdates.increment();
    }
}
