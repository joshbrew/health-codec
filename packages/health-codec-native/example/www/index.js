var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};

// ../dist/web.js
var web_exports = {};
__export(web_exports, {
  HealthCodecHealthWeb: () => HealthCodecHealthWeb
});
var HealthCodecHealthWeb;
var init_web = __esm({
  "../dist/web.js"() {
    "use strict";
    HealthCodecHealthWeb = class {
      async availability(request) {
        return { provider: request.provider, platform: "web", availability: "unsupported", metrics: [] };
      }
      unavailable() {
        throw new Error("Local health stores require the installed iOS/Android native plugin");
      }
      async readAccess() {
        return this.unavailable();
      }
      async requestReadAccess() {
        return this.unavailable();
      }
      async readHistory() {
        return this.unavailable();
      }
      async beginChanges() {
        return this.unavailable();
      }
      async readChanges() {
        return this.unavailable();
      }
      async cancel() {
      }
    };
  }
});

// ../../health-codec-capacitor-ble/node_modules/@capacitor/core/dist/index.js
var ExceptionCode3, CapacitorException3, getPlatformId3, createCapacitor3, initCapacitorGlobal3, Capacitor3, registerPlugin3, WebPlugin3, encode3, decode3, CapacitorCookiesPluginWeb3, CapacitorCookies3, readBlobAsBase643, normalizeHttpHeaders3, buildUrlParams3, buildRequestInit3, CapacitorHttpPluginWeb3, CapacitorHttp3, SystemBarsStyle3, SystemBarType3, SystemBarsPluginWeb3, SystemBars3;
var init_dist = __esm({
  "../../health-codec-capacitor-ble/node_modules/@capacitor/core/dist/index.js"() {
    (function(ExceptionCode4) {
      ExceptionCode4["Unimplemented"] = "UNIMPLEMENTED";
      ExceptionCode4["Unavailable"] = "UNAVAILABLE";
    })(ExceptionCode3 || (ExceptionCode3 = {}));
    CapacitorException3 = class extends Error {
      constructor(message, code, data) {
        super(message);
        this.message = message;
        this.code = code;
        this.data = data;
      }
    };
    getPlatformId3 = (win) => {
      var _a, _b;
      if (win === null || win === void 0 ? void 0 : win.androidBridge) {
        return "android";
      } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
        return "ios";
      } else {
        return "web";
      }
    };
    createCapacitor3 = (win) => {
      const capCustomPlatform = win.CapacitorCustomPlatform || null;
      const cap = win.Capacitor || {};
      const Plugins = cap.Plugins = cap.Plugins || {};
      const getPlatform = () => {
        return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId3(win);
      };
      const isNativePlatform = () => getPlatform() !== "web";
      const isPluginAvailable = (pluginName) => {
        const plugin = registeredPlugins.get(pluginName);
        if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
          return true;
        }
        if (getPluginHeader(pluginName)) {
          return true;
        }
        return false;
      };
      const getPluginHeader = (pluginName) => {
        var _a;
        return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
      };
      const handleError = (err) => win.console.error(err);
      const registeredPlugins = /* @__PURE__ */ new Map();
      const registerPlugin4 = (pluginName, jsImplementations = {}) => {
        const registeredPlugin = registeredPlugins.get(pluginName);
        if (registeredPlugin) {
          console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
          return registeredPlugin.proxy;
        }
        const platform = getPlatform();
        const pluginHeader = getPluginHeader(pluginName);
        let jsImplementation;
        const loadPluginImplementation = async () => {
          if (!jsImplementation && platform in jsImplementations) {
            jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
          } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
            jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
          }
          return jsImplementation;
        };
        const createPluginMethod = (impl, prop) => {
          var _a, _b;
          if (pluginHeader) {
            const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
            if (methodHeader) {
              if (methodHeader.rtype === "promise") {
                return (options) => cap.nativePromise(pluginName, prop.toString(), options);
              } else {
                return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
              }
            } else if (impl) {
              return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
            }
          } else if (impl) {
            return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
          } else {
            throw new CapacitorException3(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode3.Unimplemented);
          }
        };
        const createPluginMethodWrapper = (prop) => {
          let remove;
          const wrapper = (...args) => {
            const p = loadPluginImplementation().then((impl) => {
              const fn = createPluginMethod(impl, prop);
              if (fn) {
                const p2 = fn(...args);
                remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
                return p2;
              } else {
                throw new CapacitorException3(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode3.Unimplemented);
              }
            });
            if (prop === "addListener") {
              p.remove = async () => remove();
            }
            return p;
          };
          wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
          Object.defineProperty(wrapper, "name", {
            value: prop,
            writable: false,
            configurable: false
          });
          return wrapper;
        };
        const addListener = createPluginMethodWrapper("addListener");
        const removeListener = createPluginMethodWrapper("removeListener");
        const addListenerNative = (eventName, callback) => {
          const call = addListener({ eventName }, callback);
          const remove = async () => {
            const callbackId = await call;
            removeListener({
              eventName,
              callbackId
            }, callback);
          };
          const p = new Promise((resolve) => call.then(() => resolve({ remove })));
          p.remove = async () => {
            console.warn(`Using addListener() without 'await' is deprecated.`);
            await remove();
          };
          return p;
        };
        const proxy = new Proxy({}, {
          get(_, prop) {
            switch (prop) {
              // https://github.com/facebook/react/issues/20030
              case "$$typeof":
                return void 0;
              case "toJSON":
                return () => ({});
              case "addListener":
                return pluginHeader ? addListenerNative : addListener;
              case "removeListener":
                return removeListener;
              default:
                return createPluginMethodWrapper(prop);
            }
          }
        });
        Plugins[pluginName] = proxy;
        registeredPlugins.set(pluginName, {
          name: pluginName,
          proxy,
          platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
        });
        return proxy;
      };
      if (!cap.convertFileSrc) {
        cap.convertFileSrc = (filePath) => filePath;
      }
      cap.getPlatform = getPlatform;
      cap.handleError = handleError;
      cap.isNativePlatform = isNativePlatform;
      cap.isPluginAvailable = isPluginAvailable;
      cap.registerPlugin = registerPlugin4;
      cap.Exception = CapacitorException3;
      cap.DEBUG = !!cap.DEBUG;
      cap.isLoggingEnabled = !!cap.isLoggingEnabled;
      return cap;
    };
    initCapacitorGlobal3 = (win) => win.Capacitor = createCapacitor3(win);
    Capacitor3 = /* @__PURE__ */ initCapacitorGlobal3(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
    registerPlugin3 = Capacitor3.registerPlugin;
    WebPlugin3 = class {
      constructor() {
        this.listeners = {};
        this.retainedEventArguments = {};
        this.windowListeners = {};
      }
      addListener(eventName, listenerFunc) {
        let firstListener = false;
        const listeners = this.listeners[eventName];
        if (!listeners) {
          this.listeners[eventName] = [];
          firstListener = true;
        }
        this.listeners[eventName].push(listenerFunc);
        const windowListener = this.windowListeners[eventName];
        if (windowListener && !windowListener.registered) {
          this.addWindowListener(windowListener);
        }
        if (firstListener) {
          this.sendRetainedArgumentsForEvent(eventName);
        }
        const remove = async () => this.removeListener(eventName, listenerFunc);
        const p = Promise.resolve({ remove });
        return p;
      }
      async removeAllListeners() {
        this.listeners = {};
        for (const listener in this.windowListeners) {
          this.removeWindowListener(this.windowListeners[listener]);
        }
        this.windowListeners = {};
      }
      notifyListeners(eventName, data, retainUntilConsumed) {
        const listeners = this.listeners[eventName];
        if (!listeners) {
          if (retainUntilConsumed) {
            let args = this.retainedEventArguments[eventName];
            if (!args) {
              args = [];
            }
            args.push(data);
            this.retainedEventArguments[eventName] = args;
          }
          return;
        }
        listeners.forEach((listener) => listener(data));
      }
      hasListeners(eventName) {
        var _a;
        return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
      }
      registerWindowListener(windowEventName, pluginEventName) {
        this.windowListeners[pluginEventName] = {
          registered: false,
          windowEventName,
          pluginEventName,
          handler: (event) => {
            this.notifyListeners(pluginEventName, event);
          }
        };
      }
      unimplemented(msg = "not implemented") {
        return new Capacitor3.Exception(msg, ExceptionCode3.Unimplemented);
      }
      unavailable(msg = "not available") {
        return new Capacitor3.Exception(msg, ExceptionCode3.Unavailable);
      }
      async removeListener(eventName, listenerFunc) {
        const listeners = this.listeners[eventName];
        if (!listeners) {
          return;
        }
        const index = listeners.indexOf(listenerFunc);
        if (index !== -1) {
          this.listeners[eventName].splice(index, 1);
        }
        if (!this.listeners[eventName].length) {
          this.removeWindowListener(this.windowListeners[eventName]);
        }
      }
      addWindowListener(handle) {
        window.addEventListener(handle.windowEventName, handle.handler);
        handle.registered = true;
      }
      removeWindowListener(handle) {
        if (!handle) {
          return;
        }
        window.removeEventListener(handle.windowEventName, handle.handler);
        handle.registered = false;
      }
      sendRetainedArgumentsForEvent(eventName) {
        const args = this.retainedEventArguments[eventName];
        if (!args) {
          return;
        }
        delete this.retainedEventArguments[eventName];
        args.forEach((arg) => {
          this.notifyListeners(eventName, arg);
        });
      }
    };
    encode3 = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
    decode3 = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
    CapacitorCookiesPluginWeb3 = class extends WebPlugin3 {
      async getCookies() {
        const cookies = document.cookie;
        const cookieMap = {};
        cookies.split(";").forEach((cookie) => {
          if (cookie.length <= 0)
            return;
          let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
          key = decode3(key).trim();
          value = decode3(value).trim();
          cookieMap[key] = value;
        });
        return cookieMap;
      }
      async setCookie(options) {
        try {
          const encodedKey = encode3(options.key);
          const encodedValue = encode3(options.value);
          const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
          const path = (options.path || "/").replace("path=", "");
          const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
          document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
        } catch (error) {
          return Promise.reject(error);
        }
      }
      async deleteCookie(options) {
        try {
          document.cookie = `${options.key}=; Max-Age=0`;
        } catch (error) {
          return Promise.reject(error);
        }
      }
      async clearCookies() {
        try {
          const cookies = document.cookie.split(";") || [];
          for (const cookie of cookies) {
            document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
          }
        } catch (error) {
          return Promise.reject(error);
        }
      }
      async clearAllCookies() {
        try {
          await this.clearCookies();
        } catch (error) {
          return Promise.reject(error);
        }
      }
    };
    CapacitorCookies3 = registerPlugin3("CapacitorCookies", {
      web: () => new CapacitorCookiesPluginWeb3()
    });
    readBlobAsBase643 = async (blob) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = reader.result;
        resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
      };
      reader.onerror = (error) => reject(error);
      reader.readAsDataURL(blob);
    });
    normalizeHttpHeaders3 = (headers = {}) => {
      const originalKeys = Object.keys(headers);
      const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
      const normalized = loweredKeys.reduce((acc, key, index) => {
        acc[key] = headers[originalKeys[index]];
        return acc;
      }, {});
      return normalized;
    };
    buildUrlParams3 = (params, shouldEncode = true) => {
      if (!params)
        return null;
      const output = Object.entries(params).reduce((accumulator, entry) => {
        const [key, value] = entry;
        let encodedValue;
        let item;
        if (Array.isArray(value)) {
          item = "";
          value.forEach((str) => {
            encodedValue = shouldEncode ? encodeURIComponent(str) : str;
            item += `${key}=${encodedValue}&`;
          });
          item.slice(0, -1);
        } else {
          encodedValue = shouldEncode ? encodeURIComponent(value) : value;
          item = `${key}=${encodedValue}`;
        }
        return `${accumulator}&${item}`;
      }, "");
      return output.substr(1);
    };
    buildRequestInit3 = (options, extra = {}) => {
      const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
      const headers = normalizeHttpHeaders3(options.headers);
      const type = headers["content-type"] || "";
      if (typeof options.data === "string") {
        output.body = options.data;
      } else if (type.includes("application/x-www-form-urlencoded")) {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(options.data || {})) {
          params.set(key, value);
        }
        output.body = params.toString();
      } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
        const form = new FormData();
        if (options.data instanceof FormData) {
          options.data.forEach((value, key) => {
            form.append(key, value);
          });
        } else {
          for (const key of Object.keys(options.data)) {
            form.append(key, options.data[key]);
          }
        }
        output.body = form;
        const headers2 = new Headers(output.headers);
        headers2.delete("content-type");
        output.headers = headers2;
      } else if (type.includes("application/json") || typeof options.data === "object") {
        output.body = JSON.stringify(options.data);
      }
      return output;
    };
    CapacitorHttpPluginWeb3 = class extends WebPlugin3 {
      /**
       * Perform an Http request given a set of options
       * @param options Options to build the HTTP request
       */
      async request(options) {
        const requestInit = buildRequestInit3(options, options.webFetchExtra);
        const urlParams = buildUrlParams3(options.params, options.shouldEncodeUrlParams);
        const url = urlParams ? `${options.url}?${urlParams}` : options.url;
        const response = await fetch(url, requestInit);
        const contentType = response.headers.get("content-type") || "";
        let { responseType = "text" } = response.ok ? options : {};
        if (contentType.includes("application/json")) {
          responseType = "json";
        }
        let data;
        let blob;
        switch (responseType) {
          case "arraybuffer":
          case "blob":
            blob = await response.blob();
            data = await readBlobAsBase643(blob);
            break;
          case "json":
            data = await response.json();
            break;
          case "document":
          case "text":
          default:
            data = await response.text();
        }
        const headers = {};
        response.headers.forEach((value, key) => {
          headers[key] = value;
        });
        return {
          data,
          headers,
          status: response.status,
          url: response.url
        };
      }
      /**
       * Perform an Http GET request given a set of options
       * @param options Options to build the HTTP request
       */
      async get(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
      }
      /**
       * Perform an Http POST request given a set of options
       * @param options Options to build the HTTP request
       */
      async post(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
      }
      /**
       * Perform an Http PUT request given a set of options
       * @param options Options to build the HTTP request
       */
      async put(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
      }
      /**
       * Perform an Http PATCH request given a set of options
       * @param options Options to build the HTTP request
       */
      async patch(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
      }
      /**
       * Perform an Http DELETE request given a set of options
       * @param options Options to build the HTTP request
       */
      async delete(options) {
        return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
      }
    };
    CapacitorHttp3 = registerPlugin3("CapacitorHttp", {
      web: () => new CapacitorHttpPluginWeb3()
    });
    (function(SystemBarsStyle4) {
      SystemBarsStyle4["Dark"] = "DARK";
      SystemBarsStyle4["Light"] = "LIGHT";
      SystemBarsStyle4["Default"] = "DEFAULT";
    })(SystemBarsStyle3 || (SystemBarsStyle3 = {}));
    (function(SystemBarType4) {
      SystemBarType4["StatusBar"] = "StatusBar";
      SystemBarType4["NavigationBar"] = "NavigationBar";
    })(SystemBarType3 || (SystemBarType3 = {}));
    SystemBarsPluginWeb3 = class extends WebPlugin3 {
      async setStyle() {
        this.unavailable("not available for web");
      }
      async setAnimation() {
        this.unavailable("not available for web");
      }
      async show() {
        this.unavailable("not available for web");
      }
      async hide() {
        this.unavailable("not available for web");
      }
    };
    SystemBars3 = registerPlugin3("SystemBars", {
      web: () => new SystemBarsPluginWeb3()
    });
  }
});

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/conversion.js
function numbersToDataView(value) {
  return new DataView(Uint8Array.from(value).buffer);
}
function dataViewToNumbers(value) {
  return Array.from(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
}
function numberToUUID(value) {
  return `0000${value.toString(16).padStart(4, "0")}-0000-1000-8000-00805f9b34fb`;
}
function hexStringToDataView(hex2) {
  const bin = [];
  let i, c, isEmpty = 1, buffer = 0;
  for (i = 0; i < hex2.length; i++) {
    c = hex2.charCodeAt(i);
    if (c > 47 && c < 58 || c > 64 && c < 71 || c > 96 && c < 103) {
      buffer = buffer << 4 ^ (c > 64 ? c + 9 : c) & 15;
      if (isEmpty ^= 1) {
        bin.push(buffer & 255);
      }
    }
  }
  return numbersToDataView(bin);
}
function dataViewToHexString(value) {
  return dataViewToNumbers(value).map((n) => {
    let s = n.toString(16);
    if (s.length == 1) {
      s = "0" + s;
    }
    return s;
  }).join("");
}
function webUUIDToString(uuid) {
  if (typeof uuid === "string") {
    return uuid;
  } else if (typeof uuid === "number") {
    return numberToUUID(uuid);
  } else {
    throw new Error("Invalid UUID");
  }
}
function mapToObject(map) {
  const obj = {};
  if (!map) {
    return void 0;
  }
  map.forEach((value, key) => {
    obj[key.toString()] = value;
  });
  return obj;
}
function toUint8Array(value) {
  if (value === void 0) {
    return void 0;
  }
  if (typeof value === "string") {
    const dataView = hexStringToDataView(value);
    return new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
  }
  if (value instanceof DataView) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  return value;
}
function toHexString(value) {
  if (value === void 0) {
    return void 0;
  }
  if (value instanceof DataView) {
    return dataViewToHexString(value);
  }
  return dataViewToHexString(new DataView(value.buffer, value.byteOffset, value.byteLength));
}
function toArrayBufferDataView(value) {
  if (typeof SharedArrayBuffer !== "undefined" && value.buffer instanceof SharedArrayBuffer) {
    const uint8Array = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    const buffer = uint8Array.slice().buffer;
    return new DataView(buffer);
  }
  return value;
}
var init_conversion = __esm({
  "../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/conversion.js"() {
  }
});

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/timeout.js
async function runWithTimeout(promise, time2, exception) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(exception), time2);
    })
  ]).finally(() => clearTimeout(timer));
}
var init_timeout = __esm({
  "../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/timeout.js"() {
  }
});

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/web.js
var web_exports2 = {};
__export(web_exports2, {
  BluetoothLeWeb: () => BluetoothLeWeb
});
var BluetoothLeWeb;
var init_web2 = __esm({
  "../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/web.js"() {
    init_dist();
    init_conversion();
    init_timeout();
    BluetoothLeWeb = class extends WebPlugin3 {
      constructor() {
        super(...arguments);
        this.deviceMap = /* @__PURE__ */ new Map();
        this.discoveredDevices = /* @__PURE__ */ new Map();
        this.scan = null;
        this.DEFAULT_CONNECTION_TIMEOUT = 1e4;
        this.onAdvertisementReceivedCallback = this.onAdvertisementReceived.bind(this);
        this.onDisconnectedCallback = this.onDisconnected.bind(this);
        this.onCharacteristicValueChangedCallback = this.onCharacteristicValueChanged.bind(this);
      }
      async initialize() {
        if (typeof navigator === "undefined" || !navigator.bluetooth) {
          throw this.unavailable("Web Bluetooth API not available in this browser.");
        }
        const isAvailable = await navigator.bluetooth.getAvailability();
        if (!isAvailable) {
          throw this.unavailable("No Bluetooth radio available.");
        }
      }
      async isEnabled() {
        return { value: true };
      }
      async requestEnable() {
        throw this.unavailable("requestEnable is not available on web.");
      }
      async enable() {
        throw this.unavailable("enable is not available on web.");
      }
      async disable() {
        throw this.unavailable("disable is not available on web.");
      }
      async startEnabledNotifications() {
      }
      async stopEnabledNotifications() {
      }
      async isLocationEnabled() {
        throw this.unavailable("isLocationEnabled is not available on web.");
      }
      async openLocationSettings() {
        throw this.unavailable("openLocationSettings is not available on web.");
      }
      async openBluetoothSettings() {
        throw this.unavailable("openBluetoothSettings is not available on web.");
      }
      async openAppSettings() {
        throw this.unavailable("openAppSettings is not available on web.");
      }
      async setDisplayStrings() {
      }
      async requestDevice(options) {
        const filters = this.getFilters(options);
        const device = await navigator.bluetooth.requestDevice({
          filters: filters.length ? filters : void 0,
          optionalServices: options === null || options === void 0 ? void 0 : options.optionalServices,
          acceptAllDevices: filters.length === 0
        });
        this.deviceMap.set(device.id, device);
        const bleDevice = this.getBleDevice(device);
        return bleDevice;
      }
      async requestLEScan(options) {
        this.requestBleDeviceOptions = options;
        const filters = this.getFilters(options);
        await this.stopLEScan();
        this.discoveredDevices = /* @__PURE__ */ new Map();
        navigator.bluetooth.removeEventListener("advertisementreceived", this.onAdvertisementReceivedCallback);
        navigator.bluetooth.addEventListener("advertisementreceived", this.onAdvertisementReceivedCallback);
        this.scan = await navigator.bluetooth.requestLEScan({
          filters: filters.length ? filters : void 0,
          acceptAllAdvertisements: filters.length === 0,
          keepRepeatedDevices: options === null || options === void 0 ? void 0 : options.allowDuplicates
        });
      }
      onAdvertisementReceived(event) {
        var _a, _b, _c;
        const deviceId = event.device.id;
        this.deviceMap.set(deviceId, event.device);
        const isNew = !this.discoveredDevices.has(deviceId);
        if (((_a = this.requestBleDeviceOptions) === null || _a === void 0 ? void 0 : _a.serviceData) && !this.matchesServiceDataFilter(event)) {
          return;
        }
        if (isNew || ((_b = this.requestBleDeviceOptions) === null || _b === void 0 ? void 0 : _b.allowDuplicates)) {
          this.discoveredDevices.set(deviceId, true);
          const device = this.getBleDevice(event.device);
          const result = {
            device,
            localName: device.name,
            rssi: event.rssi,
            txPower: event.txPower,
            manufacturerData: mapToObject(event.manufacturerData),
            serviceData: mapToObject(event.serviceData),
            uuids: (_c = event.uuids) === null || _c === void 0 ? void 0 : _c.map(webUUIDToString)
          };
          this.notifyListeners("onScanResult", result);
        }
      }
      async stopLEScan() {
        var _a;
        if ((_a = this.scan) === null || _a === void 0 ? void 0 : _a.active) {
          this.scan.stop();
        }
        this.scan = null;
      }
      async getDevices(options) {
        const devices = await navigator.bluetooth.getDevices();
        const bleDevices = devices.filter((device) => options.deviceIds.includes(device.id)).map((device) => {
          this.deviceMap.set(device.id, device);
          const bleDevice = this.getBleDevice(device);
          return bleDevice;
        });
        return { devices: bleDevices };
      }
      async getConnectedDevices(_options) {
        const devices = await navigator.bluetooth.getDevices();
        const bleDevices = devices.filter((device) => {
          var _a;
          return (_a = device.gatt) === null || _a === void 0 ? void 0 : _a.connected;
        }).map((device) => {
          this.deviceMap.set(device.id, device);
          const bleDevice = this.getBleDevice(device);
          return bleDevice;
        });
        return { devices: bleDevices };
      }
      async getBondedDevices() {
        return {};
      }
      async connect(options) {
        var _a, _b;
        const device = this.getDeviceFromMap(options.deviceId);
        device.removeEventListener("gattserverdisconnected", this.onDisconnectedCallback);
        device.addEventListener("gattserverdisconnected", this.onDisconnectedCallback);
        const timeoutError = /* @__PURE__ */ Symbol();
        if (device.gatt === void 0) {
          throw new Error("No gatt server available.");
        }
        try {
          const timeout = (_a = options.timeout) !== null && _a !== void 0 ? _a : this.DEFAULT_CONNECTION_TIMEOUT;
          await runWithTimeout(device.gatt.connect(), timeout, timeoutError);
        } catch (error) {
          await ((_b = device.gatt) === null || _b === void 0 ? void 0 : _b.disconnect());
          if (error === timeoutError) {
            throw new Error("Connection timeout");
          } else {
            throw error;
          }
        }
      }
      onDisconnected(event) {
        const deviceId = event.target.id;
        const key = `disconnected|${deviceId}`;
        this.notifyListeners(key, null);
      }
      async createBond(_options) {
        throw this.unavailable("createBond is not available on web.");
      }
      async isBonded(_options) {
        throw this.unavailable("isBonded is not available on web.");
      }
      async disconnect(options) {
        var _a;
        (_a = this.getDeviceFromMap(options.deviceId).gatt) === null || _a === void 0 ? void 0 : _a.disconnect();
      }
      async getServices(options) {
        var _a, _b;
        const services = (_b = await ((_a = this.getDeviceFromMap(options.deviceId).gatt) === null || _a === void 0 ? void 0 : _a.getPrimaryServices())) !== null && _b !== void 0 ? _b : [];
        const bleServices = [];
        for (const service of services) {
          const characteristics = await service.getCharacteristics();
          const bleCharacteristics = [];
          for (const characteristic of characteristics) {
            bleCharacteristics.push({
              uuid: characteristic.uuid,
              properties: this.getProperties(characteristic),
              descriptors: await this.getDescriptors(characteristic)
            });
          }
          bleServices.push({ uuid: service.uuid, characteristics: bleCharacteristics });
        }
        return { services: bleServices };
      }
      async getDescriptors(characteristic) {
        try {
          const descriptors = await characteristic.getDescriptors();
          return descriptors.map((descriptor) => ({
            uuid: descriptor.uuid
          }));
        } catch (_a) {
          return [];
        }
      }
      getProperties(characteristic) {
        return {
          broadcast: characteristic.properties.broadcast,
          read: characteristic.properties.read,
          writeWithoutResponse: characteristic.properties.writeWithoutResponse,
          write: characteristic.properties.write,
          notify: characteristic.properties.notify,
          indicate: characteristic.properties.indicate,
          authenticatedSignedWrites: characteristic.properties.authenticatedSignedWrites,
          reliableWrite: characteristic.properties.reliableWrite,
          writableAuxiliaries: characteristic.properties.writableAuxiliaries
        };
      }
      async getCharacteristic(options) {
        var _a;
        const service = await ((_a = this.getDeviceFromMap(options.deviceId).gatt) === null || _a === void 0 ? void 0 : _a.getPrimaryService(options === null || options === void 0 ? void 0 : options.service));
        return service === null || service === void 0 ? void 0 : service.getCharacteristic(options === null || options === void 0 ? void 0 : options.characteristic);
      }
      async getDescriptor(options) {
        const characteristic = await this.getCharacteristic(options);
        return characteristic === null || characteristic === void 0 ? void 0 : characteristic.getDescriptor(options === null || options === void 0 ? void 0 : options.descriptor);
      }
      async discoverServices(_options) {
        throw this.unavailable("discoverServices is not available on web.");
      }
      async getMtu(_options) {
        throw this.unavailable("getMtu is not available on web.");
      }
      async requestConnectionPriority(_options) {
        throw this.unavailable("requestConnectionPriority is not available on web.");
      }
      async readRssi(_options) {
        throw this.unavailable("readRssi is not available on web.");
      }
      async read(options) {
        const characteristic = await this.getCharacteristic(options);
        const value = await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.readValue());
        return { value };
      }
      async write(options) {
        const characteristic = await this.getCharacteristic(options);
        let dataView;
        if (typeof options.value === "string") {
          dataView = hexStringToDataView(options.value);
        } else {
          dataView = options.value;
        }
        await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.writeValueWithResponse(toArrayBufferDataView(dataView)));
      }
      async writeWithoutResponse(options) {
        const characteristic = await this.getCharacteristic(options);
        let dataView;
        if (typeof options.value === "string") {
          dataView = hexStringToDataView(options.value);
        } else {
          dataView = options.value;
        }
        await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.writeValueWithoutResponse(toArrayBufferDataView(dataView)));
      }
      async readDescriptor(options) {
        const descriptor = await this.getDescriptor(options);
        const value = await (descriptor === null || descriptor === void 0 ? void 0 : descriptor.readValue());
        return { value };
      }
      async writeDescriptor(options) {
        const descriptor = await this.getDescriptor(options);
        let dataView;
        if (typeof options.value === "string") {
          dataView = hexStringToDataView(options.value);
        } else {
          dataView = options.value;
        }
        await (descriptor === null || descriptor === void 0 ? void 0 : descriptor.writeValue(toArrayBufferDataView(dataView)));
      }
      async startNotifications(options) {
        const characteristic = await this.getCharacteristic(options);
        characteristic === null || characteristic === void 0 ? void 0 : characteristic.removeEventListener("characteristicvaluechanged", this.onCharacteristicValueChangedCallback);
        characteristic === null || characteristic === void 0 ? void 0 : characteristic.addEventListener("characteristicvaluechanged", this.onCharacteristicValueChangedCallback);
        await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.startNotifications());
      }
      onCharacteristicValueChanged(event) {
        var _a, _b;
        const characteristic = event.target;
        const key = `notification|${(_a = characteristic.service) === null || _a === void 0 ? void 0 : _a.device.id}|${(_b = characteristic.service) === null || _b === void 0 ? void 0 : _b.uuid}|${characteristic.uuid}`;
        this.notifyListeners(key, {
          value: characteristic.value
        });
      }
      async stopNotifications(options) {
        const characteristic = await this.getCharacteristic(options);
        await (characteristic === null || characteristic === void 0 ? void 0 : characteristic.stopNotifications());
      }
      getFilters(options) {
        var _a, _b;
        const filters = [];
        for (const service of (_a = options === null || options === void 0 ? void 0 : options.services) !== null && _a !== void 0 ? _a : []) {
          filters.push({
            services: [service],
            name: options === null || options === void 0 ? void 0 : options.name,
            namePrefix: options === null || options === void 0 ? void 0 : options.namePrefix
          });
        }
        if (((options === null || options === void 0 ? void 0 : options.name) || (options === null || options === void 0 ? void 0 : options.namePrefix)) && filters.length === 0) {
          filters.push({
            name: options.name,
            namePrefix: options.namePrefix
          });
        }
        for (const manufacturerData of (_b = options === null || options === void 0 ? void 0 : options.manufacturerData) !== null && _b !== void 0 ? _b : []) {
          filters.push({
            manufacturerData: [manufacturerData]
          });
        }
        return filters;
      }
      matchesServiceDataFilter(event) {
        var _a;
        const filters = (_a = this.requestBleDeviceOptions) === null || _a === void 0 ? void 0 : _a.serviceData;
        if (!filters || filters.length === 0) {
          return true;
        }
        if (!event.serviceData) {
          return false;
        }
        for (const filter of filters) {
          const serviceData = event.serviceData.get(filter.serviceUuid);
          if (!serviceData) {
            continue;
          }
          if (!filter.dataPrefix) {
            return true;
          }
          const data = new Uint8Array(serviceData.buffer);
          const prefixView = filter.dataPrefix;
          if (data.length < prefixView.byteLength) {
            continue;
          }
          if (filter.mask) {
            const maskView = filter.mask;
            let matches = true;
            for (let i = 0; i < prefixView.byteLength; i++) {
              if ((data[i] & maskView.getUint8(i)) !== (prefixView.getUint8(i) & maskView.getUint8(i))) {
                matches = false;
                break;
              }
            }
            if (matches) {
              return true;
            }
          } else {
            let matches = true;
            for (let i = 0; i < prefixView.byteLength; i++) {
              if (data[i] !== prefixView.getUint8(i)) {
                matches = false;
                break;
              }
            }
            if (matches) {
              return true;
            }
          }
        }
        return false;
      }
      getDeviceFromMap(deviceId) {
        const device = this.deviceMap.get(deviceId);
        if (device === void 0) {
          throw new Error('Device not found. Call "requestDevice", "requestLEScan" or "getDevices" first.');
        }
        return device;
      }
      getBleDevice(device) {
        var _a;
        const bleDevice = {
          deviceId: device.id,
          // use undefined instead of null if name is not available
          name: (_a = device.name) !== null && _a !== void 0 ? _a : void 0
        };
        return bleDevice;
      }
    };
  }
});

