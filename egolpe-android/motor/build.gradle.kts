plugins {
    alias(libs.plugins.kotlin.jvm)
}

// bytecode Java 17, que o Android aceita; compila com o JDK instalado
java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}
kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

dependencies {
    testImplementation(libs.junit)
    testImplementation(libs.org.json)
}

tasks.test {
    // os casos ficam no motor do site (egolpe/casos.json), para os dois motores usarem a mesma lista
    systemProperty("egolpe.casos", rootProject.file("../egolpe/casos.json").absolutePath)
    testLogging { events("failed"); exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL }
}
