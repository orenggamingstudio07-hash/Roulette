package com.casino.roulette;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.TestPropertySource;

@SpringBootTest
@TestPropertySource(properties = "spring.mongodb.uri=mongodb://127.0.0.1:27017/roulette_test_db")
class RouletteApplicationTests {

	@Test
	void contextLoads() {
	}

}
