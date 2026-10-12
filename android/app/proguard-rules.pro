# ProGuard rules for CareBridge AI
-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod

# Keep data models serialized with Gson
-keep class com.carebridge.ai.data.model.** { *; }

# Keep OkHttp
-dontwarn okhttp3.**
-dontwarn okio.**
