package org.healthcodec.smoke;
import android.app.Activity;
import android.os.Bundle;
import android.widget.TextView;
public class HealthPermissionsRationaleActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        TextView text = new TextView(this);
        text.setPadding(32, 48, 32, 32);
        text.setTextSize(18);
        text.setText("health-codec local test\n\nThis development app requests read access to heart rate and steps only when you choose it. Records are read only after you tap the read button.\n\nThe example does not write, upload, share, or retain health records. You can change access in Health Connect settings.\n\nThe JavaScript participant label is a local routing label, not permission to read another person's health store.");
        setContentView(text);
    }
}
