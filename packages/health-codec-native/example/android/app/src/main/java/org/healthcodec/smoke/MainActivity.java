package org.healthcodec.smoke;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(org.healthcodec.wear.phone.HealthCodecWearPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
