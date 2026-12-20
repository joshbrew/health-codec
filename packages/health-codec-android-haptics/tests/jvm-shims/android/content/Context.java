package android.content;
/** Handwritten test-only ABI shim,not Android SDK code or a runtime implementation. */
public class Context { public Context getApplicationContext(){return this;} public int checkSelfPermission(String permission){return 0;} }
