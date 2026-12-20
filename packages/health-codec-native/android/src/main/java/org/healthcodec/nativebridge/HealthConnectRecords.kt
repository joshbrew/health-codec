package org.healthcodec.nativebridge

import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.changes.DeletionChange
import androidx.health.connect.client.changes.UpsertionChange
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.*
import androidx.health.connect.client.request.ChangesTokenRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.records.metadata.DataOrigin
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import java.time.Instant
import kotlin.reflect.KClass

internal fun json(vararg fields: Pair<String, Any?>) = JSObject().apply { fields.forEach { (key, value) -> if (value != null) put(key, value) } }
internal fun array(values: Iterable<Any>) = JSArray().apply { values.forEach { put(it) } }
internal data class HealthPageLimits(val pageSize: Int = 100, val maxRecords: Int = 1000, val maxPoints: Int = 50000) {
    init { require(pageSize in 1..500 && maxRecords in 1..10000 && maxPoints in 1..1000000) { "Invalid native page limits" } }
}
/** Foreground-only, read-only SDK operations. Injectable client enables real SDK record tests without accessing personal data. */
internal class HealthConnectRecords(private val client: HealthConnectClient) {
    companion object {
        val types: Map<String, KClass<out Record>> = linkedMapOf(
            "heartRate" to HeartRateRecord::class, "restingHeartRate" to RestingHeartRateRecord::class,
            "steps" to StepsRecord::class, "activeEnergy" to ActiveCaloriesBurnedRecord::class,
            "bodyMass" to WeightRecord::class, "sleep" to SleepSessionRecord::class,
            "bloodOxygen" to OxygenSaturationRecord::class, "respiratoryRate" to RespiratoryRateRecord::class,
            "hrvRmssd" to HeartRateVariabilityRmssdRecord::class,
            "totalEnergy" to TotalCaloriesBurnedRecord::class, "basalMetabolicRate" to BasalMetabolicRateRecord::class,
            "height" to HeightRecord::class, "bodyFat" to BodyFatRecord::class, "leanBodyMass" to LeanBodyMassRecord::class,
            "boneMass" to BoneMassRecord::class, "bodyWaterMass" to BodyWaterMassRecord::class,
            "bodyTemperature" to BodyTemperatureRecord::class, "basalBodyTemperature" to BasalBodyTemperatureRecord::class,
            "skinTemperature" to SkinTemperatureRecord::class,
            "bloodGlucose" to BloodGlucoseRecord::class, "hydration" to HydrationRecord::class,
            "distance" to DistanceRecord::class, "elevationGained" to ElevationGainedRecord::class, "floorsClimbed" to FloorsClimbedRecord::class,
            "vo2Max" to Vo2MaxRecord::class, "power" to PowerRecord::class, "speed" to SpeedRecord::class,
            "stepsCadence" to StepsCadenceRecord::class, "cyclingCadence" to CyclingPedalingCadenceRecord::class,
            "wheelchairPushes" to WheelchairPushesRecord::class, "nutrition" to NutritionRecord::class,
            "bloodPressure" to BloodPressureRecord::class, "exercise" to ExerciseSessionRecord::class
        )
        fun type(metric: String): KClass<out Record> = types[metric] ?: throw IllegalArgumentException("Unsupported Health Connect metric: $metric")
        fun permission(metric: String) = HealthPermission.getReadPermission(type(metric))
    }
    fun availableMetrics():List<String> = types.keys.filter { it!="skinTemperature" || client.features.getFeatureStatus(HealthConnectFeatures.FEATURE_SKIN_TEMPERATURE)==HealthConnectFeatures.FEATURE_STATUS_AVAILABLE }
    private fun requireFeature(metric:String) {
        if(metric=="skinTemperature")check(metric in availableMetrics()) { "Skin temperature requires an available Health Connect feature" }
    }
    suspend fun access(metrics: List<String>, completed: Boolean? = null): JSObject {
        metrics.forEach { requireFeature(it) }
        val granted = client.permissionController.getGrantedPermissions()
        val states = JSObject().apply { metrics.forEach { put(it, if (permission(it) in granted) "granted" else "not-granted") } }
        return json("provider" to "health-connect", "readAccess" to states, "promptCompleted" to completed)
    }
    private suspend fun requireRead(metric: String) {
        requireFeature(metric)
        check(permission(metric) in client.permissionController.getGrantedPermissions()) { "Read permission is not granted for $metric" }
    }
    suspend fun beginChanges(metric: String, originAppIds:List<String> = emptyList()): JSObject {
        requireRead(metric)
        val token = client.getChangesToken(ChangesTokenRequest(recordTypes = setOf(type(metric)),dataOriginFilters=originAppIds.map { DataOrigin(it) }.toSet()))
        return json("provider" to "health-connect", "token" to HealthOriginScope.encode(token,HealthOriginScope.scope("changes",metric,originAppIds)),"originAppIds" to array(originAppIds))
    }
    suspend fun history(metric: String, from: Instant, to: Instant, token: String?, limits: HealthPageLimits, originAppIds:List<String> = emptyList()): JSObject {
        require(from < to) { "Invalid history window" }; requireRead(metric)
        val scope=HealthOriginScope.scope("history",metric,originAppIds,from.toEpochMilli(),to.toEpochMilli())
        val response = client.readRecords(ReadRecordsRequest(recordType = type(metric), timeRangeFilter = TimeRangeFilter.between(from, to), dataOriginFilter=originAppIds.map { DataOrigin(it) }.toSet(),pageSize = limits.pageSize, pageToken = token?.let { HealthOriginScope.decode(it,scope) }, ascendingOrder = true))
        check(response.records.size <= limits.maxRecords) { "Native record budget exceeded" }
        var points = 0
        val changes = response.records.map { record ->
            check(originAppIds.isEmpty()||record.metadata.dataOrigin.packageName in originAppIds) { "Native origin filter was not applied" }
            points += pointCount(record); check(points <= limits.maxPoints) { "Native point budget exceeded; narrow the request or explicitly increase the budget" }
            json("type" to "upsert", "record" to serialize(record, metric))
        }
        val next = response.pageToken?.takeIf { it.isNotBlank() }?.let { HealthOriginScope.encode(it,scope) }
        return json("provider" to "health-connect", "changes" to array(changes), "hasMore" to (next != null), "nextToken" to next,"originAppIds" to array(originAppIds))
    }
    suspend fun changes(metric: String, token: String, limits: HealthPageLimits, originAppIds:List<String> = emptyList()): JSObject {
        requireRead(metric)
        // Stable 1.1.0 chooses the native change-page size. Do not invent a pageSize argument.
        val scope=HealthOriginScope.scope("changes",metric,originAppIds)
        val response = client.getChanges(HealthOriginScope.decode(token,scope))
        if (response.changesTokenExpired) return json("provider" to "health-connect", "changes" to JSArray(), "hasMore" to false, "resetRequired" to true,"originAppIds" to array(originAppIds))
        check(response.changes.size <= limits.maxRecords) { "Native change budget exceeded" }
        var points = 0
        val changes = response.changes.map { change ->
            when (change) {
                is UpsertionChange -> {
                    check(originAppIds.isEmpty()||change.record.metadata.dataOrigin.packageName in originAppIds) { "Native changes origin filter was not applied" }
                    points += pointCount(change.record); check(points <= limits.maxPoints) { "Native point budget exceeded" }
                    json("type" to "upsert", "record" to serialize(change.record, metric))
                }
                is DeletionChange -> json("type" to "delete", "id" to change.recordId)
                else -> error("Unsupported Health Connect change")
            }
        }
        return json("provider" to "health-connect", "changes" to array(changes), "hasMore" to response.hasMore, "nextToken" to HealthOriginScope.encode(response.nextChangesToken,scope),"originAppIds" to array(originAppIds))
    }
    private fun pointCount(record: Record) = when (record) {
        is HeartRateRecord -> record.samples.size; is SleepSessionRecord -> record.stages.size
        is SkinTemperatureRecord -> record.deltas.size
        is PowerRecord -> record.samples.size; is SpeedRecord -> record.samples.size
        is StepsCadenceRecord -> record.samples.size; is CyclingPedalingCadenceRecord -> record.samples.size
        is NutritionRecord -> 42; is BloodPressureRecord -> 2
        is ExerciseSessionRecord -> record.laps.size + record.segments.size + ((record.exerciseRouteResult as? ExerciseRouteResult.Data)?.exerciseRoute?.route?.size ?: 0)
        else -> 0
    }
    private data class RecordTime(val start:Instant,val end:Instant,val startOffset:java.time.ZoneOffset?,val endOffset:java.time.ZoneOffset?)
    // SDK1.1 temporal interfaces are Kotlin-internal. Use public concrete records,
    // avoiding reflection or depending on inaccessible SDK implementation details.
    private fun recordTime(record:Record):RecordTime = when(record) {
        is HeartRateRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is SkinTemperatureRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is StepsRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is ActiveCaloriesBurnedRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is SleepSessionRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is TotalCaloriesBurnedRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is HydrationRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is DistanceRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is ElevationGainedRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is FloorsClimbedRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is PowerRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is SpeedRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is StepsCadenceRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is CyclingPedalingCadenceRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is WheelchairPushesRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is NutritionRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is ExerciseSessionRecord -> RecordTime(record.startTime,record.endTime,record.startZoneOffset,record.endZoneOffset)
        is RestingHeartRateRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is WeightRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is OxygenSaturationRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is RespiratoryRateRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is HeartRateVariabilityRmssdRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BasalMetabolicRateRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is HeightRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BodyFatRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is LeanBodyMassRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BoneMassRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BodyWaterMassRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BodyTemperatureRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BasalBodyTemperatureRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BloodGlucoseRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is Vo2MaxRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        is BloodPressureRecord -> RecordTime(record.time,record.time,record.zoneOffset,record.zoneOffset)
        else -> error("Unsupported Health Connect time shape")
    }
    internal fun serialize(record: Record, metric: String): JSObject {
        require(type(metric).isInstance(record)) { "Change token/record type does not match metric" }
        val metadata = record.metadata
        val origin = json("appId" to metadata.dataOrigin.packageName, "recordingMethod" to metadata.recordingMethod)
        metadata.device?.manufacturer?.takeIf { it.isNotBlank() }?.let { origin.put("manufacturer", it) }
        metadata.device?.model?.takeIf { it.isNotBlank() }?.let { origin.put("model", it) }
        metadata.device?.let { origin.put("deviceType", it.type) }
        val timing=recordTime(record);val start=timing.start;val end=timing.end
        val result = json("id" to metadata.id, "metric" to metric, "startTimeMs" to start.toEpochMilli(), "endTimeMs" to end.toEpochMilli(), "origin" to origin, "nativeType" to record.javaClass.simpleName, "modifiedTimeMs" to metadata.lastModifiedTime.toEpochMilli())
        val offsets=timing.startOffset to timing.endOffset
        offsets.first?.let { result.put("startZoneOffsetSeconds", it.totalSeconds) }
        offsets.second?.let { result.put("endZoneOffsetSeconds", it.totalSeconds) }
        fun quantity(value: Double, unit: String): JSObject {
            require(value.isFinite()) { "Nonfinite native quantity" }; result.put("kind", "quantity"); result.put("value", value); result.put("unit", unit); return result
        }
        fun series(samples: List<Pair<Instant, Double>>, unit: String): JSObject {
            val ordered=samples.sortedBy { it.first };val times=JSArray();val values=JSArray()
            ordered.forEach { (at,value) -> require(value.isFinite()) { "Nonfinite native sample" };times.put(at.toEpochMilli());values.put(value) }
            result.put("kind","series");result.put("unit",unit);result.put("timestampsMs",times);result.put("values",values);return result
        }
        return when (record) {
            is HeartRateRecord -> {
                val samples = record.samples.sortedBy { it.time }
                val times = JSArray(); val values = JSArray()
                samples.forEach { times.put(it.time.toEpochMilli()); values.put(it.beatsPerMinute) }
                result.put("kind", "series"); result.put("unit", "bpm"); result.put("timestampsMs", times); result.put("values", values); result
            }
            is RestingHeartRateRecord -> quantity(record.beatsPerMinute.toDouble(), "bpm")
            is StepsRecord -> { require(record.count <= 9007199254740991L) { "Step count exceeds JavaScript exact integer range" }; quantity(record.count.toDouble(), "count") }
            is ActiveCaloriesBurnedRecord -> quantity(record.energy.inKilocalories, "kcal")
            is WeightRecord -> quantity(record.weight.inKilograms, "kg")
            is OxygenSaturationRecord -> quantity(record.percentage.value, "%")
            is RespiratoryRateRecord -> quantity(record.rate, "breaths/min")
            is HeartRateVariabilityRmssdRecord -> quantity(record.heartRateVariabilityMillis, "ms")
            is TotalCaloriesBurnedRecord -> quantity(record.energy.inKilocalories,"kcal")
            is BasalMetabolicRateRecord -> quantity(record.basalMetabolicRate.inWatts,"W")
            is SkinTemperatureRecord -> result.apply {
                put("kind","skin-temperature");put("unit","degC");put("measurementLocation",record.measurementLocation)
                record.baseline?.let { put("baselineCelsius",it.inCelsius) }
                put("deltas",array(record.deltas.sortedBy { it.time }.map { json("timeMs" to it.time.toEpochMilli(),"deltaCelsius" to it.delta.inCelsius) }))
            }
            is HeightRecord -> quantity(record.height.inMeters,"m")
            is BodyFatRecord -> quantity(record.percentage.value,"%")
            is LeanBodyMassRecord -> quantity(record.mass.inKilograms,"kg")
            is BoneMassRecord -> quantity(record.mass.inKilograms,"kg")
            is BodyWaterMassRecord -> quantity(record.mass.inKilograms,"kg")
            is BodyTemperatureRecord -> quantity(record.temperature.inCelsius,"degC").apply { put("context",json("measurementLocation" to record.measurementLocation)) }
            is BasalBodyTemperatureRecord -> quantity(record.temperature.inCelsius,"degC").apply { put("context",json("measurementLocation" to record.measurementLocation)) }
            is BloodGlucoseRecord -> quantity(record.level.inMilligramsPerDeciliter,"mg/dL").apply { put("context",json("specimenSource" to record.specimenSource,"mealType" to record.mealType,"relationToMeal" to record.relationToMeal)) }
            is HydrationRecord -> quantity(record.volume.inLiters,"L")
            is DistanceRecord -> quantity(record.distance.inMeters,"m")
            is ElevationGainedRecord -> quantity(record.elevation.inMeters,"m")
            is FloorsClimbedRecord -> quantity(record.floors,"count")
            is Vo2MaxRecord -> quantity(record.vo2MillilitersPerMinuteKilogram,"mL/kg/min").apply { put("context",json("measurementMethod" to record.measurementMethod)) }
            is WheelchairPushesRecord -> { require(record.count <= 9007199254740991L);quantity(record.count.toDouble(),"count") }
            is PowerRecord -> series(record.samples.map { it.time to it.power.inWatts },"W")
            is SpeedRecord -> series(record.samples.map { it.time to it.speed.inMetersPerSecond },"m/s")
            is StepsCadenceRecord -> series(record.samples.map { it.time to it.rate },"1/min")
            is CyclingPedalingCadenceRecord -> series(record.samples.map { it.time to it.revolutionsPerMinute },"1/min")
            is BloodPressureRecord -> result.apply {
                put("kind","blood-pressure");put("unit","mmHg");put("systolic",record.systolic.inMillimetersOfMercury);put("diastolic",record.diastolic.inMillimetersOfMercury)
                put("bodyPosition",record.bodyPosition);put("measurementLocation",record.measurementLocation)
            }
            is NutritionRecord -> {
                val nutrients=JSArray()
                val masses=linkedMapOf(
                    "biotin" to record.biotin,"caffeine" to record.caffeine,"calcium" to record.calcium,"chloride" to record.chloride,
                    "cholesterol" to record.cholesterol,"chromium" to record.chromium,"copper" to record.copper,"dietaryFiber" to record.dietaryFiber,
                    "folate" to record.folate,"folicAcid" to record.folicAcid,"iodine" to record.iodine,"iron" to record.iron,"magnesium" to record.magnesium,
                    "manganese" to record.manganese,"molybdenum" to record.molybdenum,"monounsaturatedFat" to record.monounsaturatedFat,
                    "niacin" to record.niacin,"pantothenicAcid" to record.pantothenicAcid,"phosphorus" to record.phosphorus,
                    "polyunsaturatedFat" to record.polyunsaturatedFat,"potassium" to record.potassium,"protein" to record.protein,"riboflavin" to record.riboflavin,
                    "saturatedFat" to record.saturatedFat,"selenium" to record.selenium,"sodium" to record.sodium,"sugar" to record.sugar,"thiamin" to record.thiamin,
                    "totalCarbohydrate" to record.totalCarbohydrate,"totalFat" to record.totalFat,"transFat" to record.transFat,"unsaturatedFat" to record.unsaturatedFat,
                    "vitaminA" to record.vitaminA,"vitaminB12" to record.vitaminB12,"vitaminB6" to record.vitaminB6,"vitaminC" to record.vitaminC,
                    "vitaminD" to record.vitaminD,"vitaminE" to record.vitaminE,"vitaminK" to record.vitaminK,"zinc" to record.zinc)
                masses.forEach { (name,mass) -> mass?.let { nutrients.put(json("name" to name,"value" to it.inGrams,"unit" to "g")) } }
                record.energy?.let { nutrients.put(json("name" to "energy","value" to it.inKilocalories,"unit" to "kcal")) }
                record.energyFromFat?.let { nutrients.put(json("name" to "energyFromFat","value" to it.inKilocalories,"unit" to "kcal")) }
                result.put("kind","nutrition");result.put("nutrients",nutrients);result.put("mealType",record.mealType);record.name?.let { result.put("name",it) };result
            }
            is ExerciseSessionRecord -> result.apply {
                put("kind","exercise");put("activityType",record.exerciseType);record.title?.let { put("title",it) };record.notes?.let { put("notes",it) }
                put("laps",array(record.laps.map { json("startTimeMs" to it.startTime.toEpochMilli(),"endTimeMs" to it.endTime.toEpochMilli(),"lengthMeters" to it.length?.inMeters) }))
                put("segments",array(record.segments.map { json("startTimeMs" to it.startTime.toEpochMilli(),"endTimeMs" to it.endTime.toEpochMilli(),"segmentType" to it.segmentType,"repetitions" to it.repetitions) }))
                val route=record.exerciseRouteResult
                when(route) {
                    is ExerciseRouteResult.Data -> { put("routeState","available");put("route",array(route.exerciseRoute.route.map { json("timeMs" to it.time.toEpochMilli(),"latitude" to it.latitude,"longitude" to it.longitude,"altitudeMeters" to it.altitude?.inMeters,"horizontalAccuracyMeters" to it.horizontalAccuracy?.inMeters,"verticalAccuracyMeters" to it.verticalAccuracy?.inMeters) })) }
                    is ExerciseRouteResult.ConsentRequired -> put("routeState","consent-required")
                    else -> put("routeState","absent")
                }
            }
            is SleepSessionRecord -> {
                val stages = record.stages.map { s ->
                    val stage = when (s.stage) {
                        SleepSessionRecord.STAGE_TYPE_AWAKE, SleepSessionRecord.STAGE_TYPE_AWAKE_IN_BED, SleepSessionRecord.STAGE_TYPE_OUT_OF_BED -> "awake"
                        SleepSessionRecord.STAGE_TYPE_SLEEPING -> "asleep"
                        SleepSessionRecord.STAGE_TYPE_LIGHT -> "light"
                        SleepSessionRecord.STAGE_TYPE_DEEP -> "deep"
                        SleepSessionRecord.STAGE_TYPE_REM -> "rem"
                        else -> "unknown"
                    }
                    json("startTimeMs" to s.startTime.toEpochMilli(), "endTimeMs" to s.endTime.toEpochMilli(), "stage" to stage, "nativeStage" to s.stage)
                }
                result.put("kind", "sleep"); result.put("stages", array(stages)); result
            }
            else -> error("Unsupported Health Connect record")
        }
    }
}
