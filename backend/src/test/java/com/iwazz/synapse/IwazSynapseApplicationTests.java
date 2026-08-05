package com.iwazz.synapse;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.iwazz.synapse.system.SystemHealthController;

@SpringBootTest
class IwazSynapseApplicationTests {

    @Autowired
    private SystemHealthController healthController;

    @Test
    void healthEndpointIsAvailable() {
        var response = healthController.health();

        assertThat(response.get("status")).isEqualTo("UP");
        assertThat(response.get("service")).isEqualTo("iwaz-synapse-api");
    }
}
