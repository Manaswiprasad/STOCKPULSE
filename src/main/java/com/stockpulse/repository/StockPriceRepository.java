package com.stockpulse.repository;

import com.stockpulse.model.StockPrice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface StockPriceRepository extends JpaRepository<StockPrice, Long> {
    List<StockPrice> findTop500BySymbolOrderByTimestampDesc(String symbol);
}
