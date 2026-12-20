import Foundation
import HealthKit
import Capacitor

@objc(HealthCodecHealthPlugin)
public class HealthCodecHealthPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "HealthCodecHealthPlugin"
    public let jsName = "HealthCodecHealth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "availability", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "requestReadAccess", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readHistory", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "beginChanges", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "readChanges", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancel", returnType: CAPPluginReturnPromise)
    ]
    private let store = HKHealthStore()
    private let lock = NSLock()
    private final class Operation {
        let call: CAPPluginCall
        var query: HKQuery?
        init(_ call: CAPPluginCall) { self.call = call }
    }
    private var pending: [String: Operation] = [:]
    private var permissionPending = false
    // Stable identifiers keep this table inspectable. Newer types are explicitly
    // OS-gated in typeFor before consulting the native runtime.
    private let quantities: [String:(String,HKUnit,String,Double)] = [
        "heartRate":("HKQuantityTypeIdentifierHeartRate",HKUnit.count().unitDivided(by:.minute()),"bpm",1),
        "restingHeartRate":("HKQuantityTypeIdentifierRestingHeartRate",HKUnit.count().unitDivided(by:.minute()),"bpm",1),
        "steps":("HKQuantityTypeIdentifierStepCount",.count(),"count",1),
        "activeEnergy":("HKQuantityTypeIdentifierActiveEnergyBurned",.kilocalorie(),"kcal",1),
        "basalEnergy":("HKQuantityTypeIdentifierBasalEnergyBurned",.kilocalorie(),"kcal",1),
        "bodyMass":("HKQuantityTypeIdentifierBodyMass",.gramUnit(with:.kilo),"kg",1),
        "bloodOxygen":("HKQuantityTypeIdentifierOxygenSaturation",.percent(),"%",100),
        "respiratoryRate":("HKQuantityTypeIdentifierRespiratoryRate",HKUnit.count().unitDivided(by:.minute()),"breaths/min",1),
        "hrvSdnn":("HKQuantityTypeIdentifierHeartRateVariabilitySDNN",.secondUnit(with:.milli),"ms",1),
        "height":("HKQuantityTypeIdentifierHeight",.meter(),"m",1),
        "bodyFat":("HKQuantityTypeIdentifierBodyFatPercentage",.percent(),"%",100),
        "leanBodyMass":("HKQuantityTypeIdentifierLeanBodyMass",.gramUnit(with:.kilo),"kg",1),
        "bodyTemperature":("HKQuantityTypeIdentifierBodyTemperature",.degreeCelsius(),"degC",1),
        "basalBodyTemperature":("HKQuantityTypeIdentifierBasalBodyTemperature",.degreeCelsius(),"degC",1),
        "bloodGlucose":("HKQuantityTypeIdentifierBloodGlucose",HKUnit(from:"mg/dL"),"mg/dL",1),
        "hydration":("HKQuantityTypeIdentifierDietaryWater",.liter(),"L",1),
        "distance":("HKQuantityTypeIdentifierDistanceWalkingRunning",.meter(),"m",1),
        "cyclingDistance":("HKQuantityTypeIdentifierDistanceCycling",.meter(),"m",1),
        "swimmingDistance":("HKQuantityTypeIdentifierDistanceSwimming",.meter(),"m",1),
        "floorsClimbed":("HKQuantityTypeIdentifierFlightsClimbed",.count(),"count",1),
        "vo2Max":("HKQuantityTypeIdentifierVO2Max",HKUnit.literUnit(with:.milli).unitDivided(by:HKUnit.gramUnit(with:.kilo).unitMultiplied(by:.minute())),"mL/kg/min",1),
        "power":("HKQuantityTypeIdentifierCyclingPower",.watt(),"W",1),
        "speed":("HKQuantityTypeIdentifierWalkingSpeed",HKUnit.meter().unitDivided(by:.second()),"m/s",1),
        "wheelchairPushes":("HKQuantityTypeIdentifierPushCount",.count(),"count",1)
    ]
    private var metrics:[String] { Array(quantities.keys).sorted()+nutrientNames.values.map { $0=="dietaryFiber" ? $0:"dietary"+$0.prefix(1).uppercased()+$0.dropFirst() }.sorted()+["sleep","nutrition","bloodPressure","exercise"] }
    private let nutrientNames:[String:String] = [
        "DietaryEnergyConsumed":"energy","DietaryBiotin":"biotin","DietaryCaffeine":"caffeine","DietaryCalcium":"calcium",
        "DietaryChloride":"chloride","DietaryCholesterol":"cholesterol","DietaryChromium":"chromium","DietaryCopper":"copper",
        "DietaryFiber":"dietaryFiber","DietaryFolate":"folate","DietaryIodine":"iodine","DietaryIron":"iron","DietaryMagnesium":"magnesium",
        "DietaryManganese":"manganese","DietaryMolybdenum":"molybdenum","DietaryFatMonounsaturated":"monounsaturatedFat",
        "DietaryNiacin":"niacin","DietaryPantothenicAcid":"pantothenicAcid","DietaryPhosphorus":"phosphorus",
        "DietaryFatPolyunsaturated":"polyunsaturatedFat","DietaryPotassium":"potassium","DietaryProtein":"protein","DietaryRiboflavin":"riboflavin",
        "DietaryFatSaturated":"saturatedFat","DietarySelenium":"selenium","DietarySodium":"sodium","DietarySugar":"sugar","DietaryThiamin":"thiamin",
        "DietaryCarbohydrates":"totalCarbohydrate","DietaryFatTotal":"totalFat","DietaryVitaminA":"vitaminA","DietaryVitaminB12":"vitaminB12",
        "DietaryVitaminB6":"vitaminB6","DietaryVitaminC":"vitaminC","DietaryVitaminD":"vitaminD","DietaryVitaminE":"vitaminE","DietaryVitaminK":"vitaminK","DietaryZinc":"zinc"
    ]
    private func failure(_ message: String) -> NSError { NSError(domain: "HealthCodec", code: 1, userInfo: [NSLocalizedDescriptionKey: message]) }
    private func dietaryDefinition(_ metric:String)->(String,HKUnit,String)? {
        guard metric.hasPrefix("dietary"),metric.count>7 else { return nil }
        let suffix=String(metric.dropFirst(7)),name=metric=="dietaryFiber" ? metric:suffix.prefix(1).lowercased()+suffix.dropFirst()
        guard let identifier=nutrientNames.first(where: { $0.value==name })?.key else { return nil }
        return ("HKQuantityTypeIdentifier"+identifier,name=="energy" ? .kilocalorie():.gram(),name=="energy" ? "kcal":"g")
    }
    private func typeFor(_ metric: String) throws -> HKSampleType {
        if metric=="power" { if #available(iOS 17.0, *) {} else { throw failure("Cycling power requires iOS17 or newer") } }
        if let definition=quantities[metric] {
            guard let type=HKObjectType.quantityType(forIdentifier:HKQuantityTypeIdentifier(rawValue:definition.0)) else { throw failure("HealthKit quantity unavailable on this OS") };return type
        }
        if let definition=dietaryDefinition(metric) {
            guard let type=HKObjectType.quantityType(forIdentifier:HKQuantityTypeIdentifier(rawValue:definition.0)) else { throw failure("Dietary type unavailable") };return type
        }
        let type: HKSampleType?
        switch metric {
        case "heartRate": type = HKObjectType.quantityType(forIdentifier: .heartRate)
        case "restingHeartRate": type = HKObjectType.quantityType(forIdentifier: .restingHeartRate)
        case "steps": type = HKObjectType.quantityType(forIdentifier: .stepCount)
        case "activeEnergy": type = HKObjectType.quantityType(forIdentifier: .activeEnergyBurned)
        case "bodyMass": type = HKObjectType.quantityType(forIdentifier: .bodyMass)
        case "sleep": type = HKObjectType.categoryType(forIdentifier: .sleepAnalysis)
        case "bloodOxygen": type = HKObjectType.quantityType(forIdentifier: .oxygenSaturation)
        case "respiratoryRate": type = HKObjectType.quantityType(forIdentifier: .respiratoryRate)
        case "hrvSdnn": type = HKObjectType.quantityType(forIdentifier: .heartRateVariabilitySDNN)
        case "nutrition":type=HKObjectType.correlationType(forIdentifier:.food)
        case "bloodPressure":type=HKObjectType.correlationType(forIdentifier:.bloodPressure)
        case "exercise":type=HKObjectType.workoutType()
        default: throw failure("Unsupported HealthKit metric")
        }
        guard let result = type else { throw failure("HealthKit type unavailable") }; return result
    }
    private func selected(_ call: CAPPluginCall) throws -> [String] {
        guard let list = call.getArray("metrics", String.self), !list.isEmpty, list.count <= 128 else { throw failure("metrics is required") }
        for metric in list { _ = try typeFor(metric) }; return Array(Set(list))
    }
    private func requireProvider(_ call: CAPPluginCall) throws {
        guard call.getString("provider") == "healthkit", HKHealthStore.isHealthDataAvailable() else { throw failure("HealthKit is unavailable for this provider/device") }
    }
    private func begin(_ call: CAPPluginCall) throws -> String {
        try requireProvider(call)
        guard let id = call.getString("requestId"), !id.isEmpty else { throw failure("requestId required") }
        lock.lock(); defer { lock.unlock() }
        guard pending[id] == nil, pending.count < 4 else { throw failure("Native request capacity reached") }
        pending[id] = Operation(call); return id
    }
    private func finish(_ id: String, value: [String: Any]? = nil, error: Error? = nil) {
        lock.lock(); let op = pending.removeValue(forKey: id); lock.unlock()
        guard let op = op else { return }
        if let error = error { op.call.reject(error.localizedDescription, "NATIVE_HEALTH_ERROR", error) }
        else { op.call.resolve(value ?? [:]) }
    }
    private func unknownAccess(_ selected: [String], completed: Bool? = nil) -> [String: Any] {
        var result: [String: Any] = ["provider": "healthkit", "readAccess": Dictionary(uniqueKeysWithValues: selected.map { ($0, "unknown") })]
        if let completed = completed { result["promptCompleted"] = completed }; return result
    }
    @objc func availability(_ call: CAPPluginCall) {
        let requested = call.getString("provider") ?? "healthkit"
        let available = requested == "healthkit" && HKHealthStore.isHealthDataAvailable()
        var result:[String:Any] = ["provider": requested, "platform": "ios", "availability": available ? "available" : "unsupported", "metrics": available ? metrics.filter { (try? typeFor($0)) != nil } : []]
        if available { result["originFiltering"] = ["version":1,"appIds":true,"history":true,"changes":true] }
        call.resolve(result)
    }
    @objc func readAccess(_ call: CAPPluginCall) {
        do { try requireProvider(call); call.resolve(unknownAccess(try selected(call))) }
        catch { call.reject(error.localizedDescription, "NATIVE_HEALTH_ERROR", error) }
    }
    @objc func requestReadAccess(_ call: CAPPluginCall) {
        do {
            let selected = try selected(call), types = try Set(selected.map { try typeFor($0) as HKObjectType })
            lock.lock()
            if permissionPending { lock.unlock(); throw failure("A HealthKit authorization sheet is already pending") }
            permissionPending = true; lock.unlock()
            let id: String
            do { id = try begin(call) } catch { lock.lock(); permissionPending = false; lock.unlock(); throw error }
            DispatchQueue.main.async { [weak self] in
                guard let self = self else { return }
                self.lock.lock(); let active = self.pending[id] != nil; self.lock.unlock()
                if !active { self.lock.lock(); self.permissionPending = false; self.lock.unlock(); return }
                self.store.requestAuthorization(toShare: [], read: types) { [weak self] success, error in
                    guard let self = self else { return }
                    self.lock.lock(); self.permissionPending = false; self.lock.unlock()
                    if let error = error { self.finish(id, error: error) }
                    else { self.finish(id, value: self.unknownAccess(selected, completed: success)) }
                }
            }
        } catch { call.reject(error.localizedDescription, "NATIVE_HEALTH_ERROR", error) }
    }
    private func number(_ call: CAPPluginCall, _ key: String, default fallback: Int, max: Int) throws -> Int {
        let n = call.getInt(key) ?? fallback; guard n > 0, n <= max else { throw failure("Invalid \(key)") }; return n
    }
    private func date(_ call: CAPPluginCall, _ key: String) throws -> Date {
        guard let n = call.getDouble(key), n.isFinite, abs(n) <= 8.64e15 else { throw failure("Invalid \(key)") }; return Date(timeIntervalSince1970: n / 1000)
    }
    private func record(_ sample: HKSample, metric: String) throws -> [String: Any] {
        var origin: [String: Any] = ["appId": sample.sourceRevision.source.bundleIdentifier]
        if let version = sample.sourceRevision.version, !version.isEmpty { origin["sourceVersion"] = version }
        if let manufacturer = sample.device?.manufacturer, !manufacturer.isEmpty { origin["manufacturer"] = manufacturer }
        if let model = sample.device?.model, !model.isEmpty { origin["model"] = model }
        var result: [String: Any] = ["id": sample.uuid.uuidString, "metric": metric, "startTimeMs": sample.startDate.timeIntervalSince1970 * 1000, "endTimeMs": sample.endDate.timeIntervalSince1970 * 1000, "origin": origin, "nativeType": sample.sampleType.identifier]
        if let timeZone = sample.metadata?[HKMetadataKeyTimeZone] as? String, !timeZone.isEmpty { result["timeZone"] = timeZone }
        if let food=sample as? HKCorrelation,metric=="nutrition" {
            guard food.objects.count<=128 else { throw failure("Food component budget exceeded") }
            var nutrients:[[String:Any]]=[],unsupported:[String]=[]
            for object in food.objects.sorted(by: { $0.uuid.uuidString < $1.uuid.uuidString }) {
                guard let quantity=object as? HKQuantitySample else { unsupported.append(object.sampleType.identifier);continue }
                let identifier=quantity.quantityType.identifier,key=identifier.replacingOccurrences(of:"HKQuantityTypeIdentifier",with:"")
                guard let name=nutrientNames[key] else { unsupported.append(identifier);continue }
                let unit:HKUnit=name=="energy" ? .kilocalorie():.gram(),label=name=="energy" ? "kcal":"g"
                guard quantity.quantity.is(compatibleWith:unit) else { throw failure("Food component unit mismatch") }
                let value=quantity.quantity.doubleValue(for:unit);guard value.isFinite else { throw failure("Nonfinite food quantity") }
                nutrients.append(["name":name,"value":value,"unit":label,"id":quantity.uuid.uuidString,"nativeType":identifier])
            }
            result["kind"]="nutrition";result["nutrients"]=nutrients;result["unsupportedNativeTypes"]=unsupported
            if let name=sample.metadata?[HKMetadataKeyFoodType] as? String { result["name"]=name }
        } else if let pressure=sample as? HKCorrelation,metric=="bloodPressure" {
            guard let systolicType=HKObjectType.quantityType(forIdentifier:.bloodPressureSystolic),let diastolicType=HKObjectType.quantityType(forIdentifier:.bloodPressureDiastolic) else { throw failure("Blood pressure types unavailable") }
            let systolics=pressure.objects(for:systolicType),diastolics=pressure.objects(for:diastolicType)
            guard systolics.count==1,diastolics.count==1,let systolic=systolics.first as? HKQuantitySample,let diastolic=diastolics.first as? HKQuantitySample else { throw failure("Ambiguous pressure correlation") }
            result["kind"]="blood-pressure";result["unit"]="mmHg";result["systolic"]=systolic.quantity.doubleValue(for:.millimeterOfMercury());result["diastolic"]=diastolic.quantity.doubleValue(for:.millimeterOfMercury());result["componentIds"]=[systolic.uuid.uuidString,diastolic.uuid.uuidString]
        } else if let workout=sample as? HKWorkout,metric=="exercise" {
            result["kind"]="exercise";result["activityType"]=workout.workoutActivityType.rawValue;result["durationSeconds"]=workout.duration
            if let distance=workout.totalDistance { result["totalDistanceMeters"]=distance.doubleValue(for:.meter()) }
            if let energy=workout.totalEnergyBurned { result["totalEnergyKcal"]=energy.doubleValue(for:.kilocalorie()) }
            result["laps"]=[] as [[String:Any]];result["segments"]=[] as [[String:Any]];result["routeState"]="not-requested"
            result["events"]=(workout.workoutEvents ?? []).map { ["type":$0.type.rawValue,"startTimeMs":$0.dateInterval.start.timeIntervalSince1970*1000,"endTimeMs":$0.dateInterval.end.timeIntervalSince1970*1000] as [String:Any] }
        } else if let category = sample as? HKCategorySample {
            guard metric == "sleep" else { throw failure("Unexpected HealthKit category") }
            let stage: String
            switch category.value { case 0: stage = "in-bed"; case 1: stage = "asleep"; case 2: stage = "awake"; case 3: stage = "light"; case 4: stage = "deep"; case 5: stage = "rem"; default: stage = "unknown" }
            result["kind"] = "sleep"; result["stages"] = [["startTimeMs": sample.startDate.timeIntervalSince1970 * 1000, "endTimeMs": sample.endDate.timeIntervalSince1970 * 1000, "stage": stage, "nativeStage": category.value]]
        } else if let quantity = sample as? HKQuantitySample {
            let definition:(String,HKUnit,String,Double)
            if let scalar=quantities[metric] { definition=scalar }
            else if let dietary=dietaryDefinition(metric) { definition=(dietary.0,dietary.1,dietary.2,1) }
            else { throw failure("Unexpected HealthKit quantity") }
            let unit=definition.1,label=definition.2,multiplier=definition.3
            let value = quantity.quantity.doubleValue(for: unit) * multiplier
            guard value.isFinite else { throw failure("Nonfinite HealthKit quantity") }
            result["kind"] = "quantity"; result["unit"] = label; result["value"] = value
        } else { throw failure("Unexpected HealthKit sample type") }
        return result
    }
    private func originIds(_ call:CAPPluginCall) throws -> [String] {
        if call.options["originAppIds"] == nil { return [] }
        guard let values=call.getArray("originAppIds",String.self),values.count<=32,values.allSatisfy({ !$0.isEmpty && $0.utf16.count<=1024 && $0.range(of:"^[A-Za-z0-9][A-Za-z0-9._-]*$",options:.regularExpression) != nil }) else { throw failure("Invalid origin app IDs") }
        return Array(Set(values)).sorted()
    }
    private func checkpoint(_ token:String,scope:[String:Any],sources:Set<HKSource>) throws -> String {
        var object:[String:Any] = ["version":1,"scope":scope,"nativeToken":token]
        if let ids=scope["originAppIds"] as? [String],!ids.isEmpty {
            guard sources.count<=1024,sources.allSatisfy({ ids.contains($0.bundleIdentifier) }) else { throw failure("Invalid checkpoint sources") }
            object["sourceArchive"]=try NSKeyedArchiver.archivedData(withRootObject:Array(sources),requiringSecureCoding:true).base64EncodedString()
        }
        let bytes=try JSONSerialization.data(withJSONObject:object,options:[.sortedKeys]),value="hc-health1:"+bytes.base64EncodedString()
        guard !token.isEmpty,value.utf16.count<=131072 else { throw failure("Native checkpoint budget exceeded") };return value
    }
    private func nativeCheckpoint(_ value:String,scope:[String:Any]) throws -> (token:String,sources:Set<HKSource>) {
        guard value.utf16.count<=131072,value.hasPrefix("hc-health1:"),let bytes=Data(base64Encoded:String(value.dropFirst(11))),let object=try JSONSerialization.jsonObject(with:bytes) as? [String:Any],object["version"] as? Int == 1,let actual=object["scope"] as? [String:Any],NSDictionary(dictionary:actual).isEqual(NSDictionary(dictionary:scope)),let token=object["nativeToken"] as? String,!token.isEmpty else { throw failure("Checkpoint predicate/origin scope mismatch; explicitly reconcile history") }
        guard let ids=scope["originAppIds"] as? [String],!ids.isEmpty else { return (token,[]) }
        guard let archive=object["sourceArchive"] as? String,let data=Data(base64Encoded:archive),let sources=try NSKeyedUnarchiver.unarchivedObject(ofClasses:[NSArray.self,HKSource.self],from:data) as? [HKSource],sources.count<=1024,sources.allSatisfy({ ids.contains($0.bundleIdentifier) }) else { throw failure("Invalid checkpoint sources; explicitly reconcile history") }
        return (token,Set(sources))
    }
    private func install(_ query:HKQuery,id:String) { lock.lock();if let op=pending[id] { op.query=query;store.execute(query) };lock.unlock() }
    private func query(_ call: CAPPluginCall, history: Bool) {
        do {
            guard let metric = call.getString("metric") else { throw failure("metric required") }
            let type = try typeFor(metric), from = try date(call, "fromTimeMs"), to = history ? try date(call, "toTimeMs") : nil
            if let to = to, to <= from { throw failure("Invalid history window") }
            let limit = try number(call, "pageSize", default: 100, max: 500)
            let maxRecords = try number(call, "maxRecords", default: 1000, max: 10000), maxPoints = try number(call, "maxPoints", default: 50000, max: 1000000)
            let originAppIds=try originIds(call)
            var scope:[String:Any] = ["kind":history ? "history":"changes","metric":metric,"originAppIds":originAppIds,"fromTimeMs":from.timeIntervalSince1970*1000]
            if let to=to { scope["toTimeMs"]=to.timeIntervalSince1970*1000 }
            var anchor: HKQueryAnchor?
            var previousSources:Set<HKSource> = []
            if let token = call.getString("token") {
                let raw=try nativeCheckpoint(token,scope:scope)
                guard let data = Data(base64Encoded: raw.token), let decoded = try NSKeyedUnarchiver.unarchivedObject(ofClass: HKQueryAnchor.self, from: data) else { throw failure("Invalid HealthKit anchor; explicitly reconcile history") }
                anchor = decoded
                previousSources=raw.sources
            }
            let id = try begin(call), timePredicate = HKQuery.predicateForSamples(withStart: from, end: to, options: [])
            let run: (NSPredicate,Set<HKSource>) -> Void = { [weak self] predicate,selectedSources in
            guard let self=self else { return }
            let query = HKAnchoredObjectQuery(type: type, predicate: predicate, anchor: anchor, limit: limit) { [weak self] _, samples, deleted, next, error in
                guard let self = self else { return }
                self.lock.lock(); let active = self.pending[id] != nil; self.lock.unlock()
                if !active { return }
                if let error = error { self.finish(id, error: error); return }
                do {
                    let samples = samples ?? [], deleted = deleted ?? []
                    guard originAppIds.isEmpty || samples.allSatisfy({ originAppIds.contains($0.sourceRevision.source.bundleIdentifier) }) else { throw self.failure("Native origin predicate was not enforced") }
                    let points=samples.reduce(0) { count,sample in
                        if let food=sample as? HKCorrelation { return count+food.objects.count }
                        if let workout=sample as? HKWorkout { return count+(workout.workoutEvents?.count ?? 0) }
                        return count+(sample is HKCategorySample ? 1:0)
                    }
                    guard samples.count + deleted.count <= maxRecords,points<=maxPoints, let next = next else { throw self.failure("HealthKit response budget exceeded or anchor missing") }
                    var changes: [[String: Any]] = try samples.map { ["type": "upsert", "record": try self.record($0, metric: metric)] }
                    changes.append(contentsOf: deleted.map { ["type": "delete", "id": $0.uuid.uuidString] })
                    let rawToken = try NSKeyedArchiver.archivedData(withRootObject: next, requiringSecureCoding: true).base64EncodedString(),token=try self.checkpoint(rawToken,scope:scope,sources:selectedSources)
                    self.finish(id, value: ["provider": "healthkit", "changes": changes, "nextToken": token, "hasMore": samples.count + deleted.count >= limit,"originAppIds":originAppIds])
                } catch { self.finish(id, error: error) }
            }
            self.install(query,id:id)
            }
            if originAppIds.isEmpty { run(timePredicate,[]) }
            else {
                // Resolve public HKSource objects across the sample type,not just the current time window.
                // A missing source yields a false predicate; it must never broaden into an unfiltered read.
                let sourceQuery=HKSourceQuery(sampleType:type,samplePredicate:nil) { [weak self] _,sources,error in
                    guard let self=self else { return };self.lock.lock();let active=self.pending[id] != nil;self.lock.unlock();if !active { return }
                    if let error=error { self.finish(id,error:error);return }
                    let sources=sources ?? []
                    guard sources.count<=1024 else { self.finish(id,error:self.failure("HealthKit source budget exceeded"));return }
                    // Retain earlier sources even if their last sample disappeared; deletion predicates must survive.
                    let selected=previousSources.union(sources.filter { originAppIds.contains($0.bundleIdentifier) })
                    guard selected.count<=1024 else { self.finish(id,error:self.failure("HealthKit source budget exceeded"));return }
                    let originPredicate=selected.isEmpty ? NSPredicate(value:false):HKQuery.predicateForObjects(from:selected)
                    run(NSCompoundPredicate(andPredicateWithSubpredicates:[timePredicate,originPredicate]),selected)
                }
                install(sourceQuery,id:id)
            }
        } catch { call.reject(error.localizedDescription, "NATIVE_HEALTH_ERROR", error) }
    }
    @objc func readHistory(_ call: CAPPluginCall) { query(call, history: true) }
    @objc func readChanges(_ call: CAPPluginCall) { query(call, history: false) }
    @objc func beginChanges(_ call: CAPPluginCall) { call.reject("HealthKit starts an anchored snapshot with readChanges and fromTimeMs", "UNSUPPORTED_OPERATION") }
    @objc func cancel(_ call: CAPPluginCall) {
        if let id = call.getString("requestId") {
            lock.lock(); let op = pending.removeValue(forKey: id); if let query = op?.query { store.stop(query) }; lock.unlock()
            op?.call.reject("Native health query cancelled", "CANCELLED")
        }
        call.resolve()
    }
    deinit { for op in pending.values { if let query = op.query { store.stop(query) } } }
}
