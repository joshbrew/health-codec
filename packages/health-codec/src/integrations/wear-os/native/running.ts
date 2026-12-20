/** Host-fed Samsung RUNNING commands. Sampling/recording remain separate from exercise control. */
export interface WearCadenceInput {
  /** Explicit watch wall-clock mapping;elapsed nanoseconds and phone clocks are not accepted implicitly. */
  readonly clock:'watch-system-epoch-ms';
  /** Native float input,finite/nonnegative;up to200 values per call. No clipping or interpolation. */
  readonly values:readonly number[];
  /** Exact,nondecreasing watch epoch milliseconds;duplicates remain ordered. */
  readonly timestampsEpochMs:readonly bigint[];
  readonly signal?:AbortSignal;
}
export interface WearExerciseReceipt {
  readonly commandIndex:number;
  readonly phase:'running'|'finishing'|'result-ready';
  /** Watch wall clock sampled after the SDK call;not an exact SDK start time or clock synchronization. */
  readonly watchEpochMs:bigint;
}
export interface WearRunningSession {
  readonly phase:'prepared'|'running'|'finishing'|'result-ready'|'closed';
  /** Invoke only after the host's running exercise/cadence source has started. Does not start Health Services. */
  beginRunning(options?:{signal?:AbortSignal}):Promise<WearExerciseReceipt>;
  feedCadence(input:WearCadenceInput):Promise<WearExerciseReceipt>;
  /** Requests SDK STOP but keeps the result listener and session alive. Read the final batch before stop/disconnect. */
  finishRunning(options?:{signal?:AbortSignal}):Promise<WearExerciseReceipt>;
  /** Replays only the last unresolved immutable request at its original index. Never synthesizes another command. */
  retry(options?:{signal?:AbortSignal}):Promise<WearExerciseReceipt>;
}
type Command=Readonly<Record<string,unknown>>;
export function runningSession(send:(request:Record<string,unknown>,signal?:AbortSignal)=>Promise<Record<string,any>>,closed:()=>boolean) {
  let index=0,busy=false,phase:WearRunningSession['phase']='prepared',pending:Command|undefined;
  const maxLong=9223372036854775807n;
  async function dispatch(command:Command,signal?:AbortSignal):Promise<WearExerciseReceipt>{
    if(closed())throw new Error('Wear session closed');
    if(busy)throw new Error('Wear exercise command already pending');
    if(pending&&JSON.stringify(pending)!==JSON.stringify(command))throw new Error('Resolve the pending exercise command before sending another');
    if(signal?.aborted)throw signal.reason instanceof Error?signal.reason:new DOMException('Wear exercise aborted','AbortError');
    pending=command;busy=true;
    try{
      const response=await send({op:'exercise',commandIndex:index,command},signal);
      const exercise=response.exercise;
      if(response.commandIndex!==index||!exercise||!['running','finishing','result-ready'].includes(exercise.phase)||typeof exercise.watchEpochMs!=='string'||!/^(0|[1-9][0-9]{0,18})$/.test(exercise.watchEpochMs)||BigInt(exercise.watchEpochMs)>maxLong)throw new Error('Invalid exercise receipt');
      const result:WearExerciseReceipt={commandIndex:index,phase:exercise.phase,watchEpochMs:BigInt(exercise.watchEpochMs)};
      if(phase!=='result-ready')phase=result.phase;index++;pending=undefined;return result;
    }catch(error){if(error&&typeof error==='object'&&'code'in error&&error.code==='wear-rpc-rejected')pending=undefined;throw error;}
    finally{busy=false;}
  }
  const api:WearRunningSession=Object.freeze({
    get phase(){return closed()?'closed':phase;},
    beginRunning:({signal}: {signal?:AbortSignal}={})=>dispatch(Object.freeze({action:'begin'}),signal),
    feedCadence(input:WearCadenceInput){
      if(!input||input.clock!=='watch-system-epoch-ms'||!Array.isArray(input.values)||!Array.isArray(input.timestampsEpochMs)||input.values.length<1||input.values.length>200||input.values.length!==input.timestampsEpochMs.length)throw new TypeError('Explicit paired cadence values/watch epoch times required;max200');
      const values=input.values.map(n=>{if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>3.4028234663852886e38)throw new RangeError('Invalid native cadence value');return n;});
      const timestamps=input.timestampsEpochMs.map((t,i)=>{if(typeof t!=='bigint'||t<0n||t>maxLong||i&&t<input.timestampsEpochMs[i-1])throw new RangeError('Invalid exact cadence timestamps');return t.toString();});
      return dispatch(Object.freeze({action:'cadence',clock:input.clock,values:Object.freeze(values),timestampsEpochMs:Object.freeze(timestamps)}),input.signal);
    },
    finishRunning:({signal}: {signal?:AbortSignal}={})=>dispatch(Object.freeze({action:'finish'}),signal),
    retry({signal}:{signal?:AbortSignal}={}){if(!pending)return Promise.reject(new Error('No unresolved exercise command'));return dispatch(pending,signal);},
  });
  return {api,resultReceived(){phase='result-ready';}};
}
