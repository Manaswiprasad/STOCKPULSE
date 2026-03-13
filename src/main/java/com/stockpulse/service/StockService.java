package com.stockpulse.service;

import com.stockpulse.model.StockPrice;
import com.stockpulse.repository.StockPriceRepository;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class StockService {
    private final StockPriceRepository repository;
    private final RedisTemplate<String, Object> redisTemplate;
    
    private static final String CACHE_PREFIX = "stock:";

    public StockService(StockPriceRepository repository, RedisTemplate<String, Object> redisTemplate) {
        this.repository = repository;
        this.redisTemplate = redisTemplate;
    }

    public void savePrice(StockPrice price) {
        price.setTimestamp(LocalDateTime.now());
        repository.save(price);
        redisTemplate.opsForValue().set(CACHE_PREFIX + price.getSymbol(), price);
    }

    public StockPrice getLatestPrice(String symbol) {
        Object cachedObj = redisTemplate.opsForValue().get(CACHE_PREFIX + symbol);
        if (cachedObj instanceof StockPrice) {
            return (StockPrice) cachedObj;
        }
        return repository.findTop500BySymbolOrderByTimestampDesc(symbol)
                .stream().findFirst().orElse(null);
    }

    public List<StockPrice> getAllLatestPrices(List<String> symbols) {
        return symbols.stream()
                .map(this::getLatestPrice)
                .filter(p -> p != null)
                .collect(Collectors.toList());
    }

    public List<StockPrice> getHistory(String symbol) {
        return repository.findTop500BySymbolOrderByTimestampDesc(symbol);
    }
}
