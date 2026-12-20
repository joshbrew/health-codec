package org.healthcodec.nativebridge

import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.HealthConnectFeatures
import androidx.health.connect.client.records.*
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.testing.FakeHealthConnectClient
import androidx.health.connect.client.testing.FakePermissionController
import androidx.health.connect.client.testing.stubs.MutableStub
import androidx.health.connect.client.request.ChangesTokenRequest
import androidx.health.connect.client.response.ChangesResponse
import androidx.health.connect.client.changes.DeletionChange
import androidx.health.connect.client.records.metadata.DataOrigin
import androidx.health.connect.client.records.metadata.Device
import androidx.health.connect.client.units.Mass
import androidx.health.connect.client.units.Percentage
import androidx.health.connect.client.units.Energy
import androidx.health.connect.client.units.Length
import androidx.health.connect.client.units.Power
import androidx.health.connect.client.units.Velocity
import androidx.health.connect.client.units.Volume
import androidx.health.connect.client.units.Temperature
import androidx.health.connect.client.units.TemperatureDelta
import androidx.health.connect.client.units.BloodGlucose
import androidx.health.connect.client.units.Pressure
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import kotlinx.coroutines.runBlocking
import org.junit.Assert.*
import org.junit.Test
import org.junit.runner.RunWith
import java.time.Instant
import java.time.ZoneOffset
import java.time.Clock
import java.io.File

