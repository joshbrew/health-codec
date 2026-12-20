// src/integrations/sysmex-cn/results.ts
import { AstmError } from "./astm.js";
function single(field) {
  if (field.repetitions.length > 1) throw new AstmError("format");
  return field.repetitions[0] ?? [];
}
function sysmexCnResults(message) {
  return message.records.flatMap((r, recordIndex) => {
    if (r.kind !== "result") return [];
    const orderRecordIndex = r.parentRecordIndex, order = orderRecordIndex === null ? void 0 : message.records[orderRecordIndex];
    if (order?.kind !== "order" || orderRecordIndex === null || order.parentRecordIndex === null || message.records[order.parentRecordIndex]?.kind !== "patient")
      throw new AstmError("format");
    const p = single(r.native.testId), action = order.native.actionCode.raw;
    return [
      {
        model: message.model,
        recordIndex,
        orderRecordIndex,
        patientRecordIndex: order.parentRecordIndex,
        sampleKind: action === "N" ? "sample" : action === "Q" ? "quality-control" : "uninterpreted",
        native: r.native,
        test: {
          code: p[3],
          parameter: p[4],
          dilutionRatio: p[5],
          analysisResultType: p[6],
          extendedRequest: p[7],
          extendedResult: p[8],
          reflexRequest: p[9],
          replication: p[10],
          extraComponents: p.slice(11)
        }
      }
    ];
  });
}
function sysmexCnComments(message) {
  const out = [];
  message.records.forEach((r, recordIndex) => {
    if (r.kind !== "calibration-comment" && r.kind !== "reagent-lot-comment" && r.kind !== "qc-comment")
      return;
    if (r.parentRecordIndex === null) throw new AstmError("format");
    r.native.text.repetitions.forEach((p, repetitionIndex) => {
      const base = {
        recordIndex,
        repetitionIndex,
        parentRecordIndex: r.parentRecordIndex,
        components: p,
        code: p[1]
      };
      if (r.kind === "calibration-comment")
        out.push({
          ...base,
          kind: "calibration",
          native: r.native,
          analyzedDate: p[2],
          calibrationId: p[3],
          calibratorLot: p[4],
          extraComponents: p.slice(5)
        });
      else if (r.kind === "reagent-lot-comment")
        out.push({
          ...base,
          kind: "reagent-lots",
          native: r.native,
          lots: p.slice(2, 7),
          extraComponents: p.slice(7)
        });
      else
        out.push({
          ...base,
          kind: "quality-control",
          native: r.native,
          analyzedTime: p[2],
          controlName: p[3],
          controlLot: p[4],
          extraComponents: p.slice(5)
        });
    });
  });
  return out;
}

