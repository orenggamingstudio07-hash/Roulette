package com.casino.roulette.repository;

import com.casino.roulette.domain.SpinRound;
import org.bson.Document;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.aggregation.Aggregation;
import org.springframework.data.mongodb.core.aggregation.AggregationResults;
import org.springframework.data.mongodb.core.query.Query;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class SpinRoundRepositoryImpl implements SpinRoundRepositoryCustom {

    private final MongoTemplate mongoTemplate;

    public SpinRoundRepositoryImpl(MongoTemplate mongoTemplate) {
        this.mongoTemplate = mongoTemplate;
    }

    @Override
    public long findMaxRoundNumber() {
        Query query = new Query()
                .with(Sort.by(Sort.Direction.DESC, "roundNumber"))
                .limit(1);
        SpinRound top = mongoTemplate.findOne(query, SpinRound.class);
        return top != null ? top.getRoundNumber() : 0L;
    }

    @Override
    public BigDecimal sumTotalBetAmount() {
        return sumField("totalBetAmount");
    }

    @Override
    public BigDecimal sumTotalPayoutAmount() {
        return sumField("totalPayoutAmount");
    }

    @Override
    public BigDecimal sumNetHouseProfit() {
        return sumField("netHouseProfit");
    }

    private BigDecimal sumField(String fieldName) {
        Aggregation agg = Aggregation.newAggregation(
                Aggregation.group().sum(fieldName).as("total")
        );
        AggregationResults<Document> results = mongoTemplate.aggregate(agg, SpinRound.class, Document.class);
        Document doc = results.getUniqueMappedResult();
        if (doc == null || doc.get("total") == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        Object val = doc.get("total");
        if (val instanceof org.bson.types.Decimal128 d128) {
            return d128.bigDecimalValue().setScale(2, RoundingMode.HALF_UP);
        }
        if (val instanceof Number num) {
            return BigDecimal.valueOf(num.doubleValue()).setScale(2, RoundingMode.HALF_UP);
        }
        return new BigDecimal(String.valueOf(val)).setScale(2, RoundingMode.HALF_UP);
    }
}