// node_modules/@capacitor/core/dist/index.js
var ExceptionCode;
(function(ExceptionCode4) {
  ExceptionCode4["Unimplemented"] = "UNIMPLEMENTED";
  ExceptionCode4["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
var CapacitorException = class extends Error {
  constructor(message, code, data) {
    super(message);
    this.message = message;
    this.code = code;
    this.data = data;
  }
};
var getPlatformId = (win) => {
  var _a, _b;
  if (win === null || win === void 0 ? void 0 : win.androidBridge) {
    return "android";
  } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
    return "ios";
  } else {
    return "web";
  }
};
var createCapacitor = (win) => {
  const capCustomPlatform = win.CapacitorCustomPlatform || null;
  const cap = win.Capacitor || {};
  const Plugins = cap.Plugins = cap.Plugins || {};
  const getPlatform = () => {
    return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
  };
  const isNativePlatform = () => getPlatform() !== "web";
  const isPluginAvailable = (pluginName) => {
    const plugin = registeredPlugins.get(pluginName);
    if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
      return true;
    }
    if (getPluginHeader(pluginName)) {
      return true;
    }
    return false;
  };
  const getPluginHeader = (pluginName) => {
    var _a;
    return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
  };
  const handleError = (err) => win.console.error(err);
  const registeredPlugins = /* @__PURE__ */ new Map();
  const registerPlugin4 = (pluginName, jsImplementations = {}) => {
    const registeredPlugin = registeredPlugins.get(pluginName);
    if (registeredPlugin) {
      console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
      return registeredPlugin.proxy;
    }
    const platform = getPlatform();
    const pluginHeader = getPluginHeader(pluginName);
    let jsImplementation;
    const loadPluginImplementation = async () => {
      if (!jsImplementation && platform in jsImplementations) {
        jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
      } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
        jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
      }
      return jsImplementation;
    };
    const createPluginMethod = (impl, prop) => {
      var _a, _b;
      if (pluginHeader) {
        const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
        if (methodHeader) {
          if (methodHeader.rtype === "promise") {
            return (options) => cap.nativePromise(pluginName, prop.toString(), options);
          } else {
            return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
          }
        } else if (impl) {
          return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
        }
      } else if (impl) {
        return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
      } else {
        throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
      }
    };
    const createPluginMethodWrapper = (prop) => {
      let remove;
      const wrapper = (...args) => {
        const p = loadPluginImplementation().then((impl) => {
          const fn = createPluginMethod(impl, prop);
          if (fn) {
            const p2 = fn(...args);
            remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
            return p2;
          } else {
            throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
          }
        });
        if (prop === "addListener") {
          p.remove = async () => remove();
        }
        return p;
      };
      wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
      Object.defineProperty(wrapper, "name", {
        value: prop,
        writable: false,
        configurable: false
      });
      return wrapper;
    };
    const addListener = createPluginMethodWrapper("addListener");
    const removeListener = createPluginMethodWrapper("removeListener");
    const addListenerNative = (eventName, callback) => {
      const call = addListener({ eventName }, callback);
      const remove = async () => {
        const callbackId = await call;
        removeListener({
          eventName,
          callbackId
        }, callback);
      };
      const p = new Promise((resolve) => call.then(() => resolve({ remove })));
      p.remove = async () => {
        console.warn(`Using addListener() without 'await' is deprecated.`);
        await remove();
      };
      return p;
    };
    const proxy = new Proxy({}, {
      get(_, prop) {
        switch (prop) {
          // https://github.com/facebook/react/issues/20030
          case "$$typeof":
            return void 0;
          case "toJSON":
            return () => ({});
          case "addListener":
            return pluginHeader ? addListenerNative : addListener;
          case "removeListener":
            return removeListener;
          default:
            return createPluginMethodWrapper(prop);
        }
      }
    });
    Plugins[pluginName] = proxy;
    registeredPlugins.set(pluginName, {
      name: pluginName,
      proxy,
      platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
    });
    return proxy;
  };
  if (!cap.convertFileSrc) {
    cap.convertFileSrc = (filePath) => filePath;
  }
  cap.getPlatform = getPlatform;
  cap.handleError = handleError;
  cap.isNativePlatform = isNativePlatform;
  cap.isPluginAvailable = isPluginAvailable;
  cap.registerPlugin = registerPlugin4;
  cap.Exception = CapacitorException;
  cap.DEBUG = !!cap.DEBUG;
  cap.isLoggingEnabled = !!cap.isLoggingEnabled;
  return cap;
};
var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
var Capacitor = /* @__PURE__ */ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
var registerPlugin = Capacitor.registerPlugin;
var WebPlugin = class {
  constructor() {
    this.listeners = {};
    this.retainedEventArguments = {};
    this.windowListeners = {};
  }
  addListener(eventName, listenerFunc) {
    let firstListener = false;
    const listeners = this.listeners[eventName];
    if (!listeners) {
      this.listeners[eventName] = [];
      firstListener = true;
    }
    this.listeners[eventName].push(listenerFunc);
    const windowListener = this.windowListeners[eventName];
    if (windowListener && !windowListener.registered) {
      this.addWindowListener(windowListener);
    }
    if (firstListener) {
      this.sendRetainedArgumentsForEvent(eventName);
    }
    const remove = async () => this.removeListener(eventName, listenerFunc);
    const p = Promise.resolve({ remove });
    return p;
  }
  async removeAllListeners() {
    this.listeners = {};
    for (const listener in this.windowListeners) {
      this.removeWindowListener(this.windowListeners[listener]);
    }
    this.windowListeners = {};
  }
  notifyListeners(eventName, data, retainUntilConsumed) {
    const listeners = this.listeners[eventName];
    if (!listeners) {
      if (retainUntilConsumed) {
        let args = this.retainedEventArguments[eventName];
        if (!args) {
          args = [];
        }
        args.push(data);
        this.retainedEventArguments[eventName] = args;
      }
      return;
    }
    listeners.forEach((listener) => listener(data));
  }
  hasListeners(eventName) {
    var _a;
    return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
  }
  registerWindowListener(windowEventName, pluginEventName) {
    this.windowListeners[pluginEventName] = {
      registered: false,
      windowEventName,
      pluginEventName,
      handler: (event) => {
        this.notifyListeners(pluginEventName, event);
      }
    };
  }
  unimplemented(msg = "not implemented") {
    return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
  }
  unavailable(msg = "not available") {
    return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
  }
  async removeListener(eventName, listenerFunc) {
    const listeners = this.listeners[eventName];
    if (!listeners) {
      return;
    }
    const index = listeners.indexOf(listenerFunc);
    if (index !== -1) {
      this.listeners[eventName].splice(index, 1);
    }
    if (!this.listeners[eventName].length) {
      this.removeWindowListener(this.windowListeners[eventName]);
    }
  }
  addWindowListener(handle) {
    window.addEventListener(handle.windowEventName, handle.handler);
    handle.registered = true;
  }
  removeWindowListener(handle) {
    if (!handle) {
      return;
    }
    window.removeEventListener(handle.windowEventName, handle.handler);
    handle.registered = false;
  }
  sendRetainedArgumentsForEvent(eventName) {
    const args = this.retainedEventArguments[eventName];
    if (!args) {
      return;
    }
    delete this.retainedEventArguments[eventName];
    args.forEach((arg) => {
      this.notifyListeners(eventName, arg);
    });
  }
};
var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
var CapacitorCookiesPluginWeb = class extends WebPlugin {
  async getCookies() {
    const cookies = document.cookie;
    const cookieMap = {};
    cookies.split(";").forEach((cookie) => {
      if (cookie.length <= 0)
        return;
      let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
      key = decode(key).trim();
      value = decode(value).trim();
      cookieMap[key] = value;
    });
    return cookieMap;
  }
  async setCookie(options) {
    try {
      const encodedKey = encode(options.key);
      const encodedValue = encode(options.value);
      const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
      const path = (options.path || "/").replace("path=", "");
      const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
      document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async deleteCookie(options) {
    try {
      document.cookie = `${options.key}=; Max-Age=0`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearCookies() {
    try {
      const cookies = document.cookie.split(";") || [];
      for (const cookie of cookies) {
        document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
      }
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearAllCookies() {
    try {
      await this.clearCookies();
    } catch (error) {
      return Promise.reject(error);
    }
  }
};
var CapacitorCookies = registerPlugin("CapacitorCookies", {
  web: () => new CapacitorCookiesPluginWeb()
});
var readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    const base64String = reader.result;
    resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
  };
  reader.onerror = (error) => reject(error);
  reader.readAsDataURL(blob);
});
var normalizeHttpHeaders = (headers = {}) => {
  const originalKeys = Object.keys(headers);
  const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
  const normalized = loweredKeys.reduce((acc, key, index) => {
    acc[key] = headers[originalKeys[index]];
    return acc;
  }, {});
  return normalized;
};
var buildUrlParams = (params, shouldEncode = true) => {
  if (!params)
    return null;
  const output = Object.entries(params).reduce((accumulator, entry) => {
    const [key, value] = entry;
    let encodedValue;
    let item;
    if (Array.isArray(value)) {
      item = "";
      value.forEach((str) => {
        encodedValue = shouldEncode ? encodeURIComponent(str) : str;
        item += `${key}=${encodedValue}&`;
      });
      item.slice(0, -1);
    } else {
      encodedValue = shouldEncode ? encodeURIComponent(value) : value;
      item = `${key}=${encodedValue}`;
    }
    return `${accumulator}&${item}`;
  }, "");
  return output.substr(1);
};
var buildRequestInit = (options, extra = {}) => {
  const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
  const headers = normalizeHttpHeaders(options.headers);
  const type = headers["content-type"] || "";
  if (typeof options.data === "string") {
    output.body = options.data;
  } else if (type.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(options.data || {})) {
      params.set(key, value);
    }
    output.body = params.toString();
  } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
    const form = new FormData();
    if (options.data instanceof FormData) {
      options.data.forEach((value, key) => {
        form.append(key, value);
      });
    } else {
      for (const key of Object.keys(options.data)) {
        form.append(key, options.data[key]);
      }
    }
    output.body = form;
    const headers2 = new Headers(output.headers);
    headers2.delete("content-type");
    output.headers = headers2;
  } else if (type.includes("application/json") || typeof options.data === "object") {
    output.body = JSON.stringify(options.data);
  }
  return output;
};
var CapacitorHttpPluginWeb = class extends WebPlugin {
  /**
   * Perform an Http request given a set of options
   * @param options Options to build the HTTP request
   */
  async request(options) {
    const requestInit = buildRequestInit(options, options.webFetchExtra);
    const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
    const url = urlParams ? `${options.url}?${urlParams}` : options.url;
    const response = await fetch(url, requestInit);
    const contentType = response.headers.get("content-type") || "";
    let { responseType = "text" } = response.ok ? options : {};
    if (contentType.includes("application/json")) {
      responseType = "json";
    }
    let data;
    let blob;
    switch (responseType) {
      case "arraybuffer":
      case "blob":
        blob = await response.blob();
        data = await readBlobAsBase64(blob);
        break;
      case "json":
        data = await response.json();
        break;
      case "document":
      case "text":
      default:
        data = await response.text();
    }
    const headers = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    return {
      data,
      headers,
      status: response.status,
      url: response.url
    };
  }
  /**
   * Perform an Http GET request given a set of options
   * @param options Options to build the HTTP request
   */
  async get(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
  }
  /**
   * Perform an Http POST request given a set of options
   * @param options Options to build the HTTP request
   */
  async post(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
  }
  /**
   * Perform an Http PUT request given a set of options
   * @param options Options to build the HTTP request
   */
  async put(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
  }
  /**
   * Perform an Http PATCH request given a set of options
   * @param options Options to build the HTTP request
   */
  async patch(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
  }
  /**
   * Perform an Http DELETE request given a set of options
   * @param options Options to build the HTTP request
   */
  async delete(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
  }
};
var CapacitorHttp = registerPlugin("CapacitorHttp", {
  web: () => new CapacitorHttpPluginWeb()
});
var SystemBarsStyle;
(function(SystemBarsStyle4) {
  SystemBarsStyle4["Dark"] = "DARK";
  SystemBarsStyle4["Light"] = "LIGHT";
  SystemBarsStyle4["Default"] = "DEFAULT";
})(SystemBarsStyle || (SystemBarsStyle = {}));
var SystemBarType;
(function(SystemBarType4) {
  SystemBarType4["StatusBar"] = "StatusBar";
  SystemBarType4["NavigationBar"] = "NavigationBar";
})(SystemBarType || (SystemBarType = {}));
var SystemBarsPluginWeb = class extends WebPlugin {
  async setStyle() {
    this.unavailable("not available for web");
  }
  async setAnimation() {
    this.unavailable("not available for web");
  }
  async show() {
    this.unavailable("not available for web");
  }
  async hide() {
    this.unavailable("not available for web");
  }
};
var SystemBars = registerPlugin("SystemBars", {
  web: () => new SystemBarsPluginWeb()
});

// ../../health-codec/dist/local/health/index.js
var catalog = {
  heartRate: { unit: "bpm", healthkit: "HKQuantityTypeIdentifierHeartRate", healthConnect: "HeartRateRecord" },
  restingHeartRate: { unit: "bpm", healthkit: "HKQuantityTypeIdentifierRestingHeartRate", healthConnect: "RestingHeartRateRecord" },
  steps: { unit: "count", healthkit: "HKQuantityTypeIdentifierStepCount", healthConnect: "StepsRecord" },
  activeEnergy: { unit: "kcal", healthkit: "HKQuantityTypeIdentifierActiveEnergyBurned", healthConnect: "ActiveCaloriesBurnedRecord" },
  bodyMass: { unit: "kg", healthkit: "HKQuantityTypeIdentifierBodyMass", healthConnect: "WeightRecord" },
  sleep: { unit: "stage", healthkit: "HKCategoryTypeIdentifierSleepAnalysis", healthConnect: "SleepSessionRecord" },
  bloodOxygen: { unit: "%", healthkit: "HKQuantityTypeIdentifierOxygenSaturation", healthConnect: "OxygenSaturationRecord" },
  respiratoryRate: { unit: "breaths/min", healthkit: "HKQuantityTypeIdentifierRespiratoryRate", healthConnect: "RespiratoryRateRecord" },
  hrvSdnn: { unit: "ms", healthkit: "HKQuantityTypeIdentifierHeartRateVariabilitySDNN", healthConnect: null },
  hrvRmssd: { unit: "ms", healthkit: null, healthConnect: "HeartRateVariabilityRmssdRecord" },
  totalEnergy: { unit: "kcal", healthkit: null, healthConnect: "TotalCaloriesBurnedRecord" },
  basalEnergy: { unit: "kcal", healthkit: "HKQuantityTypeIdentifierBasalEnergyBurned", healthConnect: null },
  basalMetabolicRate: { unit: "W", healthkit: null, healthConnect: "BasalMetabolicRateRecord" },
  height: { unit: "m", healthkit: "HKQuantityTypeIdentifierHeight", healthConnect: "HeightRecord" },
  bodyFat: { unit: "%", healthkit: "HKQuantityTypeIdentifierBodyFatPercentage", healthConnect: "BodyFatRecord" },
  leanBodyMass: { unit: "kg", healthkit: "HKQuantityTypeIdentifierLeanBodyMass", healthConnect: "LeanBodyMassRecord" },
  boneMass: { unit: "kg", healthkit: null, healthConnect: "BoneMassRecord" },
  bodyWaterMass: { unit: "kg", healthkit: null, healthConnect: "BodyWaterMassRecord" },
  bodyTemperature: { unit: "degC", healthkit: "HKQuantityTypeIdentifierBodyTemperature", healthConnect: "BodyTemperatureRecord" },
  basalBodyTemperature: { unit: "degC", healthkit: "HKQuantityTypeIdentifierBasalBodyTemperature", healthConnect: "BasalBodyTemperatureRecord" },
  skinTemperature: { unit: "degC", healthkit: null, healthConnect: "SkinTemperatureRecord" },
  bloodGlucose: { unit: "mg/dL", healthkit: "HKQuantityTypeIdentifierBloodGlucose", healthConnect: "BloodGlucoseRecord" },
  hydration: { unit: "L", healthkit: "HKQuantityTypeIdentifierDietaryWater", healthConnect: "HydrationRecord" },
  distance: { unit: "m", healthkit: "HKQuantityTypeIdentifierDistanceWalkingRunning", healthConnect: "DistanceRecord" },
  cyclingDistance: { unit: "m", healthkit: "HKQuantityTypeIdentifierDistanceCycling", healthConnect: null },
  swimmingDistance: { unit: "m", healthkit: "HKQuantityTypeIdentifierDistanceSwimming", healthConnect: null },
  elevationGained: { unit: "m", healthkit: null, healthConnect: "ElevationGainedRecord" },
  floorsClimbed: { unit: "count", healthkit: "HKQuantityTypeIdentifierFlightsClimbed", healthConnect: "FloorsClimbedRecord" },
  vo2Max: { unit: "mL/kg/min", healthkit: "HKQuantityTypeIdentifierVO2Max", healthConnect: "Vo2MaxRecord" },
  power: { unit: "W", healthkit: "HKQuantityTypeIdentifierCyclingPower", healthConnect: "PowerRecord" },
  speed: { unit: "m/s", healthkit: "HKQuantityTypeIdentifierWalkingSpeed", healthConnect: "SpeedRecord" },
  stepsCadence: { unit: "1/min", healthkit: null, healthConnect: "StepsCadenceRecord" },
  cyclingCadence: { unit: "1/min", healthkit: null, healthConnect: "CyclingPedalingCadenceRecord" },
  wheelchairPushes: { unit: "count", healthkit: "HKQuantityTypeIdentifierPushCount", healthConnect: "WheelchairPushesRecord" },
  nutrition: { unit: "nutrients", healthkit: "HKCorrelationTypeIdentifierFood", healthConnect: "NutritionRecord" },
  bloodPressure: { unit: "mmHg", healthkit: "HKCorrelationTypeIdentifierBloodPressure", healthConnect: "BloodPressureRecord" },
  exercise: { unit: "session", healthkit: "HKWorkoutTypeIdentifier", healthConnect: "ExerciseSessionRecord" }
};
for (const definition of Object.values(catalog)) Object.freeze(definition);
var dietaryIdentifiers = { energy: "DietaryEnergyConsumed", biotin: "DietaryBiotin", caffeine: "DietaryCaffeine", calcium: "DietaryCalcium", chloride: "DietaryChloride", cholesterol: "DietaryCholesterol", chromium: "DietaryChromium", copper: "DietaryCopper", dietaryFiber: "DietaryFiber", folate: "DietaryFolate", iodine: "DietaryIodine", iron: "DietaryIron", magnesium: "DietaryMagnesium", manganese: "DietaryManganese", molybdenum: "DietaryMolybdenum", monounsaturatedFat: "DietaryFatMonounsaturated", niacin: "DietaryNiacin", pantothenicAcid: "DietaryPantothenicAcid", phosphorus: "DietaryPhosphorus", polyunsaturatedFat: "DietaryFatPolyunsaturated", potassium: "DietaryPotassium", protein: "DietaryProtein", riboflavin: "DietaryRiboflavin", saturatedFat: "DietaryFatSaturated", selenium: "DietarySelenium", sodium: "DietarySodium", sugar: "DietarySugar", thiamin: "DietaryThiamin", totalCarbohydrate: "DietaryCarbohydrates", totalFat: "DietaryFatTotal", vitaminA: "DietaryVitaminA", vitaminB12: "DietaryVitaminB12", vitaminB6: "DietaryVitaminB6", vitaminC: "DietaryVitaminC", vitaminD: "DietaryVitaminD", vitaminE: "DietaryVitaminE", vitaminK: "DietaryVitaminK", zinc: "DietaryZinc" };
var nutritionUnits = Object.freeze(Object.fromEntries("energy energyFromFat biotin caffeine calcium chloride cholesterol chromium copper dietaryFiber folate folicAcid iodine iron magnesium manganese molybdenum monounsaturatedFat niacin pantothenicAcid phosphorus polyunsaturatedFat potassium protein riboflavin saturatedFat selenium sodium sugar thiamin totalCarbohydrate totalFat transFat unsaturatedFat vitaminA vitaminB12 vitaminB6 vitaminC vitaminD vitaminE vitaminK zinc".split(" ").map((key) => [key, key === "energy" || key === "energyFromFat" ? "kcal" : "g"])));
var dietaryCatalog = Object.fromEntries(Object.keys(nutritionUnits).map((key) => [key === "dietaryFiber" ? key : `dietary${key[0].toUpperCase()}${key.slice(1)}`, Object.freeze({ unit: nutritionUnits[key], healthkit: dietaryIdentifiers[key] ? `HKQuantityTypeIdentifier${dietaryIdentifiers[key]}` : null, healthConnect: null })]));
var healthMetrics = Object.freeze({ ...catalog, ...dietaryCatalog });
function supportedHealthMetrics(provider2) {
  return Object.keys(healthMetrics).filter((key) => Boolean(healthMetrics[key][provider2 === "healthkit" ? "healthkit" : "healthConnect"]));
}
function checkMetric(metric, provider2) {
  if (!Object.hasOwn(healthMetrics, metric) || !supportedHealthMetrics(provider2).includes(metric)) throw new TypeError(`Unsupported ${provider2} metric: ${metric}`);
}
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}
function finite(value, name) {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
  return value;
}
function integer(value, low, high, name) {
  if (!Number.isSafeInteger(value) || value < low || value > high) throw new RangeError(`${name} must be an integer in ${low}..${high}`);
  return value;
}
function canonicalHealthOriginIds(input) {
  if (input === void 0) return Object.freeze([]);
  if (!Array.isArray(input) || input.length < 1 || input.length > 32 || input.some((id) => typeof id !== "string" || !id.length || id.length > 1024 || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id))) throw new TypeError("Invalid health origin app IDs");
  return Object.freeze([...new Set(input)].sort());
}
function sameHealthOriginIds(actual, expected) {
  return Array.isArray(actual) && actual.length === expected.length && actual.every((id, i) => id === expected[i]);
}
var NativeHealthBusyError = class extends Error {
  constructor() {
    super("Native health request capacity reached; await outstanding work");
    this.name = "NativeHealthBusyError";
  }
};
var HealthCursorResetRequired = class extends Error {
  constructor(provider2, metric) {
    super(`${provider2} cursor requires an explicit history reconciliation`);
    this.provider = provider2;
    this.metric = metric;
    this.name = "HealthCursorResetRequired";
  }
  provider;
  metric;
};
var text = (value, name, max = 1024) => {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new TypeError(`Invalid ${name}`);
  return value;
};
var time = (value) => {
  finite(value, "timestamp");
  if (Math.abs(value) > 864e13) throw new RangeError("Timestamp outside JavaScript Date range");
  return value;
};
var requestSequence = 0;
function createClient(provider2, options) {
  const originAppIds = canonicalHealthOriginIds(options.originAppIds), originSet = new Set(originAppIds);
  const source = createSource({ targetUserId: options.targetUserId, connectionId: options.connectionId, deviceId: options.deviceId, transport: provider2 });
  const bridge2 = options.bridge, maxConcurrent = integer(options.maxConcurrent ?? 2, 1, 8, "maxConcurrent");
  const timeoutMs = integer(options.timeoutMs ?? 3e4, 1, 3e5, "timeoutMs"), permissionTimeoutMs = integer(options.permissionTimeoutMs ?? 12e4, 1, 3e5, "permissionTimeoutMs");
  const maxRecords = integer(options.maxRecordsPerResponse ?? 1e3, 1, 1e4, "maxRecordsPerResponse"), maxPoints = integer(options.maxPointsPerResponse ?? 5e4, 1, 1e6, "maxPointsPerResponse");
  const active = /* @__PURE__ */ new Map();
  let closed = false, originCapabilityConfirmed = false;
  const assertProvider = (result) => {
    if (result?.provider !== provider2) throw new Error("Native health provider mismatch");
  };
  const abortError = () => new DOMException("Native health request cancelled", "AbortError");
  async function call(method, payload, signal, deadline = timeoutMs) {
    if (closed) throw new Error("Health store is closed");
    if (signal?.aborted) throw abortError();
    if (active.size >= maxConcurrent) throw new NativeHealthBusyError();
    const requestId = globalThis.crypto?.randomUUID?.() ?? `health-${Date.now()}-${++requestSequence}-${Math.random().toString(36).slice(2)}`;
    const request = { provider: provider2, requestId };
    return new Promise((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", aborted);
      };
      const cancel = (error) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(error);
        void Promise.resolve().then(() => bridge2.cancel(request)).then(() => active.delete(requestId), () => {
        });
      };
      const aborted = () => cancel(abortError());
      const timer = setTimeout(() => cancel(new Error("Native health request timed out")), deadline);
      active.set(requestId, aborted);
      signal?.addEventListener("abort", aborted, { once: true });
      if (signal?.aborted) {
        aborted();
        return;
      }
      const finish = (error, value) => {
        active.delete(requestId);
        if (settled) return;
        settled = true;
        cleanup();
        if (error) reject(error);
        else resolve(value);
      };
      try {
        Promise.resolve(bridge2[method]({ ...payload, ...request })).then((value) => finish(void 0, value), (error) => finish(error));
      } catch (error) {
        finish(error);
      }
    });
  }
  const metrics = (requested) => {
    integer(requested.length, 1, 128, "metric count");
    const result = [...new Set(requested)];
    result.forEach((m) => checkMetric(m, provider2));
    return result;
  };
  const hasOriginCapability = (f) => !!f && f.version === 1 && f.appIds === true && f.history === true && f.changes === true;
  async function ensureOriginFiltering(signal) {
    if (!originAppIds.length || originCapabilityConfirmed) return;
    const result = await call("availability", {}, signal);
    assertProvider(result);
    if (result.availability !== "available" || !hasOriginCapability(result.originFiltering)) throw new Error("Native bridge cannot confirm source-app filtering; update the bridge before reading");
    originCapabilityConfirmed = true;
  }
  function validatePermissions(result, requested) {
    assertProvider(result);
    const access = {};
    for (const metric of requested) {
      const status = result.readAccess?.[metric];
      if (provider2 === "healthkit" ? status !== "unknown" : status !== "granted" && status !== "not-granted") throw new Error("Native bridge returned invalid read authorization semantics");
      access[metric] = status;
    }
    return { provider: provider2, readAccess: access, ...result.promptCompleted === void 0 ? {} : { promptCompleted: result.promptCompleted === true } };
  }
  function scopedCursor(cursor, metric, kind, from, to) {
    if (cursor.version !== 2 || !sameHealthOriginIds(cursor.originAppIds, originAppIds) || cursor.provider !== provider2 || cursor.targetUserId !== source.targetUserId || cursor.deviceId !== source.deviceId || cursor.metric !== metric || cursor.kind !== kind || cursor.fromTimeMs !== from || kind === "history" && cursor.toTimeMs !== to) throw new Error("Cursor scope does not match participant, device, provider, metric, origin selection or query; explicitly reconcile old cursors");
    return text(cursor.token, "cursor token", 131072);
  }
  function normalizeRecord(record, metric, budget) {
    if (!record || record.metric !== metric) throw new Error("Native record metric mismatch");
    const startTimeMs = time(record.startTimeMs), endTimeMs = time(record.endTimeMs);
    if (endTimeMs < startTimeMs) throw new RangeError("Record end precedes start");
    const origin2 = { appId: text(record.origin?.appId, "source app") };
    if (originAppIds.length && !originSet.has(origin2.appId)) throw new Error("Native health origin predicate was not enforced");
    for (const key of ["sourceVersion", "manufacturer", "model"]) if (record.origin[key] !== void 0) origin2[key] = text(record.origin[key], key);
    if (record.origin.recordingMethod !== void 0) origin2.recordingMethod = integer(record.origin.recordingMethod, 0, Number.MAX_SAFE_INTEGER, "recordingMethod");
    if (record.origin.deviceType !== void 0) origin2.deviceType = integer(record.origin.deviceType, 0, 2147483647, "deviceType");
    const offsets = { ...record.startZoneOffsetSeconds === void 0 ? {} : { startZoneOffsetSeconds: integer(record.startZoneOffsetSeconds, -64800, 64800, "startZoneOffsetSeconds") }, ...record.endZoneOffsetSeconds === void 0 ? {} : { endZoneOffsetSeconds: integer(record.endZoneOffsetSeconds, -64800, 64800, "endZoneOffsetSeconds") }, ...record.timeZone === void 0 ? {} : { timeZone: text(record.timeZone, "timeZone") } };
    const base = { id: text(record.id, "record id"), metric, startTimeMs, endTimeMs, origin: Object.freeze(origin2), nativeType: text(record.nativeType, "nativeType"), ...record.modifiedTimeMs === void 0 ? {} : { modifiedTimeMs: time(record.modifiedTimeMs) }, ...offsets, provider: provider2, source };
    const countPoints = (count) => {
      budget.points += integer(count, 0, maxPoints, "native points");
      if (budget.points > maxPoints) throw new RangeError("Native health point budget exceeded");
    };
    const nativeEnum = (n) => integer(n, -2147483648, 2147483647, "native enum");
    const optionalText = (value) => {
      if (typeof value !== "string" || value.length > 8192) throw new TypeError("Invalid native note");
      return value;
    };
    if (record.kind === "blood-pressure") {
      if (metric !== "bloodPressure" || record.unit !== "mmHg") throw new Error("Native pressure metric/unit mismatch");
      countPoints(2);
      if (record.componentIds !== void 0 && (!Array.isArray(record.componentIds) || record.componentIds.length > 8)) throw new RangeError("Pressure component budget");
      const componentIds = record.componentIds?.map((id) => text(id, "component id"));
      return { ...base, metric: "bloodPressure", kind: "blood-pressure", unit: "mmHg", systolic: finite(record.systolic, "systolic"), diastolic: finite(record.diastolic, "diastolic"), ...record.bodyPosition === void 0 ? {} : { bodyPosition: nativeEnum(record.bodyPosition) }, ...record.measurementLocation === void 0 ? {} : { measurementLocation: nativeEnum(record.measurementLocation) }, ...componentIds ? { componentIds } : {} };
    }
    if (record.kind === "nutrition") {
      if (metric !== "nutrition" || !Array.isArray(record.nutrients)) throw new Error("Native nutrition metric mismatch");
      countPoints(record.nutrients.length);
      const nutrients = record.nutrients.map((n) => {
        if (!n || !Object.hasOwn(nutritionUnits, n.name) || n.unit !== nutritionUnits[n.name]) throw new Error("Native nutrient/unit mismatch");
        return { name: n.name, value: finite(n.value, "nutrient"), unit: n.unit, ...n.id === void 0 ? {} : { id: text(n.id, "nutrient id") }, ...n.nativeType === void 0 ? {} : { nativeType: text(n.nativeType, "nutrient type") } };
      });
      if (record.unsupportedNativeTypes !== void 0 && (!Array.isArray(record.unsupportedNativeTypes) || record.unsupportedNativeTypes.length > 128)) throw new RangeError("Native nutrient type budget");
      const unsupportedNativeTypes = record.unsupportedNativeTypes?.map((t) => text(t, "unsupported nutrient type"));
      return { ...base, metric: "nutrition", kind: "nutrition", nutrients, ...record.name === void 0 ? {} : { name: optionalText(record.name) }, ...record.mealType === void 0 ? {} : { mealType: nativeEnum(record.mealType) }, ...unsupportedNativeTypes ? { unsupportedNativeTypes } : {} };
    }
    if (record.kind === "exercise") {
      if (metric !== "exercise" || !Array.isArray(record.laps) || !Array.isArray(record.segments) || !["available", "consent-required", "absent", "not-requested"].includes(record.routeState)) throw new Error("Invalid native exercise record");
      if (record.route !== void 0 && !Array.isArray(record.route) || record.events !== void 0 && !Array.isArray(record.events)) throw new Error("Invalid native exercise arrays");
      countPoints(record.laps.length + record.segments.length + (record.route?.length ?? 0) + (record.events?.length ?? 0));
      const interval = (v) => {
        const start = time(v.startTimeMs), end = time(v.endTimeMs);
        if (start < startTimeMs || end > endTimeMs || end < start) throw new RangeError("Invalid exercise interval");
        return { startTimeMs: start, endTimeMs: end };
      };
      const laps = record.laps.map((l) => ({ ...interval(l), ...l.lengthMeters === void 0 ? {} : { lengthMeters: finite(l.lengthMeters, "lap length") } }));
      const segments = record.segments.map((s) => ({ ...interval(s), segmentType: nativeEnum(s.segmentType), repetitions: integer(s.repetitions, 0, Number.MAX_SAFE_INTEGER, "repetitions") }));
      const route = record.route?.map((p) => {
        time(p.timeMs);
        finite(p.latitude, "latitude");
        finite(p.longitude, "longitude");
        if (p.timeMs < startTimeMs || p.timeMs > endTimeMs || Math.abs(p.latitude) > 90 || Math.abs(p.longitude) > 180) throw new RangeError("Invalid native route point");
        return { timeMs: p.timeMs, latitude: p.latitude, longitude: p.longitude, ...p.altitudeMeters === void 0 ? {} : { altitudeMeters: finite(p.altitudeMeters, "altitude") }, ...p.horizontalAccuracyMeters === void 0 ? {} : { horizontalAccuracyMeters: finite(p.horizontalAccuracyMeters, "accuracy") }, ...p.verticalAccuracyMeters === void 0 ? {} : { verticalAccuracyMeters: finite(p.verticalAccuracyMeters, "accuracy") } };
      });
      if (route && record.routeState !== "available") throw new Error("Native route state mismatch");
      return { ...base, metric: "exercise", kind: "exercise", activityType: nativeEnum(record.activityType), laps, segments, routeState: record.routeState, ...route ? { route } : {}, ...record.title === void 0 ? {} : { title: optionalText(record.title) }, ...record.notes === void 0 ? {} : { notes: optionalText(record.notes) }, ...record.durationSeconds === void 0 ? {} : { durationSeconds: finite(record.durationSeconds, "duration") }, ...record.totalDistanceMeters === void 0 ? {} : { totalDistanceMeters: finite(record.totalDistanceMeters, "distance") }, ...record.totalEnergyKcal === void 0 ? {} : { totalEnergyKcal: finite(record.totalEnergyKcal, "energy") }, ...record.events ? { events: record.events.map((e) => ({ ...interval(e), type: nativeEnum(e.type) })) } : {} };
    }
    if (record.kind === "skin-temperature") {
      if (metric !== "skinTemperature" || record.unit !== "degC" || !Array.isArray(record.deltas)) throw new Error("Invalid skin temperature record");
      countPoints(record.deltas.length);
      const timestampsMs2 = new Float64Array(record.deltas.length), deltasCelsius = new Float64Array(record.deltas.length);
      for (let i = 0; i < record.deltas.length; i++) {
        const sample = record.deltas[i], at = time(sample.timeMs);
        if (at < startTimeMs || at > endTimeMs || i > 0 && at < timestampsMs2[i - 1]) throw new RangeError("Invalid skin temperature sample timestamps");
        timestampsMs2[i] = at;
        deltasCelsius[i] = finite(sample.deltaCelsius, "skin temperature delta");
      }
      return { ...base, metric: "skinTemperature", kind: "skin-temperature", unit: "degC", measurementLocation: nativeEnum(record.measurementLocation), timestampsMs: timestampsMs2, deltasCelsius, ...record.baselineCelsius === void 0 ? {} : { baselineCelsius: finite(record.baselineCelsius, "skin temperature baseline") } };
    }
    if (record.kind === "sleep") {
      if (metric !== "sleep" || !Array.isArray(record.stages)) throw new Error("Invalid sleep record");
      budget.points += record.stages.length;
      if (budget.points > maxPoints) throw new RangeError("Native health point budget exceeded");
      const stages = record.stages.map((s) => {
        time(s.startTimeMs);
        time(s.endTimeMs);
        if (s.startTimeMs < startTimeMs || s.endTimeMs > endTimeMs || s.endTimeMs < s.startTimeMs || !["unknown", "awake", "in-bed", "asleep", "light", "deep", "rem"].includes(s.stage)) throw new RangeError("Invalid sleep segment");
        return { startTimeMs: s.startTimeMs, endTimeMs: s.endTimeMs, stage: s.stage, nativeStage: integer(s.nativeStage, 0, 1e4, "nativeStage") };
      });
      return { ...base, kind: "sleep", stages };
    }
    if (["sleep", "nutrition", "bloodPressure", "exercise", "skinTemperature"].includes(metric) || record.unit !== healthMetrics[metric].unit) throw new Error("Native health unit mismatch");
    if (record.kind === "quantity") {
      const context = {};
      if (record.context) {
        for (const key of ["measurementLocation", "specimenSource", "mealType", "relationToMeal", "measurementMethod"]) if (record.context[key] !== void 0) context[key] = nativeEnum(record.context[key]);
      }
      return { ...base, kind: "quantity", unit: record.unit, value: finite(record.value, "record value"), ...record.context ? { context } : {} };
    }
    if (record.kind !== "series" || !["heartRate", "power", "speed", "stepsCadence", "cyclingCadence"].includes(metric) || !Array.isArray(record.timestampsMs) || !Array.isArray(record.values) || record.timestampsMs.length !== record.values.length) throw new TypeError("Invalid native health series");
    integer(record.values.length, 1, maxPoints, "series length");
    budget.points += record.values.length;
    if (budget.points > maxPoints) throw new RangeError("Native health point budget exceeded");
    const timestampsMs = new Float64Array(record.values.length), values = new Float64Array(record.values.length);
    for (let i = 0; i < values.length; i++) {
      const t = time(record.timestampsMs[i]);
      if (t < startTimeMs || t > endTimeMs || i && t < timestampsMs[i - 1]) throw new RangeError("Invalid native health sample timestamps");
      timestampsMs[i] = t;
      values[i] = finite(record.values[i], "sample value");
    }
    return { ...base, kind: "series", unit: record.unit, timestampsMs, values };
  }
  function normalizePage(page, metric, cursor) {
    assertProvider(page);
    assertOriginScope(page);
    if (page.resetRequired) throw new HealthCursorResetRequired(provider2, metric);
    if (typeof page.hasMore !== "boolean" || !Array.isArray(page.changes)) throw new TypeError("Invalid native health page");
    integer(page.changes.length, 0, maxRecords, "native health change count");
    const budget = { points: 0 };
    const changes = page.changes.map((change) => {
      if (change.type === "upsert") return { type: "upsert", record: normalizeRecord(change.record, metric, budget) };
      if (change.type === "delete") return { type: "delete", id: text(change.id, "deleted record id"), provider: provider2, metric, source };
      throw new TypeError("Unknown health change type");
    });
    const nextCursor = page.nextToken === void 0 ? void 0 : cursor(text(page.nextToken, "native cursor token", 131072));
    if (page.hasMore && !nextCursor) throw new Error("Native page has more data without a cursor");
    return { provider: provider2, metric, source, originAppIds, changes, nextCursor, hasMore: page.hasMore };
  }
  function assertOriginScope(result) {
    if ((originAppIds.length || result.originAppIds !== void 0) && !sameHealthOriginIds(result.originAppIds, originAppIds)) throw new Error("Native bridge did not confirm the requested origin predicate");
  }
  const cursorBase = (metric) => ({ version: 2, provider: provider2, targetUserId: source.targetUserId, deviceId: source.deviceId, metric, originAppIds });
  const pageRequest = (metric, size = Math.min(100, maxRecords)) => {
    checkMetric(metric, provider2);
    return { metric, pageSize: integer(size, 1, Math.min(500, maxRecords), "pageSize"), maxRecords, maxPoints, originAppIds };
  };
  async function historyPage(input) {
    const metric = input.metric, fromTimeMs = time(input.fromTimeMs), toTimeMs = time(input.toTimeMs);
    if (fromTimeMs >= toTimeMs) throw new RangeError("History window must have fromTimeMs < toTimeMs");
    const token = input.cursor ? scopedCursor(input.cursor, metric, "history", fromTimeMs, toTimeMs) : void 0;
    const request = pageRequest(metric, input.pageSize);
    await ensureOriginFiltering(input.signal);
    const result = await call("readHistory", { ...request, fromTimeMs, toTimeMs, token }, input.signal);
    return normalizePage(result, metric, (token2) => ({ ...cursorBase(metric), kind: "history", fromTimeMs, toTimeMs, token: token2 }));
  }
  async function changesPage(input) {
    const metric = input.metric;
    const fromTimeMs = input.fromTimeMs ?? input.cursor?.fromTimeMs;
    if (provider2 === "healthkit") {
      if (fromTimeMs === void 0) throw new TypeError("HealthKit changes require an explicit fromTimeMs or matching cursor");
      time(fromTimeMs);
    } else {
      if (fromTimeMs !== void 0 || !input.cursor) throw new TypeError("Health Connect changes require beginChanges() and a cursor, without a time predicate");
      if (input.pageSize !== void 0) throw new TypeError("Health Connect 1.1 manages changes page size; use maxRecordsPerResponse as a response budget");
    }
    const token = input.cursor ? scopedCursor(input.cursor, metric, "changes", fromTimeMs) : void 0;
    const request = pageRequest(metric, input.pageSize);
    await ensureOriginFiltering(input.signal);
    const result = await call("readChanges", { ...request, token, fromTimeMs }, input.signal);
    const page = normalizePage(result, metric, (token2) => ({ ...cursorBase(metric), kind: "changes", ...fromTimeMs === void 0 ? {} : { fromTimeMs }, token: token2 }));
    if (!page.nextCursor) throw new Error("Native changes response omitted its resumable cursor");
    return page;
  }
  return Object.freeze({
    provider: provider2,
    source,
    originAppIds,
    get closed() {
      return closed;
    },
    get inFlight() {
      return active.size;
    },
    close() {
      if (closed) return;
      closed = true;
      for (const abort of [...active.values()]) abort();
    },
    async availability({ signal } = {}) {
      const result = await call("availability", {}, signal);
      assertProvider(result);
      if (!["available", "unsupported", "install-or-update-required"].includes(result.availability) || !["ios", "android", "web"].includes(result.platform) || !Array.isArray(result.metrics)) throw new TypeError("Invalid native availability result");
      const f = result.originFiltering;
      if (f !== void 0 && (!f || f.version !== 1 || f.appIds !== true || f.history !== true || f.changes !== true)) throw new TypeError("Invalid native origin-filter capability");
      originCapabilityConfirmed = result.availability === "available" && hasOriginCapability(f);
      return { provider: provider2, availability: result.availability, platform: result.platform, metrics: result.metrics.map((metric) => {
        checkMetric(metric, provider2);
        return metric;
      }), originAppIds, originFilterAvailability: result.availability !== "available" ? "unsupported" : f ? "supported" : "unconfirmed", ...f ? { originFiltering: Object.freeze({ ...f }) } : {} };
    },
    async readAccess(requested, { signal } = {}) {
      const selected = metrics(requested);
      return validatePermissions(await call("readAccess", { metrics: selected }, signal), selected);
    },
    async requestReadAccess(requested, { signal } = {}) {
      const selected = metrics(requested);
      return validatePermissions(await call("requestReadAccess", { metrics: selected }, signal, permissionTimeoutMs), selected);
    },
    historyPage,
    changesPage,
    async *history(input) {
      const snapshot = { ...input, cursor: input.cursor ? { ...input.cursor, originAppIds: Array.isArray(input.cursor.originAppIds) ? [...input.cursor.originAppIds] : [] } : void 0 };
      const maxPages = integer(snapshot.maxPages ?? 1e3, 1, 1e5, "maxPages");
      for (let n = 0; n < maxPages; n++) {
        const page = await historyPage(snapshot);
        if (page.hasMore && page.nextCursor?.token === snapshot.cursor?.token) throw new Error("Native history cursor did not advance");
        const hasMore = page.hasMore, next = page.nextCursor ? { ...page.nextCursor } : void 0;
        yield page;
        if (!hasMore) return;
        snapshot.cursor = next;
      }
      throw new RangeError("History page budget exhausted; resume using the last committed cursor");
    },
    async *changes(input) {
      const snapshot = { ...input, cursor: input.cursor ? { ...input.cursor, originAppIds: Array.isArray(input.cursor.originAppIds) ? [...input.cursor.originAppIds] : [] } : void 0 };
      const maxPages = integer(snapshot.maxPages ?? 1e3, 1, 1e5, "maxPages");
      for (let n = 0; n < maxPages; n++) {
        const page = await changesPage(snapshot);
        if (page.hasMore && page.nextCursor?.token === snapshot.cursor?.token) throw new Error("Native changes cursor did not advance");
        const hasMore = page.hasMore, next = page.nextCursor ? { ...page.nextCursor } : void 0;
        yield page;
        if (!hasMore) return;
        snapshot.cursor = next;
      }
      throw new RangeError("Changes page budget exhausted; resume using the last committed cursor");
    },
    async beginChanges(metric, { signal } = {}) {
      checkMetric(metric, provider2);
      if (provider2 !== "health-connect") throw new Error("HealthKit uses changes({fromTimeMs}) with an optional anchor");
      await ensureOriginFiltering(signal);
      const result = await call("beginChanges", { metric, originAppIds }, signal);
      assertProvider(result);
      assertOriginScope(result);
      return { ...cursorBase(metric), kind: "changes", token: text(result.token, "changes token", 131072) };
    }
  });
}
function createHealthKit(options) {
  const client = createClient("healthkit", options);
  const descriptors = Object.getOwnPropertyDescriptors(client);
  delete descriptors.beginChanges;
  return Object.freeze(Object.defineProperties({}, descriptors));
}
function createHealthConnect(options) {
  return createClient("health-connect", options);
}