// src/integrations/sysmex-cn/reference.ts
var cnEvaluations = /* @__PURE__ */ (() => {
  const data = {
    "~Abs PPP": {
      parameter: "~Abs PPP",
      unit: "mOD",
      format: " #####",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Abs PRP_s": {
      parameter: "~Abs PRP_s",
      unit: "mOD",
      format: " #####",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Abs PRP_e": {
      parameter: "~Abs PRP_e",
      unit: "mOD",
      format: " #####",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Abs PRP_min": {
      parameter: "~Abs PRP_min",
      unit: "mOD",
      format: " #####",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Max": {
      parameter: "~Max",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Fin": {
      parameter: "~Fin",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Deaggr": {
      parameter: "~Deaggr",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Max Time": {
      parameter: "~Max Time",
      unit: "sec",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~1min": {
      parameter: "~1min",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~3min": {
      parameter: "~3min",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~5min": {
      parameter: "~5min",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~10min": {
      parameter: "~10min",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~Lag Phase": {
      parameter: "~Lag Phase",
      unit: "sec",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~AUC": {
      parameter: "~AUC",
      unit: "%*sec",
      format: "######",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~AUC/sec": {
      parameter: "~AUC/sec",
      unit: "%",
      format: "####.#",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~VMax": {
      parameter: "~VMax",
      unit: "%/sec",
      format: " #####",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~VMax Time": {
      parameter: "~VMax Time",
      unit: "sec",
      format: "  ####",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~VMax Angle": {
      parameter: "~VMax Angle",
      unit: "deg",
      format: "###.##",
      scope: "measurement",
      pages: [58, 59, 60, 62]
    },
    "~APAL": {
      parameter: "~APAL",
      unit: "",
      format: "  ##.#",
      scope: "sample-calculation",
      pages: [58, 59, 60, 62]
    },
    "~CPAL": {
      parameter: "~CPAL",
      unit: "",
      format: "  ##.#",
      scope: "sample-calculation",
      pages: [58, 59, 60, 62]
    }
  };
  for (const value of Object.values(data)) {
    Object.freeze(value.pages);
    Object.freeze(value);
  }
  return Object.freeze(data);
})();
var cnAssays = /* @__PURE__ */ (() => {
  const data = {
    "121": {
      code: "121",
      parameter: "II sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "122": {
      code: "122",
      parameter: "II %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "151": {
      code: "151",
      parameter: "V sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "152": {
      code: "152",
      parameter: "V %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "171": {
      code: "171",
      parameter: "VII sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "172": {
      code: "172",
      parameter: "VII %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "181": {
      code: "181",
      parameter: "VIII sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "182": {
      code: "182",
      parameter: "VIII %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "191": {
      code: "191",
      parameter: "IX sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "192": {
      code: "192",
      parameter: "IX %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "201": {
      code: "201",
      parameter: "X sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "202": {
      code: "202",
      parameter: "X %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "211": {
      code: "211",
      parameter: "XI sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "212": {
      code: "212",
      parameter: "XI %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "221": {
      code: "221",
      parameter: "XII sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "222": {
      code: "222",
      parameter: "XII %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "231": {
      code: "231",
      parameter: "Orgaran dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "232": {
      code: "232",
      parameter: "Orgaran C.",
      unit: "IU/mL",
      format: "#.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "241": {
      code: "241",
      parameter: "Arixtra dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "242": {
      code: "242",
      parameter: "Arixtra C.",
      unit: "ug/mL",
      format: "#.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "251": {
      code: "251",
      parameter: "PC cl sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "252": {
      code: "252",
      parameter: "PC cl %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "261": {
      code: "261",
      parameter: "BXT sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "271": {
      code: "271",
      parameter: "LA1 sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "281": {
      code: "281",
      parameter: "LA2 sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "291": {
      code: "291",
      parameter: "PS Ac sec",
      unit: "sec",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "292": {
      code: "292",
      parameter: "PS Ac %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "301": {
      code: "301",
      parameter: "AT dOD",
      unit: "dOD",
      format: "##.###",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "302": {
      code: "302",
      parameter: "AT %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "311": {
      code: "311",
      parameter: "APL dOD",
      unit: "dOD",
      format: "##.###",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "312": {
      code: "312",
      parameter: "APL %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "321": {
      code: "321",
      parameter: "Plg dOD",
      unit: "dOD",
      format: "##.###",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "322": {
      code: "322",
      parameter: "Plg %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "331": {
      code: "331",
      parameter: "PC dOD",
      unit: "dOD",
      format: "##.###",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "332": {
      code: "332",
      parameter: "PC %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "341": {
      code: "341",
      parameter: "Hep dOD",
      unit: "dOD",
      format: "##.###",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "342": {
      code: "342",
      parameter: "Hep C.",
      unit: "IU/mL",
      format: "###.##",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "371": {
      code: "371",
      parameter: "C1 dOD",
      unit: "dOD",
      format: "##.###",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "372": {
      code: "372",
      parameter: "C1 %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "381": {
      code: "381",
      parameter: "VIIICh L dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "382": {
      code: "382",
      parameter: "VIIICh L %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "391": {
      code: "391",
      parameter: "VIIICh dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "392": {
      code: "392",
      parameter: "VIIICh %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "401": {
      code: "401",
      parameter: "XIIIch dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "402": {
      code: "402",
      parameter: "XIIIch %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "411": {
      code: "411",
      parameter: "LA R",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "421": {
      code: "421",
      parameter: "PCAT NR",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "431": {
      code: "431",
      parameter: "PCAT sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "441": {
      code: "441",
      parameter: "PCAT0 sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "451": {
      code: "451",
      parameter: "FVPCAT NR",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "461": {
      code: "461",
      parameter: "FVPCATsec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "471": {
      code: "471",
      parameter: "FVPCAT0sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "481": {
      code: "481",
      parameter: "IXCh dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "482": {
      code: "482",
      parameter: "IXCh %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "491": {
      code: "491",
      parameter: "IXCh L dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "492": {
      code: "492",
      parameter: "IXCh L %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "511": {
      code: "511",
      parameter: "TT sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "531": {
      code: "531",
      parameter: "PPP",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "541": {
      code: "541",
      parameter: "ADP_min",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "542": {
      code: "542",
      parameter: "ADP_s",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "551": {
      code: "551",
      parameter: "Epi_min",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "552": {
      code: "552",
      parameter: "Epi_s",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "561": {
      code: "561",
      parameter: "Col_min",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "562": {
      code: "562",
      parameter: "Col_s",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "571": {
      code: "571",
      parameter: "Ris_min",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "572": {
      code: "572",
      parameter: "Ris_s",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "581": {
      code: "581",
      parameter: "Ara_min",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "582": {
      code: "582",
      parameter: "Ara_s",
      unit: "mOD",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "591": {
      code: "591",
      parameter: "LA NR",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "601": {
      code: "601",
      parameter: "FDP dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "602": {
      code: "602",
      parameter: "FDP C.",
      unit: "ug/mL",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "611": {
      code: "611",
      parameter: "DD dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "612": {
      code: "612",
      parameter: "DD C.",
      unit: "ug/mL",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "621": {
      code: "621",
      parameter: "PFDP dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "622": {
      code: "622",
      parameter: "PFDP C.",
      unit: "ug/mL",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "631": {
      code: "631",
      parameter: "U-FDP",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "632": {
      code: "632",
      parameter: "U-FDP C.",
      unit: "ug/mL",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "651": {
      code: "651",
      parameter: "VWFAgM dOD",
      unit: "dOD",
      format: "#.####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "652": {
      code: "652",
      parameter: "VWFAgM %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "661": {
      code: "661",
      parameter: "VWFAgL dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "662": {
      code: "662",
      parameter: "VWFAgL %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "671": {
      code: "671",
      parameter: "ADP 2%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "676": {
      code: "676",
      parameter: "ADP 1%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: true
    },
    "677": {
      code: "677",
      parameter: "ADP 10%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: true
    },
    "681": {
      code: "681",
      parameter: "Epi 5%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "691": {
      code: "691",
      parameter: "FM dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "692": {
      code: "692",
      parameter: "FM C.",
      unit: "ug/mL",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "701": {
      code: "701",
      parameter: "Col 2%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "706": {
      code: "706",
      parameter: "Col 1%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: true
    },
    "707": {
      code: "707",
      parameter: "Col 5%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: true
    },
    "711": {
      code: "711",
      parameter: "Ris 1.2%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "721": {
      code: "721",
      parameter: "Ara 1%",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "801": {
      code: "801",
      parameter: "VWFRCo dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "802": {
      code: "802",
      parameter: "VWFRCo %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "811": {
      code: "811",
      parameter: "AcR R",
      unit: "",
      format: "###.##",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "821": {
      code: "821",
      parameter: "AcRAct sec",
      unit: "sec",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "831": {
      code: "831",
      parameter: "AcROVB sec",
      unit: "sec",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "841": {
      code: "841",
      parameter: "FVL R",
      unit: "",
      format: "###.##",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "851": {
      code: "851",
      parameter: "FVLact sec",
      unit: "sec",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "861": {
      code: "861",
      parameter: "FVL OVB sec",
      unit: "sec",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "871": {
      code: "871",
      parameter: "VWFAcL dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "872": {
      code: "872",
      parameter: "VWFAcL %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "881": {
      code: "881",
      parameter: "VWFAcM dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "882": {
      code: "882",
      parameter: "VWFAcM %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "901": {
      code: "901",
      parameter: "VWFRCoL dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "902": {
      code: "902",
      parameter: "VWFRCoL %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "911": {
      code: "911",
      parameter: "FPS dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "912": {
      code: "912",
      parameter: "FPS %",
      unit: "%",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: true,
      plateletLevel: false
    },
    "921": {
      code: "921",
      parameter: "Dab sec",
      unit: "sec",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "922": {
      code: "922",
      parameter: "Dab C.",
      unit: "ng/mL",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "931": {
      code: "931",
      parameter: "DabL sec",
      unit: "sec",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "932": {
      code: "932",
      parameter: "DabL C.",
      unit: "ng/mL",
      format: "####.#",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "941": {
      code: "941",
      parameter: "Api dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "942": {
      code: "942",
      parameter: "Api C.",
      unit: "ng/mL",
      format: "###.##",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "951": {
      code: "951",
      parameter: "ApiL dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "952": {
      code: "952",
      parameter: "ApiL C.",
      unit: "ng/mL",
      format: "###.##",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "961": {
      code: "961",
      parameter: "Riv dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "962": {
      code: "962",
      parameter: "Riv C.",
      unit: "ng/mL",
      format: "###.##",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "971": {
      code: "971",
      parameter: "RivL dOD",
      unit: "dOD",
      format: "#.####",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "972": {
      code: "972",
      parameter: "RivL C.",
      unit: "ng/mL",
      format: "###.##",
      pages: [154],
      family: "coagulation",
      unitConfigurable: false,
      plateletLevel: false
    },
    "041": {
      code: "041",
      parameter: "PT sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "042": {
      code: "042",
      parameter: "PT %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "043": {
      code: "043",
      parameter: "PT R",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "044": {
      code: "044",
      parameter: "PT INR",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "045": {
      code: "045",
      parameter: "DFbg",
      unit: "mg/dL",
      format: "#####",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "051": {
      code: "051",
      parameter: "APTT",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "061": {
      code: "061",
      parameter: "Fbg sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "062": {
      code: "062",
      parameter: "Fbg C.",
      unit: "mg/dL",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: true
    },
    "081": {
      code: "081",
      parameter: "TTO sec",
      unit: "Sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "082": {
      code: "082",
      parameter: "TTO %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "084": {
      code: "084",
      parameter: "TTO INR",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "091": {
      code: "091",
      parameter: "Hpt sec",
      unit: "sec",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "092": {
      code: "092",
      parameter: "Hpt %",
      unit: "%",
      format: "####.#",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    "093": {
      code: "093",
      parameter: "Hpt INR",
      unit: "",
      format: "###.##",
      pages: [153],
      family: "coagulation",
      unitConfigurable: false
    },
    A01: {
      code: "A01",
      parameter: "TM",
      unit: "",
      format: "#####",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A02: {
      code: "A02",
      parameter: "TM TU/mL",
      unit: "TU/mL",
      format: "####.#",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A11: {
      code: "A11",
      parameter: "TAT",
      unit: "",
      format: "#####",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A12: {
      code: "A12",
      parameter: "TAT ng/mL",
      unit: "ng/mL",
      format: "####.#",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A21: {
      code: "A21",
      parameter: "PIC",
      unit: "",
      format: "#####",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A22: {
      code: "A22",
      parameter: "PIC ug/mL",
      unit: "ug/mL",
      format: "##.###",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A31: {
      code: "A31",
      parameter: "tPAI-C",
      unit: "",
      format: "#####",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A32: {
      code: "A32",
      parameter: "tPAI-C ng/mL",
      unit: "ng/mL",
      format: "####.#",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A41: {
      code: "A41",
      parameter: "HIT IgG",
      unit: "",
      format: "#####",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A42: {
      code: "A42",
      parameter: "HIT IgG U/mL",
      unit: "U/mL",
      format: "###.##",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A51: {
      code: "A51",
      parameter: "HIT IgGs",
      unit: "",
      format: "#####",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    },
    A52: {
      code: "A52",
      parameter: "HIT IgGs U/mL",
      unit: "U/mL",
      format: "###.##",
      pages: [156],
      family: "immuno",
      unitConfigurable: false
    }
  };
  for (const value of Object.values(data)) {
    Object.freeze(value.pages);
    Object.freeze(value);
  }
  return Object.freeze(data);
})();
var cnMda = /* @__PURE__ */ (() => {
  const data = {
    Testr: {
      parameter: "Testr",
      format: "#.###",
      usDestinationOutput: true,
      pages: [56, 57, 58]
    },
    SCr: {
      parameter: "SCr",
      format: "#.###",
      usDestinationOutput: true,
      pages: [56, 57, 58]
    },
    SR: {
      parameter: "SR",
      format: "#.##",
      usDestinationOutput: false,
      pages: [56, 57, 58]
    }
  };
  for (const value of Object.values(data)) {
    Object.freeze(value.pages);
    Object.freeze(value);
  }
  return Object.freeze(data);
})();
var cnImageParameters = /* @__PURE__ */ (() => Object.freeze([
  "Normal",
  "Average",
  "MDA",
  "Mixing",
  "Delayed Mixing",
  "Platelet",
  "Superimpose"
]))();
var cnMixingReferences = /* @__PURE__ */ (() => Object.freeze([
  "ICA(Rosner Index)",
  "ICA D",
  "ICA D / ICA",
  "ICA D - ICA"
]))();

// src/integrations/sysmex-cn/views.ts
function sysmexCnResultViews(message) {
  const out = [];
  for (const result of sysmexCnResults(message)) {
    const parameter = result.test.parameter, code = result.test.code;
    if (parameter === void 0) continue;
    if (Object.hasOwn(cnEvaluations, parameter))
      out.push({
        kind: "platelet-evaluation",
        parameter,
        reference: cnEvaluations[parameter],
        result
      });
    else if (parameter.startsWith("~"))
      out.push({ kind: "unknown-evaluation", parameter, result });
    else if (Object.hasOwn(cnMda, parameter))
      out.push({
        kind: "mda-reference",
        parameter,
        reference: cnMda[parameter],
        result
      });
    else if (cnImageParameters.includes(
      parameter
    ))
      out.push({
        kind: "image-reference",
        parameter,
        path: result.native.value.raw,
        result
      });
    else if (cnMixingReferences.includes(
      parameter
    ))
      out.push({
        kind: "mixing-reference",
        parameter,
        result
      });
    else if (result.native.status.raw === "I" || result.native.status.raw === "D")
      out.push({
        kind: "mixing-point",
        phase: result.native.status.raw === "I" ? "immediate" : "delayed",
        parameter,
        result
      });
    else if (code !== void 0 && Object.hasOwn(cnAssays, code)) {
      const reference = cnAssays[code];
      if (reference.parameter === parameter && (reference.family !== "immuno" || message.model === "CN-3500" || message.model === "CN-6500"))
        out.push({
          kind: "default-assay",
          code,
          reference,
          result
        });
    }
  }
  return out;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/sysmex-cn/client.ts
import { AstmError as AstmError3 } from "./astm.js";
import {
  connectAstmMessages
} from "./astm.js";

// src/integrations/sysmex-cn/parser.ts
import {
  AstmError as AstmError2
} from "./astm.js";
import { astmField, parseAstmMessage } from "./astm.js";

// src/integrations/sysmex-cn/field-map.ts
var sysmexCnFields = {
  header: {
    recordType: 1,
    delimiters: 2,
    messageControlId: 3,
    accessPassword: 4,
    sender: 5,
    senderAddress: 6,
    reserved: 7,
    senderTelephone: 8,
    senderCharacteristics: 9,
    receiverId: 10,
    comment: 11,
    processingId: 12,
    version: 13,
    messageTime: 14
  },
  patient: {
    recordType: 1,
    sequence: 2,
    practicePatientId: 3,
    laboratoryPatientId: 4,
    patientId: 5,
    patientName: 6,
    motherMaidenName: 7,
    birthDate: 8,
    sex: 9,
    race: 10,
    address: 11,
    reserved: 12,
    telephone: 13,
    physician: 14,
    special1: 15,
    special2: 16,
    height: 17,
    weight: 18,
    diagnosis: 19,
    medications: 20,
    diet: 21,
    practice1: 22,
    practice2: 23,
    admissionDischarge: 24,
    admissionStatus: 25,
    location: 26,
    drg1: 27,
    drg2: 28,
    religion: 29,
    maritalStatus: 30,
    isolation: 31,
    language: 32,
    hospitalService: 33,
    hospitalInstitution: 34,
    dosageCategory: 35
  },
  query: {
    recordType: 1,
    sequence: 2,
    startingRange: 3,
    endingRange: 4,
    testId: 5,
    requestNature: 6,
    requestTime: 7,
    endingRequestTime: 8,
    requestingPhysician: 9,
    requestingTelephone: 10,
    user1: 11,
    user2: 12,
    inquiryType: 13
  },
  order: {
    recordType: 1,
    sequence: 2,
    specimenId: 3,
    instrumentSpecimenId: 4,
    testId: 5,
    priority: 6,
    orderTime: 7,
    collectionTime: 8,
    collectionEnd: 9,
    volume: 10,
    collector: 11,
    actionCode: 12,
    danger: 13,
    clinicalInformation: 14,
    receivedTime: 15,
    specimenDescriptor: 16,
    orderingPhysician: 17,
    physicianTelephone: 18,
    user1: 19,
    user2: 20,
    laboratory1: 21,
    laboratory2: 22,
    reportedTime: 23,
    charge: 24,
    section: 25,
    reportType: 26,
    reserved: 27,
    location: 28,
    infection: 29,
    specimenService: 30,
    institution: 31
  },
  result: {
    recordType: 1,
    sequence: 2,
    testId: 3,
    value: 4,
    units: 5,
    referenceRange: 6,
    abnormalFlags: 7,
    abnormalityNature: 8,
    status: 9,
    normativeChangeTime: 10,
    operator: 11,
    startedTime: 12,
    completedTime: 13,
    instrument: 14
  },
  termination: {
    recordType: 1,
    sequence: 2,
    code: 3
  },
  "calibration-comment": {
    recordType: 1,
    sequence: 2,
    source: 3,
    text: 4,
    format: 5
  },
  "reagent-lot-comment": {
    recordType: 1,
    sequence: 2,
    source: 3,
    text: 4,
    format: 5
  },
  "qc-comment": {
    recordType: 1,
    sequence: 2,
    source: 3,
    text: 4,
    format: 5
  },
  "comment-unknown": {
    recordType: 1,
    sequence: 2,
    source: 3,
    text: 4,
    format: 5
  },
  unknown: {}
};

// src/integrations/sysmex-cn/parser.ts
function projectSysmexCnMessage(original, model) {
  const d = original.delimiters, h = original.records[0], sender = astmField(h, 5);
  if (d.field !== "|" || d.repeat !== "\\" || d.component !== "^" || d.escape !== "&" || h.type !== "H" || original.records.at(-1)?.type !== "L" || sender.repetitions.length !== 1 || sender.repetitions[0][0] !== model || astmField(h, 13).raw !== "E1394-97")
    throw new AstmError2("format");
  const records = [];
  let patient = null, order = null, result = null;
  for (const [index, record] of original.records.entries()) {
    let kind = "unknown", parentRecordIndex = null;
    switch (record.type) {
      case "H":
        kind = "header";
        patient = order = result = null;
        break;
      case "P":
        kind = "patient";
        parentRecordIndex = 0;
        patient = index;
        order = result = null;
        break;
      case "Q":
        kind = "query";
        parentRecordIndex = 0;
        patient = order = result = null;
        break;
      case "O":
        if (patient === null || !["absent", "empty"].includes(astmField(record, 3).state) || !["absent", "empty"].includes(astmField(record, 5).state))
          throw new AstmError2("format");
        kind = "order";
        parentRecordIndex = patient;
        order = index;
        result = null;
        break;
      case "R":
        if (order === null) throw new AstmError2("format");
        kind = "result";
        parentRecordIndex = order;
        result = index;
        break;
      case "C": {
        const text = astmField(record, 4), code = text.repetitions[0]?.[0];
        if (astmField(record, 3).raw === "I" && astmField(record, 5).raw === "I" && order !== null && result !== null && text.repetitions.every((p) => p[0] === code)) {
          if (code === "CAL") {
            kind = "calibration-comment";
            parentRecordIndex = result;
          } else if (code === "LOT") {
            kind = "reagent-lot-comment";
            parentRecordIndex = order;
          } else if (code === "QC") {
            kind = "qc-comment";
            parentRecordIndex = order;
          } else kind = "comment-unknown";
        } else kind = "comment-unknown";
        if (kind === "comment-unknown") patient = order = result = null;
        break;
      }
      case "L":
        kind = "termination";
        parentRecordIndex = 0;
        break;
      default:
        if (record.type !== "") patient = order = result = null;
    }
    const native = Object.fromEntries(
      Object.entries(sysmexCnFields[kind]).map(([name, position]) => [
        name,
        astmField(record, position)
      ])
    );
    records.push({ kind, native, record, parentRecordIndex });
  }
  return { profile: "sysmex-cn-9.03-e1394-97", model, records, original };
}
function parseSysmexCnMessage(input, options) {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new AstmError2("input");
  const descriptor = Object.getOwnPropertyDescriptor(options, "model");
  if (!descriptor || !("value" in descriptor) || !["CN-3000", "CN-6000", "CN-3500", "CN-6500"].includes(descriptor.value))
    throw new AstmError2("input");
  const original = parseAstmMessage(input, options);
  if (original.raw.length !== input.byteLength) throw new AstmError2("format");
  return projectSysmexCnMessage(original, descriptor.value);
}

// src/integrations/sysmex-cn/client.ts
var keys = [
  "model",
  "source",
  "openPort",
  "signal",
  "mode",
  "acceptFrame",
  "allowSession",
  "onProtocol",
  "timeoutMs",
  "closeTimeoutMs",
  "maxChunkBytes",
  "maxFrameTextBytes",
  "maxRejectedEvents",
  "maxRecordBytes",
  "maxMessageBytes",
  "maxRecords",
  "maxFields",
  "maxMessageFrames",
  "maxNativeFrameBytes"
];
function own(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new AstmError3("input");
  const descriptors = Object.getOwnPropertyDescriptors(value), copy = {};
  for (const key of Reflect.ownKeys(descriptors)) {
    if (typeof key !== "string" || !allowed.includes(key) || !("value" in descriptors[key]))
      throw new AstmError3("input");
    copy[key] = descriptors[key].value;
  }
  return copy;
}
function cnOptions(input) {
  const o = own(input, keys), source = own(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  if (!Object.hasOwn(o, "model") || !["CN-3000", "CN-6000", "CN-3500", "CN-6500"].includes(o.model))
    throw new AstmError3("input");
  if (Object.keys(source).length !== 4 || Object.values(source).some(
    (v) => typeof v !== "string" || !v.trim() || v.length > 256 || v.includes("\0")
  ) || !["tcp", "serial"].includes(source.transport))
    throw new AstmError3("input");
  if (o.maxFrameTextBytes !== void 0 && (!Number.isSafeInteger(o.maxFrameTextBytes) || Number(o.maxFrameTextBytes) < 1 || Number(o.maxFrameTextBytes) > 63993))
    throw new AstmError3("input");
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new AstmError3("input");
  return Object.freeze({
    ...o,
    source: createSource(source),
    maxFrameTextBytes: o.maxFrameTextBytes ?? 63993
  });
}
async function connectSysmexCn(input) {
  const options = cnOptions(input), connection = await connectAstmMessages(options);
  return Object.freeze({
    api: connection.api,
    get closed() {
      return connection.closed;
    },
    stats: () => connection.stats(),
    close: () => connection.close(),
    async read() {
      const batch = await connection.read();
      try {
        return {
          ...batch,
          message: projectSysmexCnMessage(batch.message, options.model)
        };
      } catch (e) {
        await connection.close();
        throw e;
      }
    }
  });
}

// src/integrations/sysmex-cn/device.ts
import { pullDevice } from "../api/local.js";
import { AstmError as AstmError4 } from "./astm.js";
function sysmexCnDevice(input) {
  const options = cnOptions(input);
  return pullDevice({
    id: "sysmex-cn:9.03:" + options.model,
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Array.isArray(setup) || Reflect.ownKeys(setup).some((k) => k !== "signal"))
        throw new AstmError4("ownership");
      const request = Object.getOwnPropertyDescriptor(setup, "signal");
      if (!request && "signal" in setup) throw new AstmError4("input");
      if (request && (!("value" in request) || request.value !== void 0 && !(request.value instanceof AbortSignal)))
        throw new AstmError4("input");
      const signals = [
        signal,
        ...options.signal ? [options.signal] : [],
        ...request?.value ? [request.value] : []
      ];
      return connectSysmexCn({
        ...options,
        signal: signals.length === 1 ? signal : AbortSignal.any(signals)
      });
    }
  });
}
export {
  connectSysmexCn,
  parseSysmexCnMessage,
  sysmexCnComments,
  sysmexCnDevice,
  sysmexCnResultViews,
  sysmexCnResults
};
