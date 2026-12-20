package org.healthcodec.haptics;
import android.view.HapticFeedbackConstants;
import java.util.ArrayList;
import java.util.List;
/** Generated from health-codec's owned view-catalog.ts. SDK constants are compiled,not reflected. */
final class ViewFeedbackCatalog {
  static final class Entry {final String name;final int id,minSdk;Entry(String n,int i,int a){name=n;id=i;minSdk=a;}}
  static final Entry[] ALL={
    new Entry("LONG_PRESS",HapticFeedbackConstants.LONG_PRESS,3),
    new Entry("VIRTUAL_KEY",HapticFeedbackConstants.VIRTUAL_KEY,5),
    new Entry("KEYBOARD_TAP",HapticFeedbackConstants.KEYBOARD_TAP,8),
    new Entry("CLOCK_TICK",HapticFeedbackConstants.CLOCK_TICK,21),
    new Entry("CONTEXT_CLICK",HapticFeedbackConstants.CONTEXT_CLICK,23),
    new Entry("KEYBOARD_PRESS",HapticFeedbackConstants.KEYBOARD_PRESS,27),
    new Entry("KEYBOARD_RELEASE",HapticFeedbackConstants.KEYBOARD_RELEASE,27),
    new Entry("VIRTUAL_KEY_RELEASE",HapticFeedbackConstants.VIRTUAL_KEY_RELEASE,27),
    new Entry("TEXT_HANDLE_MOVE",HapticFeedbackConstants.TEXT_HANDLE_MOVE,27),
    new Entry("GESTURE_START",HapticFeedbackConstants.GESTURE_START,30),
    new Entry("GESTURE_END",HapticFeedbackConstants.GESTURE_END,30),
    new Entry("CONFIRM",HapticFeedbackConstants.CONFIRM,30),
    new Entry("REJECT",HapticFeedbackConstants.REJECT,30),
    new Entry("NO_HAPTICS",HapticFeedbackConstants.NO_HAPTICS,34),
    new Entry("TOGGLE_ON",HapticFeedbackConstants.TOGGLE_ON,34),
    new Entry("TOGGLE_OFF",HapticFeedbackConstants.TOGGLE_OFF,34),
    new Entry("GESTURE_THRESHOLD_ACTIVATE",HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE,34),
    new Entry("GESTURE_THRESHOLD_DEACTIVATE",HapticFeedbackConstants.GESTURE_THRESHOLD_DEACTIVATE,34),
    new Entry("DRAG_START",HapticFeedbackConstants.DRAG_START,34),
    new Entry("SEGMENT_TICK",HapticFeedbackConstants.SEGMENT_TICK,34),
    new Entry("SEGMENT_FREQUENT_TICK",HapticFeedbackConstants.SEGMENT_FREQUENT_TICK,34)
  };
  static Entry find(String name,int sdk){for(Entry e:ALL)if(e.name.equals(name)&&sdk>=e.minSdk)return e;return null;}
}