// ../node_modules/@capacitor/core/dist/index.js
var ExceptionCode2;
(function(ExceptionCode4) {
  ExceptionCode4["Unimplemented"] = "UNIMPLEMENTED";
  ExceptionCode4["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode2 || (ExceptionCode2 = {}));
var CapacitorException2 = class extends Error {
  constructor(message, code, data) {
    super(message);
    this.message = message;
    this.code = code;
    this.data = data;
  }
};
var getPlatformId2 = (win) => {
  var _a, _b;
  if (win === null || win === void 0 ? void 0 : win.androidBridge) {
    return "android";
  } else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) {
    return "ios";
  } else {
    return "web";
  }
};
var createCapacitor2 = (win) => {
  const capCustomPlatform = win.CapacitorCustomPlatform || null;
  const cap = win.Capacitor || {};
  const Plugins = cap.Plugins = cap.Plugins || {};
  const getPlatform = () => {
    return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId2(win);
  };
  const isNativePlatform = () => getPlatform() !== "web";
  const isPluginAvailable = (pluginName) => {
    const plugin = registeredPlugins.get(pluginName);
    if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) {
      return true;
    }
    if (getPluginHeader(pluginName)) {
      return true;
    }
    return false;
  };
  const getPluginHeader = (pluginName) => {
    var _a;
    return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
  };
  const handleError = (err) => win.console.error(err);
  const registeredPlugins = /* @__PURE__ */ new Map();
  const registerPlugin4 = (pluginName, jsImplementations = {}) => {
    const registeredPlugin = registeredPlugins.get(pluginName);
    if (registeredPlugin) {
      console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
      return registeredPlugin.proxy;
    }
    const platform = getPlatform();
    const pluginHeader = getPluginHeader(pluginName);
    let jsImplementation;
    const loadPluginImplementation = async () => {
      if (!jsImplementation && platform in jsImplementations) {
        jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
      } else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) {
        jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
      }
      return jsImplementation;
    };
    const createPluginMethod = (impl, prop) => {
      var _a, _b;
      if (pluginHeader) {
        const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
        if (methodHeader) {
          if (methodHeader.rtype === "promise") {
            return (options) => cap.nativePromise(pluginName, prop.toString(), options);
          } else {
            return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
          }
        } else if (impl) {
          return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
        }
      } else if (impl) {
        return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
      } else {
        throw new CapacitorException2(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode2.Unimplemented);
      }
    };
    const createPluginMethodWrapper = (prop) => {
      let remove;
      const wrapper = (...args) => {
        const p = loadPluginImplementation().then((impl) => {
          const fn = createPluginMethod(impl, prop);
          if (fn) {
            const p2 = fn(...args);
            remove = p2 === null || p2 === void 0 ? void 0 : p2.remove;
            return p2;
          } else {
            throw new CapacitorException2(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode2.Unimplemented);
          }
        });
        if (prop === "addListener") {
          p.remove = async () => remove();
        }
        return p;
      };
      wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
      Object.defineProperty(wrapper, "name", {
        value: prop,
        writable: false,
        configurable: false
      });
      return wrapper;
    };
    const addListener = createPluginMethodWrapper("addListener");
    const removeListener = createPluginMethodWrapper("removeListener");
    const addListenerNative = (eventName, callback) => {
      const call = addListener({ eventName }, callback);
      const remove = async () => {
        const callbackId = await call;
        removeListener({
          eventName,
          callbackId
        }, callback);
      };
      const p = new Promise((resolve) => call.then(() => resolve({ remove })));
      p.remove = async () => {
        console.warn(`Using addListener() without 'await' is deprecated.`);
        await remove();
      };
      return p;
    };
    const proxy = new Proxy({}, {
      get(_, prop) {
        switch (prop) {
          // https://github.com/facebook/react/issues/20030
          case "$$typeof":
            return void 0;
          case "toJSON":
            return () => ({});
          case "addListener":
            return pluginHeader ? addListenerNative : addListener;
          case "removeListener":
            return removeListener;
          default:
            return createPluginMethodWrapper(prop);
        }
      }
    });
    Plugins[pluginName] = proxy;
    registeredPlugins.set(pluginName, {
      name: pluginName,
      proxy,
      platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
    });
    return proxy;
  };
  if (!cap.convertFileSrc) {
    cap.convertFileSrc = (filePath) => filePath;
  }
  cap.getPlatform = getPlatform;
  cap.handleError = handleError;
  cap.isNativePlatform = isNativePlatform;
  cap.isPluginAvailable = isPluginAvailable;
  cap.registerPlugin = registerPlugin4;
  cap.Exception = CapacitorException2;
  cap.DEBUG = !!cap.DEBUG;
  cap.isLoggingEnabled = !!cap.isLoggingEnabled;
  return cap;
};
var initCapacitorGlobal2 = (win) => win.Capacitor = createCapacitor2(win);
var Capacitor2 = /* @__PURE__ */ initCapacitorGlobal2(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
var registerPlugin2 = Capacitor2.registerPlugin;
var WebPlugin2 = class {
  constructor() {
    this.listeners = {};
    this.retainedEventArguments = {};
    this.windowListeners = {};
  }
  addListener(eventName, listenerFunc) {
    let firstListener = false;
    const listeners = this.listeners[eventName];
    if (!listeners) {
      this.listeners[eventName] = [];
      firstListener = true;
    }
    this.listeners[eventName].push(listenerFunc);
    const windowListener = this.windowListeners[eventName];
    if (windowListener && !windowListener.registered) {
      this.addWindowListener(windowListener);
    }
    if (firstListener) {
      this.sendRetainedArgumentsForEvent(eventName);
    }
    const remove = async () => this.removeListener(eventName, listenerFunc);
    const p = Promise.resolve({ remove });
    return p;
  }
  async removeAllListeners() {
    this.listeners = {};
    for (const listener in this.windowListeners) {
      this.removeWindowListener(this.windowListeners[listener]);
    }
    this.windowListeners = {};
  }
  notifyListeners(eventName, data, retainUntilConsumed) {
    const listeners = this.listeners[eventName];
    if (!listeners) {
      if (retainUntilConsumed) {
        let args = this.retainedEventArguments[eventName];
        if (!args) {
          args = [];
        }
        args.push(data);
        this.retainedEventArguments[eventName] = args;
      }
      return;
    }
    listeners.forEach((listener) => listener(data));
  }
  hasListeners(eventName) {
    var _a;
    return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
  }
  registerWindowListener(windowEventName, pluginEventName) {
    this.windowListeners[pluginEventName] = {
      registered: false,
      windowEventName,
      pluginEventName,
      handler: (event) => {
        this.notifyListeners(pluginEventName, event);
      }
    };
  }
  unimplemented(msg = "not implemented") {
    return new Capacitor2.Exception(msg, ExceptionCode2.Unimplemented);
  }
  unavailable(msg = "not available") {
    return new Capacitor2.Exception(msg, ExceptionCode2.Unavailable);
  }
  async removeListener(eventName, listenerFunc) {
    const listeners = this.listeners[eventName];
    if (!listeners) {
      return;
    }
    const index = listeners.indexOf(listenerFunc);
    if (index !== -1) {
      this.listeners[eventName].splice(index, 1);
    }
    if (!this.listeners[eventName].length) {
      this.removeWindowListener(this.windowListeners[eventName]);
    }
  }
  addWindowListener(handle) {
    window.addEventListener(handle.windowEventName, handle.handler);
    handle.registered = true;
  }
  removeWindowListener(handle) {
    if (!handle) {
      return;
    }
    window.removeEventListener(handle.windowEventName, handle.handler);
    handle.registered = false;
  }
  sendRetainedArgumentsForEvent(eventName) {
    const args = this.retainedEventArguments[eventName];
    if (!args) {
      return;
    }
    delete this.retainedEventArguments[eventName];
    args.forEach((arg) => {
      this.notifyListeners(eventName, arg);
    });
  }
};
var encode2 = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
var decode2 = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
var CapacitorCookiesPluginWeb2 = class extends WebPlugin2 {
  async getCookies() {
    const cookies = document.cookie;
    const cookieMap = {};
    cookies.split(";").forEach((cookie) => {
      if (cookie.length <= 0)
        return;
      let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
      key = decode2(key).trim();
      value = decode2(value).trim();
      cookieMap[key] = value;
    });
    return cookieMap;
  }
  async setCookie(options) {
    try {
      const encodedKey = encode2(options.key);
      const encodedValue = encode2(options.value);
      const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
      const path = (options.path || "/").replace("path=", "");
      const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
      document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async deleteCookie(options) {
    try {
      document.cookie = `${options.key}=; Max-Age=0`;
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearCookies() {
    try {
      const cookies = document.cookie.split(";") || [];
      for (const cookie of cookies) {
        document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
      }
    } catch (error) {
      return Promise.reject(error);
    }
  }
  async clearAllCookies() {
    try {
      await this.clearCookies();
    } catch (error) {
      return Promise.reject(error);
    }
  }
};
var CapacitorCookies2 = registerPlugin2("CapacitorCookies", {
  web: () => new CapacitorCookiesPluginWeb2()
});
var readBlobAsBase642 = async (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => {
    const base64String = reader.result;
    resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
  };
  reader.onerror = (error) => reject(error);
  reader.readAsDataURL(blob);
});
var normalizeHttpHeaders2 = (headers = {}) => {
  const originalKeys = Object.keys(headers);
  const loweredKeys = Object.keys(headers).map((k) => k.toLocaleLowerCase());
  const normalized = loweredKeys.reduce((acc, key, index) => {
    acc[key] = headers[originalKeys[index]];
    return acc;
  }, {});
  return normalized;
};
var buildUrlParams2 = (params, shouldEncode = true) => {
  if (!params)
    return null;
  const output = Object.entries(params).reduce((accumulator, entry) => {
    const [key, value] = entry;
    let encodedValue;
    let item;
    if (Array.isArray(value)) {
      item = "";
      value.forEach((str) => {
        encodedValue = shouldEncode ? encodeURIComponent(str) : str;
        item += `${key}=${encodedValue}&`;
      });
      item.slice(0, -1);
    } else {
      encodedValue = shouldEncode ? encodeURIComponent(value) : value;
      item = `${key}=${encodedValue}`;
    }
    return `${accumulator}&${item}`;
  }, "");
  return output.substr(1);
};
var buildRequestInit2 = (options, extra = {}) => {
  const output = Object.assign({ method: options.method || "GET", headers: options.headers }, extra);
  const headers = normalizeHttpHeaders2(options.headers);
  const type = headers["content-type"] || "";
  if (typeof options.data === "string") {
    output.body = options.data;
  } else if (type.includes("application/x-www-form-urlencoded")) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(options.data || {})) {
      params.set(key, value);
    }
    output.body = params.toString();
  } else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
    const form = new FormData();
    if (options.data instanceof FormData) {
      options.data.forEach((value, key) => {
        form.append(key, value);
      });
    } else {
      for (const key of Object.keys(options.data)) {
        form.append(key, options.data[key]);
      }
    }
    output.body = form;
    const headers2 = new Headers(output.headers);
    headers2.delete("content-type");
    output.headers = headers2;
  } else if (type.includes("application/json") || typeof options.data === "object") {
    output.body = JSON.stringify(options.data);
  }
  return output;
};
var CapacitorHttpPluginWeb2 = class extends WebPlugin2 {
  /**
   * Perform an Http request given a set of options
   * @param options Options to build the HTTP request
   */
  async request(options) {
    const requestInit = buildRequestInit2(options, options.webFetchExtra);
    const urlParams = buildUrlParams2(options.params, options.shouldEncodeUrlParams);
    const url = urlParams ? `${options.url}?${urlParams}` : options.url;
    const response = await fetch(url, requestInit);
    const contentType = response.headers.get("content-type") || "";
    let { responseType = "text" } = response.ok ? options : {};
    if (contentType.includes("application/json")) {
      responseType = "json";
    }
    let data;
    let blob;
    switch (responseType) {
      case "arraybuffer":
      case "blob":
        blob = await response.blob();
        data = await readBlobAsBase642(blob);
        break;
      case "json":
        data = await response.json();
        break;
      case "document":
      case "text":
      default:
        data = await response.text();
    }
    const headers = {};
    response.headers.forEach((value, key) => {
      headers[key] = value;
    });
    return {
      data,
      headers,
      status: response.status,
      url: response.url
    };
  }
  /**
   * Perform an Http GET request given a set of options
   * @param options Options to build the HTTP request
   */
  async get(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
  }
  /**
   * Perform an Http POST request given a set of options
   * @param options Options to build the HTTP request
   */
  async post(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
  }
  /**
   * Perform an Http PUT request given a set of options
   * @param options Options to build the HTTP request
   */
  async put(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
  }
  /**
   * Perform an Http PATCH request given a set of options
   * @param options Options to build the HTTP request
   */
  async patch(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
  }
  /**
   * Perform an Http DELETE request given a set of options
   * @param options Options to build the HTTP request
   */
  async delete(options) {
    return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
  }
};
var CapacitorHttp2 = registerPlugin2("CapacitorHttp", {
  web: () => new CapacitorHttpPluginWeb2()
});
var SystemBarsStyle2;
(function(SystemBarsStyle4) {
  SystemBarsStyle4["Dark"] = "DARK";
  SystemBarsStyle4["Light"] = "LIGHT";
  SystemBarsStyle4["Default"] = "DEFAULT";
})(SystemBarsStyle2 || (SystemBarsStyle2 = {}));
var SystemBarType2;
(function(SystemBarType4) {
  SystemBarType4["StatusBar"] = "StatusBar";
  SystemBarType4["NavigationBar"] = "NavigationBar";
})(SystemBarType2 || (SystemBarType2 = {}));
var SystemBarsPluginWeb2 = class extends WebPlugin2 {
  async setStyle() {
    this.unavailable("not available for web");
  }
  async setAnimation() {
    this.unavailable("not available for web");
  }
  async show() {
    this.unavailable("not available for web");
  }
  async hide() {
    this.unavailable("not available for web");
  }
};
var SystemBars2 = registerPlugin2("SystemBars", {
  web: () => new SystemBarsPluginWeb2()
});

// ../dist/index.js
function createCapacitorHealthBridge() {
  return registerPlugin2("HealthCodecHealth", { web: () => Promise.resolve().then(() => (init_web(), web_exports)).then((m) => new m.HealthCodecHealthWeb()) });
}

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/definitions.js
var ScanMode;
(function(ScanMode2) {
  ScanMode2[ScanMode2["SCAN_MODE_LOW_POWER"] = 0] = "SCAN_MODE_LOW_POWER";
  ScanMode2[ScanMode2["SCAN_MODE_BALANCED"] = 1] = "SCAN_MODE_BALANCED";
  ScanMode2[ScanMode2["SCAN_MODE_LOW_LATENCY"] = 2] = "SCAN_MODE_LOW_LATENCY";
})(ScanMode || (ScanMode = {}));
var ConnectionPriority;
(function(ConnectionPriority2) {
  ConnectionPriority2[ConnectionPriority2["CONNECTION_PRIORITY_BALANCED"] = 0] = "CONNECTION_PRIORITY_BALANCED";
  ConnectionPriority2[ConnectionPriority2["CONNECTION_PRIORITY_HIGH"] = 1] = "CONNECTION_PRIORITY_HIGH";
  ConnectionPriority2[ConnectionPriority2["CONNECTION_PRIORITY_LOW_POWER"] = 2] = "CONNECTION_PRIORITY_LOW_POWER";
})(ConnectionPriority || (ConnectionPriority = {}));

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/bleClient.js
init_dist();
init_conversion();

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/plugin.js
init_dist();
var BluetoothLe = registerPlugin3("BluetoothLe", {
  web: () => Promise.resolve().then(() => (init_web2(), web_exports2)).then((m) => new m.BluetoothLeWeb())
});

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/queue.js
var makeQueue = () => {
  let currentTask = Promise.resolve();
  return (fn) => new Promise((resolve, reject) => {
    currentTask = currentTask.then(() => fn()).then(resolve).catch(reject);
  });
};
function getQueue(enabled) {
  if (enabled) {
    return makeQueue();
  }
  return (fn) => fn();
}

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/validators.js
function parseUUID(uuid) {
  if (typeof uuid !== "string") {
    throw new Error(`Invalid UUID type ${typeof uuid}. Expected string.`);
  }
  uuid = uuid.toLowerCase();
  const is128BitUuid = uuid.search(/^[0-9a-f]{8}\b-[0-9a-f]{4}\b-[0-9a-f]{4}\b-[0-9a-f]{4}\b-[0-9a-f]{12}$/) >= 0;
  if (!is128BitUuid) {
    throw new Error(`Invalid UUID format ${uuid}. Expected 128 bit string (e.g. "0000180d-0000-1000-8000-00805f9b34fb").`);
  }
  return uuid;
}

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/bleClient.js
var BleClientClass = class {
  constructor() {
    this.scanListener = null;
    this.eventListeners = /* @__PURE__ */ new Map();
    this.queue = getQueue(true);
  }
  enableQueue() {
    this.queue = getQueue(true);
  }
  disableQueue() {
    this.queue = getQueue(false);
  }
  async initialize(options) {
    await this.queue(async () => {
      await BluetoothLe.initialize(options);
    });
  }
  async isEnabled() {
    const enabled = await this.queue(async () => {
      const result = await BluetoothLe.isEnabled();
      return result.value;
    });
    return enabled;
  }
  async requestEnable() {
    await this.queue(async () => {
      await BluetoothLe.requestEnable();
    });
  }
  async enable() {
    await this.queue(async () => {
      await BluetoothLe.enable();
    });
  }
  async disable() {
    await this.queue(async () => {
      await BluetoothLe.disable();
    });
  }
  async startEnabledNotifications(callback) {
    await this.queue(async () => {
      var _a;
      const key = `onEnabledChanged`;
      await ((_a = this.eventListeners.get(key)) === null || _a === void 0 ? void 0 : _a.remove());
      const listener = await BluetoothLe.addListener(key, (result) => {
        callback(result.value);
      });
      this.eventListeners.set(key, listener);
      await BluetoothLe.startEnabledNotifications();
    });
  }
  async stopEnabledNotifications() {
    await this.queue(async () => {
      var _a;
      const key = `onEnabledChanged`;
      await ((_a = this.eventListeners.get(key)) === null || _a === void 0 ? void 0 : _a.remove());
      this.eventListeners.delete(key);
      await BluetoothLe.stopEnabledNotifications();
    });
  }
  async isLocationEnabled() {
    const enabled = await this.queue(async () => {
      const result = await BluetoothLe.isLocationEnabled();
      return result.value;
    });
    return enabled;
  }
  async openLocationSettings() {
    await this.queue(async () => {
      await BluetoothLe.openLocationSettings();
    });
  }
  async openBluetoothSettings() {
    await this.queue(async () => {
      await BluetoothLe.openBluetoothSettings();
    });
  }
  async openAppSettings() {
    await this.queue(async () => {
      await BluetoothLe.openAppSettings();
    });
  }
  async setDisplayStrings(displayStrings) {
    await this.queue(async () => {
      await BluetoothLe.setDisplayStrings(displayStrings);
    });
  }
  async requestDevice(options) {
    options = options ? this.validateRequestBleDeviceOptions(options) : void 0;
    const result = await this.queue(async () => {
      const device = await BluetoothLe.requestDevice(options);
      return device;
    });
    return result;
  }
  async requestLEScan(options, callback) {
    options = this.validateRequestBleDeviceOptions(options);
    await this.queue(async () => {
      var _a;
      await ((_a = this.scanListener) === null || _a === void 0 ? void 0 : _a.remove());
      this.scanListener = await BluetoothLe.addListener("onScanResult", (resultInternal) => {
        const result = Object.assign(Object.assign({}, resultInternal), { manufacturerData: this.convertObject(resultInternal.manufacturerData), serviceData: this.convertObject(resultInternal.serviceData), rawAdvertisement: resultInternal.rawAdvertisement ? this.convertValue(resultInternal.rawAdvertisement) : void 0 });
        callback(result);
      });
      await BluetoothLe.requestLEScan(options);
    });
  }
  async stopLEScan() {
    await this.queue(async () => {
      var _a;
      await ((_a = this.scanListener) === null || _a === void 0 ? void 0 : _a.remove());
      this.scanListener = null;
      await BluetoothLe.stopLEScan();
    });
  }
  async getDevices(deviceIds) {
    if (!Array.isArray(deviceIds)) {
      throw new Error("deviceIds must be an array");
    }
    return this.queue(async () => {
      const result = await BluetoothLe.getDevices({ deviceIds });
      return result.devices;
    });
  }
  async getConnectedDevices(services) {
    if (!Array.isArray(services)) {
      throw new Error("services must be an array");
    }
    services = services.map(parseUUID);
    return this.queue(async () => {
      const result = await BluetoothLe.getConnectedDevices({ services });
      return result.devices;
    });
  }
  async getBondedDevices() {
    return this.queue(async () => {
      const result = await BluetoothLe.getBondedDevices();
      return result.devices;
    });
  }
  async connect(deviceId, onDisconnect, options) {
    await this.queue(async () => {
      var _a;
      if (onDisconnect) {
        const key = `disconnected|${deviceId}`;
        await ((_a = this.eventListeners.get(key)) === null || _a === void 0 ? void 0 : _a.remove());
        const listener = await BluetoothLe.addListener(key, () => {
          onDisconnect(deviceId);
        });
        this.eventListeners.set(key, listener);
      }
      await BluetoothLe.connect(Object.assign({ deviceId }, options));
    });
  }
  async createBond(deviceId, options) {
    await this.queue(async () => {
      await BluetoothLe.createBond(Object.assign({ deviceId }, options));
    });
  }
  async isBonded(deviceId) {
    const isBonded = await this.queue(async () => {
      const result = await BluetoothLe.isBonded({ deviceId });
      return result.value;
    });
    return isBonded;
  }
  async disconnect(deviceId) {
    await this.queue(async () => {
      await BluetoothLe.disconnect({ deviceId });
    });
  }
  async getServices(deviceId) {
    const services = await this.queue(async () => {
      const result = await BluetoothLe.getServices({ deviceId });
      return result.services;
    });
    return services;
  }
  async discoverServices(deviceId) {
    await this.queue(async () => {
      await BluetoothLe.discoverServices({ deviceId });
    });
  }
  async getMtu(deviceId) {
    const value = await this.queue(async () => {
      const result = await BluetoothLe.getMtu({ deviceId });
      return result.value;
    });
    return value;
  }
  async requestConnectionPriority(deviceId, connectionPriority) {
    await this.queue(async () => {
      await BluetoothLe.requestConnectionPriority({ deviceId, connectionPriority });
    });
  }
  async readRssi(deviceId) {
    const value = await this.queue(async () => {
      const result = await BluetoothLe.readRssi({ deviceId });
      return parseFloat(result.value);
    });
    return value;
  }
  async read(deviceId, service, characteristic, options) {
    service = parseUUID(service);
    characteristic = parseUUID(characteristic);
    const value = await this.queue(async () => {
      const result = await BluetoothLe.read(Object.assign({
        deviceId,
        service,
        characteristic
      }, options));
      return this.convertValue(result.value);
    });
    return value;
  }
  async write(deviceId, service, characteristic, value, options) {
    service = parseUUID(service);
    characteristic = parseUUID(characteristic);
    return this.queue(async () => {
      if (!(value === null || value === void 0 ? void 0 : value.buffer)) {
        throw new Error("Invalid data.");
      }
      let writeValue = value;
      if (Capacitor3.getPlatform() !== "web") {
        writeValue = dataViewToHexString(value);
      }
      await BluetoothLe.write(Object.assign({
        deviceId,
        service,
        characteristic,
        value: writeValue
      }, options));
    });
  }
  async writeWithoutResponse(deviceId, service, characteristic, value, options) {
    service = parseUUID(service);
    characteristic = parseUUID(characteristic);
    await this.queue(async () => {
      if (!(value === null || value === void 0 ? void 0 : value.buffer)) {
        throw new Error("Invalid data.");
      }
      let writeValue = value;
      if (Capacitor3.getPlatform() !== "web") {
        writeValue = dataViewToHexString(value);
      }
      await BluetoothLe.writeWithoutResponse(Object.assign({
        deviceId,
        service,
        characteristic,
        value: writeValue
      }, options));
    });
  }
  async readDescriptor(deviceId, service, characteristic, descriptor, options) {
    service = parseUUID(service);
    characteristic = parseUUID(characteristic);
    descriptor = parseUUID(descriptor);
    const value = await this.queue(async () => {
      const result = await BluetoothLe.readDescriptor(Object.assign({
        deviceId,
        service,
        characteristic,
        descriptor
      }, options));
      return this.convertValue(result.value);
    });
    return value;
  }
  async writeDescriptor(deviceId, service, characteristic, descriptor, value, options) {
    service = parseUUID(service);
    characteristic = parseUUID(characteristic);
    descriptor = parseUUID(descriptor);
    return this.queue(async () => {
      if (!(value === null || value === void 0 ? void 0 : value.buffer)) {
        throw new Error("Invalid data.");
      }
      let writeValue = value;
      if (Capacitor3.getPlatform() !== "web") {
        writeValue = dataViewToHexString(value);
      }
      await BluetoothLe.writeDescriptor(Object.assign({
        deviceId,
        service,
        characteristic,
        descriptor,
        value: writeValue
      }, options));
    });
  }
  async startNotifications(deviceId, service, characteristic, callback, options) {
    service = parseUUID(service);
    characteristic = parseUUID(characteristic);
    await this.queue(async () => {
      var _a;
      const key = `notification|${deviceId}|${service}|${characteristic}`;
      await ((_a = this.eventListeners.get(key)) === null || _a === void 0 ? void 0 : _a.remove());
      const listener = await BluetoothLe.addListener(key, (event) => {
        callback(this.convertValue(event === null || event === void 0 ? void 0 : event.value));
      });
      this.eventListeners.set(key, listener);
      await BluetoothLe.startNotifications(Object.assign({
        deviceId,
        service,
        characteristic
      }, options));
    });
  }
  async stopNotifications(deviceId, service, characteristic) {
    service = parseUUID(service);
    characteristic = parseUUID(characteristic);
    await this.queue(async () => {
      var _a;
      const key = `notification|${deviceId}|${service}|${characteristic}`;
      await ((_a = this.eventListeners.get(key)) === null || _a === void 0 ? void 0 : _a.remove());
      this.eventListeners.delete(key);
      await BluetoothLe.stopNotifications({
        deviceId,
        service,
        characteristic
      });
    });
  }
  validateRequestBleDeviceOptions(options) {
    options = Object.assign({}, options);
    if (options.services) {
      options.services = options.services.map(parseUUID);
    }
    if (options.optionalServices) {
      options.optionalServices = options.optionalServices.map(parseUUID);
    }
    if (options.serviceData && Capacitor3.getPlatform() !== "web") {
      options.serviceData = options.serviceData.map((filter) => Object.assign(Object.assign({}, filter), { serviceUuid: parseUUID(filter.serviceUuid), dataPrefix: toHexString(filter.dataPrefix), mask: toHexString(filter.mask) }));
    }
    if (options.manufacturerData) {
      if (Capacitor3.getPlatform() !== "web") {
        options.manufacturerData = options.manufacturerData.map((filter) => Object.assign(Object.assign({}, filter), { dataPrefix: toHexString(filter.dataPrefix), mask: toHexString(filter.mask) }));
      } else {
        options.manufacturerData = options.manufacturerData.map((filter) => Object.assign(Object.assign({}, filter), { dataPrefix: toUint8Array(filter.dataPrefix), mask: toUint8Array(filter.mask) }));
      }
    }
    return options;
  }
  convertValue(value) {
    if (typeof value === "string") {
      return hexStringToDataView(value);
    } else if (value === void 0) {
      return new DataView(new ArrayBuffer(0));
    }
    return value;
  }
  convertObject(obj) {
    if (obj === void 0) {
      return void 0;
    }
    const result = {};
    for (const key of Object.keys(obj)) {
      result[key] = this.convertValue(obj[key]);
    }
    return result;
  }
};
var BleClient = new BleClientClass();

// ../../health-codec-capacitor-ble/node_modules/@capacitor-community/bluetooth-le/dist/esm/index.js
init_conversion();

// ../../health-codec/dist/local/capacitor.js
var aliases = { heart_rate: "180d", heart_rate_measurement: "2a37", battery_service: "180f", battery_level: "2a19", device_information: "180a" };
function normalizeBleUuid(input) {
  let uuid = (aliases[input] ?? input).toLowerCase();
  if (/^[0-9a-f]{4}$/.test(uuid)) uuid = `0000${uuid}-0000-1000-8000-00805f9b34fb`;
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(uuid)) throw new TypeError(`Unsupported BLE UUID: ${input}`);
  return uuid;
}
var owners = /* @__PURE__ */ new WeakMap();
var bounded = (n, max) => {
  if (!Number.isInteger(n) || n < 1 || n > max) throw new RangeError(`Expected integer 1..${max}`);
  return n;
};
var copy = (v) => new DataView(v.buffer.slice(v.byteOffset, v.byteOffset + v.byteLength));
function createCapacitorBluetooth(client, options = {}) {
  const timeout = bounded(options.operationTimeoutMs ?? 1e4, 6e4), maxPending = bounded(options.maxPendingOperations ?? 16, 256);
  const maxBytes = bounded(options.maxNotificationBytes ?? 65536, 1048576);
  let ready = false;
  const devices = /* @__PURE__ */ new Map();
  const report = (error) => {
    try {
      options.onError?.(error);
    } catch {
    }
  };
  let shared = owners.get(client);
  if (!shared) {
    shared = /* @__PURE__ */ new Map();
    owners.set(client, shared);
  }
  class CapacitorDevice extends EventTarget {
    constructor(id, name, requiredServices) {
      super();
      this.id = id;
      this.name = name;
      this.requiredServices = requiredServices;
      this.gatt = new NativeGatt(this);
    }
    id;
    name;
    requiredServices;
    transport = "capacitor-ble";
    gatt;
  }
  class NativeGatt {
    constructor(device) {
      this.device = device;
    }
    device;
    connected = false;
    active = false;
    poisoned = false;
    pending = 0;
    tail = Promise.resolve();
    closing;
    inFlight = /* @__PURE__ */ new Set();
    chars = /* @__PURE__ */ new Map();
    discovered;
    operation(fn) {
      if (!this.active || this.poisoned) return Promise.reject(new Error("BLE session closed; obtain a new device session"));
      if (this.pending >= maxPending) return Promise.reject(new Error("BLE operation queue is full"));
      this.pending++;
      const task = this.tail.then(async () => {
        if (!this.active || this.poisoned) throw new Error("BLE session closed");
        let timer;
        try {
          const native = fn();
          this.inFlight.add(native);
          void native.then(() => this.inFlight.delete(native), () => this.inFlight.delete(native));
          return await Promise.race([native, new Promise((_, reject) => {
            timer = setTimeout(() => {
              this.poisoned = true;
              void this.close().catch(report);
              reject(new Error("Native BLE operation timed out; session closed"));
            }, timeout);
          })]);
        } finally {
          clearTimeout(timer);
        }
      });
      this.tail = task.catch(() => {
      });
      return task.finally(() => {
        this.pending--;
      });
    }
    async connect() {
      if (this.active || this.poisoned || shared.has(this.device.id)) throw new Error("BLE device already owned, or session cannot be reused");
      shared.set(this.device.id, this);
      this.active = true;
      try {
        await this.operation(async () => {
          await client.connect(this.device.id, () => {
            void this.close(false);
          });
          if (!this.active) {
            await client.disconnect(this.device.id);
            throw new Error("BLE connect completed after session closed");
          }
          if (client.getServices) {
            const services = await client.getServices(this.device.id);
            if (!this.active) {
              await client.disconnect(this.device.id);
              throw new Error("BLE discovery completed after session closed");
            }
            if (services.length > 64 || services.some((s) => s.characteristics.length > 128)) throw new RangeError("Native BLE service inventory exceeds limit");
            this.discovered = new Map(services.map((s) => [normalizeBleUuid(s.uuid), new Map(s.characteristics.map((c) => [normalizeBleUuid(c.uuid), { ...c.properties }]))]));
            if (this.device.requiredServices.some((s) => !this.discovered.has(s))) throw new Error("Native device does not expose all required services");
          }
          this.connected = true;
        });
        if (!this.active) throw new Error("BLE device disconnected during connect");
        return this;
      } catch (error) {
        await this.close();
        throw error;
      }
    }
    async getPrimaryService(uuid) {
      if (!this.connected) throw new Error("BLE device not connected");
      const service = normalizeBleUuid(uuid);
      if (this.discovered && !this.discovered.has(service)) throw new Error(`Native BLE service absent: ${service}`);
      return { getCharacteristic: async (input) => {
        const characteristic = normalizeBleUuid(input), key = `${service}/${characteristic}`;
        if (!this.connected) throw new Error("BLE device not connected");
        const properties = this.discovered?.get(service)?.get(characteristic);
        if (this.discovered && !properties) throw new Error(`Native BLE characteristic absent: ${characteristic}`);
        let result = this.chars.get(key);
        if (!result) {
          result = new NativeCharacteristic(this, this.device.id, service, characteristic, properties);
          this.chars.set(key, result);
        }
        return result;
      } };
    }
    disconnect() {
      void this.close().catch(report);
    }
    async close(native = true) {
      if (this.closing) return this.closing;
      if (!this.active) return;
      this.active = false;
      this.connected = false;
      this.poisoned = true;
      for (const characteristic of this.chars.values()) characteristic.invalidate();
      this.device.dispatchEvent(new Event("gattserverdisconnected"));
      this.closing = (async () => {
        let timer;
        try {
          if (native) await Promise.race([client.disconnect(this.device.id), new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error("Native BLE disconnect timed out; device remains quarantined")), timeout);
          })]);
          void Promise.allSettled([...this.inFlight]).then(() => {
            if (shared.get(this.device.id) === this) shared.delete(this.device.id);
          });
        } finally {
          clearTimeout(timer);
        }
      })();
      return this.closing;
    }
  }
  class NativeCharacteristic extends EventTarget {
    constructor(gatt, id, service, uuid, properties) {
      super();
      this.gatt = gatt;
      this.id = id;
      this.service = service;
      this.uuid = uuid;
      this.properties = properties;
    }
    gatt;
    id;
    service;
    uuid;
    properties;
    value;
    notifications = false;
    valid = true;
    invalidate() {
      this.valid = false;
      this.notifications = false;
    }
    async readValue() {
      const value = await this.gatt.operation(() => client.read(this.id, this.service, this.uuid));
      if (value.byteLength > maxBytes) throw new RangeError("BLE read exceeds byte limit");
      return copy(value);
    }
    async startNotifications() {
      if (this.notifications) return this;
      await this.gatt.operation(async () => {
        await client.startNotifications(this.id, this.service, this.uuid, (value) => {
          if (!this.valid || !this.gatt.connected) return;
          if (value.byteLength > maxBytes) {
            report(new RangeError("BLE notification exceeds byte limit"));
            this.gatt.disconnect();
            return;
          }
          this.value = copy(value);
          this.dispatchEvent(new Event("characteristicvaluechanged"));
        });
        if (!this.valid) {
          await client.stopNotifications(this.id, this.service, this.uuid);
          return;
        }
        this.notifications = true;
      });
      return this;
    }
    async stopNotifications() {
      if (!this.notifications) return this;
      await this.gatt.operation(() => client.stopNotifications(this.id, this.service, this.uuid));
      this.notifications = false;
      return this;
    }
    async writeValueWithResponse(bytes) {
      const value = copy(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
      await this.gatt.operation(() => client.write(this.id, this.service, this.uuid, value));
    }
    async writeValueWithoutResponse(bytes) {
      const value = copy(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
      await this.gatt.operation(() => client.writeWithoutResponse(this.id, this.service, this.uuid, value));
    }
    /** UART only: explicit fragmentation, never applied implicitly to control point packets. */
    async writeChunks(bytes, chunkBytes = 20, withoutResponse = false) {
      bounded(chunkBytes, 512);
      if (bytes.byteLength > 1048576) throw new RangeError("UART command exceeds limit");
      for (let at = 0; at < bytes.length; at += chunkBytes) {
        const chunk = bytes.slice(at, at + chunkBytes);
        if (withoutResponse) await this.writeValueWithoutResponse(chunk);
        else await this.writeValueWithResponse(chunk);
      }
    }
  }
  return {
    transport: "capacitor-ble",
    async initialize(settings) {
      await client.initialize(settings);
      ready = true;
    },
    isEnabled: () => client.isEnabled(),
    async getMtu(id) {
      const device = devices.get(id);
      if (!device?.gatt.connected || !client.getMtu) throw new Error("Connected native device and getMtu capability required");
      const mtu = await device.gatt.operation(() => client.getMtu(id));
      if (!Number.isInteger(mtu) || mtu < 23 || mtu > 517) throw new RangeError("Native MTU outside 23..517");
      return mtu;
    },
    async requestDevice(options2) {
      if (!ready) throw new Error("Call and await native BLE initialize() first");
      if (options2.filters.length !== 1) throw new TypeError("Native chooser accepts exactly one filter; OR filters cannot be represented faithfully");
      const filter = options2.filters[0];
      if (!filter.services?.length && !filter.name && !filter.namePrefix) throw new TypeError("A service or name filter is required");
      const result = await client.requestDevice({ ...filter, services: filter.services?.map(normalizeBleUuid), optionalServices: options2.optionalServices?.map(normalizeBleUuid) });
      if (!result.deviceId) throw new Error("Native chooser returned no device ID");
      if (shared.has(result.deviceId)) throw new Error("BLE device already owned");
      if ((filter.services?.length ?? 0) > 1 && !client.getServices) throw new Error("Multiple mandatory services require native service discovery");
      const device = new CapacitorDevice(result.deviceId, result.name, filter.services?.map(normalizeBleUuid) ?? []);
      devices.set(result.deviceId, device);
      return device;
    },
    async close() {
      const result = await Promise.allSettled([...devices.values()].map((d) => d.gatt.close()));
      devices.clear();
      const failed = result.find((r) => r.status === "rejected");
      if (failed?.status === "rejected") throw failed.reason;
    }
  };
}

// ../../health-codec-capacitor-ble/dist/index.js
function createNativeBluetooth(options) {
  return createCapacitorBluetooth(BleClient, options);
}

// ../../health-codec-zepp/app/lib/metric-catalog.js
var defaultMetrics = ["heartRate", "steps", "sleep"];
var passiveFields = {
  calories: ["current", "target"],
  distance: ["current"],
  standing: ["current", "target"],
  fatBurning: ["current", "target"],
  pai: ["total", "today"],
  bloodOxygen: ["value", "time", "retCode"],
  stress: ["value", "time"],
  skinTemperature: ["current", "time"],
  wearStatus: ["status"],
  battery: ["current"]
};
var foregroundFields = {
  accelerometer: { permission: "device:os.accelerometer", unit: "cm/s\xB2", limit: 2048, width: 4 },
  gyroscope: { permission: "device:os.gyroscope", unit: "deg/s", limit: 2048, width: 4 },
  location: { permission: "device:os.geolocation", unit: "WGS84 degrees", limit: 256, width: 3 },
  barometer: { permission: "device:os.barometer", unit: "hPa, m", limit: 256, width: 3 },
  compass: { permission: "device:os.compass", unit: "degrees", limit: 256, width: 2 }
};
var foregroundMetrics = Object.keys(foregroundFields);
var liveSampleLimit = 512;
var updateMetrics = ["steps", "calories", "distance", "standing", "fatBurning", "bloodOxygen", "stress", "wearStatus", "battery"];
var updateSampleLimit = 256;

// ../../health-codec-zepp/lib/data.mjs
var sensorMetrics = Object.freeze([...defaultMetrics, ...Object.keys(passiveFields), ...foregroundMetrics]);
var sensorSchema = "health-codec.zepp.snapshot.v1";
var validTime = (value) => Number.isSafeInteger(value) && value >= 0 && value <= 864e13;
var validDropped = (value) => Number.isSafeInteger(value) && value >= 0;
function validateSnapshot(input) {
  input = JSON.parse(canonicalJson(input));
  if (!input || input.schema !== sensorSchema || !validTime(input.observedAt)) throw Error("invalid-snapshot");
  const keys = Object.keys(input);
  if (keys.some((key) => !["schema", "observedAt", "capture", "device", "part", ...sensorMetrics].includes(key))) throw Error("unknown-snapshot-field");
  if (input.part !== void 0 && (!Number.isInteger(input.part) || input.part < 0 || input.part >= 64)) throw Error("invalid-snapshot-part");
  const found = sensorMetrics.filter((key) => input[key] !== void 0);
  if (!found.length) throw Error("no-selected-metrics");
  for (const metric of found) {
    if (!input[metric] || typeof input[metric] !== "object" || Array.isArray(input[metric])) throw Error("invalid-metric");
    const allowed = metric === "heartRate" ? ["current", "last", "resting", "samples", "dropped"] : metric === "steps" ? ["current", "target"] : metric === "sleep" ? ["info", "stages", "stageConstants"] : foregroundMetrics.includes(metric) ? ["samples", "dropped"] : passiveFields[metric];
    const reading = input[metric];
    const hasUpdates = updateMetrics.includes(metric);
    if (Object.keys(reading).some((key) => !allowed.includes(key) && !(hasUpdates && (key === "updates" || key === "dropped")))) throw Error("unknown-metric-field");
    if (hasUpdates && (reading.updates !== void 0 || reading.dropped !== void 0)) {
      const { updates, dropped } = reading;
      if (input.capture !== "foreground-live" || dropped !== void 0 && !validDropped(dropped) || !Array.isArray(updates) || !updates.length || updates.length > updateSampleLimit || updates.some((point) => {
        if (!point || typeof point !== "object" || Array.isArray(point) || !validTime(point.observedAt)) return true;
        const { observedAt, ...native } = point;
        return !Object.keys(native).length || Object.keys(native).some((key) => !allowed.includes(key) || !Number.isFinite(native[key]));
      })) throw Error("invalid-metric-updates");
    }
  }
  const finite2 = (value) => value === void 0 || value === null || typeof value === "number" && Number.isFinite(value);
  for (const key of ["current", "last", "resting"]) if (input.heartRate && !finite2(input.heartRate[key])) throw Error("invalid-heart-rate");
  for (const key of ["current", "target"]) if (input.steps && !finite2(input.steps[key])) throw Error("invalid-steps");
  for (const metric of Object.keys(passiveFields)) {
    if (input[metric] && (!Object.keys(input[metric]).length || passiveFields[metric].some((field) => input[metric][field] !== void 0 && !Number.isFinite(input[metric][field])))) {
      throw Error("invalid-passive-reading");
    }
  }
  if (input.heartRate) {
    const { samples, dropped } = input.heartRate;
    if (samples !== void 0 && (!Array.isArray(samples) || samples.length > liveSampleLimit || samples.some((point) => !point || Object.keys(point).length !== 2 || !Number.isFinite(point.bpm) || !validTime(point.observedAt)))) {
      throw Error("invalid-heart-rate-batch");
    }
    if (dropped !== void 0 && !validDropped(dropped)) throw Error("invalid-heart-rate-batch");
  }
  for (const metric of foregroundMetrics) {
    if (!input[metric]) continue;
    const { samples, dropped } = input[metric];
    if (input.capture !== "foreground-live" || !validDropped(dropped) || !Array.isArray(samples) || !samples.length || samples.length > foregroundFields[metric].limit || samples.some((point) => !Array.isArray(point) || point.length !== foregroundFields[metric].width || !validTime(point[0]) || !point.every(Number.isFinite) || metric === "location" && (Math.abs(point[1]) > 90 || Math.abs(point[2]) > 180) || metric === "compass" && (point[1] < 0 || point[1] > 360))) throw Error("invalid-foreground-batch");
  }
  const numericObject = (value, allowed) => {
    if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((key) => !allowed.includes(key) || typeof value[key] !== "number" || !Number.isFinite(value[key]))) throw Error("invalid-sleep");
  };
  if (input.sleep) {
    const { info, stages, stageConstants } = input.sleep;
    if (info !== void 0) numericObject(info, ["score", "deepTime", "startTime", "endTime", "totalTime"]);
    if (stages !== void 0) {
      if (!Array.isArray(stages) || stages.length > 2048) throw Error("invalid-sleep");
      for (const stage of stages) {
        numericObject(stage, ["model", "start", "stop"]);
        if (["model", "start", "stop"].some((key) => typeof stage[key] !== "number")) throw Error("invalid-sleep");
      }
    }
    if (stageConstants !== void 0) numericObject(stageConstants, ["WAKE_STAGE", "REM_STAGE", "LIGHT_STAGE", "DEEP_STAGE"]);
  }
  if (input.capture !== void 0 && !["manual", "background-passive", "foreground-live"].includes(input.capture)) throw Error("invalid-capture");
  if (input.device !== void 0 && (typeof input.device !== "object" || !input.device || Array.isArray(input.device) || Object.keys(input.device).some((k) => !["model", "sourceCode", "width", "height"].includes(k)))) throw Error("invalid-device");
  if (input.device?.sourceCode !== void 0 && (!Number.isSafeInteger(input.device.sourceCode) || input.device.sourceCode < 0)) throw Error("invalid-device");
  if (input.device && (input.device.model !== void 0 && (typeof input.device.model !== "string" || input.device.model.length > 128) || ["width", "height"].some((key) => input.device[key] !== void 0 && (!Number.isInteger(input.device[key]) || input.device[key] <= 0 || input.device[key] > 4096)))) throw Error("invalid-device");
  const text2 = JSON.stringify(input);
  if (text2.length > 131072 || /"(?:access_token|refresh_token|authorization|client_secret)"\s*:/i.test(text2)) throw Error("invalid-snapshot");
  return JSON.parse(text2);
}
function canonicalJson(input) {
  let nodes = 0;
  const visit = (value, depth) => {
    if (++nodes > 32768 || depth > 24) throw Error("data-limit");
    if (value === null || typeof value === "boolean" || typeof value === "string") return value;
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (Array.isArray(value)) return value.map((item) => visit(item, depth + 1));
    if (value && typeof value === "object" && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
      const result = /* @__PURE__ */ Object.create(null);
      for (const key of Object.keys(value).sort()) {
        const field = Object.getOwnPropertyDescriptor(value, key);
        if (!field || !("value" in field)) throw Error("invalid-json");
        result[key] = visit(field.value, depth + 1);
      }
      return result;
    }
    throw Error("invalid-json");
  };
  return JSON.stringify(visit(input, 0));
}
async function sha256(text2) {
  const bytes = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text2));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function summarizeSnapshot(snapshot) {
  const quantities = {};
  if (snapshot.heartRate) {
    const { samples, dropped, ...values } = snapshot.heartRate;
    quantities.heartRate = { ...values, unit: "bpm" };
    if (samples !== void 0) quantities.heartRate.sampleCount = samples.length;
    if (dropped !== void 0) quantities.heartRate.dropped = dropped;
  }
  const summarizeUpdates = (reading) => {
    const { updates, ...native } = reading;
    return updates ? { ...native, sampleCount: updates.length } : native;
  };
  if (snapshot.steps) quantities.steps = { ...summarizeUpdates(snapshot.steps), unit: "count" };
  if (snapshot.sleep) quantities.sleep = { totalMinutes: snapshot.sleep.info?.totalTime ?? null, score: snapshot.sleep.info?.score ?? null };
  for (const metric of Object.keys(passiveFields)) if (snapshot[metric]) quantities[metric] = summarizeUpdates(snapshot[metric]);
  for (const metric of foregroundMetrics) {
    const series = snapshot[metric];
    if (series) quantities[metric] = { unit: foregroundFields[metric].unit, sampleCount: series.samples.length, dropped: series.dropped };
  }
  return quantities;
}

