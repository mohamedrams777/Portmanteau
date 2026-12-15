# Kotlinx Serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** { *** Companion; }
-keepclasseswithmembers class kotlinx.serialization.json.** { kotlinx.serialization.KSerializer serializer(...); }
-keep,includedescriptorclasses class com.portmanteau.app.**$$serializer { *; }
-keepclassmembers class com.portmanteau.app.** {
    *** Companion;
}
-keepclasseswithmembers class com.portmanteau.app.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Retrofit & OkHttp
-dontwarn okio.**
-dontwarn javax.annotation.**
-keepattributes Signature, Exceptions

# Socket.IO & Engine.IO
-keep class io.socket.** { *; }
-dontwarn io.socket.**