/** All record fixtures live in the official SDK fake, never the phone's actual health datastore. */
@RunWith(AndroidJUnit4::class)
class HealthConnectRecordsTest {
    private val start = Instant.parse("2026-10-01T12:00:00Z")
    private fun skinClient(client:HealthConnectClient, available:Boolean=true):HealthConnectClient = object:HealthConnectClient by client {
        override val features:HealthConnectFeatures=object:HealthConnectFeatures {
            override fun getFeatureStatus(feature:Int):Int = if(feature==HealthConnectFeatures.FEATURE_SKIN_TEMPERATURE&&available)HealthConnectFeatures.FEATURE_STATUS_AVAILABLE else HealthConnectFeatures.FEATURE_STATUS_UNAVAILABLE
        }
    }
    @Test fun skinTemperatureSdkRecordsPreserveBaselineDeltasOriginsOffsetsAndWholePageBudgets() = runBlocking {
        val client=FakeHealthConnectClient(packageName="org.healthcodec.fixtures");val zone=ZoneOffset.ofHours(3);val end=start.plusSeconds(60)
        val records=HealthConnectRecords(skinClient(client))
        val rows=listOf(
            SkinTemperatureRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=Metadata.manualEntry(),baseline=Temperature.celsius(0.0),measurementLocation=SkinTemperatureRecord.MEASUREMENT_LOCATION_FINGER,deltas=listOf(SkinTemperatureRecord.Delta(start.plusSeconds(1),TemperatureDelta.celsius(-0.5)),SkinTemperatureRecord.Delta(start.plusSeconds(2),TemperatureDelta.celsius(0.0)),SkinTemperatureRecord.Delta(start.plusSeconds(2),TemperatureDelta.celsius(0.75)))),
            SkinTemperatureRecord(startTime=end,endTime=end.plusSeconds(60),startZoneOffset=null,endZoneOffset=null,metadata=Metadata.manualEntry(),deltas=listOf(SkinTemperatureRecord.Delta(end.plusSeconds(1),TemperatureDelta.celsius(0.25))))
        )
        client.insertRecords(rows)
        val from=start.minusSeconds(1);val to=end.plusSeconds(61)
        val page=records.history("skinTemperature",from,to,null,HealthPageLimits(),listOf("org.healthcodec.fixtures"))
        val a=page.getJSONArray("changes").getJSONObject(0).getJSONObject("record");val b=page.getJSONArray("changes").getJSONObject(1).getJSONObject("record")
        assertEquals("skin-temperature",a.getString("kind"));assertEquals(0.0,a.getDouble("baselineCelsius"),0.0)
        assertEquals(10800,a.getInt("startZoneOffsetSeconds"));assertEquals(3,a.getJSONArray("deltas").length())
        assertEquals(-0.5,a.getJSONArray("deltas").getJSONObject(0).getDouble("deltaCelsius"),0.0)
        assertEquals(a.getJSONArray("deltas").getJSONObject(1).getLong("timeMs"),a.getJSONArray("deltas").getJSONObject(2).getLong("timeMs"))
        assertFalse(b.has("baselineCelsius"));assertFalse(b.has("startZoneOffsetSeconds"))
        for(limit in listOf(HealthPageLimits(maxPoints=2),HealthPageLimits(maxRecords=1)))try {records.history("skinTemperature",from,to,null,limit);fail("Whole page budget must reject")}catch(expected:IllegalStateException){assertTrue(expected.message!!.contains("budget"))}
        val context=InstrumentationRegistry.getInstrumentation().context
        File(context.getExternalFilesDir(null),"health-skin-temperature-wire.json").writeText(json("source" to "connect-client1.1.0 official fake;synthetic only","fromTimeMs" to from.toEpochMilli(),"toTimeMs" to to.toEpochMilli(),"page" to page).toString(2))
    }
    @Test fun unavailableSkinTemperatureFeatureRejectsBeforePermissionsOrNativeRecords() = runBlocking {
        val records=HealthConnectRecords(skinClient(FakeHealthConnectClient(),false))
        assertFalse("skinTemperature" in records.availableMetrics())
        for(operation in listOf<suspend()->Any>({records.access(listOf("skinTemperature"))},{records.history("skinTemperature",start,start.plusSeconds(2),null,HealthPageLimits())},{records.beginChanges("skinTemperature")}))try {operation();fail("Unavailable feature must reject")}catch(expected:IllegalStateException){assertTrue(expected.message!!.contains("feature"))}
        assertTrue("skinTemperature" in HealthConnectRecords(skinClient(FakeHealthConnectClient())).availableMetrics())
    }
    private fun weight(at: Int) = WeightRecord(time = start.plusSeconds(at.toLong()), zoneOffset = ZoneOffset.UTC, weight = Mass.kilograms(70.0 + at), metadata = Metadata.manualEntry())
    @Test fun nativeOriginHistoryFiltersBeforePagingAndKeepsRecordPublishers() = runBlocking {
        val client=FakeHealthConnectClient(packageName="selected.app");client.insertRecords(listOf(weight(1),weight(2)))
        client.setPackageName("other.app");client.insertRecords(listOf(weight(3)))
        val records=HealthConnectRecords(client)
        val first=records.history("bodyMass",start,start.plusSeconds(10),null,HealthPageLimits(pageSize=1),listOf("selected.app"))
        assertEquals(1,first.getJSONArray("changes").length());assertEquals("selected.app",first.getJSONArray("changes").getJSONObject(0).getJSONObject("record").getJSONObject("origin").getString("appId"))
        assertTrue(first.getBoolean("hasMore"));assertEquals("selected.app",first.getJSONArray("originAppIds").getString(0))
        val second=records.history("bodyMass",start,start.plusSeconds(10),first.getString("nextToken"),HealthPageLimits(pageSize=1),listOf("selected.app"))
        assertEquals(72.0,second.getJSONArray("changes").getJSONObject(0).getJSONObject("record").getDouble("value"),0.0)
        val absent=records.history("bodyMass",start,start.plusSeconds(10),null,HealthPageLimits(),listOf("absent.app"));assertEquals(0,absent.getJSONArray("changes").length())
        assertEquals(3,records.history("bodyMass",start,start.plusSeconds(10),null,HealthPageLimits()).getJSONArray("changes").length())
    }
    @Test fun opaqueNativeHistoryTokensRejectOriginWindowAndKindChanges() = runBlocking {
        val client=FakeHealthConnectClient(packageName="selected.app");client.insertRecords(listOf(weight(1),weight(2)));val records=HealthConnectRecords(client)
        val token=records.history("bodyMass",start,start.plusSeconds(10),null,HealthPageLimits(pageSize=1),listOf("selected.app")).getString("nextToken")!!
        for(origins in listOf(emptyList(),listOf("other.app")))try { records.history("bodyMass",start,start.plusSeconds(10),token,HealthPageLimits(),origins);fail("Origin scope must match") }catch(expected:IllegalArgumentException){assertTrue(expected.message!!.contains("scope"))}
        try { records.history("bodyMass",start,start.plusSeconds(11),token,HealthPageLimits(),listOf("selected.app"));fail("Window scope must match") }catch(expected:IllegalArgumentException){assertTrue(expected.message!!.contains("scope"))}
        try { records.changes("bodyMass",token,HealthPageLimits(),listOf("selected.app"));fail("Kind must match") }catch(expected:IllegalArgumentException){assertTrue(expected.message!!.contains("scope"))}
        try { records.history("bodyMass",start,start.plusSeconds(10),"unscoped-old-token",HealthPageLimits(),listOf("selected.app"));fail("Old cursor needs reconciliation") }catch(expected:IllegalArgumentException){assertTrue(expected.message!!.contains("reconcile"))}
    }
    @Test fun filteredChangesRequestUsesActualSdkOriginScopeAndPreservesDeletionOnlyReplies() = runBlocking {
        val client=FakeHealthConnectClient();var nativeReads=0
        // The official alpha03 fake explicitly lacks filtered token behavior. Observe its actual SDK
        // request and stub a native-shaped deletion response; do not claim framework/filter acceptance.
        client.overrides.getChangesToken=MutableStub<ChangesTokenRequest,String> { request ->
            assertEquals(setOf(WeightRecord::class),request.recordTypes);assertEquals(setOf(DataOrigin("selected.app")),request.dataOriginFilters);"native-scoped-token"
        }
        client.overrides.getChanges=MutableStub<String,ChangesResponse> { token -> nativeReads++;assertEquals("native-scoped-token",token);ChangesResponse(changes=listOf(DeletionChange("native-deleted-id")),nextChangesToken="next-token",hasMore=false,changesTokenExpired=false) }
        val records=HealthConnectRecords(client);val token=records.beginChanges("bodyMass",listOf("selected.app")).getString("token")!!
        try { records.changes("bodyMass",token,HealthPageLimits(),listOf("other.app"));fail("Changed origin must fail before SDK") }catch(_:IllegalArgumentException){}
        assertEquals(0,nativeReads)
        val page=records.changes("bodyMass",token,HealthPageLimits(),listOf("selected.app"));assertEquals(1,nativeReads);assertEquals("selected.app",page.getJSONArray("originAppIds").getString(0));assertEquals("delete",page.getJSONArray("changes").getJSONObject(0).getString("type"));assertEquals("native-deleted-id",page.getJSONArray("changes").getJSONObject(0).getString("id"))
    }
    @Test fun nativeOriginSelectionIsCanonicalAndDoesNotAcceptAnArbitraryPredicateLanguage() {
        assertEquals(listOf("a.app","z.app"),HealthOriginScope.appIds(org.json.JSONArray(listOf("z.app","a.app","a.app"))))
        for(ids in listOf(listOf(""),listOf("a app"),listOf("a/app"),listOf("é.app"),List(33){"a"}))try { HealthOriginScope.appIds(org.json.JSONArray(ids));fail("Invalid origin IDs") }catch(_:IllegalArgumentException){}
    }
    private fun expandedRecords(): List<Record> {
        val end = start.plusSeconds(60); val zone = ZoneOffset.UTC; val meta = Metadata.manualEntry()
        return listOf(
            TotalCaloriesBurnedRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,energy=Energy.kilocalories(20.5)),
            BasalMetabolicRateRecord(time=start,zoneOffset=zone,metadata=meta,basalMetabolicRate=Power.watts(80.25)),
            HeightRecord(time=start,zoneOffset=zone,metadata=meta,height=Length.meters(1.75)),
            BodyFatRecord(time=start,zoneOffset=zone,metadata=meta,percentage=Percentage(22.5)),
            LeanBodyMassRecord(time=start,zoneOffset=zone,metadata=meta,mass=Mass.kilograms(55.5)),
            BoneMassRecord(time=start,zoneOffset=zone,metadata=meta,mass=Mass.kilograms(3.5)),
            BodyWaterMassRecord(time=start,zoneOffset=zone,metadata=meta,mass=Mass.kilograms(42.5)),
            BodyTemperatureRecord(time=start,zoneOffset=zone,metadata=meta,temperature=Temperature.celsius(36.75),measurementLocation=BodyTemperatureMeasurementLocation.MEASUREMENT_LOCATION_MOUTH),
            BasalBodyTemperatureRecord(time=start,zoneOffset=zone,metadata=meta,temperature=Temperature.celsius(36.5)),
            BloodGlucoseRecord(time=start,zoneOffset=zone,metadata=meta,level=BloodGlucose.milligramsPerDeciliter(105.5),specimenSource=BloodGlucoseRecord.SPECIMEN_SOURCE_CAPILLARY_BLOOD),
            HydrationRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,volume=Volume.liters(0.25)),
            DistanceRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,distance=Length.meters(125.5)),
            ElevationGainedRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,elevation=Length.meters(5.5)),
            FloorsClimbedRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,floors=2.5),
            Vo2MaxRecord(time=start,zoneOffset=zone,metadata=meta,vo2MillilitersPerMinuteKilogram=42.5,measurementMethod=Vo2MaxRecord.MEASUREMENT_METHOD_COOPER_TEST),
            PowerRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,samples=listOf(PowerRecord.Sample(start.plusSeconds(1),Power.watts(0.0)),PowerRecord.Sample(start.plusSeconds(2),Power.watts(100.5)))),
            SpeedRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,samples=listOf(SpeedRecord.Sample(start.plusSeconds(1),Velocity.metersPerSecond(2.5)))),
            StepsCadenceRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,samples=listOf(StepsCadenceRecord.Sample(start.plusSeconds(1),100.5))),
            CyclingPedalingCadenceRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,samples=listOf(CyclingPedalingCadenceRecord.Sample(start.plusSeconds(1),85.5))),
            WheelchairPushesRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,count=20),
            NutritionRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,name="Synthetic meal",protein=Mass.grams(0.0),energy=Energy.kilocalories(0.0),vitaminC=Mass.grams(0.001)),
            BloodPressureRecord(time=start,zoneOffset=zone,metadata=meta,systolic=Pressure.millimetersOfMercury(120.5),diastolic=Pressure.millimetersOfMercury(80.5),bodyPosition=BloodPressureRecord.BODY_POSITION_SITTING_DOWN),
            ExerciseSessionRecord(startTime=start,endTime=end,startZoneOffset=zone,endZoneOffset=zone,metadata=meta,exerciseType=ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,title="Synthetic run",notes="",laps=listOf(ExerciseLap(start,end,Length.meters(125.5))),segments=listOf(ExerciseSegment(start,end,ExerciseSegment.EXERCISE_SEGMENT_TYPE_RUNNING,0)),exerciseRoute=ExerciseRoute(listOf(ExerciseRoute.Location(time=start.plusSeconds(1),latitude=40.0,longitude=-120.0,altitude=Length.meters(0.0)))))
        )
    }
    @Test fun expandedSdkShapesPreserveUnitsContextZeroNutritionAndWorkoutRoute() = runBlocking {
        val client=FakeHealthConnectClient();client.insertRecords(expandedRecords());val records=HealthConnectRecords(client)
        fun org.json.JSONObject.record()=getJSONArray("changes").getJSONObject(0).getJSONObject("record")
        val from=start.minusSeconds(1);val to=start.plusSeconds(61)
        val nutrition=records.history("nutrition",from,to,null,HealthPageLimits()).record().getJSONArray("nutrients")
        assertEquals(3,nutrition.length());assertTrue((0 until nutrition.length()).any { nutrition.getJSONObject(it).getString("name")=="protein" && nutrition.getJSONObject(it).getDouble("value")==0.0 })
        val glucose=records.history("bloodGlucose",from,to,null,HealthPageLimits()).record()
        assertEquals("mg/dL",glucose.getString("unit"));assertEquals(105.5,glucose.getDouble("value"),0.0001);assertEquals(BloodGlucoseRecord.SPECIMEN_SOURCE_CAPILLARY_BLOOD,glucose.getJSONObject("context").getInt("specimenSource"))
        val pressure=records.history("bloodPressure",from,to,null,HealthPageLimits()).record()
        assertEquals(120.5,pressure.getDouble("systolic"),0.0);assertEquals(80.5,pressure.getDouble("diastolic"),0.0)
        val workout=records.history("exercise",from,to,null,HealthPageLimits()).record()
        assertEquals(1,workout.getJSONArray("laps").length());assertEquals(1,workout.getJSONArray("segments").length());assertEquals("available",workout.getString("routeState"));assertEquals(0.0,workout.getJSONArray("route").getJSONObject(0).getDouble("altitudeMeters"),0.0)
        for(metric in listOf("nutrition","bloodPressure","exercise","power"))try { records.history(metric,from,to,null,HealthPageLimits(maxPoints=1));fail("Expected whole-record budget rejection: $metric") }catch(expected:IllegalStateException){assertTrue(expected.message!!.contains("point budget"))}
    }
    @Test fun installedFrameworkAvailabilityAndReadAccessCanBeCheckedWithoutPermissionPrompts() = runBlocking {
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val status = HealthConnectClient.getSdkStatus(context)
        assertEquals(HealthConnectClient.SDK_AVAILABLE, status)
        val result = HealthConnectRecords(HealthConnectClient.getOrCreate(context)).access(listOf("heartRate", "steps"))
        assertEquals("health-connect", result.getString("provider"))
        val access = result.getJSObject("readAccess")!!
        assertTrue(access.getString("heartRate") in listOf("granted", "not-granted"))
    }
    @Test fun sdkHistoryPaginationKeepsNativeIdsAndKilogramValues() = runBlocking {
        val client = FakeHealthConnectClient(packageName = "org.healthcodec.fixtures")
        val ids = client.insertRecords(listOf(weight(1), weight(2))).recordIdsList
        val records = HealthConnectRecords(client)
        val first = records.history("bodyMass", start, start.plusSeconds(10), null, HealthPageLimits(pageSize = 1))
        val change = first.getJSONArray("changes").getJSONObject(0).getJSONObject("record")
        assertEquals(ids[0], change.getString("id")); assertEquals("kg", change.getString("unit")); assertEquals(71.0, change.getDouble("value"), 0.0)
        assertEquals("org.healthcodec.fixtures", change.getJSONObject("origin").getString("appId")); assertTrue(first.getBoolean("hasMore"))
        val second = records.history("bodyMass", start, start.plusSeconds(10), first.getString("nextToken"), HealthPageLimits(pageSize = 1))
        assertEquals(ids[1], second.getJSONArray("changes").getJSONObject(0).getJSONObject("record").getString("id"))
    }
    @Test fun heartRateSeriesKeepParentIdAndPairedTimestamps() = runBlocking {
        val client = FakeHealthConnectClient()
        val input = HeartRateRecord(startTime = start, endTime = start.plusSeconds(60), startZoneOffset = ZoneOffset.UTC, endZoneOffset = ZoneOffset.UTC,
            samples = listOf(HeartRateRecord.Sample(time = start.plusSeconds(1), beatsPerMinute = 60), HeartRateRecord.Sample(time = start.plusSeconds(2), beatsPerMinute = 61)), metadata = Metadata.autoRecorded(Device(Device.TYPE_WATCH, "Example", "Fixture Watch")))
        val id = client.insertRecords(listOf(input)).recordIdsList[0]
        val page = HealthConnectRecords(client).history("heartRate", start.minusSeconds(1), start.plusSeconds(61), null, HealthPageLimits())
        val record = page.getJSONArray("changes").getJSONObject(0).getJSONObject("record")
        assertEquals(id, record.getString("id")); assertEquals("series", record.getString("kind")); assertEquals("bpm", record.getString("unit"))
        assertEquals(Device.TYPE_WATCH, record.getJSONObject("origin").getInt("deviceType"))
        assertEquals("Fixture Watch", record.getJSONObject("origin").getString("model"))
        assertEquals(2, record.getJSONArray("values").length()); assertEquals(61, record.getJSONArray("values").getInt(1)); assertEquals(start.plusSeconds(1).toEpochMilli(), record.getJSONArray("timestampsMs").getLong(0))
    }
    @Test fun cursorTracksInsertionThenDeletionWithoutReadingTheRealDatastore() = runBlocking {
        val client = FakeHealthConnectClient(); client.pageSizeGetChanges = 1
        val records = HealthConnectRecords(client)
        val initial = records.beginChanges("bodyMass").getString("token")!!
        val id = client.insertRecords(listOf(weight(1))).recordIdsList[0]
        val inserted = records.changes("bodyMass", initial, HealthPageLimits())
        assertEquals("upsert", inserted.getJSONArray("changes").getJSONObject(0).getString("type"))
        client.deleteRecords(WeightRecord::class, recordIdsList = listOf(id), clientRecordIdsList = emptyList())
        val deleted = records.changes("bodyMass", inserted.getString("nextToken")!!, HealthPageLimits())
        assertEquals("delete", deleted.getJSONArray("changes").getJSONObject(0).getString("type")); assertEquals(id, deleted.getJSONArray("changes").getJSONObject(0).getString("id"))
    }
    @Test fun permissionRevocationStopsHistoryBeforeRecordRead() = runBlocking {
        val permission = FakePermissionController(grantAll = false)
        val records = HealthConnectRecords(FakeHealthConnectClient(permissionController = permission))
        assertEquals("not-granted", records.access(listOf("bodyMass")).getJSObject("readAccess")!!.getString("bodyMass"))
        try { records.history("bodyMass", start, start.plusSeconds(10), null, HealthPageLimits()); fail("Expected revoked read to fail") } catch (expected: IllegalStateException) { assertTrue(expected.message!!.contains("permission")) }
    }
    @Test fun pointBudgetRejectsWholeOversizedSeriesRatherThanTruncating() = runBlocking {
        val client = FakeHealthConnectClient()
        client.insertRecords(listOf(HeartRateRecord(startTime = start, endTime = start.plusSeconds(60), startZoneOffset = ZoneOffset.UTC, endZoneOffset = ZoneOffset.UTC,
            samples = listOf(HeartRateRecord.Sample(time = start.plusSeconds(1), beatsPerMinute = 60), HeartRateRecord.Sample(time = start.plusSeconds(2), beatsPerMinute = 61)), metadata = Metadata.manualEntry())))
        val baseline = HealthConnectRecords(client).history("heartRate", start.minusSeconds(1), start.plusSeconds(61), null, HealthPageLimits())
        assertEquals(1, baseline.getJSONArray("changes").length())
        try { HealthConnectRecords(client).history("heartRate", start.minusSeconds(1), start.plusSeconds(61), null, HealthPageLimits(maxPoints = 1)); fail("Expected point budget failure") }
        catch (expected: IllegalStateException) { assertTrue(expected.message!!.contains("point budget")) }
    }
    @Test fun platformSpecificHrvTypesCannotBeMixed() {
        assertEquals(HeartRateVariabilityRmssdRecord::class, HealthConnectRecords.type("hrvRmssd"))
        try { HealthConnectRecords.type("hrvSdnn"); fail("SDNN is not RMSSD") } catch (_: IllegalArgumentException) {}
    }
    @Test fun expiredSdkTokensReturnAnExplicitResetRequirement() = runBlocking {
        val client = FakeHealthConnectClient(); val records = HealthConnectRecords(client)
        val token = records.beginChanges("bodyMass").getString("token")!!
        client.expireToken(HealthOriginScope.decode(token,HealthOriginScope.scope("changes","bodyMass",emptyList())))
        val result = records.changes("bodyMass", token, HealthPageLimits())
        assertTrue(result.getBoolean("resetRequired")); assertEquals(0, result.getJSONArray("changes").length())
    }
    @Test fun sleepStageCodesAndIntervalsRemainAvailable() = runBlocking {
        val client = FakeHealthConnectClient()
        val input = SleepSessionRecord(startTime = start, endTime = start.plusSeconds(3600), startZoneOffset = ZoneOffset.UTC, endZoneOffset = ZoneOffset.UTC, metadata = Metadata.manualEntry(),
            stages = listOf(SleepSessionRecord.Stage(startTime = start.plusSeconds(100), endTime = start.plusSeconds(1000), stage = SleepSessionRecord.STAGE_TYPE_LIGHT)))
        client.insertRecords(listOf(input))
        val result = HealthConnectRecords(client).history("sleep", start.minusSeconds(1), start.plusSeconds(3601), null, HealthPageLimits())
        val stage = result.getJSONArray("changes").getJSONObject(0).getJSONObject("record").getJSONArray("stages").getJSONObject(0)
        assertEquals("light", stage.getString("stage")); assertEquals(SleepSessionRecord.STAGE_TYPE_LIGHT, stage.getInt("nativeStage")); assertEquals(start.plusSeconds(100).toEpochMilli(), stage.getLong("startTimeMs"))
    }
    @Test fun rmssdAndOxygenUseMillisecondsAndPercentagePoints() = runBlocking {
        val client = FakeHealthConnectClient()
        client.insertRecords(listOf<Record>(
            HeartRateVariabilityRmssdRecord(time = start, zoneOffset = ZoneOffset.UTC, heartRateVariabilityMillis = 30.5, metadata = Metadata.manualEntry()),
            OxygenSaturationRecord(time = start, zoneOffset = ZoneOffset.UTC, percentage = Percentage(98.5), metadata = Metadata.manualEntry())))
        val records = HealthConnectRecords(client)
        val hrv = records.history("hrvRmssd", start.minusSeconds(1), start.plusSeconds(1), null, HealthPageLimits()).getJSONArray("changes").getJSONObject(0).getJSONObject("record")
        assertEquals("ms", hrv.getString("unit")); assertEquals(30.5, hrv.getDouble("value"), 0.0)
        val oxygen = records.history("bloodOxygen", start.minusSeconds(1), start.plusSeconds(1), null, HealthPageLimits()).getJSONArray("changes").getJSONObject(0).getJSONObject("record")
        assertEquals("%", oxygen.getString("unit")); assertEquals(98.5, oxygen.getDouble("value"), 0.0)
    }
    @Test fun exportSyntheticSdkWireFixtureForJavaScriptContractTests() = runBlocking {
        val client = FakeHealthConnectClient(packageName = "org.healthcodec.fixtures", clock = Clock.fixed(start.plusSeconds(86400), ZoneOffset.UTC))
        client.insertRecords(listOf<Record>(
            HeartRateRecord(startTime = start, endTime = start.plusSeconds(60), startZoneOffset = ZoneOffset.UTC, endZoneOffset = ZoneOffset.UTC, metadata = Metadata.manualEntry(), samples = listOf(HeartRateRecord.Sample(start.plusSeconds(1), 72), HeartRateRecord.Sample(start.plusSeconds(2), 73))),
            RestingHeartRateRecord(time = start, zoneOffset = ZoneOffset.UTC, beatsPerMinute = 60, metadata = Metadata.manualEntry()),
            StepsRecord(startTime = start, endTime = start.plusSeconds(60), startZoneOffset = ZoneOffset.UTC, endZoneOffset = ZoneOffset.UTC, count = 100, metadata = Metadata.manualEntry()),
            ActiveCaloriesBurnedRecord(startTime = start, endTime = start.plusSeconds(60), startZoneOffset = ZoneOffset.UTC, endZoneOffset = ZoneOffset.UTC, energy = Energy.kilocalories(12.5), metadata = Metadata.manualEntry()),
            weight(1),
            SleepSessionRecord(startTime = start, endTime = start.plusSeconds(3600), startZoneOffset = ZoneOffset.UTC, endZoneOffset = ZoneOffset.UTC, metadata = Metadata.manualEntry(), stages = listOf(SleepSessionRecord.Stage(start.plusSeconds(100), start.plusSeconds(1000), SleepSessionRecord.STAGE_TYPE_LIGHT))),
            OxygenSaturationRecord(time = start, zoneOffset = ZoneOffset.UTC, percentage = Percentage(98.5), metadata = Metadata.manualEntry()),
            RespiratoryRateRecord(time = start, zoneOffset = ZoneOffset.UTC, rate = 14.5, metadata = Metadata.manualEntry()),
            HeartRateVariabilityRmssdRecord(time = start, zoneOffset = ZoneOffset.UTC, heartRateVariabilityMillis = 30.5, metadata = Metadata.manualEntry())))
        client.insertRecords(expandedRecords())
        val records = HealthConnectRecords(client)
        val from = start.minusSeconds(1); val to = start.plusSeconds(3601)
        // Keep the earlier32-family fixture stable;the new feature-gated shape has its own SDK fixture.
        val pages = HealthConnectRecords.types.keys.filter { it!="skinTemperature" }.map { metric -> json("metric" to metric, "page" to records.history(metric, from, to, null, HealthPageLimits())) }
        assertEquals(32, pages.size)
        pages.forEach { assertEquals("Expected one SDK fixture for ${it.getString("metric")}", 1, it.getJSONObject("page").getJSONArray("changes").length()) }
        val output = File(InstrumentationRegistry.getInstrumentation().targetContext.getExternalFilesDir(null), "health-store-wire-fixture.json")
        output.writeText(json("source" to "Official FakeHealthConnectClient 1.0.0-alpha03 / connect-client 1.1.0 / Android 17; synthetic records only", "fromTimeMs" to from.toEpochMilli(), "toTimeMs" to to.toEpochMilli(), "pages" to array(pages)).toString(2))
        println("HEALTH_CODEC_WIRE_FIXTURE ${output.absolutePath}")
    }
}