// ../../health-codec-zepp/lib/google-drive.mjs
var origin = "https://www.googleapis.com";
var schema = "health-codec.drive.dataset.v1";
var fields = "id,name,mimeType,parents,resourceKey,webViewLink,owners(permissionId,me),capabilities(canEdit,canShare),appProperties,trashed";
var fileId = (value) => {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(value)) throw Error("invalid-file-id");
  return value;
};
var opaqueId = (value) => {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw Error("invalid-dataset-id");
  return value;
};
var DriveError = class extends Error {
  constructor(code, status, retryAfterMs) {
    super(code);
    this.name = "DriveError";
    this.code = code;
    this.status = status;
    this.retryAfterMs = retryAfterMs;
  }
};
function requestDeadline(parent, timeoutMs) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeoutMs);
  parent?.addEventListener("abort", abort, { once: true });
  if (parent?.aborted) abort();
  return { signal: controller.signal, close() {
    clearTimeout(timer);
    parent?.removeEventListener("abort", abort);
  } };
}
function createDriveFetchRequest({ fetch: fetcher = globalThis.fetch, maxBytes = 2 * 1024 * 1024, timeoutMs = 15e3, sheets = false } = {}) {
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 16 * 1024 * 1024 || !Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 12e4) throw Error("invalid-transport-limits");
  return async (input) => {
    const url = new URL(input.url);
    const drive = url.origin === origin && /^\/(?:upload\/)?drive\/v3\//.test(url.pathname);
    const spreadsheet = sheets && url.origin === "https://sheets.googleapis.com" && /^\/v4\/spreadsheets\//.test(url.pathname);
    if (url.username || url.password || url.hash || !(drive || spreadsheet)) throw Error("invalid-google-origin");
    if (input.signal !== void 0 && !(input.signal instanceof AbortSignal)) throw Error("invalid-signal");
    if (input.signal?.aborted) throw new DriveError("aborted");
    const deadline = requestDeadline(input.signal, timeoutMs);
    try {
      return await send(input, url, deadline.signal);
    } finally {
      deadline.close();
    }
  };
  async function send(input, url, signal) {
    let response;
    try {
      response = await fetcher(url.href, {
        method: input.method || "GET",
        headers: input.headers,
        body: input.body,
        signal,
        redirect: "error",
        credentials: "omit",
        referrerPolicy: "no-referrer"
      });
    } catch {
      throw new DriveError(input.signal?.aborted ? "aborted" : "temporary");
    }
    if (signal.aborted) {
      await response.body?.cancel();
      throw new DriveError(input.signal?.aborted ? "aborted" : "temporary");
    }
    const declared = Number(response.headers.get("content-length"));
    if (declared > maxBytes) {
      await response.body?.cancel();
      throw new DriveError("response-limit");
    }
    const chunks = [];
    let size = 0;
    if (response.body) {
      const reader = response.body.getReader();
      try {
        for (; ; ) {
          const part = await reader.read();
          if (part.done) break;
          size += part.value.byteLength;
          if (size > maxBytes) {
            await reader.cancel();
            throw new DriveError("response-limit");
          }
          chunks.push(part.value);
        }
      } catch (error) {
        if (error instanceof DriveError) throw error;
        throw new DriveError(input.signal?.aborted ? "aborted" : "temporary");
      } finally {
        reader.releaseLock();
      }
    }
    if (signal.aborted) throw new DriveError(input.signal?.aborted ? "aborted" : "temporary");
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    if (!response.ok) {
      let body;
      try {
        body = JSON.parse(new TextDecoder().decode(bytes));
      } catch {
      }
      const reasons = body?.error?.errors?.map((error) => error.reason) || [];
      const quota = response.status === 429 || response.status === 403 && reasons.some((reason) => ["rateLimitExceeded", "userRateLimitExceeded", "quotaExceeded"].includes(reason));
      const retry = response.headers.get("retry-after");
      const delay = retry && /^\d+$/.test(retry) ? Math.min(Number(retry) * 1e3, 864e5) : void 0;
      throw new DriveError(quota ? "quota" : response.status === 401 ? "sign-in-required" : response.status === 409 ? "already-exists" : response.status === 403 ? "forbidden" : response.status === 404 ? "not-found" : response.status >= 500 ? "temporary" : "google-error", response.status, delay);
    }
    const text2 = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { data: input.format === "text" ? text2 : text2 ? JSON.parse(text2) : null };
  }
}
function createGoogleDriveArchive({ request = createDriveFetchRequest(), getAccessToken, expectedPermissionId, maxBatches = 4096 } = {}) {
  if (typeof getAccessToken !== "function" || typeof expectedPermissionId !== "string" || !expectedPermissionId) throw Error("google-account-required");
  if (!Number.isInteger(maxBatches) || maxBatches < 1 || maxBatches > 1e4) throw Error("invalid-index-limit");
  let busy = false, closed = false;
  const check = () => {
    if (closed) throw new DriveError("closed");
  };
  const send = async (path, input = {}) => {
    check();
    const token = await getAccessToken();
    check();
    if (typeof token !== "string" || !token || /[\r\n]/.test(token)) throw new DriveError("sign-in-required");
    const result = await request({ ...input, url: origin + path, headers: { ...input.headers, authorization: `Bearer ${token}` } });
    check();
    return result.data;
  };
  const owned = (metadata2) => {
    if (metadata2.trashed || !metadata2.owners?.some((owner) => owner.me === true && owner.permissionId === expectedPermissionId)) throw new DriveError("owner-mismatch");
    return metadata2;
  };
  const account = async () => {
    const about = await send("/drive/v3/about?fields=user(permissionId,displayName,emailAddress)");
    if (about.user?.permissionId !== expectedPermissionId) throw new DriveError("owner-mismatch");
    return about.user;
  };
  const metadata = async (id) => send(`/drive/v3/files/${fileId(id)}?fields=${encodeURIComponent(fields)}`);
  const jsonFile = async (id) => JSON.parse(await send(`/drive/v3/files/${fileId(id)}?alt=media`, { format: "text" }));
  const single = async (fn) => {
    check();
    if (busy) throw new DriveError("busy");
    busy = true;
    try {
      return await fn();
    } finally {
      busy = false;
    }
  };
  const ids = async (count) => {
    const result = await send(`/drive/v3/files/generateIds?count=${count}&space=drive&type=files`);
    if (!Array.isArray(result.ids) || result.ids.length !== count) throw new DriveError("protocol");
    return result.ids.map(fileId);
  };
  const upload = async (metadata2, text2) => {
    const boundary = "health_codec_" + crypto.randomUUID().replaceAll("-", "");
    const body = `--${boundary}\r
Content-Type: application/json; charset=UTF-8\r
\r
${JSON.stringify(metadata2)}\r
--${boundary}\r
Content-Type: application/json; charset=UTF-8\r
\r
${text2}\r
--${boundary}--\r
`;
    return send("/upload/drive/v3/files?uploadType=multipart&fields=" + encodeURIComponent(fields), { method: "POST", body, headers: { "content-type": `multipart/related; boundary=${boundary}` } });
  };
  const binding = async (dataset) => {
    await account();
    const folder = owned(await metadata(dataset.folderId));
    const index = owned(await metadata(dataset.manifestId));
    if (folder.mimeType !== "application/vnd.google-apps.folder" || folder.appProperties?.healthCodecDataset !== dataset.datasetId || !index.parents?.includes(dataset.folderId) || index.appProperties?.healthCodecDataset !== dataset.datasetId) throw new DriveError("dataset-mismatch");
    return { folder, index };
  };
  const manifest = async (dataset) => {
    const data = await jsonFile(dataset.manifestId);
    validateManifest(data);
    if (data.datasetId !== dataset.datasetId || data.folderId !== dataset.folderId) throw new DriveError("dataset-mismatch");
    return data;
  };
  const permissions = async (id) => {
    const result = [];
    let pageToken;
    do {
      const q = new URLSearchParams({ fields: "nextPageToken,permissions(id,type,role,emailAddress,allowFileDiscovery,permissionDetails)", pageSize: "100" });
      if (pageToken) q.set("pageToken", pageToken);
      const page = await send(`/drive/v3/files/${fileId(id)}/permissions?${q}`);
      if (!Array.isArray(page.permissions) || result.length + page.permissions.length > 1e3) throw new DriveError("permission-limit");
      result.push(...page.permissions);
      if (pageToken && pageToken === page.nextPageToken) throw new DriveError("protocol");
      pageToken = page.nextPageToken;
    } while (pageToken);
    return result;
  };
  return Object.freeze({
    close() {
      closed = true;
    },
    getAccount: account,
    /** Allocate once and durably save the returned plan BEFORE createDataset. Retrying uses the same Drive IDs. */
    prepareDataset: () => single(async () => {
      await account();
      const [folderId, manifestId] = await ids(2);
      return { datasetId: crypto.randomUUID(), folderId, manifestId, createdAt: Date.now() };
    }),
    createDataset: (plan, name = "Health Codec \xB7 Zepp sensors") => single(async () => {
      opaqueId(plan.datasetId);
      fileId(plan.folderId);
      fileId(plan.manifestId);
      if (typeof name !== "string" || !name.trim() || name.length > 100 || !Number.isSafeInteger(plan.createdAt)) throw Error("invalid-dataset");
      await account();
      const props = { healthCodecDataset: plan.datasetId, healthCodecSchema: "1" };
      try {
        await send("/drive/v3/files?fields=" + encodeURIComponent(fields), {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ id: plan.folderId, name, mimeType: "application/vnd.google-apps.folder", appProperties: props, writersCanShare: false })
        });
      } catch (error) {
        if (error.status !== 409) throw error;
      }
      const folder = owned(await metadata(plan.folderId));
      if (folder.mimeType !== "application/vnd.google-apps.folder" || folder.appProperties?.healthCodecDataset !== plan.datasetId) throw new DriveError("dataset-mismatch");
      const initial = {
        schema,
        datasetId: plan.datasetId,
        folderId: plan.folderId,
        createdAt: plan.createdAt,
        source: "zepp-os",
        units: { heartRate: "bpm", steps: "count", sleepDuration: "minutes", sleepStageTime: "minutes-from-native-local-midnight" },
        batches: []
      };
      try {
        await upload({ id: plan.manifestId, name: "dataset.json", mimeType: "application/json", parents: [plan.folderId], appProperties: props }, canonicalJson(initial));
      } catch (error) {
        if (error.status !== 409) throw error;
      }
      await binding(plan);
      await manifest(plan);
      return { ...plan };
    }),
    /** Up to 128 immutable snapshots per batch. Host chooses a participant-scoped device ID, never from untrusted sensor JSON. */
    prepareBatch: (dataset, snapshots, { deviceId, receivedAt = Date.now() } = {}) => single(async () => {
      opaqueId(deviceId);
      if (!Array.isArray(snapshots) || !snapshots.length || snapshots.length > 128 || !Array.isArray(receivedAt) && (!Number.isSafeInteger(receivedAt) || receivedAt < 0)) throw Error("invalid-batch");
      opaqueId(dataset.datasetId);
      const data = [];
      if (Array.isArray(receivedAt) && receivedAt.length !== snapshots.length) throw Error("invalid-receipt-times");
      for (const [position, input] of snapshots.entries()) {
        const raw = validateSnapshot(input);
        const receipt = Array.isArray(receivedAt) ? receivedAt[position] : receivedAt;
        if (!Number.isSafeInteger(receipt) || receipt < 0) throw Error("invalid-receipt-time");
        const id2 = await sha256(canonicalJson({ datasetId: dataset.datasetId, deviceId, raw }));
        data.push({ id: id2, observedAt: raw.observedAt, receivedAt: receipt, source: { provider: "zepp-os", deviceId, capture: raw.capture || "manual" }, data: raw, summary: summarizeSnapshot(raw) });
      }
      const text2 = canonicalJson({ schema: "health-codec.drive.batch.v1", datasetId: dataset.datasetId, records: data });
      if (new TextEncoder().encode(text2).length > 1024 * 1024) throw Error("batch-limit");
      await binding(dataset);
      const hash = await sha256(text2), [id] = await ids(1);
      return {
        datasetId: dataset.datasetId,
        fileId: id,
        sha256: hash,
        text: text2,
        count: data.length,
        startTimeMs: Math.min(...data.map((row) => row.observedAt)),
        endTimeMs: Math.max(...data.map((row) => row.observedAt))
      };
    }),
    /** Persist a prepared batch before this call. Retain it until both upload and index update succeed.
     * One writer per dataset: serialize through the host queue/lease. No distributed Drive transaction is claimed.
     */
    commitBatch: (dataset, batch) => single(async () => {
      await binding(dataset);
      if (batch.datasetId !== dataset.datasetId || await sha256(batch.text) !== batch.sha256) throw new DriveError("batch-mismatch");
      const decoded = await parseDriveBatch(batch.text, batch.sha256);
      if (decoded.datasetId !== dataset.datasetId || decoded.records.length !== batch.count || Math.min(...decoded.records.map((row) => row.observedAt)) !== batch.startTimeMs || Math.max(...decoded.records.map((row) => row.observedAt)) !== batch.endTimeMs) throw new DriveError("batch-mismatch");
      let index = await manifest(dataset);
      const existing = index.batches.find((row) => row.fileId === batch.fileId || row.sha256 === batch.sha256);
      if (existing) {
        if (existing.sha256 !== batch.sha256) throw new DriveError("batch-mismatch");
        return existing;
      }
      if (index.batches.length >= maxBatches) throw new DriveError("index-full-create-next-dataset");
      const descriptor = { fileId: fileId(batch.fileId), sha256: batch.sha256, count: batch.count, startTimeMs: batch.startTimeMs, endTimeMs: batch.endTimeMs };
      const metadataInput = { id: batch.fileId, name: `${new Date(batch.startTimeMs).toISOString().slice(0, 10)}-${batch.sha256.slice(0, 16)}.json`, mimeType: "application/json", parents: [dataset.folderId], appProperties: { healthCodecDataset: dataset.datasetId, healthCodecHash: batch.sha256 } };
      try {
        await upload(metadataInput, batch.text);
      } catch (error) {
        if (error.status !== 409) throw error;
        const current = owned(await metadata(batch.fileId));
        if (!current.parents?.includes(dataset.folderId) || current.appProperties?.healthCodecHash !== batch.sha256) throw new DriveError("batch-mismatch");
        const native = await send(`/drive/v3/files/${fileId(batch.fileId)}?alt=media`, { format: "text" });
        if (await sha256(native) !== batch.sha256) throw new DriveError("batch-mismatch");
      }
      const stored = await metadata(batch.fileId);
      if (stored.resourceKey) descriptor.resourceKey = stored.resourceKey;
      index = await manifest(dataset);
      if (!index.batches.some((row) => row.fileId === batch.fileId)) index.batches.push(descriptor);
      if (index.batches.length > maxBatches || canonicalJson(index).length > 1024 * 1024) throw new DriveError("index-full-create-next-dataset");
      await send(`/upload/drive/v3/files/${fileId(dataset.manifestId)}?uploadType=media`, { method: "PATCH", headers: { "content-type": "application/json" }, body: canonicalJson(index) });
      return descriptor;
    }),
    getManifest: (dataset) => single(async () => {
      await binding(dataset);
      return manifest(dataset);
    }),
    wearableSpreadsheet: (dataset, { create = false, id } = {}) => single(async () => {
      await binding(dataset);
      const mimeType = "application/vnd.google-apps.spreadsheet";
      const matches = (file2) => !file2.trashed && file2.mimeType === mimeType && file2.parents?.includes(dataset.folderId) && file2.appProperties?.healthCodecWearables === dataset.datasetId;
      if (id) {
        const file2 = owned(await metadata(id));
        if (!matches(file2)) throw new DriveError("sheet-binding-mismatch");
        return fileId(file2.id);
      }
      const q = `'${fileId(dataset.folderId)}' in parents and trashed = false and mimeType = '${mimeType}' and appProperties has { key='healthCodecWearables' and value='${opaqueId(dataset.datasetId)}' }`;
      const params = new URLSearchParams({ q, fields: `nextPageToken,files(${fields})`, pageSize: "2" });
      const result = await send("/drive/v3/files?" + params);
      if (!Array.isArray(result?.files) || result.files.some((file2) => !matches(file2))) throw new DriveError("sheet-binding-mismatch");
      if (result.files.length > 1 || result.nextPageToken) throw new DriveError("multiple-wearable-spreadsheets");
      if (result.files.length) return fileId(owned(result.files[0]).id);
      if (!create) return null;
      const file = await send("/drive/v3/files?fields=" + encodeURIComponent(fields), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Health Codec \xB7 Wearable readings",
          mimeType,
          parents: [dataset.folderId],
          appProperties: { healthCodecWearables: dataset.datasetId }
        })
      });
      if (!matches(file)) throw new DriveError("sheet-binding-mismatch");
      return fileId(owned(file).id);
    }),
    privateWearableSpreadsheet: (provider2, { create = false, id } = {}) => single(async () => {
      const config = provider2 === "google-health" ? { key: "healthCodecGoogleHealth", name: "Google Health" } : provider2 === "samsung-health" ? { key: "healthCodecSamsungHealth", name: "Samsung Health" } : provider2 === "healthkit" ? { key: "healthCodecAppleHealth", name: "Apple Health" } : null;
      if (!config) throw new DriveError("invalid-wearable-provider");
      await account();
      const mimeType = "application/vnd.google-apps.spreadsheet";
      let file = id ? await metadata(id) : null;
      if (!file) {
        const q = `trashed = false and mimeType = '${mimeType}' and appProperties has { key='${config.key}' and value='v1' } and 'me' in owners`;
        const query = new URLSearchParams({ q, fields: `nextPageToken,files(${fields})`, pageSize: "2" });
        const result = await send("/drive/v3/files?" + query);
        if (!Array.isArray(result?.files) || result.files.length > 1 || result.nextPageToken) throw new DriveError("multiple-" + provider2 + "-spreadsheets");
        file = result.files[0];
      }
      if (!file && create) file = await send("/drive/v3/files?fields=" + encodeURIComponent(fields), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Health Codec \xB7 " + config.name, mimeType, appProperties: { [config.key]: "v1" } })
      });
      if (!file) throw new DriveError(provider2 + "-spreadsheet-missing");
      if (owned(file).mimeType !== mimeType || file.appProperties?.[config.key] !== "v1") throw new DriveError("sheet-binding-mismatch");
      if ((await permissions(fileId(file.id))).some((entry) => entry.role !== "owner")) throw new DriveError(provider2 + "-spreadsheet-shared");
      return file.id;
    }),
    getSharing: (dataset) => single(async () => {
      const { folder, index } = await binding(dataset);
      return { permissions: await permissions(dataset.folderId), folder, index };
    }),
    /** Named access only; writer means the recipient can edit sensor files. Ownership transfer is deliberately separate. */
    shareWith: (dataset, { email, role = "reader" }) => single(async () => {
      await binding(dataset);
      if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !["reader", "writer"].includes(role)) throw Error("invalid-share");
      const current = (await permissions(dataset.folderId)).find((row) => row.type === "user" && row.emailAddress?.toLowerCase() === email.trim().toLowerCase());
      if (current?.role === "owner" || current?.role === role) return current;
      return send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions${current ? "/" + fileId(current.id) : ""}?${current ? "" : "sendNotificationEmail=false&"}fields=id,type,role,emailAddress`, { method: current ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(current ? { role } : { type: "user", role, emailAddress: email.trim() }) });
    }),
    /** Explicit owner action: anyone with the link can read all existing AND future files under this dataset folder. */
    setPublic: (dataset, enabled) => single(async () => {
      if (typeof enabled !== "boolean") throw Error("invalid-sharing-mode");
      await binding(dataset);
      const current = (await permissions(dataset.folderId)).filter((row) => row.type === "anyone");
      if (enabled) {
        if (current.length && current.every((row) => row.role === "reader" && row.allowFileDiscovery === false)) return current[0];
        if (current.length > 1) throw new DriveError("inspect-sharing-in-drive");
        return send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions${current[0] ? "/" + fileId(current[0].id) : ""}?fields=id,type,role,allowFileDiscovery`, { method: current[0] ? "PATCH" : "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...current[0] ? {} : { type: "anyone" }, role: "reader", allowFileDiscovery: false }) });
      }
      for (const row of current) await send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions/${fileId(row.id)}`, { method: "DELETE" });
      return { publicPermissionRemoved: true, permissions: await permissions(dataset.folderId) };
    }),
    revokeRecipient: (dataset, permissionId) => single(async () => {
      await binding(dataset);
      const current = (await permissions(dataset.folderId)).find((row) => row.id === permissionId);
      if (!current || current.role === "owner" || !["user", "group"].includes(current.type) || current.permissionDetails?.some((detail) => detail.inherited)) throw new DriveError("permission-not-removable");
      await send(`/drive/v3/files/${fileId(dataset.folderId)}/permissions/${fileId(permissionId)}`, { method: "DELETE" });
    })
  });
}
function validateManifest(value) {
  if (!value || value.schema !== schema || !Array.isArray(value.batches) || value.batches.length > 1e4) throw new DriveError("invalid-manifest");
  opaqueId(value.datasetId);
  fileId(value.folderId);
  if (!Number.isSafeInteger(value.createdAt) || value.createdAt < 0 || value.source !== "zepp-os" || !value.units || value.units.heartRate !== "bpm" || value.units.steps !== "count" || value.units.sleepDuration !== "minutes" || value.units.sleepStageTime !== "minutes-from-native-local-midnight") throw new DriveError("invalid-manifest");
  const ids = /* @__PURE__ */ new Set();
  for (const row of value.batches) {
    fileId(row.fileId);
    if (ids.has(row.fileId) || !/^[a-f0-9]{64}$/.test(row.sha256) || !Number.isInteger(row.count) || row.count < 1 || row.count > 128 || !Number.isSafeInteger(row.startTimeMs) || !Number.isSafeInteger(row.endTimeMs) || row.startTimeMs < 0 || row.startTimeMs > row.endTimeMs || row.endTimeMs > 864e13 || row.resourceKey !== void 0 && (typeof row.resourceKey !== "string" || !/^[A-Za-z0-9_-]{1,256}$/.test(row.resourceKey))) throw new DriveError("invalid-manifest");
    ids.add(row.fileId);
  }
  return value;
}
async function parseDriveBatch(text2, expectedSha256) {
  if (typeof text2 !== "string" || text2.length > 1024 * 1024 || !/^[a-f0-9]{64}$/.test(expectedSha256) || await sha256(text2) !== expectedSha256) throw new DriveError("batch-hash-mismatch");
  const value = JSON.parse(text2);
  if (value?.schema !== "health-codec.drive.batch.v1" || !Array.isArray(value.records) || !value.records.length || value.records.length > 128) throw new DriveError("invalid-batch");
  opaqueId(value.datasetId);
  for (const row of value.records) {
    if (!/^[a-f0-9]{64}$/.test(row.id) || !Number.isSafeInteger(row.receivedAt) || row.receivedAt < 0 || row.observedAt !== row.data?.observedAt || row.source?.provider !== "zepp-os") throw new DriveError("invalid-batch");
    opaqueId(row.source.deviceId);
    validateSnapshot(row.data);
    if (row.source.capture !== (row.data.capture || "manual") || canonicalJson(row.summary) !== canonicalJson(summarizeSnapshot(row.data))) throw new DriveError("record-summary-mismatch");
    if (await sha256(canonicalJson({ datasetId: value.datasetId, deviceId: row.source.deviceId, raw: row.data })) !== row.id) throw new DriveError("record-id-mismatch");
  }
  return value;
}

// ../../health-codec-zepp/lib/google-sheets.mjs
var wearableColumns = Object.freeze([
  "id",
  "observedAt",
  "metric",
  "value",
  "unit",
  "provider",
  "deviceId",
  "deviceType",
  "deviceModel",
  "deviceCode",
  "capture",
  "recordId",
  "x",
  "y",
  "z",
  "latitude",
  "longitude",
  "pressureHpa",
  "altitudeM",
  "headingDegrees",
  "dropped",
  "nativeJson"
]);
var wearableLastColumn = "V";
var cloudSyncTab = "Health Codec cloud sync";
var sheetOrigin = "https://sheets.googleapis.com/v4/spreadsheets/";
var wearableDayTitle = (time2) => "Readings " + new Date(time2).toISOString().slice(0, 10);
var cloudDayTitle = (time2) => "Cloud " + wearableDayTitle(time2);
function spreadsheetId(input) {
  const value = String(input ?? "").trim();
  if (/^[A-Za-z0-9_-]{1,256}$/.test(value)) return value;
  const match = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/([A-Za-z0-9_-]{1,256})(?:[/?#]|$)/.exec(value);
  if (!match) throw new DriveError("invalid-spreadsheet-id");
  return match[1];
}
function wearableSheetClient({ id, getAccessToken, request = createDriveFetchRequest({ sheets: true }), signal }) {
  const url = sheetOrigin + spreadsheetId(id);
  const send = async (path, body) => {
    if (signal?.aborted) throw new DriveError("aborted");
    const token = await getAccessToken();
    if (signal?.aborted) throw new DriveError("aborted");
    if (typeof token !== "string" || !token || /[\r\n]/.test(token)) throw new DriveError("sign-in-required");
    const headers = { authorization: "Bearer " + token };
    if (body) headers["content-type"] = "application/json";
    const result = await request({
      url: url + path,
      method: body ? "POST" : "GET",
      headers,
      ...body ? { body: JSON.stringify(body) } : {},
      signal
    });
    if (signal?.aborted) throw new DriveError("aborted");
    return result.data;
  };
  return {
    metadata: async () => {
      const fields2 = "sheets(properties(sheetId,title,hidden,gridProperties(rowCount,columnCount)))";
      const result = await send("?fields=" + encodeURIComponent(fields2));
      if (!Array.isArray(result?.sheets)) throw new DriveError("invalid-spreadsheet");
      return new Map(result.sheets.map((sheet) => [sheet.properties.title, sheet.properties]));
    },
    values: async (range) => {
      const result = await send("/values/" + encodeURIComponent(range) + "?valueRenderOption=UNFORMATTED_VALUE");
      if (!result || result.values !== void 0 && !Array.isArray(result.values)) throw new DriveError("invalid-spreadsheet");
      return result.values || [];
    },
    structure: (requests) => send(":batchUpdate", { requests }),
    write: (data) => send("/values:batchUpdate", { valueInputOption: "RAW", data })
  };
}

// ../../health-codec-zepp/lib/cloud-wearable-writer.mjs
var hiddenHeader = ["windowId", "revision", "blocks", "scope", "schema", "utcDay", "nextSheetRow"];
var version = "health-codec.cloud.sheets.v1";
var limit = 1e6;
var cells = wearableColumns.length;
var a1 = (title, range) => "'" + title + "'!" + range;
var hex = /^[a-f0-9]{64}$/;
var grid = (title, columnCount, rowCount) => ({ title, gridProperties: { columnCount, rowCount, frozenRowCount: 1 } });
var emptyRow = Array(cells).fill("");
var fail = (code) => {
  throw new DriveError(code);
};
function parseState(values, scope) {
  const header = values[0];
  if (!hiddenHeader.every((field, index) => header?.[index] === field) || header[7] !== version || header[8] !== scope) fail("cloud-sheet-binding-mismatch");
  const windows = /* @__PURE__ */ new Map(), days = /* @__PURE__ */ new Map();
  let nextWindow = 2, nextDay = 2;
  for (let i = 1; i < values.length; i++) {
    const [id, revision, rawBlocks, , , day, tail] = values[i];
    if (id) {
      const blocks = JSON.parse(rawBlocks);
      if (!hex.test(id) || !hex.test(revision) || windows.has(id) || !Array.isArray(blocks) || blocks.length > 14 || blocks.some((b) => !Array.isArray(b) || b.length !== 3 || !/^Cloud Readings \d{4}-\d{2}-\d{2}$/.test(b[0]) || !Number.isSafeInteger(b[1]) || b[1] < 2 || !Number.isSafeInteger(b[2]) || b[2] < 1 || b[2] > 5e3)) fail("invalid-cloud-sheet-state");
      windows.set(id, { index: i + 1, revision, blocks });
      nextWindow = i + 2;
    }
    if (day) {
      if (!/^Cloud Readings \d{4}-\d{2}-\d{2}$/.test(day) || !Number.isSafeInteger(tail) || tail < 2 || tail > 400001 || days.has(day)) fail("invalid-cloud-sheet-state");
      days.set(day, { index: i + 1, tail });
      nextDay = i + 2;
    }
  }
  return { windows, days, nextWindow, nextDay };
}
async function createCloudWearableWriter({ spreadsheet, scope, getAccessToken, request, signal, checkpoint = false }) {
  if (!hex.test(scope)) fail("invalid-cloud-sheet-scope");
  const client = wearableSheetClient({ id: spreadsheet, getAccessToken, request, signal });
  let tabs = await client.metadata(), stateTab = tabs.get(cloudSyncTab);
  if (!stateTab) {
    const ids = new Set([...tabs.values()].map((tab) => tab.sheetId));
    let sheetId = 1024002;
    while (ids.has(sheetId)) sheetId++;
    await client.structure([
      { addSheet: { properties: { sheetId, ...grid(cloudSyncTab, checkpoint ? 10 : 9, 100), hidden: true } } },
      { updateCells: {
        start: { sheetId, rowIndex: 0, columnIndex: 0 },
        rows: [{ values: [...hiddenHeader, version, scope].map((stringValue) => ({ userEnteredValue: { stringValue } })) }],
        fields: "userEnteredValue"
      } }
    ]);
    stateTab = { sheetId, gridProperties: { rowCount: 100, columnCount: checkpoint ? 10 : 9 } };
  }
  const state = parseState(await client.values(a1(cloudSyncTab, "A1:I")), scope);
  if (checkpoint && stateTab.gridProperties.columnCount !== 10) fail("cloud-sheet-binding-mismatch");
  let busy = false, poisoned = false;
  return {
    has(windowId) {
      return state.windows.has(windowId);
    },
    async getCheckpoint() {
      if (!checkpoint) fail("cloud-sheet-checkpoint-disabled");
      return (await client.values(a1(cloudSyncTab, "J1:J1")))[0]?.[0] || null;
    },
    async replace({ windowId, rows }) {
      const [result] = await this.replaceMany([{ windowId, rows }]);
      return result;
    },
    async replaceMany(windows, nextCheckpoint) {
      if (busy || poisoned) fail("cloud-sheet-reopen-required");
      if (!Array.isArray(windows) || windows.length > 128 || new Set(windows.map((window2) => window2.windowId)).size !== windows.length) fail("cloud-sheet-window-limit");
      if (nextCheckpoint !== void 0 && (!checkpoint || typeof nextCheckpoint !== "string" || nextCheckpoint.length > 49e3)) fail("cloud-sheet-checkpoint-limit");
      busy = true;
      try {
        const results = [], data = [], newTabs = /* @__PURE__ */ new Map(), targets = /* @__PURE__ */ new Map(), dayUpdates = /* @__PURE__ */ new Map();
        let stateRows = 1;
        for (const { windowId, rows } of windows) {
          if (!hex.test(windowId) || !Array.isArray(rows) || rows.length > 5e3) fail("cloud-sheet-window-limit");
          const groups = /* @__PURE__ */ new Map();
          const ids = /* @__PURE__ */ new Set();
          for (const row of rows) {
            if (!hex.test(row.id) || ids.has(row.id) || !Number.isSafeInteger(row.observedAt) || row.observedAt < 0 || row.observedAt >= 2534023008e5 || [row.metric, row.provider, row.deviceId, row.deviceType].some((value) => typeof value !== "string" || !value)) fail("invalid-cloud-sheet-row");
            ids.add(row.id);
            const title = cloudDayTitle(row.observedAt);
            if (!groups.has(title)) groups.set(title, []);
            groups.get(title).push(wearableColumns.map((key) => row[key] ?? ""));
          }
          const ordered = [...groups.entries()].sort(([left], [right]) => left.localeCompare(right));
          for (const [, values] of ordered) values.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
          if (groups.size > 14) fail("cloud-sheet-window-limit");
          const revision = await sha256(JSON.stringify(ordered));
          const old = state.windows.get(windowId);
          if (old?.revision === revision || !old && !rows.length) {
            results.push({ unchanged: true, rows: rows.length });
            continue;
          }
          const index = old?.index ?? state.nextWindow++;
          const previous = new Map((old?.blocks ?? []).map((block) => [block[0], block]));
          const blocks = [];
          stateRows = Math.max(stateRows, index);
          for (const title of /* @__PURE__ */ new Set([...ordered.map(([day]) => day), ...previous.keys()])) {
            const values = groups.get(title) ?? [];
            const oldBlock = previous.get(title);
            const day = state.days.get(title) ?? { index: state.nextDay++, tail: 2 };
            const tab = tabs.get(title);
            if (!tab && !newTabs.has(title) && day.tail !== 2 || oldBlock && oldBlock[1] + oldBlock[2] > day.tail) fail("invalid-cloud-sheet-state");
            const reuse = oldBlock && values.length <= oldBlock[2];
            const first = reuse ? oldBlock[1] : day.tail;
            const tail = reuse || !values.length ? day.tail : day.tail + values.length;
            if (tail > 400001) fail("cloud-sheet-day-full");
            (tab ? targets : newTabs).set(title, tail - 1);
            if (values.length) {
              const insertHeader = day.tail === 2;
              const padded = reuse ? [...values, ...Array(oldBlock[2] - values.length).fill(emptyRow)] : values;
              data.push({
                range: a1(title, "A" + (insertHeader ? 1 : first) + ":" + wearableLastColumn + (first + padded.length - 1)),
                values: insertHeader ? [wearableColumns, ...padded] : padded
              });
              blocks.push([title, first, values.length]);
            }
            if (oldBlock && (!reuse || !values.length)) {
              data.push({
                range: a1(title, "A" + oldBlock[1] + ":" + wearableLastColumn + (oldBlock[1] + oldBlock[2] - 1)),
                values: Array(oldBlock[2]).fill(emptyRow)
              });
            }
            if (!state.days.has(title) || tail !== day.tail) {
              dayUpdates.set(day.index, [title, tail]);
              state.days.set(title, { index: day.index, tail });
              stateRows = Math.max(stateRows, day.index);
            }
          }
          data.push({ range: a1(cloudSyncTab, "A" + index + ":C" + index), values: [[windowId, revision, canonicalJson(blocks)]] });
          state.windows.set(windowId, { index, revision, blocks });
          results.push({ unchanged: false, rows: rows.length });
        }
        for (const [index, row] of dayUpdates) data.push({ range: a1(cloudSyncTab, "F" + index + ":G" + index), values: [row] });
        if (nextCheckpoint !== void 0) data.push({ range: a1(cloudSyncTab, "J1:J1"), values: [[nextCheckpoint]] });
        if (!data.length) return results;
        if (new TextEncoder().encode(JSON.stringify(data)).length > limit) fail("cloud-sheet-window-limit");
        const structure = [...newTabs].map(([title, last]) => ({ addSheet: { properties: grid(title, cells, Math.ceil(last / 250) * 250) } }));
        targets.set(cloudSyncTab, stateRows);
        for (const [title, target] of targets) {
          const tab = title === cloudSyncTab ? stateTab : tabs.get(title);
          if (tab.gridProperties.rowCount < target) structure.push({ appendDimension: {
            sheetId: tab.sheetId,
            dimension: "ROWS",
            length: Math.ceil((target - tab.gridProperties.rowCount) / 250) * 250
          } });
        }
        if (structure.length) {
          await client.structure(structure);
          tabs = await client.metadata();
          stateTab = tabs.get(cloudSyncTab);
        }
        await client.write(data);
        return results;
      } catch (error) {
        poisoned = true;
        throw error;
      } finally {
        busy = false;
      }
    }
  };
}

// ../../health-codec-zepp/lib/native-sheet-page.mjs
async function commitNativeSheetPage(writer, openWriter, windows, checkpoint, splitCheckpoint) {
  let written = 0, rows = 0;
  async function commit(start, end, cursor) {
    try {
      for (const result of await writer.replaceMany(windows.slice(start, end), cursor)) {
        if (!result.unchanged) {
          written++;
          rows += result.rows;
        }
      }
    } catch (error) {
      if (error.code !== "cloud-sheet-window-limit" || end - start < 2) throw error;
      writer = await openWriter();
      const middle = Math.floor((start + end) / 2);
      await commit(start, middle, splitCheckpoint);
      await commit(middle, end, cursor);
    }
  }
  await commit(0, windows.length, checkpoint);
  return { writer, written, rows };
}

// ../../health-codec-zepp/lib/samsung-health-rows.mjs
var samsungOrigin = "com.sec.android.app.shealth";
var samsungSheetMetrics = Object.freeze(["steps", "heartRate", "sleep", "bloodOxygen", "nutrition"]);
var deviceTypes = [
  "unknown",
  "watch",
  "phone",
  "scale",
  "ring",
  "head-mounted",
  "fitness-band",
  "chest-strap",
  "smart-display",
  "consumer-medical-device",
  "glasses",
  "hearable",
  "fitness-machine",
  "fitness-equipment",
  "portable-computer",
  "meter"
];
var asleep = /* @__PURE__ */ new Set(["asleep", "light", "deep", "rem"]);
var maxDate = 2534023008e5;
function sleepMinutes(stages) {
  const intervals = stages.filter((stage) => asleep.has(stage.stage)).sort((a, b) => a.startTimeMs - b.startTimeMs);
  if (!intervals.length) return void 0;
  let end = 0, duration = 0;
  for (const interval of intervals) {
    duration += Math.max(0, interval.endTimeMs - Math.max(end, interval.startTimeMs));
    end = Math.max(end, interval.endTimeMs);
  }
  return duration / 6e4;
}
async function samsungSheetChange(change, metric, scope) {
  const record = change.type === "upsert" ? change.record : null;
  const id = record?.id ?? change.id;
  if (typeof id !== "string" || !id || record && (record.provider !== "health-connect" || record.metric !== metric || record.origin?.appId !== samsungOrigin)) throw Error("samsung-record-source-mismatch");
  const windowId = await sha256(canonicalJson([scope, metric, id]));
  if (!record) return { windowId, rows: [] };
  const origin2 = record.origin, model = origin2.model?.slice(0, 128);
  const deviceId = "hc-" + (await sha256(canonicalJson([scope, origin2.appId, origin2.deviceType ?? null, origin2.manufacturer ?? null, origin2.model ?? null]))).slice(0, 32);
  const base = {
    metric,
    provider: "samsung-health",
    deviceId,
    deviceType: deviceTypes[origin2.deviceType] ?? "unknown",
    capture: "health-connect",
    ...model ? { deviceModel: model } : {},
    ...origin2.deviceType === void 0 ? {} : { deviceCode: origin2.deviceType },
    recordId: windowId
  };
  const { source, id: rawId, origin: rawOrigin, timestampsMs, values, ...native } = record;
  const detail = canonicalJson({ ...native, origin: rawOrigin });
  const measured = (value2, unit) => Number.isFinite(value2) ? { value: value2, unit } : {};
  const row = (rowId, observedAt, fields2) => {
    if (!Number.isSafeInteger(observedAt) || observedAt < 0 || observedAt >= maxDate) throw Error("samsung-record-time-out-of-range");
    return { ...base, id: rowId, observedAt, ...fields2 };
  };
  if (record.kind === "series" && metric === "heartRate") {
    const occurrences = /* @__PURE__ */ new Map();
    const rows = await Promise.all(Array.from(timestampsMs, async (time2, index) => {
      const occurrence = occurrences.get(time2) ?? 0;
      occurrences.set(time2, occurrence + 1);
      return row(await sha256(canonicalJson([windowId, time2, occurrence])), time2, measured(values[index], record.unit));
    }));
    return { windowId, rows };
  }
  let value = {};
  if (record.kind === "quantity") value = measured(record.value, record.unit);
  if (record.kind === "sleep") value = measured(sleepMinutes(record.stages), "min");
  if (record.kind === "nutrition") {
    const energy = record.nutrients.filter((item) => item.name === "energy" && item.unit === "kcal");
    if (energy.length === 1) value = measured(energy[0].value, "kcal");
  }
  return { windowId, rows: [row(
    windowId,
    record.kind === "sleep" ? record.endTimeMs : record.startTimeMs,
    { ...value, ...detail.length <= 49e3 ? { nativeJson: detail } : {} }
  )] };
}

// ../../health-codec-zepp/lib/samsung-sheets.mjs
var maxNativePages = 16;
function syncScope(client) {
  if (client?.provider !== "health-connect" || client.originAppIds?.length !== 1 || client.originAppIds[0] !== samsungOrigin || !client.source?.targetUserId || !client.source.deviceId) throw Error("invalid-samsung-sheet-source");
  return sha256(canonicalJson(["samsung-health", client.source.targetUserId, client.source.deviceId, samsungOrigin]));
}
async function readSamsungSheetStart({ client, spreadsheet, getAccessToken, request, signal }) {
  const writer = await createCloudWearableWriter({
    spreadsheet: spreadsheetId(spreadsheet),
    scope: await syncScope(client),
    getAccessToken,
    request,
    signal,
    checkpoint: true
  });
  const saved = await writer.getCheckpoint();
  if (!saved) return null;
  const state = JSON.parse(saved);
  if (state?.version !== 1 || !Number.isSafeInteger(state.fromTimeMs)) throw Error("invalid-samsung-sheet-checkpoint");
  return state.fromTimeMs;
}
function createSamsungSheetPublisher({ client, spreadsheet, getAccessToken, request, fromTimeMs, metrics = ["steps", "heartRate", "sleep"], clock = Date.now }) {
  const id = spreadsheetId(spreadsheet);
  if (client?.provider !== "health-connect" || client.originAppIds?.length !== 1 || client.originAppIds[0] !== samsungOrigin || !client.source?.targetUserId || !client.source.deviceId || !Number.isSafeInteger(fromTimeMs) || fromTimeMs < 0 || !Array.isArray(metrics) || !metrics.length || metrics.some((metric) => !samsungSheetMetrics.includes(metric)) || new Set(metrics).size !== metrics.length || typeof getAccessToken !== "function") throw Error("invalid-samsung-sheet-source");
  const selected = [...metrics];
  let busy = false;
  return Object.freeze({
    async sync({ signal, maxPages = 6 } = {}) {
      if (busy) throw Error("samsung-sheet-busy");
      if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > maxNativePages) throw Error("invalid-samsung-page-budget");
      busy = true;
      try {
        const now = clock();
        if (!Number.isSafeInteger(now) || fromTimeMs >= now) throw Error("invalid-samsung-history-start");
        const scope = await syncScope(client);
        const { readAccess } = await client.readAccess(selected, { signal });
        const missingPermissions = selected.filter((metric) => readAccess[metric] !== "granted");
        if (missingPermissions.length === selected.length) return { pages: 0, written: 0, rows: 0, pending: false, missingPermissions };
        const openWriter = () => createCloudWearableWriter({ spreadsheet: id, scope, getAccessToken, request, signal, checkpoint: true });
        let writer = await openWriter();
        const saved = await writer.getCheckpoint();
        const savedState = saved ? JSON.parse(saved) : { version: 1, fromTimeMs, checkpoints: {} };
        if (savedState?.version !== 1 || savedState.fromTimeMs !== fromTimeMs) throw Error("samsung-sheet-history-start-mismatch");
        const { checkpoints } = savedState;
        if (!checkpoints || typeof checkpoints !== "object" || Array.isArray(checkpoints) || Object.keys(checkpoints).some((metric) => !samsungSheetMetrics.includes(metric))) throw Error("invalid-samsung-sheet-checkpoint");
        let pages = 0, written = 0, rows = 0;
        const pending = new Set(selected.filter((metric) => readAccess[metric] === "granted"));
        while (pending.size && pages < maxPages) {
          for (const metric of pending) {
            if (pages >= maxPages) break;
            let state = checkpoints[metric];
            if (!state) state = { mode: "history", toTimeMs: now, changes: await client.beginChanges(metric, { signal }) };
            if (!["history", "changes"].includes(state.mode) || !state.changes) throw Error("invalid-samsung-sheet-checkpoint");
            const history = state.mode === "history";
            const page = history ? await client.historyPage({ metric, fromTimeMs, toTimeMs: state.toTimeMs, cursor: state.history, pageSize: 32, signal }) : await client.changesPage({ metric, cursor: state.changes, signal });
            if (page.hasMore && !page.nextCursor || !history && !page.nextCursor) throw Error("invalid-samsung-sheet-checkpoint");
            if (page.hasMore && page.nextCursor?.token === (history ? state.history : state.changes)?.token) throw Error("samsung-sheet-cursor-stalled");
            const last = /* @__PURE__ */ new Map();
            for (const change of page.changes) last.set(change.type === "delete" ? change.id : change.record.id, change);
            const windows = [];
            for (const change of last.values()) {
              const record = change.record;
              if (record && record.endTimeMs < fromTimeMs) {
                if (!history) windows.push(await samsungSheetChange({ type: "delete", id: record.id }, metric, scope));
                continue;
              }
              windows.push(await samsungSheetChange(change, metric, scope));
            }
            checkpoints[metric] = history ? page.hasMore ? { ...state, history: page.nextCursor } : { mode: "changes", changes: state.changes } : { mode: "changes", changes: page.nextCursor };
            const committed = await commitNativeSheetPage(writer, openWriter, windows, canonicalJson(savedState));
            writer = committed.writer;
            pages++;
            written += committed.written;
            rows += committed.rows;
            if (!history && !page.hasMore) pending.delete(metric);
          }
        }
        return { pages, written, rows, pending: pending.size > 0, missingPermissions };
      } finally {
        busy = false;
      }
    }
  });
}

// private-sheet.js
async function withPrivateSheet(provider2, token, signal, action) {
  const request = createDriveFetchRequest({ sheets: true, fetch: async (url, input) => {
    if (input.signal.aborted) throw new DOMException("Google request cancelled", "AbortError");
    const result = await CapacitorHttp.request({
      url,
      method: input.method,
      headers: input.headers,
      data: input.body,
      responseType: "text",
      disableRedirects: true,
      connectTimeout: 1e4,
      readTimeout: 15e3
    });
    const body = [204, 205, 304].includes(result.status) ? null : typeof result.data === "string" ? result.data : JSON.stringify(result.data);
    return new Response(body, { status: result.status, headers: result.headers });
  } });
  const getAccessToken = () => token;
  const about = await request({ url: "https://www.googleapis.com/drive/v3/about?fields=user(permissionId)", headers: { Authorization: "Bearer " + token }, signal });
  if (!about.data?.user?.permissionId) throw Error("Google account access could not be verified.");
  const archive = createGoogleDriveArchive({
    request: (input) => request({ ...input, signal }),
    getAccessToken,
    expectedPermissionId: about.data.user.permissionId
  });
  try {
    const spreadsheet = await archive.privateWearableSpreadsheet(provider2, { create: true });
    if (signal.aborted) throw new DOMException("Google request cancelled", "AbortError");
    return await action({ spreadsheet, getAccessToken, request });
  } finally {
    archive.close();
  }
}

// samsung-sheets.js
var $ = (id) => document.getElementById(id);
function enableSamsungSync(bridge2) {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
  $("samsung-sheets").hidden = false;
  const report = (text2) => {
    $("samsung-output").textContent = text2;
  };
  const metrics = () => samsungSheetMetrics.filter((metric) => $("samsung-" + metric).checked);
  let busy = false, abort;
  const dateKey = "health-codec.samsung.history-start";
  const initial = new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  $("samsung-date").value = localStorage.getItem(dateKey) || initial;
  let deviceId = localStorage.getItem("health-codec.samsung.phone");
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    localStorage.setItem("health-codec.samsung.phone", deviceId);
  }
  const open = () => createHealthConnect({
    bridge: bridge2,
    targetUserId: "phone-owner",
    deviceId,
    connectionId: crypto.randomUUID(),
    originAppIds: [samsungOrigin],
    maxRecordsPerResponse: 500,
    maxPointsPerResponse: 5e4
  });
  async function useClient(action) {
    if (busy) return;
    busy = true;
    for (const control of $("samsung-sheets").querySelectorAll("input, button")) control.disabled = true;
    abort = new AbortController();
    const client = open();
    try {
      if (!metrics().length) throw Error("Select at least one metric.");
      const availability = await client.availability({ signal: abort.signal });
      if (availability.availability !== "available" || availability.originFilterAvailability !== "supported") throw Error("Install or update Health Connect to read this publisher.");
      await action(client, abort.signal);
    } catch (error) {
      if (error instanceof HealthCursorResetRequired) report("Health Connect expired this checkpoint. Keep this workbook for reference and reconcile the source before creating a replacement.");
      else if (error.code === "samsung-health-spreadsheet-shared") report("Restore owner-only access in Drive before syncing.");
      else if (error.message === "samsung-sheet-history-start-mismatch") report("Use the original history date for this workbook.");
      else report(error instanceof Error ? error.message : "Could not sync Samsung Health.");
    } finally {
      client.close();
      abort = void 0;
      busy = false;
      for (const control of $("samsung-sheets").querySelectorAll("input, button")) control.disabled = false;
    }
  }
  $("samsung-permission").onclick = () => useClient(async (client, signal) => {
    const { readAccess } = await client.requestReadAccess(metrics(), { signal });
    report(Object.entries(readAccess).map(([key, access]) => key + " \xB7 " + access).join("\n"));
  });
  $("samsung-publish").onclick = () => {
    const token = $("samsung-token").value.trim();
    $("samsung-token").value = "";
    if (!token) {
      report("Enter a short-lived Google access token with Drive file access.");
      return;
    }
    void useClient(async (client, signal) => {
      report("Checking the signed-in Drive account\u2026");
      await withPrivateSheet("samsung-health", token, signal, async (destination) => {
        const connection = { client, ...destination };
        const fromTimeMs = await readSamsungSheetStart({ ...connection, signal }) ?? Date.parse($("samsung-date").value + "T00:00:00Z");
        if (!Number.isFinite(fromTimeMs) || fromTimeMs >= Date.now()) throw Error("Choose a valid history start date.");
        $("samsung-date").value = new Date(fromTimeMs).toISOString().slice(0, 10);
        localStorage.setItem(dateKey, $("samsung-date").value);
        const publisher = createSamsungSheetPublisher({ ...connection, fromTimeMs, metrics: metrics() });
        const result = await publisher.sync({ signal });
        const link = $("samsung-workbook");
        link.href = "https://docs.google.com/spreadsheets/d/" + destination.spreadsheet + "/edit";
        link.hidden = false;
        report(result.rows + " rows written across " + result.pages + " native pages." + (result.pending ? "\nMore data remains. Use Sync to Sheets again to continue." : "") + (result.missingPermissions.length ? "\nRead access needed for " + result.missingPermissions.join(", ") + "." : ""));
      });
    });
  };
  addEventListener("pagehide", () => abort?.abort());
}

// ../../health-codec-zepp/lib/healthkit-sheet-rows.mjs
function deviceType(model) {
  if (/^(?:apple )?watch(?:\b|\d)/i.test(model ?? "")) return "watch";
  if (/^iphone(?:\b|\d)/i.test(model ?? "")) return "phone";
  if (/^ipad(?:\b|\d)/i.test(model ?? "")) return "tablet";
  return "unknown";
}
async function healthKitSheetChange(change, metric, scope) {
  const record = change.type === "upsert" ? change.record : null;
  const id = record?.id ?? change.id;
  if (typeof id !== "string" || !id || record && (record.provider !== "healthkit" || record.metric !== metric)) {
    throw Error("healthkit-record-source-mismatch");
  }
  const windowId = await sha256(canonicalJson([scope, metric, id]));
  if (!record) return { windowId, rows: [] };
  const { source, id: rawId, ...native } = record;
  const { origin: origin2 } = native;
  const model = origin2.model?.slice(0, 128);
  const deviceId = "hk-" + (await sha256(canonicalJson([scope, origin2.appId, origin2.manufacturer ?? null, origin2.model ?? null]))).slice(0, 32);
  let fields2;
  if (record.kind === "quantity") fields2 = { value: record.value, unit: record.unit };
  else if (record.kind === "sleep") fields2 = { value: (record.endTimeMs - record.startTimeMs) / 6e4, unit: "min" };
  else if (record.kind === "nutrition") {
    native.nutrients = record.nutrients.map(({ id: id2, ...nutrient }) => nutrient);
    const energy = record.nutrients.filter((item) => item.name === "energy" && item.unit === "kcal");
    if (energy.length === 1) fields2 = { value: energy[0].value, unit: "kcal" };
  } else throw Error("unexpected-healthkit-sheet-record");
  const observedAt = Math.floor(record.startTimeMs);
  if (!Number.isSafeInteger(observedAt) || observedAt < 0 || observedAt >= 2534023008e5) throw Error("healthkit-record-time-out-of-range");
  const nativeJson = canonicalJson(native);
  if (nativeJson.length > 49e3) throw Error("healthkit-record-detail-limit");
  return { windowId, rows: [{
    ...fields2,
    metric: metric === "sleep" ? "sleepStage" : metric,
    provider: "healthkit",
    capture: "healthkit",
    id: windowId,
    recordId: windowId,
    observedAt,
    deviceId,
    deviceType: deviceType(model),
    ...model ? { deviceModel: model } : {},
    nativeJson
  }] };
}

// ../../health-codec-zepp/lib/healthkit-sheets.mjs
var healthKitSheetMetrics = Object.freeze([
  "steps",
  "heartRate",
  "sleep",
  "restingHeartRate",
  "bloodOxygen",
  "respiratoryRate",
  "hrvSdnn",
  "activeEnergy",
  "bodyMass",
  "nutrition"
]);
var defaultMetrics2 = ["steps", "heartRate", "sleep"];
var activeWorkbooks = /* @__PURE__ */ new Set();
var validStart = (value) => Number.isSafeInteger(value) && value >= 0 && value < 2534023008e5;
function syncScope2(client) {
  if (client?.provider !== "healthkit" || !Array.isArray(client.originAppIds) || !client.source?.targetUserId || !client.source.deviceId) throw Error("invalid-healthkit-sheet-source");
  return sha256(canonicalJson(["healthkit", client.source.targetUserId, client.source.deviceId, client.originAppIds]));
}
function readState(saved) {
  if (!saved) return null;
  const state = JSON.parse(saved);
  if (state?.version !== 1 || !validStart(state.fromTimeMs) || !state.anchors || typeof state.anchors !== "object" || Array.isArray(state.anchors) || Object.entries(state.anchors).some(([metric, anchor]) => !healthKitSheetMetrics.includes(metric) || anchor?.kind !== "changes" || anchor.metric !== metric || anchor.fromTimeMs !== state.fromTimeMs || typeof anchor.token !== "string" || !anchor.token)) {
    throw Error("invalid-healthkit-sheet-checkpoint");
  }
  return state;
}
async function readHealthKitSheetStart({ client, spreadsheet, getAccessToken, request, signal }) {
  const writer = await createCloudWearableWriter({
    spreadsheet: spreadsheetId(spreadsheet),
    scope: await syncScope2(client),
    getAccessToken,
    request,
    signal,
    checkpoint: true
  });
  return readState(await writer.getCheckpoint())?.fromTimeMs ?? null;
}
function createHealthKitSheetPublisher({ client, spreadsheet, getAccessToken, request, fromTimeMs, metrics = defaultMetrics2, clock = Date.now }) {
  const id = spreadsheetId(spreadsheet);
  if (!validStart(fromTimeMs) || typeof getAccessToken !== "function" || !Array.isArray(metrics) || !metrics.length || metrics.some((metric) => !healthKitSheetMetrics.includes(metric)) || new Set(metrics).size !== metrics.length) {
    throw Error("invalid-healthkit-sheet-options");
  }
  const selected = [...metrics];
  let nextMetric = 0;
  return Object.freeze({
    async sync({ signal, maxPages = Math.max(6, selected.length) } = {}) {
      if (activeWorkbooks.has(id)) throw Error("healthkit-sheet-busy");
      if (!Number.isInteger(maxPages) || maxPages < 1 || maxPages > 16) throw Error("invalid-healthkit-page-budget");
      activeWorkbooks.add(id);
      try {
        const now = clock();
        if (!validStart(now) || fromTimeMs >= now) throw Error("invalid-healthkit-history-start");
        const scope = await syncScope2(client);
        const openWriter = () => createCloudWearableWriter({ spreadsheet: id, scope, getAccessToken, request, signal, checkpoint: true });
        let writer = await openWriter();
        const saved = readState(await writer.getCheckpoint());
        const state = saved ?? { version: 1, fromTimeMs, anchors: {} };
        let splitCheckpoint = saved ? void 0 : canonicalJson(state);
        if (state.fromTimeMs !== fromTimeMs) throw Error("healthkit-sheet-history-start-mismatch");
        const pending = new Set(selected);
        const changed = /* @__PURE__ */ new Set();
        const emptyMetrics = [];
        let pages = 0, written = 0, rows = 0;
        while (pending.size && pages < maxPages) {
          const metric = selected[nextMetric];
          nextMetric = (nextMetric + 1) % selected.length;
          if (!pending.has(metric)) continue;
          const cursor = state.anchors[metric];
          const page = await client.changesPage({ metric, fromTimeMs, cursor, pageSize: 32, signal });
          pages++;
          if (!page.changes.length) {
            if (page.hasMore) throw Error("healthkit-sheet-cursor-stalled");
            if (!changed.has(metric)) emptyMetrics.push(metric);
            pending.delete(metric);
            continue;
          }
          if (!page.nextCursor?.token || page.nextCursor.token === cursor?.token) throw Error("healthkit-sheet-cursor-stalled");
          changed.add(metric);
          const last = /* @__PURE__ */ new Map();
          for (const change of page.changes) last.set(change.type === "delete" ? change.id : change.record.id, change);
          const windows = await Promise.all([...last.values()].map((change) => healthKitSheetChange(change, metric, scope)));
          state.anchors[metric] = page.nextCursor;
          const committed = await commitNativeSheetPage(writer, openWriter, windows, canonicalJson(state), splitCheckpoint);
          splitCheckpoint = void 0;
          writer = committed.writer;
          written += committed.written;
          rows += committed.rows;
          if (!page.hasMore) pending.delete(metric);
        }
        return { pages, written, rows, pending: pending.size > 0, emptyMetrics };
      } finally {
        activeWorkbooks.delete(id);
      }
    }
  });
}

// healthkit-sheets.js
var $2 = (suffix) => document.getElementById("apple-sheets" + suffix);
var newId = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
function enableHealthKitSync(bridge2) {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "ios") return;
  const section = $2(""), controls = section.querySelectorAll("input, button");
  const report = (message) => {
    $2("-output").textContent = message;
  };
  const metrics = () => healthKitSheetMetrics.filter((metric) => $2("-" + metric).checked);
  const deviceKey = "health-codec.apple.phone";
  const dateKey = "health-codec.apple.history-start";
  const date = $2("-date"), link = $2("-workbook"), credential = $2("-token");
  let abort;
  date.value = localStorage.getItem(dateKey) || new Date(Date.now() - 7 * 864e5).toISOString().slice(0, 10);
  section.hidden = false;
  async function useClient(action) {
    if (abort) return;
    const selected = metrics();
    if (!selected.length) {
      report("Select at least one metric.");
      return;
    }
    abort = new AbortController();
    for (const control of controls) control.disabled = true;
    let client;
    try {
      let deviceId = localStorage.getItem(deviceKey);
      if (!deviceId) {
        deviceId = newId();
        localStorage.setItem(deviceKey, deviceId);
      }
      const signal = abort.signal;
      client = createHealthKit({ bridge: bridge2, targetUserId: "phone-owner", deviceId, connectionId: newId() });
      const availability = await client.availability({ signal });
      if (availability.availability !== "available") throw Error("Apple Health is unavailable on this device.");
      if (selected.some((metric) => !availability.metrics.includes(metric))) throw Error("This device does not support all selected metrics.");
      await action(client, signal, selected);
    } catch (error) {
      if (error.code === "healthkit-spreadsheet-shared") report("Restore owner-only access in Drive before syncing.");
      else if (error.code === "cloud-sheet-binding-mismatch") report("This workbook is bound to another HealthKit store or app installation.");
      else if (error.message === "healthkit-sheet-history-start-mismatch") report("Use the workbook\u2019s original history date.");
      else report(error instanceof Error ? error.message : "Could not sync Apple Health.");
    } finally {
      client?.close();
      abort = void 0;
      for (const control of controls) control.disabled = false;
    }
  }
  $2("-permission").onclick = () => useClient(async (client, signal, selected) => {
    await client.requestReadAccess(selected, { signal });
    report("Use the Apple Health permission sheet to choose which readings to share. You can now try a sync.");
  });
  $2("-publish").onclick = () => {
    const token = credential.value.trim();
    credential.value = "";
    link.hidden = true;
    if (!token) {
      report("Enter a short-lived Google access token with Drive file access.");
      return;
    }
    return useClient(async (client, signal, selected) => {
      report("Checking your Google Drive account\u2026");
      await withPrivateSheet("healthkit", token, signal, async (destination) => {
        const connection = { client, ...destination };
        const fromTimeMs = await readHealthKitSheetStart({ ...connection, signal }) ?? Date.parse(date.value + "T00:00:00Z");
        if (!Number.isFinite(fromTimeMs) || fromTimeMs >= Date.now()) throw Error("Choose a valid history start date.");
        date.value = new Date(fromTimeMs).toISOString().slice(0, 10);
        localStorage.setItem(dateKey, date.value);
        const result = await createHealthKitSheetPublisher({ ...connection, fromTimeMs, metrics: selected }).sync({ signal });
        link.href = "https://docs.google.com/spreadsheets/d/" + destination.spreadsheet + "/edit";
        link.hidden = false;
        report(result.rows + " rows written across " + result.written + " changed records." + (result.pending ? "\nSync again to continue." : "") + (result.emptyMetrics.length ? "\nNo readable changes for " + result.emptyMetrics.map((metric) => $2("-" + metric).parentElement.textContent.trim()).join(", ") + "." : ""));
      });
    });
  };
  addEventListener("pagehide", () => abort?.abort());
}

// index.js
globalThis.healthCodecBleSmoke = createNativeBluetooth();
var $3 = (id) => document.getElementById(id);
var connectionId = () => crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
var provider = Capacitor.getPlatform() === "ios" ? "healthkit" : "health-connect";
var createStore = provider === "healthkit" ? createHealthKit : createHealthConnect;
var bridge = createCapacitorHealthBridge();
enableSamsungSync(bridge);
enableHealthKitSync(bridge);
function openStore(originAppIds) {
  return createStore({
    targetUserId: "local-test-profile",
    deviceId: "local-phone-health-store",
    connectionId: connectionId(),
    bridge,
    originAppIds
  });
}
var store = openStore();
var deviceCheck = $3("healthkit-check");
var filteredStore;
async function refreshAccess() {
  const access = await store.readAccess(["heartRate", "steps"]);
  $3("access").textContent = Object.entries(access.readAccess).map(([metric, status]) => `${metric}: ${status}`).join("\n");
  $3("history").disabled = provider === "health-connect" && access.readAccess.heartRate !== "granted";
  return access;
}
async function initialize() {
  try {
    const state = await store.availability();
    globalThis.healthCodecOriginAvailability = state;
    $3("status").textContent = `${Capacitor.isNativePlatform() ? "Native plugin connected" : "Browser preview"}
${state.provider}: ${state.availability}
${state.metrics.length} supported record types`;
    if (state.availability === "available") {
      await refreshAccess();
      $3("permission").disabled = false;
      if (provider === "healthkit" && state.metrics.includes("steps") && state.originFilterAvailability === "supported") {
        $3("healthkit-acceptance").hidden = false;
      }
    }
    console.info("HEALTH_CODEC_SMOKE " + JSON.stringify({ native: Capacitor.isNativePlatform(), ...state }));
  } catch (error) {
    $3("status").textContent = `Bridge error: ${error.message}`;
    console.error("HEALTH_CODEC_SMOKE_ERROR", error.message);
  }
}
$3("permission").onclick = async () => {
  $3("permission").disabled = true;
  try {
    await store.requestReadAccess(["heartRate", "steps"]);
    await refreshAccess();
  } catch (error) {
    $3("access").textContent = error.message;
  } finally {
    $3("permission").disabled = false;
  }
};
$3("history").onclick = async () => {
  $3("history").disabled = true;
  try {
    const toTimeMs = Date.now();
    let pages = 0, upserts = 0, deletions = 0;
    for await (const page of store.history({ metric: "heartRate", fromTimeMs: toTimeMs - 36e5, toTimeMs, pageSize: 50 })) {
      pages++;
      for (const change of page.changes) if (change.type === "upsert") upserts++;
      else deletions++;
    }
    $3("result").textContent = `${pages} pages
${upserts} source records
${deletions} deletion notices
Read locally; no records retained by this test app.`;
  } catch (error) {
    $3("result").textContent = error.message;
  } finally {
    await refreshAccess();
  }
};
deviceCheck.onclick = async () => {
  deviceCheck.disabled = true;
  const output = $3("healthkit-result");
  output.textContent = "Checking step history\u2026";
  try {
    const toTimeMs = Date.now();
    const fromTimeMs = toTimeMs - 7 * 864e5;
    const historyQuery = { metric: "steps", fromTimeMs, toTimeMs, pageSize: 1 };
    const discovery = await store.historyPage(historyQuery);
    const firstStep = discovery.changes.find((change) => change.type === "upsert");
    if (!firstStep) {
      output.textContent = "Inconclusive. The first page contains no readable step sample. Check the Health app and your read access.";
      return;
    }
    const appId = firstStep.record.origin.appId;
    filteredStore = openStore([appId]);
    const first = await filteredStore.historyPage(historyQuery);
    const sample = first.changes.find((change) => change.type === "upsert");
    if (!sample) {
      output.textContent = "Inconclusive. The selected publisher has no readable step sample in the filtered page.";
      return;
    }
    if (!first.hasMore || !first.nextCursor) throw new Error("The one-record history page has no continuation");
    const next = await filteredStore.historyPage({ ...historyQuery, cursor: first.nextCursor });
    if (next.changes.some((change) => change.type === "upsert" && change.record.id === sample.record.id)) {
      throw new Error("Resumed history repeated its first record");
    }
    const changes = await filteredStore.changesPage({ metric: "steps", fromTimeMs, pageSize: 1 });
    const resumed = await filteredStore.changesPage({ metric: "steps", cursor: changes.nextCursor, pageSize: 1 });
    output.textContent = [
      "Publisher-filtered step read passed.",
      `History checkpoint resumed with ${next.changes.length} changes.`,
      `Anchored checkpoint resumed with ${resumed.changes.length} changes.`
    ].join("\n");
  } catch (error) {
    output.textContent = `Check failed: ${error.message}`;
  } finally {
    filteredStore?.close();
    filteredStore = void 0;
    deviceCheck.disabled = false;
  }
};
addEventListener("pagehide", () => {
  store.close();
  filteredStore?.close();
});
void initialize();
/*! Bundled license information:

@capacitor/core/dist/index.js:
@capacitor/core/dist/index.js:
@capacitor/core/dist/index.js:
  (*! Capacitor: https://capacitorjs.com/ - MIT License *)
*/
